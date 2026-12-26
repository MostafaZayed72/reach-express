import { useGlobalLoader } from '~/composables/useGlobalLoader'

export default defineNuxtPlugin((nuxtApp) => {
  const loader = useGlobalLoader()

  nuxtApp.hook('page:start', () => {
    loader.start()
  })

  nuxtApp.hook('page:finish', () => {
    setTimeout(() => loader.stop(), 180)
  })

  // Intercept all /api/ requests at window.fetch level (covers $fetch, useFetch, and native fetch)
  if (import.meta.client && typeof window.fetch === 'function') {
    const nativeFetch = window.fetch.bind(window)
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes('/api/')) {
        return loader.track(nativeFetch(input, init), 220)
      }
      return nativeFetch(input, init)
    }
  }
})
