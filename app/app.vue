<script setup lang="ts">
const route = useRoute()

const isDashboardRoute = computed(
  () => route.path.startsWith('/admin') || route.path.startsWith('/merchant')
)
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NuxtRouteAnnouncer />
    <GlobalLoader />
    <ScrollProgressBar />
    <SiteHeader v-if="!isDashboardRoute" />

    <main class="flex-1">
      <NuxtPage />
    </main>

    <SiteFooter v-if="!isDashboardRoute" />
    <FloatingContact />
    <ScrollToTop />
  </div>
</template>
