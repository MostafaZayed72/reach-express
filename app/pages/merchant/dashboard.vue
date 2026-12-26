<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'لوحة التاجر والتقارير | Reach Express ريتش إكسبريس',
})

const { user, fetchMe, logout } = useAuth()

const period = ref<'all' | 'day' | 'week' | 'month' | 'custom'>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const report = ref<{
  totalShipments: number
  deliveredCount: number
  returnedCount: number
  activeCount: number
  totalCod: number
  totalShippingFee: number
  packagingCost: number
  merchantNetProfit: number
  merchantBalance: number
  statusBreakdown: { status: string; label: string; count: number }[]
} | null>(null)
const loading = ref(false)

async function loadReport() {
  loading.value = true
  try {
    const params: Record<string, string> = { period: period.value }
    if (period.value === 'custom') {
      params.from = fromDate.value
      params.to = toDate.value
    }
    report.value = await $fetch('/api/reports/summary', { params })
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role !== 'merchant') {
    if (!user.value) return navigateTo('/login')
  }
  await loadReport()
})

watch([period, fromDate, toDate], () => {
  if (user.value) loadReport()
})
</script>

<template>
  <div class="py-10 sm:py-16">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Top Bar -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="text-xs font-bold text-orange-600 dark:text-orange-400">بوابة العميل / التاجر</span>
          <h1 class="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            أهلاً بك، {{ user?.companyName || user?.fullName || 'التاجر' }}
          </h1>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <NuxtLink to="/merchant/shipments" class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow">
            + رفع وإدارة الشحنات
          </NuxtLink>
          <NuxtLink to="/merchant/wallet" class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-200">
            الرصيد ومواد التغليف
          </NuxtLink>
          <button type="button" class="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400" @click="logout">
            خروج
          </button>
        </div>
      </div>

      <!-- Date Filters -->
      <div class="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900/70">
        <span class="text-xs font-bold text-slate-500 dark:text-slate-400">فلترة التقارير:</span>
        <button
          v-for="opt in [
            { id: 'all', label: 'الكل' },
            { id: 'day', label: 'اليوم' },
            { id: 'week', label: 'هذا الأسبوع' },
            { id: 'month', label: 'هذا الشهر' },
            { id: 'custom', label: 'تاريخ مخصص' },
          ]"
          :key="opt.id"
          type="button"
          class="rounded-xl px-4 py-2 text-xs font-bold transition"
          :class="
            period === opt.id
              ? 'bg-navy-950 text-white dark:bg-orange-500'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-navy-950 dark:text-slate-300'
          "
          @click="period = opt.id as any"
        >
          {{ opt.label }}
        </button>

        <div v-if="period === 'custom'" class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-slate-500">من:</span>
          <input v-model="fromDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <span class="text-xs text-slate-500">إلى:</span>
          <input v-model="toDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
      </div>

      <!-- KPI Cards -->
      <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي الشحنات</div>
          <div class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{{ report.totalShipments }}</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">تم التسليم</div>
          <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.deliveredCount }}</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">المرتجعات</div>
          <div class="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">{{ report.returnedCount }}</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">صافي الأرباح (بعد الشحن والتغليف)</div>
          <div class="mt-2 text-2xl font-extrabold text-orange-600 dark:text-orange-400">{{ report.merchantNetProfit }} ج.م</div>
        </div>
        <div class="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
          <div class="text-xs font-semibold text-blue-700 dark:text-blue-300">الرصيد المتاح</div>
          <div class="mt-2 text-2xl font-extrabold text-blue-700 dark:text-blue-300">{{ report.merchantBalance }} ج.م</div>
        </div>
      </div>

      <!-- Status Breakdown -->
      <div v-if="report" class="mt-8 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">تفصيل الشحنات حسب الحالة</h2>
        <div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="item in report.statusBreakdown"
            :key="item.status"
            class="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-navy-950/70"
          >
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200">{{ item.label }}</span>
            <span class="rounded-full bg-navy-950 px-2.5 py-0.5 text-xs font-extrabold text-white dark:bg-orange-500">
              {{ item.count }}
            </span>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>إجمالي التحصيل (COD): <strong class="text-slate-900 dark:text-white">{{ report.totalCod }} ج.م</strong></span>
          <span>إجمالي رسوم الشحن: <strong class="text-slate-900 dark:text-white">{{ report.totalShippingFee }} ج.م</strong></span>
          <span>خصومات مواد التغليف: <strong class="text-rose-600 dark:text-rose-400">{{ report.packagingCost }} ج.م</strong></span>
        </div>
      </div>
    </div>
  </div>
</template>
