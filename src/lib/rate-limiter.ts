import Redis from 'ioredis'

/**
 * Redis-backed Rate Limiter with Token Bucket Algorithm
 * Supports per-IP and per-user rate limiting
 */

// Types
export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
  retryAfter?: number
}

export interface TokenBucketConfig {
  capacity: number // Maximum tokens
  refillRate: number // Tokens per second
}

export interface CircuitBreakerConfig {
  failureThreshold: number // Failures before opening
  resetTimeout: number // Time to try again after opening (ms)
}

// Circuit breaker state
interface CircuitBreakerState {
  isOpen: boolean
  failureCount: number
  lastFailureTime: number
}

// In-memory circuit breaker state (for simplicity)
// In production, consider using Redis for this too
const circuitBreakers = new Map<string, CircuitBreakerState>()

/**
 * Get Redis client
 */
function getRedisClient(): Redis | null {
  if (!process.env.REDIS_URL) {
    console.warn('REDIS_URL not set, rate limiting will use in-memory fallback')
    return null
  }

  return new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 50, 2000),
  })
}

/**
 * Token bucket rate limiter using Redis
 * @param identifier - User ID, IP, or other unique identifier
 * @param config - Token bucket configuration
 * @returns Rate limit result
 */
export async function tokenBucketRateLimit(
  identifier: string,
  config: TokenBucketConfig,
  redisClient: Redis | null = null
): Promise<RateLimitResult> {
  const client = redisClient || getRedisClient()

  if (!client) {
    // Fallback to in-memory rate limiting
    return inMemoryRateLimit(identifier, config)
  }

  const key = `ratelimit:${identifier}`
  const now = Math.floor(Date.now() / 1000)

  try {
    // Lua script for atomic token bucket operations
    const luaScript = `
      local key = KEYS[1]
      local capacity = tonumber(ARGV[1])
      local refillRate = tonumber(ARGV[2])
      local now = tonumber(ARGV[3])
      local requested = tonumber(ARGV[4])

      -- Get current state
      local data = redis.call('HMGET', key, 'tokens', 'lastRefill')
      local tokens = tonumber(data[1]) or capacity
      local lastRefill = tonumber(data[2]) or now

      -- Refill tokens based on elapsed time
      local elapsed = now - lastRefill
      if elapsed > 0 then
        tokens = math.min(capacity, tokens + (elapsed * refillRate))
      -- Update last refill time
      redis.call('HMSET', key, 'lastRefill', now)
      end

      -- Check if request can be served
      if tokens >= requested then
        -- Consume tokens
        tokens = tokens - requested
        redis.call('HMSET', key, 'tokens', tokens, 'lastRefill', now)
        redis.call('EXPIRE', key, 3600) -- 1 hour expiry
        return {1, math.floor(tokens), 3600}
      else
        -- Calculate retry after time
        local retryAfter = math.ceil((requested - tokens) / refillRate)
        return {0, math.floor(tokens), retryAfter}
      end
    `

    const result = await client.eval(
      luaScript,
      1,
      key,
      config.capacity,
      config.refillRate,
      now,
      1 // Requesting 1 token
    )

    const [allowed, remaining, retryAfter] = result as [number, number, number]

    return {
      allowed: allowed === 1,
      remaining,
      resetAt: now + 3600,
      retryAfter: allowed === 1 ? undefined : retryAfter,
    }
  } catch (error) {
    console.error('Redis rate limit error:', error)
    // Fallback to in-memory rate limiting on Redis errors
    return inMemoryRateLimit(identifier, config)
  }
}

/**
 * In-memory rate limiting fallback
 * Uses a simple counter with expiry
 */
const inMemoryLimits = new Map<string, { count: number; resetAt: number }>()

function inMemoryRateLimit(
  identifier: string,
  config: TokenBucketConfig
): RateLimitResult {
  const now = Date.now()
  const key = `mem:${identifier}`

  const current = inMemoryLimits.get(key)

  // Reset if expired
  if (!current || now > current.resetAt) {
    inMemoryLimits.set(key, {
      count: config.capacity - 1,
      resetAt: now + 1000,
    })

    return {
      allowed: true,
      remaining: config.capacity - 1,
      resetAt: now + 1000,
    }
  }

  // Check if under limit
  if (current.count > 0) {
    current.count--
    return {
      allowed: true,
      remaining: current.count,
      resetAt: current.resetAt,
    }
  }

  return {
    allowed: false,
    remaining: 0,
    resetAt: current.resetAt,
    retryAfter: Math.ceil((current.resetAt - now) / 1000),
  }
}

/**
 * Per-user quota checker
 * Checks against user's quota limit in the database
 */
export async function checkUserQuota(
  userId: string,
  quotaLimit: number,
  quotaResetAt: Date | null
): Promise<{ allowed: boolean; quotaUsed: number; quotaRemaining: number; resetAt: Date }> {
  const { db } = await import('@/lib/db')

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { quotaUsed: true, quotaResetAt: true },
  })

  if (!user) {
    throw new Error('User not found')
  }

  // Check if quota needs to be reset
  const now = new Date()
  if (user.quotaResetAt && now >= user.quotaResetAt) {
    // Reset quota
    await db.user.update({
      where: { id: userId },
      data: { quotaUsed: 0, quotaResetAt: null },
    })

    return {
      allowed: true,
      quotaUsed: 0,
      quotaRemaining: quotaLimit,
      resetAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), // Reset in 24h
    }
  }

  const quotaRemaining = quotaLimit - user.quotaUsed
  const allowed = quotaRemaining > 0

  return {
    allowed,
    quotaUsed: user.quotaUsed,
    quotaRemaining: Math.max(0, quotaRemaining),
    resetAt: user.quotaResetAt || new Date(now.getTime() + 24 * 60 * 60 * 1000),
  }
}

