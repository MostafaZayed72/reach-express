export interface AuthUser {
  id: string
  email: string
  fullName: string
  phone: string
  role: 'super_admin' | 'staff' | 'merchant'
  companyName?: string
  governorateId?: string
  permissions: string[]
}

export function useAuth() {
  const user = useState<AuthUser | null>('re_auth_user', () => null)
  const dbMode = useState<'supabase' | 'memory'>('re_db_mode', () => 'memory')
  const loading = useState<boolean>('re_auth_loading', () => false)

  async function fetchMe() {
    try {
      const res = await $fetch<{ user: AuthUser | null; dbMode: 'supabase' | 'memory' }>('/api/auth/me')
      user.value = res.user
      dbMode.value = res.dbMode
    } catch {
      user.value = null
    }
  }

  async function login(email: string, password: string) {
    loading.value = true
    try {
      const res = await $fetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      user.value = res.user
      return res.user
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/login')
  }

  return {
    user,
    dbMode,
    loading,
    fetchMe,
    login,
    logout,
  }
}
