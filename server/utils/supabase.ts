import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null

export function isSupabaseConfigured(): boolean {
  const config = useRuntimeConfig()
  return Boolean(
    config.supabaseUrl &&
      config.supabaseServiceKey &&
      !config.supabaseUrl.includes('your-project-id')
  )
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (cachedClient) return cachedClient

  const config = useRuntimeConfig()
  const baseUrl = config.supabaseUrl.replace(/\/rest\/v1\/?$/, '')
  cachedClient = createClient(baseUrl, config.supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
  return cachedClient
}
