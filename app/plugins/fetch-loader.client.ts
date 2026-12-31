import { useGlobalLoader } from '~/composables/useGlobalLoader'

export default defineNuxtPlugin((nuxtApp) => {
  const loader = useGlobalLoader()

  nuxtApp.hook('page:start', () => {
    loader.start()
  })

  nuxtApp.hook('page:finish', () => {
    setTimeout(() => loader.stop(), 180)
  })

  // Intercept all /api/ requests at window.fetch level unless marked silent
  if (import.meta.client && typeof window.fetch === 'function') {
    const nativeFetch = window.fetch.bind(window)
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined))
      const isSilent = headers.get('x-silent-loader') === '1'
      if (url.includes('/api/') && !isSilent) {
        return loader.track(nativeFetch(input, init), 220)
      }
      return nativeFetch(input, init)
    }
  }
})
