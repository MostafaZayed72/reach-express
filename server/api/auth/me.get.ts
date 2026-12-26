import { getSessionUser } from '../../utils/auth'
import { isSupabaseConfigured } from '../../utils/supabase'

export default defineEventHandler((event) => {
  const user = getSessionUser(event)
  return {
    user,
    dbMode: isSupabaseConfigured() ? 'supabase' : 'memory',
  }
})
