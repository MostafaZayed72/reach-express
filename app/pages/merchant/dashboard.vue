<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'
import { useRealtimeShipments } from '~/composables/useRealtimeShipments'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'لوحة التاجر والتقارير | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()

const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const report = ref<any | null>(null)

async function loadReport(silent = false) {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  report.value = await $fetch('/api/reports/summary', {
    params,
    headers: silent ? { 'x-silent-loader': '1' } : undefined,
  })
}

useRealtimeShipments(() => {
  if (user.value) loadReport(true)
})

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  if (user.value.role !== 'merchant') return navigateTo('/admin/shipments')
  await loadReport()
})

watch([period, fromDate, toDate], () => {
  if (user.value) loadReport()
})
</script>

<template>
  <DashboardShell mode="merchant" title="لوحة التاجر والتقارير المتقدمة" :subtitle="user?.companyName || user?.fullName || 'التاجر'">
    <template #actions>
      <NuxtLink to="/merchant/shipments" class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow">
        + رفع وإدارة الشحنات
      </NuxtLink>
    </template>

    <DateRangeFilter
      v-model:period="period"
      v-model:from-date="fromDate"
      v-model:to-date="toDate"
    />

    <!-- KPI Cards -->
    <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">إجمالي الشحنات</div>
        <div class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{{ report.totalShipments }}</div>
        <div class="mt-1 text-xs font-bold text-blue-600 dark:text-blue-400">نشط: {{ report.activeCount }}</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">تم التسليم</div>
        <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.deliveredCount }}</div>
        <div class="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">نسبة النجاح: {{ report.deliveryRate }}%</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">المرتجعات</div>
        <div class="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">{{ report.returnedCount }}</div>
        <div class="mt-1 text-xs font-bold text-rose-700 dark:text-rose-300">نسبة المرتجع: {{ report.returnRate }}%</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">صافي أرباح الشحنات</div>
        <div class="mt-2 text-2xl font-extrabold text-orange-600 dark:text-orange-400">{{ report.merchantNetProfit }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">بعد خصم الشحن والتغليف</div>
      </div>
      <div class="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
        <div class="text-xs font-bold text-blue-800 dark:text-blue-200">الرصيد الكلي المتاح</div>
        <div class="mt-2 text-2xl font-extrabold text-blue-700 dark:text-blue-300">{{ report.merchantBalance }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-blue-600 dark:text-blue-400">الشحنات + المحفظة - التغليف</div>
      </div>
    </div>

    <!-- Shipment-Linked Financial Summary + Status Breakdown -->
    <div v-if="report" class="mt-6 grid gap-6 lg:grid-cols-12">
      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">تفصيل الشحنات حسب الحالة</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div
            v-for="item in report.statusBreakdown"
            :key="item.status"
            class="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-navy-950/70"
          >
            <span class="text-sm font-bold text-slate-800 dark:text-slate-200">{{ item.label }}</span>
            <span class="rounded-full bg-navy-950 px-3 py-0.5 text-xs font-extrabold text-white dark:bg-orange-500">
              {{ item.count }}
            </span>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">تفاصيل المحفظة من الشحنات</h2>
        <div class="mt-4 space-y-3 text-sm font-semibold">
          <div class="flex justify-between">
            <span class="text-slate-600 dark:text-slate-300">إجمالي تحصيل الشحنات المسلمة:</span>
            <span class="font-extrabold text-slate-900 dark:text-white">{{ report.totalCod }} ج.م</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-600 dark:text-slate-300">رسوم شحن الطلبات المسلمة:</span>
            <span class="font-extrabold text-rose-600 dark:text-rose-400">-{{ report.deliveredShippingFee }} ج.م</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-600 dark:text-slate-300">مبالغ تمت تسويتها وتحويلها:</span>
            <span class="font-extrabold text-emerald-600 dark:text-emerald-400">-{{ report.settledFromShipments }} ج.م</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-600 dark:text-slate-300">خصومات مواد التغليف:</span>
            <span class="font-extrabold text-rose-600 dark:text-rose-400">-{{ report.packagingCost }} ج.م</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-600 dark:text-slate-300">مصاريف المرتجعات (50% عند عدم دفع العميل):</span>
            <span class="font-extrabold text-rose-600 dark:text-rose-400">-{{ report.totalReturnFees || 0 }} ج.م</span>
          </div>
          <div class="flex justify-between border-t border-slate-200 pt-3 text-base dark:border-slate-800">
            <span class="font-extrabold text-slate-900 dark:text-white">الرصيد الصافي المستحق:</span>
            <span class="font-extrabold text-blue-600 dark:text-blue-400">{{ report.merchantBalance }} ج.م</span>
          </div>
          <div class="flex justify-between rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <span>تحصيل متوقع لشحنات قيد التوصيل:</span>
            <span>{{ report.expectedCodActive }} ج.م</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Top Governorates -->
    <div v-if="report?.topGovernorates?.length" class="mt-6 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70">
      <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">توزيع الشحنات حسب المحافظات</h2>
      <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="gov in report.topGovernorates"
          :key="gov.govId"
          class="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-navy-950/70"
        >
          <div>
            <div class="text-sm font-extrabold text-slate-900 dark:text-white">{{ gov.name }}</div>
            <div class="text-xs font-bold text-emerald-600 dark:text-emerald-400">إجمالي COD: {{ gov.cod }} ج.م</div>
          </div>
          <span class="rounded-xl bg-blue-500/15 px-3 py-1 text-xs font-extrabold text-blue-700 dark:text-blue-300">
            {{ gov.count }} شحنة
          </span>
        </div>
      </div>
    </div>
  </DashboardShell>
</template>
