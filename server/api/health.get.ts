import { isSupabaseConfigured } from '../utils/supabase'

export default defineEventHandler(() => {
  return {
    ok: true,
    dbMode: isSupabaseConfigured() ? 'supabase' : 'memory',
    timestamp: new Date().toISOString(),
  }
})
