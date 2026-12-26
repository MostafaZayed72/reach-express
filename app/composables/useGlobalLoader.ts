export function useGlobalLoader() {
  const activeCount = useState<number>('re_global_loader_count', () => 0)
  const isLoading = computed(() => activeCount.value > 0)

  function start() {
    activeCount.value += 1
  }

  function stop() {
    activeCount.value = Math.max(0, activeCount.value - 1)
  }

  async function track<T>(promise: Promise<T>, minMs = 220): Promise<T> {
    start()
    const startedAt = Date.now()
    try {
      return await promise
    } finally {
      const elapsed = Date.now() - startedAt
      if (elapsed < minMs) {
        await new Promise((r) => setTimeout(r, minMs - elapsed))
      }
      stop()
    }
  }

  return {
    activeCount,
    isLoading,
    start,
    stop,
    track,
  }
}
