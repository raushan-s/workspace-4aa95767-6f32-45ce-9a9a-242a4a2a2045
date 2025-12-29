/**
 * Provider Adapters for AI APIs
 * Supports OpenAI, Anthropic, and Azure OpenAI
 * With streaming support
 */

// Types
export type Provider = 'openai' | 'anthropic' | 'azure'

export interface ProviderAdapter {
  provider: Provider
  buildRequest(payload: any): { url: string; options: RequestInit }
  parseResponse(response: Response): Promise<any>
  supportsStreaming: boolean
  testConnection(apiKey: string): Promise<boolean>
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatCompletionRequest {
  messages: ChatMessage[]
  model?: string
  maxTokens?: number
  temperature?: number
  stream?: boolean
}

export interface ImageGenerationRequest {
  prompt: string
  model?: string
  size?: string
  quality?: string
  n?: number
}

export interface TTSRequest {
  input: string
  model?: string
  voice?: string
}

export interface ASRRequest {
  file: File | Buffer
  model?: string
  language?: string
}

// Base configuration for providers
interface ProviderConfig {
  baseURL: string
  defaultModel: string
  testEndpoint: string
}

/**
 * OpenAI Adapter
 */
export class OpenAIAdapter implements ProviderAdapter {
  provider: Provider = 'openai'
  supportsStreaming = true

  private config: ProviderConfig = {
    baseURL: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4-turbo-preview',
    testEndpoint: '/models',
  }

  constructor(private apiKey: string, baseURL?: string) {
    if (baseURL) {
      this.config.baseURL = baseURL
    }
  }

  buildRequest(payload: any): { url: string; options: RequestInit } {
    return {
      url: `${this.config.baseURL}${payload.endpoint}`,
      options: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(payload.body),
      },
    }
  }

  async parseResponse(response: Response): Promise<any> {
    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenAI API error: ${response.status} - ${error}`)
    }

    return response.json()
  }

  async testConnection(apiKey?: string): Promise<boolean> {
    const key = apiKey || this.apiKey
    try {
      const response = await fetch(`${this.config.baseURL}${this.config.testEndpoint}`, {
        headers: {
          'Authorization': `Bearer ${key}`,
        },
      })
      return response.ok
    } catch {
      return false
    }
  }

  // Chat completion
  async chatCompletion(request: ChatCompletionRequest): Promise<any> {
    const payload = {
      endpoint: '/chat/completions',
      body: {
        messages: request.messages,
        model: request.model || this.config.defaultModel,
        max_tokens: request.maxTokens || 1000,
        temperature: request.temperature || 0.7,
        stream: request.stream || false,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)
    return this.parseResponse(response)
  }

  // Image generation
  async generateImage(request: ImageGenerationRequest): Promise<any> {
    const payload = {
      endpoint: '/images/generations',
      body: {
        model: request.model || 'dall-e-3',
        prompt: request.prompt,
        n: request.n || 1,
        size: request.size || '1024x1024',
        quality: request.quality || 'standard',
        response_format: 'url',
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)
    return this.parseResponse(response)
  }

  // Text-to-speech
  async textToSpeech(request: TTSRequest): Promise<Blob> {
    const payload = {
      endpoint: '/audio/speech',
      body: {
        model: request.model || 'tts-1',
        input: request.input,
        voice: request.voice || 'alloy',
      },
    }

    const { url, options } = this.buildRequest({
      ...payload,
      options: {
        ...this.buildRequest(payload).options,
        headers: {
          ...this.buildRequest(payload).options.headers,
          'Content-Type': 'application/json',
        },
      },
    })

    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenAI TTS error: ${response.status} - ${error}`)
    }

    return response.blob()
  }

  // Streaming chat completion
  async *streamChatCompletion(request: ChatCompletionRequest): AsyncGenerator<any> {
    const payload = {
      endpoint: '/chat/completions',
      body: {
        messages: request.messages,
        model: request.model || this.config.defaultModel,
        max_tokens: request.maxTokens || 1000,
        temperature: request.temperature || 0.7,
        stream: true,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenAI API error: ${response.status} - ${error}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('Response body is not readable')
    }

    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '))

        for (const line of lines) {
          const data = line.replace('data: ', '').trim()
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            yield parsed
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }
}

/**
 * Anthropic Adapter
 */
export class AnthropicAdapter implements ProviderAdapter {
  provider: Provider = 'anthropic'
  supportsStreaming = true

  private config: ProviderConfig = {
    baseURL: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-opus-20240229',
    testEndpoint: '/messages',
  }

  constructor(private apiKey: string, baseURL?: string) {
    if (baseURL) {
      this.config.baseURL = baseURL
    }
  }

  buildRequest(payload: any): { url: string; options: RequestInit } {
    return {
      url: `${this.config.baseURL}${payload.endpoint}`,
      options: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(payload.body),
      },
    }
  }

  async parseResponse(response: Response): Promise<any> {
    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Anthropic API error: ${response.status} - ${error}`)
    }

    return response.json()
  }

  async testConnection(apiKey?: string): Promise<boolean> {
    const key = apiKey || this.apiKey
    try {
      const response = await fetch(`${this.config.baseURL}${this.config.testEndpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      })
      return response.ok
    } catch {
      return false
    }
  }

  async chatCompletion(request: ChatCompletionRequest): Promise<any> {
    // Transform OpenAI message format to Anthropic format
    const messages = request.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }))

    const payload = {
      endpoint: '/messages',
      body: {
        model: request.model || this.config.defaultModel,
        max_tokens: request.maxTokens || 1000,
        messages,
        stream: request.stream || false,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)
    return this.parseResponse(response)
  }

  async *streamChatCompletion(request: ChatCompletionRequest): AsyncGenerator<any> {
    const messages = request.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }))

    const payload = {
      endpoint: '/messages',
      body: {
        model: request.model || this.config.defaultModel,
        max_tokens: request.maxTokens || 1000,
        messages,
        stream: true,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Anthropic API error: ${response.status} - ${error}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('Response body is not readable')
    }

    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '))

        for (const line of lines) {
          const data = line.replace('data: ', '').trim()
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            yield parsed
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }
}

