<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'الحسابات والتقارير الشاملة | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const period = ref<'all' | 'day' | 'week' | 'month' | 'custom'>('all')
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
  <DashboardShell mode="admin" title="الحسابات والتقارير الشاملة" subtitle="تقارير الأرباح، التحصيل، الوكيل الخارجي، ومواد التغليف حسب الفترة">

      <!-- Filters -->
      <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900/70">
        <select v-model="merchantId" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
          <option value="">جميع التجار</option>
          <option v-for="m in merchants" :key="m.id" :value="m.id">{{ m.companyName || m.fullName }}</option>
        </select>

        <button
          v-for="opt in [
            { id: 'all', label: 'الكل' },
            { id: 'day', label: 'اليوم' },
            { id: 'week', label: 'الأسبوع' },
            { id: 'month', label: 'الشهر' },
            { id: 'custom', label: 'من - إلى' },
          ]"
          :key="opt.id"
          type="button"
          class="rounded-xl px-4 py-2 text-xs font-bold transition"
          :class="period === opt.id ? 'bg-navy-950 text-white dark:bg-orange-500' : 'bg-slate-100 text-slate-700 dark:bg-navy-950 dark:text-slate-300'"
          @click="period = opt.id as any"
        >
          {{ opt.label }}
        </button>

        <div v-if="period === 'custom'" class="flex items-center gap-2">
          <input v-model="fromDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <input v-model="toDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
      </div>

      <!-- KPIs -->
      <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs text-slate-500 dark:text-slate-400">إجمالي إيرادات الشحن</div>
          <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">{{ report.totalShippingFee }} ج.م</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs text-slate-500 dark:text-slate-400">مستحقات الوكيل الخارجي</div>
          <div class="mt-2 text-3xl font-extrabold text-purple-600 dark:text-purple-400">{{ report.totalAgentCost }} ج.م</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs text-slate-500 dark:text-slate-400">مبيعات مواد التغليف</div>
          <div class="mt-2 text-3xl font-extrabold text-orange-600 dark:text-orange-400">{{ report.packagingCost }} ج.م</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs text-slate-500 dark:text-slate-400">صافي ربح ريتش إكسبريس</div>
          <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.companyNetProfit }} ج.م</div>
        </div>
      </div>

      <!-- Status Breakdown -->
      <div v-if="report" class="mt-8 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">ملخص حالات الشحنات ({{ report.totalShipments }} شحنة)</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="st in report.statusBreakdown" :key="st.status" class="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 dark:bg-navy-950">
            <span class="text-xs font-bold">{{ st.label }}</span>
            <span class="rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-bold text-white">{{ st.count }}</span>
          </div>
        </div>
      </div>
  </DashboardShell>
</template>
