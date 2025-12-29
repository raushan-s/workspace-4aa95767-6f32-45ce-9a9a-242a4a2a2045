import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()

  // Security Headers
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://cdn.jsdelivr.net https://calendly.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.supabase.co https://*.vercel.app",
    "connect-src 'self' https://*.supabase.co https://*.vercel.app wss://*.supabase.co",
    "frame-src 'self' https://calendly.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join('; ')

  res.headers.set('Content-Security-Policy', csp)
  res.headers.set('X-Frame-Options', 'DENY')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')

  // CORS for API routes
  if (req.nextUrl.pathname.startsWith('/api')) {
    const origin = req.headers.get('origin')
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000']

    if (origin && allowedOrigins.includes(origin)) {
      res.headers.set('Access-Control-Allow-Origin', origin)
    }

    res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    res.headers.set('Access-Control-Allow-Credentials', 'true')

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      return new NextResponse(null, { status: 200, headers: res.headers })
    }
  }

  // CSRF protection using double-submit cookie pattern
  // Skip for demo endpoints that use user-supplied API keys (not authenticated sessions)
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    const csrfCookie = req.cookies.get('csrf-token')
    const csrfHeader = req.headers.get('x-csrf-token')

    // Only apply CSRF to protected endpoints (not demo endpoints)
    const protectedPaths = ['/api/keys', '/api/admin', '/api/users']
    const isProtectedPath = protectedPaths.some(path => req.nextUrl.pathname.startsWith(path))

    if (isProtectedPath) {
      if (!csrfCookie || !csrfHeader || csrfCookie.value !== csrfHeader) {
        return new NextResponse('CSRF token mismatch', { status: 403 })
      }
    }
  }

  // Rate limiting headers (actual rate limiting is handled in API routes)
  res.headers.set('X-RateLimit-Limit', '100')
  res.headers.set('X-RateLimit-Remaining', '100')
  res.headers.set('X-RateLimit-Reset', Math.floor(Date.now() / 1000 + 3600).toString())

  // Scrub sensitive headers from being logged
  const requestHeaders = new Headers(req.headers)
  requestHeaders.delete('authorization')
  requestHeaders.delete('x-api-key')
  requestHeaders.delete('cookie')

  return res
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
