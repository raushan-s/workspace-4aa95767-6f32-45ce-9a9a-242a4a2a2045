import { createClient } from '@supabase/supabase-js'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { db } from '@/lib/db'

/**
 * Supabase Auth Integration
 * Secure authentication with Supabase
 */

// Types
export interface AuthUser {
  id: string
  email: string
  name?: string
  supabaseId: string
  isAdmin?: boolean
}

export interface AuthSession {
  user: AuthUser
  accessToken: string
}

/**
 * Get Supabase URL and Anon Key from environment
 */
function getSupabaseConfig() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return { supabaseUrl, supabaseAnonKey }
}

/**
 * Create Supabase client for server-side use
 * Uses service role key for admin operations
 */
export function createSupabaseServerClient() {
  const { supabaseUrl } = getSupabaseConfig()
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseServiceKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable')
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

/**
 * Create Supabase client for middleware
 */
export function createSupabaseMiddlewareClient(request: Request) {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig()

  let supabaseResponse = Response.next({
    request: { headers: new Headers(request.headers) },
  })

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return request.headers.get(name)
      },
      set(name: string, value: string, options: CookieOptions) {
        supabaseResponse.cookies.set({
          name,
          value,
          ...options,
        })
      },
      remove(name: string, options: CookieOptions) {
        supabaseResponse.cookies.delete({
          name,
          ...options,
        })
      },
    },
  })

  return { supabase, supabaseResponse }
}

/**
 * Create Supabase client for server components
 */
export function createSupabaseServerComponentClient() {
  const cookieStore = cookies()
  const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })
}

/**
 * Get current user from session
 * Cached for performance in server components
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  try {
    const supabase = createSupabaseServerComponentClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return null
    }

    // Get user from our database
    const dbUser = await db.user.findUnique({
      where: { supabaseId: user.id },
    })

    if (!dbUser) {
      // Create user in our database if not exists
      const newUser = await db.user.create({
        data: {
          email: user.email!,
          name: user.user_metadata?.name || user.email?.split('@')[0],
          supabaseId: user.id,
        },
      })

      return {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name || undefined,
        supabaseId: newUser.supabaseId,
        isAdmin: newUser.isAdmin,
      }
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || undefined,
      supabaseId: dbUser.supabaseId,
      isAdmin: dbUser.isAdmin,
    }
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
})

/**
 * Check if user is authenticated
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  return user
}

/**
 * Check if user is admin
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth()

  if (!user.isAdmin) {
    throw new Error('Forbidden: Admin access required')
  }

  return user
}

/**
 * Sign in with magic link (email)
 */
export async function signInWithMagicLink(email: string, redirectTo?: string) {
  const supabase = createSupabaseServerComponentClient()

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectTo || `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(`Failed to send magic link: ${error.message}`)
  }

  return { success: true }
}

/**
 * Sign in with OAuth (GitHub, Google, etc.)
 */
export async function signInWithOAuth(provider: 'github' | 'google') {
  const supabase = createSupabaseServerComponentClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(`Failed to sign in with ${provider}: ${error.message}`)
  }

  return { url: data.url }
}

/**
 * Sign out
 */
export async function signOut() {
  const supabase = createSupabaseServerComponentClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(`Failed to sign out: ${error.message}`)
  }

  return { success: true }
}

/**
 * Sync user from Supabase to our database
 * Called on auth callback
 */
export async function syncUserFromSupabase(supabaseId: string, email: string, name?: string) {
  try {
    let user = await db.user.findUnique({
      where: { supabaseId },
    })

    if (!user) {
      user = await db.user.create({
        data: {
          email,
          name,
          supabaseId,
        },
      })
    } else {
      user = await db.user.update({
        where: { supabaseId },
        data: {
          email,
          name,
        },
      })
    }

    return user
  } catch (error) {
    console.error('Error syncing user:', error)
    throw error
  }
}

/**
 * Update user quota
 */
export async function updateUserQuota(userId: string, quotaLimit: number) {
  return db.user.update({
    where: { id: userId },
    data: { quotaLimit },
  })
}

/**
 * Check user permissions
 */
export async function checkPermissions(
  userId: string,
  action: 'read' | 'write' | 'admin'
): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true, isActive: true },
  })

  if (!user || !user.isActive) {
    return false
  }

  if (action === 'admin' && !user.isAdmin) {
    return false
  }

  return true
}

/**
 * Get user session from request
 * For API routes
 */
export async function getSessionFromRequest(request: Request): Promise<AuthUser | null> {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return null
    }

    const token = authHeader.substring(7)

    const supabase = createSupabaseServerClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)

    if (error || !user) {
      return null
    }

    const dbUser = await db.user.findUnique({
      where: { supabaseId: user.id },
    })

    if (!dbUser || !dbUser.isActive) {
      return null
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || undefined,
      supabaseId: dbUser.supabaseId,
      isAdmin: dbUser.isAdmin,
    }
  } catch (error) {
    console.error('Error getting session from request:', error)
    return null
  }
}