/**
 * Azure OpenAI Adapter
 */
export class AzureOpenAIAdapter implements ProviderAdapter {
  provider: Provider = 'azure'
  supportsStreaming = true

  constructor(
    private apiKey: string,
    private resourceName: string,
    private deploymentName: string,
    private apiVersion: string = '2024-02-15-preview'
  ) {}

  buildRequest(payload: any): { url: string; options: RequestInit } {
    const endpoint = `/openai/deployments/${this.deploymentName}${payload.endpoint}?api-version=${this.apiVersion}`

    return {
      url: `https://${this.resourceName}.openai.azure.com${endpoint}`,
      options: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.apiKey,
        },
        body: JSON.stringify(payload.body),
      },
    }
  }

  async parseResponse(response: Response): Promise<any> {
    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Azure OpenAI API error: ${response.status} - ${error}`)
    }

    return response.json()
  }

  async testConnection(apiKey?: string): Promise<boolean> {
    const key = apiKey || this.apiKey
    try {
      const response = await fetch(
        `https://${this.resourceName}.openai.azure.com/openai/deployments?api-version=${this.apiVersion}`,
        {
          headers: {
            'api-key': key,
          },
        }
      )
      return response.ok
    } catch {
      return false
    }
  }

  async chatCompletion(request: ChatCompletionRequest): Promise<any> {
    const payload = {
      endpoint: '/chat/completions',
      body: {
        messages: request.messages,
        max_tokens: request.maxTokens || 1000,
        temperature: request.temperature || 0.7,
        stream: request.stream || false,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)
    return this.parseResponse(response)
  }

  async generateImage(request: ImageGenerationRequest): Promise<any> {
    const payload = {
      endpoint: '/images/generations',
      body: {
        prompt: request.prompt,
        n: request.n || 1,
        size: request.size || '1024x1024',
        quality: request.quality || 'standard',
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)
    return this.parseResponse(response)
  }

  async *streamChatCompletion(request: ChatCompletionRequest): AsyncGenerator<any> {
    const payload = {
      endpoint: '/chat/completions',
      body: {
        messages: request.messages,
        max_tokens: request.maxTokens || 1000,
        temperature: request.temperature || 0.7,
        stream: true,
      },
    }

    const { url, options } = this.buildRequest(payload)
    const response = await fetch(url, options)

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Azure OpenAI API error: ${response.status} - ${error}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('Response body is not readable')
    }

    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '))

        for (const line of lines) {
          const data = line.replace('data: ', '').trim()
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            yield parsed
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }
}

/**
 * Factory function to create provider adapters
 */
export function createProviderAdapter(
  provider: Provider,
  apiKey: string,
  config?: any
): ProviderAdapter {
  switch (provider) {
    case 'openai':
      return new OpenAIAdapter(apiKey, config?.baseURL)
    case 'anthropic':
      return new AnthropicAdapter(apiKey, config?.baseURL)
    case 'azure':
      if (!config?.resourceName || !config?.deploymentName) {
        throw new Error('Azure requires resourceName and deploymentName in config')
      }
      return new AzureOpenAIAdapter(apiKey, config.resourceName, config.deploymentName, config.apiVersion)
    default:
      throw new Error(`Unsupported provider: ${provider}`)
  }
}

/**
 * Parse streaming response to extract text content
 */
export function parseStreamingChunk(chunk: any, provider: Provider): string | null {
  switch (provider) {
    case 'openai':
      return chunk.choices?.[0]?.delta?.content || null
    case 'anthropic':
      if (chunk.type === 'content_block_delta') {
        return chunk.delta?.text || null
      }
      return null
    case 'azure':
      return chunk.choices?.[0]?.delta?.content || null
    default:
      return null
  }
}
