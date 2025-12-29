'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Play, Loader2, Sparkles, CheckCircle, AlertCircle, Lock } from 'lucide-react'

const products = {
  'text-transform': {
    title: 'Text Transform',
    description: 'Transform and enhance text with AI-powered editing, summarization, and style transfer.',
    icon: Sparkles,
    category: 'Text',
    color: 'from-purple-500 to-pink-500',
    features: [
      'Text summarization and expansion',
      'Style transfer and tone adjustment',
      'Multi-language support',
      'Bulk processing capability',
      'Real-time preview',
    ],
    providers: [
      { id: 'openai', name: 'OpenAI', models: ['gpt-4-turbo-preview', 'gpt-4', 'gpt-3.5-turbo'] },
      { id: 'anthropic', name: 'Anthropic', models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'] },
    ],
    defaultInput: 'Transform this text to be more professional and engaging: "We have a new product that is really good."',
    outputType: 'text',
  },
  'image-generator': {
    title: 'Image Generator',
    description: 'Generate stunning images from text descriptions using state-of-the-art AI models.',
    icon: Sparkles,
    category: 'Image',
    color: 'from-blue-500 to-cyan-500',
    features: [
      'Text-to-image generation',
      'Multiple style presets',
      'HD and 4K output',
      'Batch generation',
      'Custom aspect ratios',
    ],
    providers: [
      { id: 'openai', name: 'OpenAI', models: ['dall-e-3', 'dall-e-2'] },
    ],
    defaultInput: 'A futuristic city at sunset with flying cars and neon lights, digital art style',
    outputType: 'image',
  },
  'text-to-speech': {
    title: 'Text to Speech',
    description: 'Convert written text into natural-sounding speech in multiple voices and languages.',
    icon: Sparkles,
    category: 'Audio',
    color: 'from-green-500 to-emerald-500',
    features: [
      'Multiple voice options',
      '30+ languages supported',
      'Adjustable speed and pitch',
      'Audio export in MP3/WAV',
      'SSML support',
    ],
    providers: [
      { id: 'openai', name: 'OpenAI', models: ['tts-1', 'tts-1-hd'] },
    ],
    defaultInput: 'Welcome to AI Studio, where we build the future of productivity.',
    outputType: 'audio',
  },
}

type ProductSlug = keyof typeof products

export default function ProductPage({ params }: { params: { slug: string } }) {
  const slug = params.slug as ProductSlug
  const product = products[slug]

  // All hooks must be called before any conditional returns
  const [provider, setProvider] = useState<string>('openai')
  const [model, setModel] = useState<string>(product?.providers[0]?.models[0] || '')
  const [apiKey, setApiKey] = useState<string>('')
  const [input, setInput] = useState<string>(product?.defaultInput || '')
  const [output, setOutput] = useState<any>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'connected' | 'failed'>('idle')

  // Early return after hooks are called
  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Product not found</h1>
          <Button asChild>
            <Link href="/products">Back to Products</Link>
          </Button>
        </div>
      </div>
    )
  }

  const selectedProvider = product.providers.find(p => p.id === provider)

  const handleTestConnection = async () => {
    if (!apiKey) {
      setError('Please enter an API key')
      return
    }

    setConnectionStatus('testing')
    setError('')

    try {
      const response = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey }),
      })

      if (response.ok) {
        setConnectionStatus('connected')
      } else {
        const data = await response.json()
        throw new Error(data.error || 'Connection failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed')
      setConnectionStatus('failed')
    }
  }

  const handleRun = async () => {
    if (!apiKey) {
      setError('Please enter an API key and test the connection first')
      return
    }

    if (connectionStatus !== 'connected') {
      setError('Please test your API key connection first')
      return
    }

    if (!input.trim()) {
      setError('Please enter some input')
      return
    }

    setLoading(true)
    setError('')
    setOutput(null)

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: slug,
          provider,
          apiKey,
          model,
          input,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Request failed')
      }

      const data = await response.json()
      setOutput(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary-foreground" />
              </div>
              <span>AI Studio</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/products" className="text-sm font-medium hover:text-primary transition-colors">
                Products
              </Link>
              <Link href="/blog" className="text-sm font-medium hover:text-primary transition-colors">
                Blog
              </Link>
              <Link href="/about" className="text-sm font-medium hover:text-primary transition-colors">
                About
              </Link>
              <Link href="/consulting" className="text-sm font-medium hover:text-primary transition-colors">
                Consulting
              </Link>
            </nav>
            <Button size="sm" asChild>
              <Link href="/api/auth/signin">Sign In</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Product Header */}
        <section className="py-12 px-4 bg-gradient-to-b from-muted/50 to-background border-b">
          <div className="container mx-auto max-w-6xl">
            <Link
              href="/products"
              className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Products
            </Link>
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${product.color} flex items-center justify-center shrink-0`}>
                <product.icon className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{product.category}</Badge>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold">{product.title}</h1>
                <p className="text-lg text-muted-foreground max-w-2xl">
                  {product.description}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Interface */}
        <section className="py-12 px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Input Section */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" />
                      Configuration
                    </CardTitle>
                    <CardDescription>
                      Configure your provider and input data
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Provider Selection */}
                    <div className="space-y-2">
                      <Label htmlFor="provider">AI Provider</Label>
                      <Select value={provider} onValueChange={setProvider}>
                        <SelectTrigger id="provider">
                          <SelectValue placeholder="Select a provider" />
                        </SelectTrigger>
                        <SelectContent>
                          {product.providers.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Model Selection */}
                    {selectedProvider && (
                      <div className="space-y-2">
                        <Label htmlFor="model">Model</Label>
                        <Select value={model} onValueChange={setModel}>
                          <SelectTrigger id="model">
                            <SelectValue placeholder="Select a model" />
                          </SelectTrigger>
                          <SelectContent>
                            {selectedProvider.models.map((m) => (
                              <SelectItem key={m} value={m}>
                                {m}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {/* API Key Input */}
                    <div className="space-y-2">
                      <Label htmlFor="apiKey">API Key</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="apiKey"
                            type="password"
                            placeholder="Enter your API key..."
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <Button
                          variant="outline"
                          onClick={handleTestConnection}
                          disabled={!apiKey || connectionStatus === 'testing'}
                        >
                          {connectionStatus === 'testing' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : connectionStatus === 'connected' ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : connectionStatus === 'failed' ? (
                            <AlertCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            'Test'
                          )}
                        </Button>
                      </div>
                      {connectionStatus === 'connected' && (
                        <p className="text-sm text-green-600 flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Connection verified successfully
                        </p>
                      )}
                    </div>

                    {/* Input Data */}
                    <div className="space-y-2">
                      <Label htmlFor="input">Input</Label>
                      <Textarea
                        id="input"
                        placeholder={product.defaultInput}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        rows={6}
                        className="resize-none"
                      />
                    </div>

                    {/* Run Button */}
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleRun}
                      disabled={loading || connectionStatus !== 'connected'}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 h-5 w-5" />
                          Run Demo
                        </>
                      )}
                    </Button>

                    {error && (
                      <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        {error}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Output Section */}
              <div className="space-y-6">
                <Card className="min-h-[500px]">
                  <CardHeader>
                    <CardTitle>Output</CardTitle>
                    <CardDescription>
                      Results will appear here
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
                        <Loader2 className="h-12 w-12 animate-spin mb-4 text-primary" />
                        <p>Processing your request...</p>
                      </div>
                    ) : output ? (
                      <div className="h-[400px] overflow-y-auto">
                        {product.outputType === 'text' && (
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            {typeof output === 'string' ? output : JSON.stringify(output, null, 2)}
                          </div>
                        )}
                        {product.outputType === 'image' && (
                          <div className="flex flex-col items-center gap-4">
                            {output.url && (
                              <img
                                src={output.url}
                                alt="Generated image"
                                className="max-w-full rounded-lg border"
                              />
                            )}
                          </div>
                        )}
                        {product.outputType === 'audio' && (
                          <div className="flex flex-col items-center gap-4">
                            {output.url && (
                              <audio controls className="w-full">
                                <source src={output.url} type="audio/mpeg" />
                                Your browser does not support the audio element.
                              </audio>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
                        <Sparkles className="h-12 w-12 mb-4 opacity-50" />
                        <p>Enter your API key and input, then click "Run Demo"</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Features */}
            <div className="mt-12">
              <h2 className="text-2xl font-bold mb-6">Features</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {product.features.map((feature, index) => (
                  <motion.div
                    key={feature}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="border-2 hover:border-primary/50 transition-colors">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-primary shrink-0" />
                          <span className="font-medium">{feature}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-background mt-auto">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-sm font-medium">AI Studio</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} AI Studio. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
