<template>
  <div class="min-h-screen flex flex-col">
    <NuxtRouteAnnouncer />
    <GlobalLoader />
    <ScrollProgressBar />
    <SiteHeader />

    <main class="flex-1">
      <NuxtPage />
    </main>

    <SiteFooter />
    <FloatingContact />
    <ScrollToTop />
  </div>
</template>
