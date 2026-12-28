<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'المحفظة وخصومات مواد التغليف | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()
const deductions = ref<any[]>([])
const report = ref<any | null>(null)
const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const currentPage = ref(1)
const pageSize = ref(10)

async function loadData() {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  const [packRes, repRes] = await Promise.all([
    $fetch<{ deductions: any[] }>('/api/packaging'),
    $fetch('/api/reports/summary', { params }),
  ])
  deductions.value = packRes.deductions || []
  report.value = repRes
}

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  if (user.value.role !== 'merchant') return navigateTo('/admin/shipments')
  await loadData()
})

watch([period, fromDate, toDate], () => {
  if (user.value) loadData()
})

const paginatedDeductions = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return deductions.value.slice(start, start + pageSize.value)
})
</script>

<template>
  <DashboardShell mode="merchant" title="الرصيد المالي وخصومات مواد التغليف" subtitle="كشف حساب مربوط مباشرة بالشحنات المسلمة ومواد التغليف">
    <DateRangeFilter
      v-model:period="period"
      v-model:from-date="fromDate"
      v-model:to-date="toDate"
    />

    <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div class="rounded-3xl border border-blue-500/30 bg-gradient-to-l from-navy-900 to-navy-950 p-5 text-white">
        <div class="text-xs font-bold text-slate-300">الرصيد الكلي المتاح</div>
        <div class="mt-2 text-3xl font-extrabold text-orange-400">{{ report.merchantBalance }} ج.م</div>
      </div>
      <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">صافي الشحنات المسلمة فقط</div>
        <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.pendingFromShipments }} ج.م</div>
      </div>
      <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">مبالغ تمت تسويتها</div>
        <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">{{ report.settledFromShipments }} ج.م</div>
      </div>
      <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">مصاريف المرتجعات (50%)</div>
        <div class="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">-{{ report.totalReturnFees || 0 }} ج.م</div>
      </div>
      <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">إجمالي خصومات مواد التغليف</div>
        <div class="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">-{{ report.packagingCost }} ج.م</div>
      </div>
    </div>

    <div class="mt-8 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
      <div class="border-b border-slate-100 p-5 dark:border-slate-800">
        <h2 class="text-base font-extrabold text-slate-900 dark:text-white">سجل خصومات مواد التغليف</h2>
      </div>
      <table class="w-full min-w-[680px] text-right text-sm">
        <thead class="bg-slate-50 text-sm font-extrabold text-slate-800 dark:bg-navy-950 dark:text-slate-100">
          <tr>
            <th class="px-5 py-3.5">مادة التغليف</th>
            <th class="px-5 py-3.5">الكمية</th>
            <th class="px-5 py-3.5">سعر الوحدة</th>
            <th class="px-5 py-3.5">الإجمالي المخصوم</th>
            <th class="px-5 py-3.5">ملاحظة والتاريخ</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="d in paginatedDeductions" :key="d.id">
            <td class="px-5 py-3.5 font-bold text-slate-900 dark:text-white">{{ d.materialName }}</td>
            <td class="px-5 py-3.5 font-bold">{{ d.quantity }}</td>
            <td class="px-5 py-3.5 font-bold">{{ d.unitPrice }} ج.م</td>
            <td class="px-5 py-3.5 font-extrabold text-rose-600 dark:text-rose-400">-{{ d.totalCost }} ج.م</td>
            <td class="px-5 py-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <div>{{ d.note }}</div>
              <div dir="ltr" class="mt-0.5 text-right font-mono">{{ d.createdAt }}</div>
            </td>
          </tr>
          <tr v-if="!deductions.length">
            <td colspan="5" class="px-5 py-8 text-center text-sm font-bold text-slate-400">لا توجد خصومات تغليف مسجلة حتى الآن.</td>
          </tr>
        </tbody>
      </table>
      <PaginationBar
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total-items="deductions.length"
      />
    </div>
  </DashboardShell>
</template>
