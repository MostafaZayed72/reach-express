<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

const props = defineProps<{
  mode: 'admin' | 'merchant'
  title: string
  subtitle?: string
}>()

const route = useRoute()
const { user, dbMode, logout } = useAuth()

const collapsed = useState<boolean>('re_sidebar_collapsed', () => false)
const mobileOpen = ref(false)
const issueCount = useState<number>('re_issue_count', () => 0)

const activeBranchLabel = computed(() => {
  if (props.mode !== 'admin') return ''
  return user.value?.governorateId === 'nasr_city' ? 'فرع القاهرة (مدينة نصر)' : 'فرع الإسكندرية'
})

async function refreshIssueCount() {
  if (props.mode !== 'admin' || !user.value || user.value.role === 'merchant') return
  try {
    const res = await $fetch<{ statusBreakdown?: Array<{ status: string; count: number }> }>('/api/reports/summary', {
      params: { period: 'all' },
      headers: { 'x-silent-loader': '1' },
    })
    const ab = (res.statusBreakdown || []).find((s) => s.status === 'abnormal')
    issueCount.value = Number(ab?.count || 0)
  } catch {
    // ignore silent count failure
  }
}

onMounted(() => {
  refreshIssueCount()
})

watch(
  () => user.value?.id,
  () => {
    refreshIssueCount()
  }
)

const adminLinks = computed(() => {
  const base: Array<{ label: string; to: string; icon: string; badge?: number }> = [
    { label: 'الشحنات والمندوبين', to: '/admin/shipments', icon: 'truck' },
    { label: 'مشاكل المتابعة', to: '/admin/shipments?status=abnormal', icon: 'alert', badge: issueCount.value },
    { label: 'تتبع شحنة', to: '/admin/track', icon: 'link' },
    { label: 'ماسح QR الليزر', to: '/admin/scanner', icon: 'qr' },
    { label: 'مواد التغليف', to: '/admin/packaging', icon: 'box' },
    { label: 'الحسابات والتقارير', to: '/admin/finance', icon: 'chart' },
    { label: 'التقويم', to: '/calendar', icon: 'calendar' },
  ]
  if (user.value?.role === 'super_admin') {
    base.splice(5, 0, { label: 'التجار والصلاحيات', to: '/admin/users', icon: 'users' })
  }
  return base
})

const merchantLinks: Array<{ label: string; to: string; icon: string; badge?: number }> = [
  { label: 'لوحة التاجر والتقارير', to: '/merchant/dashboard', icon: 'chart' },
  { label: 'الشحنات وبوالص QR', to: '/merchant/shipments', icon: 'truck' },
  { label: 'الرصيد ومواد التغليف', to: '/merchant/wallet', icon: 'box' },
  { label: 'تتبع شحنة', to: '/merchant/track', icon: 'link' },
]

const navItems = computed(() => (props.mode === 'admin' ? adminLinks.value : merchantLinks))

function isItemActive(to: string) {
  if (to === '/admin/shipments?status=abnormal') {
    return route.path === '/admin/shipments' && route.query.status === 'abnormal'
  }
  if (to === '/admin/shipments') {
    return route.path === '/admin/shipments' && route.query.status !== 'abnormal'
  }
  return route.path === to
}
</script>

