<script setup lang="ts">
import { businessInfo } from '~/data/business'
import { useAuth } from '~/composables/useAuth'

const mobileMenuOpen = ref(false)
const route = useRoute()
const { user, fetchMe } = useAuth()

onMounted(() => {
  fetchMe()
})

const navLinks = computed(() => {
  const base = [
    { label: 'الرئيسية', to: '/' },
    { label: 'تتبع الشحنة', to: '/track' },
    { label: 'الأسعار', to: '/#calculator' },
    { label: 'المقالات', to: '/articles' },
  ]
  if (user.value?.role === 'merchant') {
    base.splice(2, 0, { label: 'بوابة التاجر', to: '/merchant/dashboard' })
  } else if (user.value?.role === 'super_admin' || user.value?.role === 'staff') {
    base.splice(
      2,
      0,
      { label: 'لوحة الأدمن', to: '/admin/shipments' },
      { label: 'ماسح QR', to: '/admin/scanner' }
    )
  }
  return base
})

function closeMenu() {
  mobileMenuOpen.value = false
}
</script>

<template>
  <header
    class="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-navy-950/90"
  >
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
      <!-- Brand -->
      <NuxtLink
        to="/"
        aria-label="ريتش إكسبريس للشحن السريع Reach Express"
        class="flex items-center gap-3 focus:outline-none"
      >
        <BrandLogo size="sm" />
        <div class="hidden sm:block text-right">
          <div class="text-sm font-extrabold tracking-tight text-navy-950 dark:text-white">
            ريتش إكسبريس
          </div>
          <div class="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
            أسرع • أكثر أماناً • أقرب إليك
          </div>
        </div>
      </NuxtLink>

      <!-- Desktop Nav -->
      <nav class="hidden items-center gap-6 lg:flex" aria-label="التنقل الرئيسي">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="text-sm font-semibold transition-colors"
          :class="
            route.path === link.to
              ? 'text-orange-600 dark:text-orange-400'
              : 'text-slate-600 hover:text-orange-600 dark:text-slate-300 dark:hover:text-orange-400'
          "
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-2.5">
        <NuxtLink
          :to="user ? (user.role === 'merchant' ? '/merchant/dashboard' : '/admin/shipments') : '/login'"
          class="hidden items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-500/20 md:inline-flex dark:text-blue-300"
        >
          <span class="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
          <span>{{ user ? user.fullName.split(' ')[0] : 'تسجيل الدخول' }}</span>
        </NuxtLink>

        <a
          :href="businessInfo.phones[0].tel"
          class="hidden items-center gap-2 rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-4 py-2 text-sm font-bold text-white shadow-sm shadow-orange-500/25 transition hover:brightness-110 sm:inline-flex"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
            />
          </svg>
          <span dir="ltr">{{ businessInfo.hotline }}</span>
        </a>

        <ThemeToggle />

        <!-- Mobile menu button -->
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:bg-navy-900 dark:text-slate-200 dark:hover:bg-slate-800"
          :aria-expanded="mobileMenuOpen"
          aria-label="فتح القائمة"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <svg
            v-if="!mobileMenuOpen"
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="4" x2="20" y1="12" y2="12" />
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="4" x2="20" y1="18" y2="18" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobile Nav Drawer -->
    <div
      v-if="mobileMenuOpen"
      class="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-navy-950"
    >
      <nav class="flex flex-col gap-2" aria-label="قائمة الجوال">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-orange-600 dark:text-slate-200 dark:hover:bg-navy-900 dark:hover:text-orange-400"
          @click="closeMenu"
        >
          {{ link.label }}
        </NuxtLink>
        <a
          :href="businessInfo.phones[0].tel"
          class="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white"
          @click="closeMenu"
        >
          <span>الخط الساخن:</span>
          <span dir="ltr">{{ businessInfo.hotline }}</span>
        </a>
      </nav>
    </div>
  </header>
</template>
