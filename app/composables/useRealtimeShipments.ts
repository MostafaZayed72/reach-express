import { createClient } from '@supabase/supabase-js'

export function useRealtimeShipments(onSync: () => void | Promise<void>) {
  const config = useRuntimeConfig()
  const isLive = ref(false)
  let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null
  let timer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    const url = String(config.public.supabaseUrl || '').replace(/\/rest\/v1\/?$/, '')
    const key = String(config.public.supabaseAnonKey || '')

    if (url && key && !url.includes('your-project-id')) {
      try {
        const client = createClient(url, key)
        channel = client
          .channel('shipments-live-sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'shipments' },
            () => {
              onSync()
            }
          )
          .subscribe((status) => {
            isLive.value = status === 'SUBSCRIBED'
          })
      } catch {
        // Fallback to polling below
      }
    }

    // Silent background sync every 8 seconds across all devices
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        onSync()
      }
    }, 8000)
  })

  onUnmounted(() => {
    if (channel) channel.unsubscribe()
    if (timer) clearInterval(timer)
  })

  return { isLive }
}
