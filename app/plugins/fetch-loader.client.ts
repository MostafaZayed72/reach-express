import { useGlobalLoader } from '~/composables/useGlobalLoader'

export default defineNuxtPlugin((nuxtApp) => {
  const loader = useGlobalLoader()

  nuxtApp.hook('page:start', () => {
    loader.start()
  })

  nuxtApp.hook('page:finish', () => {
    loader.stop()
  })

  // Wrap global $fetch so every background API request triggers the circular logo loader
  const originalFetch = globalThis.$fetch
  if (originalFetch) {
    const wrapped = (async (request: any, options?: any) => {
      loader.start()
      try {
        return await originalFetch(request, options)
      } finally {
        loader.stop()
      }
    }) as typeof globalThis.$fetch

    Object.assign(wrapped, originalFetch)
    globalThis.$fetch = wrapped
  }
})