/**
 * Increment user quota usage
 */
export async function incrementUserQuota(userId: string, tokens?: number): Promise<void> {
  const { db } = await import('@/lib/db')

  await db.user.update({
    where: { id: userId },
    data: {
      quotaUsed: { increment: 1 },
      quotaResetAt: { set: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    },
  })
}

/**
 * Circuit breaker for provider calls
 * Prevents cascading failures by stopping calls to failing providers
 */
export class CircuitBreaker {
  private config: CircuitBreakerConfig

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = {
      failureThreshold: config.failureThreshold || 5,
      resetTimeout: config.resetTimeout || 60000, // 1 minute
    }
  }

  /**
   * Check if circuit is open
   */
  async isOpen(provider: string): Promise<boolean> {
    const state = circuitBreakers.get(provider)

    if (!state || !state.isOpen) {
      return false
    }

    // Check if we should try to reset the circuit
    const now = Date.now()
    if (now - state.lastFailureTime >= this.config.resetTimeout) {
      // Attempt to close the circuit (half-open state)
      circuitBreakers.set(provider, {
        isOpen: false,
        failureCount: 0,
        lastFailureTime: 0,
      })
      return false
    }

    return true
  }

  /**
   * Record a failure
   */
  recordFailure(provider: string): void {
    const state = circuitBreakers.get(provider) || {
      isOpen: false,
      failureCount: 0,
      lastFailureTime: 0,
    }

    state.failureCount++
    state.lastFailureTime = Date.now()

    if (state.failureCount >= this.config.failureThreshold) {
      state.isOpen = true
      console.warn(`Circuit breaker OPENED for provider: ${provider}`)
    }

    circuitBreakers.set(provider, state)
  }

  /**
   * Record a success
   */
  recordSuccess(provider: string): void {
    const state = circuitBreakers.get(provider)

    if (state && state.isOpen) {
      // Circuit was in half-open state, now close it
      circuitBreakers.set(provider, {
        isOpen: false,
        failureCount: 0,
        lastFailureTime: 0,
      })
      console.warn(`Circuit breaker CLOSED for provider: ${provider}`)
    }
  }

  /**
   * Get circuit breaker state (for debugging/admin)
   */
  getState(provider: string): CircuitBreakerState | undefined {
    return circuitBreakers.get(provider)
  }

  /**
   * Reset circuit breaker (for admin use)
   */
  reset(provider: string): void {
    circuitBreakers.delete(provider)
    console.warn(`Circuit breaker RESET for provider: ${provider}`)
  }
}

/**
 * Global rate limit configurations
 */
export const RATE_LIMITS = {
  // Global per-IP limit
  globalIP: {
    capacity: 100,
    refillRate: 0.01, // ~360 requests per hour
  },
  // Per-user limit for /api/run
  apiRun: {
    capacity: 30,
    refillRate: 0.5, // 30 requests per minute
  },
  // Admin endpoints
  admin: {
    capacity: 1000,
    refillRate: 1,
  },
  // Authentication endpoints
  auth: {
    capacity: 10,
    refillRate: 0.1, // 10 requests per 100 seconds
  },
}

/**
 * Circuit breaker configuration
 */
export const CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  resetTimeout: 60000, // 1 minute
}

/**
 * Global circuit breaker instance
 */
export const circuitBreaker = new CircuitBreaker(CIRCUIT_BREAKER_CONFIG)

/**
 * Combined rate limit check (IP + user quota + circuit breaker)
 */
export async function checkRateLimits({
  userId,
  ipAddress,
  endpoint,
}: {
  userId?: string
  ipAddress: string
  endpoint: string
}): Promise<{ allowed: boolean; reason?: string }> {
  // Check IP-based rate limit
  const ipLimit = await tokenBucketRateLimit(ipAddress, RATE_LIMITS.globalIP)
  if (!ipLimit.allowed) {
    return {
      allowed: false,
      reason: 'IP rate limit exceeded',
    }
  }

  // Check user quota if authenticated
  if (userId) {
    const user = await import('@/lib/db').then(m => m.db.user.findUnique({
      where: { id: userId },
      select: { quotaLimit: true },
    }))

    if (user) {
      const quotaCheck = await checkUserQuota(userId, user.quotaLimit, null)
      if (!quotaCheck.allowed) {
        return {
          allowed: false,
          reason: 'User quota exceeded',
        }
      }
    }
  }

  // Check circuit breaker for provider endpoints
  if (endpoint.startsWith('/api/run')) {
    // Extract provider from request body would happen in the API route
    // This is a simplified check
    const state = circuitBreaker.getState('api')
    if (state?.isOpen) {
      return {
        allowed: false,
        reason: 'Service temporarily unavailable',
      }
    }
  }

  return { allowed: true }
}
