import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createProviderAdapter } from '@/lib/providers'
import { checkRateLimits, tokenBucketRateLimit, RATE_LIMITS } from '@/lib/rate-limiter'

// Validation schema
const testKeySchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'azure']),
  apiKey: z.string().min(1, 'API key is required'),
  config: z.object({
    resourceName: z.string().optional(),
    deploymentName: z.string().optional(),
  }).optional(),
})

/**
 * POST /api/test-key
 * Test if a provider API key is valid
 * Performs a non-costly validation request
 */
export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json()
    const { provider, apiKey, config } = testKeySchema.parse(body)

    // Get IP address for rate limiting
    const ip = request.headers.get('x-forwarded-for') ||
               request.headers.get('x-real-ip') ||
               'unknown'

    // Check rate limits
    const ipRateLimit = await tokenBucketRateLimit(ip, RATE_LIMITS.auth)
    if (!ipRateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded', retryAfter: ipRateLimit.retryAfter },
        { status: 429 }
      )
    }

    // Test the API key
    try {
      const adapter = createProviderAdapter(provider as any, apiKey, config)
      const isValid = await adapter.testConnection(apiKey)

      if (isValid) {
        return NextResponse.json({
          success: true,
          provider,
          message: 'API key is valid',
        })
      } else {
        return NextResponse.json(
          { error: 'Invalid API key' },
          { status: 400 }
        )
      }
    } catch (error) {
      // Log the error without exposing the API key
      console.error('API key validation error:', {
        provider,
        error: error instanceof Error ? error.message : 'Unknown error',
      })

      return NextResponse.json(
        { error: 'Failed to validate API key' },
        { status: 400 }
      )
    }
  } catch (error) {
    // Validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      )
    }

    // Other errors
    console.error('Test key error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
