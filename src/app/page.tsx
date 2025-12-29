'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, Zap, MessageSquare, Image as ImageIcon, Mic, Calendar, BookOpen, Sparkles } from 'lucide-react'

const products = [
  {
    id: 'text-transform',
    slug: 'text-transform',
    title: 'Text Transform',
    description: 'Transform and enhance text with AI-powered editing, summarization, and style transfer.',
    icon: MessageSquare,
    category: 'Text',
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'image-generator',
    slug: 'image-generator',
    title: 'Image Generator',
    description: 'Generate stunning images from text descriptions using state-of-the-art AI models.',
    icon: ImageIcon,
    category: 'Image',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'text-to-speech',
    slug: 'text-to-speech',
    title: 'Text to Speech',
    description: 'Convert written text into natural-sounding speech in multiple voices and languages.',
    icon: Mic,
    category: 'Audio',
    color: 'from-green-500 to-emerald-500',
  },
]

const blogPosts = [
  {
    id: '1',
    slug: 'getting-started-with-ai-apis',
    title: 'Getting Started with AI APIs: A Developer\'s Guide',
    excerpt: 'Learn how to integrate powerful AI capabilities into your applications using popular APIs.',
    date: '2024-01-15',
    readTime: 5,
    category: 'Tutorial',
  },
  {
    id: '2',
    slug: 'building-secure-api-proxies',
    title: 'Building Secure API Proxies for AI Services',
    excerpt: 'Best practices for creating secure, rate-limited proxies that protect your API keys.',
    date: '2024-01-10',
    readTime: 8,
    category: 'Security',
  },
  {
    id: '3',
    slug: 'optimizing-ai-workflows',
    title: 'Optimizing AI Workflows for Production',
    excerpt: 'Strategies for scaling AI applications while managing costs and performance.',
    date: '2024-01-05',
    readTime: 6,
    category: 'Performance',
  },
]

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast',
    description: 'Powered by edge computing for instant AI responses',
  },
  {
    icon: Sparkles,
    title: 'Multiple Models',
    description: 'Choose from OpenAI, Anthropic, and Azure AI providers',
  },
  {
    icon: MessageSquare,
    title: 'Secure by Default',
    description: 'Your API keys are encrypted with military-grade KMS encryption',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/30">
      {/* Navigation */}
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl">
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
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/api/auth/signin">Sign In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/api/auth/signin">Get Started</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-20 md:py-32 px-4">
          <div className="container mx-auto max-w-5xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center space-y-6"
            >
              <Badge variant="secondary" className="text-sm px-4 py-1">
                🚀 Now in Beta
              </Badge>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight">
                Build with AI.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">
                  Ship faster.
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
                Explore powerful AI productivity tools, integrate with your favorite providers,
                and secure your API keys with enterprise-grade encryption.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
                <Button size="lg" className="text-base px-8" asChild>
                  <Link href="/products">
                    Explore Products
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="text-base px-8" asChild>
                  <Link href="/consulting">
                    <Calendar className="mr-2 h-5 w-5" />
                    Book a Consultation
                  </Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 px-4 bg-muted/50">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="grid md:grid-cols-3 gap-8"
            >
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="border-2 hover:border-primary/50 transition-colors">
                    <CardHeader>
                      <feature.icon className="w-12 h-12 text-primary mb-2" />
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                      <CardDescription className="text-base">
                        {feature.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="py-20 px-4">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Featured Products</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Try our suite of AI-powered productivity tools. Use your own API keys or start with our demo.
              </p>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-6">
              {products.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-all border-2 hover:border-primary/50 group cursor-pointer">
                    <CardHeader>
                      <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${product.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <product.icon className="w-8 h-8 text-white" />
                      </div>
                      <CardTitle className="text-2xl">{product.title}</CardTitle>
                      <CardDescription className="text-base">
                        {product.description}
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className="flex items-center justify-between">
                      <Badge variant="secondary">{product.category}</Badge>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/products/${product.slug}`}>
                          Try Now <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </div>
            <div className="text-center mt-12">
              <Button variant="outline" size="lg" asChild>
                <Link href="/products">
                  View All Products
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Blog Teasers */}
        <section className="py-20 px-4 bg-muted/50">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Latest from the Blog</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Learn about AI development, best practices, and new features.
              </p>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-6">
              {blogPosts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-all border-2 hover:border-primary/50 group cursor-pointer">
                    <CardHeader>
                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="outline">{post.category}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {post.readTime} min read
                        </span>
                      </div>
                      <CardTitle className="text-xl line-clamp-2 group-hover:text-primary transition-colors">
                        {post.title}
                      </CardTitle>
                      <CardDescription className="text-base line-clamp-3">
                        {post.excerpt}
                      </CardDescription>
                    </CardHeader>
                    <CardFooter>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/blog/${post.slug}`}>
                          <BookOpen className="mr-2 h-4 w-4" />
                          Read More
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </div>
            <div className="text-center mt-12">
              <Button variant="outline" size="lg" asChild>
                <Link href="/blog">
                  View All Posts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4">
          <div className="container mx-auto max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <Card className="border-2 bg-gradient-to-br from-primary/10 to-primary/5">
                <CardHeader className="text-center pb-8">
                  <h2 className="text-3xl md:text-4xl font-bold mb-4">
                    Need Custom AI Solutions?
                  </h2>
                  <p className="text-xl text-muted-foreground">
                    Get expert guidance on integrating AI into your products. From strategy to implementation,
                    we help you ship faster and smarter.
                  </p>
                </CardHeader>
                <CardFooter className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button size="lg" className="text-base px-8" asChild>
                    <Link href="/consulting">
                      <Calendar className="mr-2 h-5 w-5" />
                      Book a Consultation
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" className="text-base px-8" asChild>
                    <Link href="/contact">
                      Contact Us
                    </Link>
                  </Button>
                </CardFooter>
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
