<script setup lang="ts">
const progress = ref(0)

function updateProgress() {
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  progress.value = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
}

onMounted(() => {
  window.addEventListener('scroll', updateProgress, { passive: true })
  updateProgress()
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateProgress)
})
</script>

<template>
  <div class="fixed top-0 right-0 left-0 z-[60] h-1 bg-transparent">
    <div
      class="h-full bg-gradient-to-l from-orange-500 via-amber-400 to-blue-500 transition-[width] duration-150"
      :style="{ width: `${progress}%` }"
    />
  </div>
</template>