<template>
  <div class="min-h-screen bg-slate-100/70 dark:bg-navy-950">
    <!-- Mobile Backdrop -->
    <div
      v-if="mobileOpen"
      class="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
      @click="mobileOpen = false"
    />

    <div class="mx-auto flex max-w-[1600px]">
      <!-- Collapsible Sidebar (RTL Right Side, Full Height) -->
      <aside
        class="fixed top-0 right-0 bottom-0 z-50 flex flex-col border-l border-slate-200 bg-white shadow-xl transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:shadow-none dark:border-slate-800 dark:bg-navy-900"
        :class="[
          mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-20' : 'w-72',
        ]"
      >
        <!-- Sidebar Header / Brand + Toggle -->
        <div class="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
          <div v-if="!collapsed" class="flex min-w-0 items-center gap-2.5">
            <BrandLogo size="sm" />
            <div class="min-w-0">
              <div class="truncate text-sm font-extrabold text-navy-950 dark:text-white">
                {{ mode === 'admin' ? 'إدارة ريتش إكسبريس' : 'بوابة التاجر' }}
              </div>
              <div class="mt-0.5 truncate text-xs font-bold text-orange-600 dark:text-orange-400">
                {{ user?.fullName || 'لوحة التحكم' }}
              </div>
              <div v-if="activeBranchLabel" class="mt-1 inline-block rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-extrabold text-blue-700 dark:text-blue-300">
                {{ activeBranchLabel }}
              </div>
            </div>
          </div>

          <!-- Desktop Collapse Button -->
          <button
            type="button"
            class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-orange-500 hover:text-orange-600 lg:inline-flex dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
            :title="collapsed ? 'فتح القائمة الجانبية' : 'تصغير القائمة الجانبية'"
            @click="collapsed = !collapsed"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path v-if="collapsed" d="m15 18-6-6 6-6" />
              <path v-else d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <!-- Mobile Close Button -->
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-sm font-bold text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            @click="mobileOpen = false"
          >
            ✕
          </button>
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 space-y-1.5 overflow-y-auto p-3">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition"
            :class="
              isItemActive(item.to)
                ? 'bg-gradient-to-l from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-700 hover:bg-slate-100 hover:text-navy-950 dark:text-slate-200 dark:hover:bg-navy-950 dark:hover:text-white'
            "
            :title="collapsed ? item.label : undefined"
            @click="mobileOpen = false"
          >
            <!-- Icons -->
            <span class="relative flex h-6 w-6 shrink-0 items-center justify-center">
              <svg v-if="item.icon === 'truck'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>
              <svg v-else-if="item.icon === 'alert'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>
              <svg v-else-if="item.icon === 'qr'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg>
              <svg v-else-if="item.icon === 'box'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
              <svg v-else-if="item.icon === 'users'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <svg v-else-if="item.icon === 'chart'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
              <svg v-else-if="item.icon === 'link'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>
              <span
                v-if="collapsed && item.badge && item.badge > 0"
                class="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-navy-900"
              />
            </span>
            <span v-if="!collapsed" class="flex flex-1 items-center justify-between gap-2 truncate">
              <span class="truncate">{{ item.label }}</span>
              <span
                v-if="item.badge && item.badge > 0"
                class="inline-flex min-w-[26px] items-center justify-center rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-extrabold text-white shadow-sm"
              >
                {{ item.badge }}
              </span>
            </span>
          </NuxtLink>
        </nav>

        <!-- Sidebar Footer -->
        <div class="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-500/25 dark:text-rose-300"
            @click="logout"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
            <span v-if="!collapsed">تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <!-- Main Workspace Area -->
      <div class="min-w-0 flex-1 p-3 sm:p-5 lg:p-8">
        <!-- Top Page Header Bar (Responsive Mobile & Desktop) -->
        <div class="mb-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:mb-6 sm:p-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-start justify-between gap-3 lg:items-center">
            <div class="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-extrabold text-slate-800 lg:hidden dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                @click="mobileOpen = true"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
                <span>القائمة</span>
              </button>
              <div class="min-w-0">
                <h1 class="truncate text-base font-extrabold text-slate-900 sm:text-xl lg:text-2xl dark:text-white">
                  {{ title }}
                </h1>
                <p v-if="subtitle" class="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-500 sm:text-sm dark:text-slate-300">
                  {{ subtitle }}
                </p>
              </div>
            </div>

            <!-- Mobile-only quick theme toggle -->
            <div class="flex shrink-0 items-center gap-1.5 lg:hidden">
              <ThemeToggle />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            <slot name="actions" />
            <NuxtLink
              to="/"
              class="hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-500 sm:inline-flex dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
            >
              الموقع الرئيسي
            </NuxtLink>
            <div class="hidden lg:block">
              <ThemeToggle />
            </div>
          </div>
        </div>

        <slot />
      </div>
    </div>
  </div>
</template>
