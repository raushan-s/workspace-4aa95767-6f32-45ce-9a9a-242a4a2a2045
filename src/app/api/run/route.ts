import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createProviderAdapter, type ChatCompletionRequest, type ImageGenerationRequest, type TTSRequest } from '@/lib/providers'
import { tokenBucketRateLimit, checkRateLimits, incrementUserQuota, circuitBreaker } from '@/lib/rate-limiter'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/supabase'

// Validation schema
const runRequestSchema = z.object({
  product: z.enum(['text-transform', 'image-generator', 'text-to-speech']),
  provider: z.enum(['openai', 'anthropic', 'azure']),
  apiKey: z.string().min(1, 'API key is required'),
  model: z.string().optional(),
  input: z.union([z.string(), z.any()]),
  config: z.object({
    resourceName: z.string().optional(),
    deploymentName: z.string().optional(),
  }).optional(),
})

/**
 * POST /api/run
 * Proxy demo requests to provider APIs
 * Handles rate limiting, quota checking, and usage logging
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now()
  let userId: string | undefined
  let status = 'success'
  let errorMessage: string | undefined

  try {
    // Get current user if authenticated
    const user = await getCurrentUser()
    userId = user?.id

    // Parse and validate request body
    const body = await request.json()
    const { product, provider, apiKey, model, input, config } = runRequestSchema.parse(body)

    // Get IP address for rate limiting
    const ip = request.headers.get('x-forwarded-for') ||
               request.headers.get('x-real-ip') ||
               'unknown'

    // Check circuit breaker
    const isCircuitOpen = await circuitBreaker.isOpen(provider)
    if (isCircuitOpen) {
      status = 'error'
      errorMessage = 'Provider temporarily unavailable due to repeated failures'

      // Log the attempt
      await logUsage({
        userId,
        provider,
        endpoint: product,
        status,
        errorMessage,
        ipAddress: ip,
      })

      return NextResponse.json(
        { error: errorMessage },
        { status: 503 }
      )
    }

    // Check rate limits
    const limitCheck = await checkRateLimits({ userId, ipAddress: ip, endpoint: `/api/${product}` })
    if (!limitCheck.allowed) {
      status = 'error'
      errorMessage = limitCheck.reason

      await logUsage({
        userId,
        provider,
        endpoint: product,
        status,
        errorMessage,
        ipAddress: ip,
      })

      return NextResponse.json(
        { error: errorMessage },
        { status: 429 }
      )
    }

    // Create provider adapter
    const adapter = createProviderAdapter(provider as any, apiKey, config)

    // Route to appropriate handler based on product
    let result: any

    switch (product) {
      case 'text-transform': {
        const chatRequest: ChatCompletionRequest = {
          messages: [
            { role: 'system', content: 'You are a helpful AI assistant.' },
            { role: 'user', content: String(input) },
          ],
          model,
        }

        const response = await adapter.chatCompletion(chatRequest)
        result = {
          text: response.choices?.[0]?.message?.content || response.content?.[0]?.text || '',
          usage: response.usage,
        }
        break
      }

      case 'image-generator': {
        const imageRequest: ImageGenerationRequest = {
          prompt: String(input),
          model,
        }

        const response = await adapter.generateImage(imageRequest)
        result = {
          url: response.data?.[0]?.url,
          revised_prompt: response.data?.[0]?.revised_prompt,
        }
        break
      }

      case 'text-to-speech': {
        const ttsRequest: TTSRequest = {
          input: String(input),
          model: model || 'tts-1',
          voice: 'alloy',
        }

        // For TTS, we need to handle the adapter method differently
        if ('textToSpeech' in adapter && typeof (adapter as any).textToSpeech === 'function') {
          const audioBlob = await (adapter as any).textToSpeech(ttsRequest)

          // Convert blob to base64
          const arrayBuffer = await audioBlob.arrayBuffer()
          const base64 = Buffer.from(arrayBuffer).toString('base64')

          result = {
            url: `data:audio/mpeg;base64,${base64}`,
            mimeType: 'audio/mpeg',
          }
        } else {
          throw new Error('Text-to-speech not supported by this provider')
        }
        break
      }

      default:
        throw new Error(`Unknown product: ${product}`)
    }

    // Record success in circuit breaker
    circuitBreaker.recordSuccess(provider)

    // Increment user quota if authenticated
    if (userId) {
      await incrementUserQuota(userId)
    }

    // Calculate duration
    const duration = Date.now() - startTime

    // Log successful usage
    await logUsage({
      userId,
      provider,
      endpoint: product,
      status: 'success',
      ipAddress: ip,
      metadata: JSON.stringify({ duration }),
    })

    return NextResponse.json(result)

  } catch (error) {
    // Record failure in circuit breaker
    const body = await request.clone().json().catch(() => ({}))
    const provider = body.provider || 'unknown'
    circuitBreaker.recordFailure(provider)

    status = 'error'
    errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // Get IP address for logging
    const ip = request.headers.get('x-forwarded-for') ||
               request.headers.get('x-real-ip') ||
               'unknown'

    // Log error usage
    await logUsage({
      userId,
      provider,
      endpoint: body.product || 'unknown',
      status: 'error',
      errorMessage,
      ipAddress: ip,
    })

    // Return error response
    console.error('Run error:', {
      product: body.product,
      provider,
      error: errorMessage,
    })

    return NextResponse.json(
      { error: errorMessage || 'Request failed' },
      { status: 500 }
    )
  }
}

/**
 * Log usage to database
 */
async function logUsage(params: {
  userId?: string
  provider: string
  endpoint: string
  status: string
  errorMessage?: string
  ipAddress?: string
  metadata?: string
}) {
  try {
    await db.usageLog.create({
      data: {
        userId: params.userId,
        provider: params.provider,
        endpoint: params.endpoint,
        status: params.status,
        errorMessage: params.errorMessage,
        ipAddress: params.ipAddress,
      },
    })
  } catch (error) {
    // Don't throw errors during logging to avoid breaking the main flow
    console.error('Failed to log usage:', error)
  }
}
