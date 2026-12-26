export function useGlobalLoader() {
  const activeCount = useState<number>('re_global_loader_count', () => 0)
  const isLoading = computed(() => activeCount.value > 0)

  function start() {
    activeCount.value += 1
  }

  function stop() {
    activeCount.value = Math.max(0, activeCount.value - 1)
  }

  return {
    activeCount,
    isLoading,
    start,
    stop,
  }
}
