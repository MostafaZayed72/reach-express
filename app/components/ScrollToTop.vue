<script setup lang="ts">
const visible = ref(false)

function onScroll() {
  visible.value = window.scrollY > 400
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <button
    v-show="visible"
    type="button"
    aria-label="العودة للأعلى"
    class="fixed bottom-6 left-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-orange-400/40 bg-navy-900/95 text-orange-400 shadow-lg backdrop-blur-md transition hover:-translate-y-1 hover:bg-orange-500 hover:text-white"
    @click="scrollToTop"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="m18 15-6-6-6 6" />
    </svg>
  </button>
</template>
