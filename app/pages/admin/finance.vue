<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'الحسابات والتقارير الشاملة | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const merchantId = ref('')
const merchants = ref<any[]>([])
const report = ref<any | null>(null)

async function loadReport() {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  if (merchantId.value) params.merchantId = merchantId.value
  report.value = await $fetch('/api/reports/summary', { params })
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  const uRes = await $fetch<{ users: any[] }>('/api/admin/users')
  merchants.value = (uRes.users || []).filter((u) => u.role === 'merchant')
  await loadReport()
})

watch([period, fromDate, toDate, merchantId], loadReport)
</script>

<template>
  <DashboardShell mode="admin" title="الحسابات والتقارير المتقدمة" subtitle="تقارير الأرباح، نسب التسليم والمرتجعات، الوكيل الخارجي، ومواد التغليف">
    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-3">
        <select v-model="merchantId" class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-900 dark:text-white">
          <option value="">جميع التجار</option>
          <option v-for="m in merchants" :key="m.id" :value="m.id">{{ m.companyName || m.fullName }}</option>
        </select>
      </div>

      <DateRangeFilter
        v-model:period="period"
        v-model:from-date="fromDate"
        v-model:to-date="toDate"
      />
    </div>

    <!-- KPIs -->
    <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">إجمالي إيرادات الشحن</div>
        <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">{{ report.totalShippingFee }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-slate-500">نسبة التسليم: {{ report.deliveryRate }}%</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">مستحقات الوكيل الخارجي</div>
        <div class="mt-2 text-3xl font-extrabold text-purple-600 dark:text-purple-400">{{ report.totalAgentCost }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">نسبة المرتجع: {{ report.returnRate }}%</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">مبيعات مواد التغليف</div>
        <div class="mt-2 text-3xl font-extrabold text-orange-600 dark:text-orange-400">{{ report.packagingCost }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-slate-500">COD محصل: {{ report.totalCod }} ج.م</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-600 dark:text-slate-300">صافي ربح ريتش إكسبريس</div>
        <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.companyNetProfit }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">رصيد تجار قيد التسوية: {{ report.pendingFromShipments }} ج.م</div>
      </div>
    </div>

    <!-- Status Breakdown + Top Governorates -->
    <div v-if="report" class="mt-6 grid gap-6 lg:grid-cols-12">
      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">ملخص حالات الشحنات ({{ report.totalShipments }} شحنة)</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div v-for="st in report.statusBreakdown" :key="st.status" class="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-navy-950">
            <span class="text-sm font-bold text-slate-800 dark:text-slate-200">{{ st.label }}</span>
            <span class="rounded-full bg-orange-500 px-3 py-0.5 text-xs font-extrabold text-white">{{ st.count }}</span>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">أعلى المحافظات نشاطاً</h2>
        <div class="mt-4 space-y-2.5">
          <div
            v-for="gov in report.topGovernorates"
            :key="gov.govId"
            class="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-navy-950"
          >
            <div>
              <div class="text-sm font-extrabold text-slate-900 dark:text-white">{{ gov.name }}</div>
              <div class="text-xs font-bold text-emerald-600 dark:text-emerald-400">تحصيل: {{ gov.cod }} ج.م</div>
            </div>
            <span class="rounded-xl bg-blue-500/15 px-3 py-1 text-xs font-extrabold text-blue-700 dark:text-blue-300">
              {{ gov.count }} شحنة
            </span>
          </div>
        </div>
      </div>
    </div>
  </DashboardShell>
</template>
