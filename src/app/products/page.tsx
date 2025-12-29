'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, MessageSquare, Image as ImageIcon, Mic, Sparkles, Zap } from 'lucide-react'

const products = [
  {
    id: 'text-transform',
    slug: 'text-transform',
    title: 'Text Transform',
    description: 'Transform and enhance text with AI-powered editing, summarization, and style transfer. Perfect for content creators, marketers, and developers.',
    longDescription: 'Leverage the power of GPT-4, Claude, or other advanced language models to transform your text. Whether you need to summarize documents, rewrite content, or generate new ideas, Text Transform has you covered.',
    features: [
      'Text summarization and expansion',
      'Style transfer and tone adjustment',
      'Multi-language support',
      'Bulk processing capability',
      'Real-time preview',
    ],
    icon: MessageSquare,
    category: 'Text',
    color: 'from-purple-500 to-pink-500',
    providers: ['OpenAI', 'Anthropic', 'Azure'],
  },
  {
    id: 'image-generator',
    slug: 'image-generator',
    title: 'Image Generator',
    description: 'Generate stunning images from text descriptions using state-of-the-art AI models. Create art, logos, and visuals in seconds.',
    longDescription: 'Bring your ideas to life with AI-generated images. Simply describe what you want to create, and our AI will generate unique, high-quality images that match your vision.',
    features: [
      'Text-to-image generation',
      'Multiple style presets',
      'HD and 4K output',
      'Batch generation',
      'Custom aspect ratios',
    ],
    icon: ImageIcon,
    category: 'Image',
    color: 'from-blue-500 to-cyan-500',
    providers: ['OpenAI'],
  },
  {
    id: 'text-to-speech',
    slug: 'text-to-speech',
    title: 'Text to Speech',
    description: 'Convert written text into natural-sounding speech in multiple voices and languages. Ideal for audiobooks, videos, and accessibility.',
    longDescription: 'Transform any text into lifelike speech with our advanced TTS engine. Choose from a variety of voices and languages to create professional audio content.',
    features: [
      'Multiple voice options',
      '30+ languages supported',
      'Adjustable speed and pitch',
      'Audio export in MP3/WAV',
      'SSML support',
    ],
    icon: Mic,
    category: 'Audio',
    color: 'from-green-500 to-emerald-500',
    providers: ['OpenAI'],
  },
]

export default function ProductsPage() {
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
              <Link href="/products" className="text-sm font-medium text-primary">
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
        {/* Page Header */}
        <section className="py-16 md:py-24 px-4 bg-gradient-to-b from-muted/50 to-background">
          <div className="container mx-auto max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center space-y-6"
            >
              <div className="flex items-center justify-center gap-2">
                <Zap className="w-8 h-8 text-primary" />
                <Badge variant="secondary" className="text-sm px-4 py-1">
                  All Products
                </Badge>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
                AI-Powered Products
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Explore our suite of productivity tools powered by state-of-the-art AI models.
                Use your own API keys or start with our demo.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-7xl">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {products.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all border-2 hover:border-primary/50 group flex flex-col">
                    <CardHeader>
                      <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${product.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <product.icon className="w-8 h-8 text-white" />
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">{product.category}</Badge>
                      </div>
                      <CardTitle className="text-2xl mb-2">{product.title}</CardTitle>
                      <CardDescription className="text-base leading-relaxed">
                        {product.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Features</h4>
                          <ul className="space-y-1">
                            {product.features.slice(0, 3).map((feature, i) => (
                              <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-primary" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Providers</h4>
                          <div className="flex flex-wrap gap-1">
                            {product.providers.map((provider) => (
                              <Badge key={provider} variant="secondary" className="text-xs">
                                {provider}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button className="w-full" asChild>
                        <Link href={`/products/${product.slug}`}>
                          Try Now
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Info Section */}
        <section className="py-16 px-4 bg-muted/50">
          <div className="container mx-auto max-w-4xl">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="text-2xl">Secure by Default</CardTitle>
                  <CardDescription className="text-base">
                    Your API keys are encrypted with military-grade KMS envelope encryption.
                    We never store plaintext keys, and all API calls go through our secure proxy.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-background rounded-lg">
                      <div className="text-2xl font-bold text-primary mb-1">256-bit</div>
                      <div className="text-sm text-muted-foreground">AES-GCM Encryption</div>
                    </div>
                    <div className="text-center p-4 bg-background rounded-lg">
                      <div className="text-2xl font-bold text-primary mb-1">KMS</div>
                      <div className="text-sm text-muted-foreground">Envelope Encryption</div>
                    </div>
                    <div className="text-center p-4 bg-background rounded-lg">
                      <div className="text-2xl font-bold text-primary mb-1">Zero</div>
                      <div className="text-sm text-muted-foreground">Plaintext Storage</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-sm font-medium">AI Studio</span>
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <Link href="/privacy" className="hover:text-primary transition-colors">
                Privacy
              </Link>
              <Link href="/tos" className="hover:text-primary transition-colors">
                Terms of Service
              </Link>
              <Link href="/contact" className="hover:text-primary transition-colors">
                Contact
              </Link>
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
