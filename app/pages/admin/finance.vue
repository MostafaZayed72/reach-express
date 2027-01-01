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
const editingMerchantId = ref<string | null>(null)
const editingBalance = ref<number>(0)
const toast = ref('')

async function loadMerchants() {
  const uRes = await $fetch<{ users: any[] }>('/api/admin/users')
  merchants.value = (uRes.users || []).filter((u) => u.role === 'merchant')
}

async function loadReport() {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  if (merchantId.value) params.merchantId = merchantId.value
  report.value = await $fetch('/api/reports/summary', { params })
}

function goToShipments(extra: Record<string, string> = {}) {
  const query: Record<string, string> = {
    period: period.value,
    ...extra,
  }
  if (period.value === 'custom') {
    query.from = fromDate.value
    query.to = toDate.value
  }
  if (merchantId.value && !query.merchantId) {
    query.merchantId = merchantId.value
  }
  navigateTo({ path: '/admin/shipments', query })
}

function startBalanceEdit(m: any) {
  editingMerchantId.value = m.id
  editingBalance.value = Number(m.balance || 0)
}

async function saveMerchantBalance(m: any) {
  await $fetch(`/api/admin/users/${m.id}`, {
    method: 'PATCH',
    body: { balance: Number(editingBalance.value) || 0 },
  })
  m.balance = Number(editingBalance.value) || 0
  editingMerchantId.value = null
  toast.value = `تم تحديث رصيد ${m.companyName || m.fullName} بنجاح`
  setTimeout(() => (toast.value = ''), 3000)
  await loadReport()
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  await Promise.all([loadMerchants(), loadReport()])
})

watch([period, fromDate, toDate, merchantId], loadReport)
</script>

<template>
  <DashboardShell mode="admin" title="الحسابات والتقارير المتقدمة" subtitle="تقارير الأرباح، نسب التسليم والمرتجعات، الوكيل الخارجي، ومواد التغليف">
    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-3">
        <select v-model="merchantId" class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-900 dark:text-white">
          <option value="">جميع التجار</option>
          <option v-for="m in merchants" :key="m.id" :value="m.id">{{ m.companyName || m.fullName }}</option>
        </select>
        <span class="text-xs font-bold text-slate-500 dark:text-slate-400">
          اضغط على أي مربع أو إحصائية للانتقال مباشرة إلى التفاصيل الكاملة
        </span>
      </div>

      <DateRangeFilter
        v-model:period="period"
        v-model:from-date="fromDate"
        v-model:to-date="toDate"
      />
    </div>

    <!-- Interactive KPIs -->
    <div v-if="report" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-right transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md dark:border-slate-800 dark:bg-navy-900/70"
        @click="goToShipments()"
      >
        <div class="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>إجمالي إيرادات الشحن</span>
          <span class="text-blue-600 opacity-75 transition group-hover:opacity-100">التفاصيل ↗</span>
        </div>
        <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">{{ report.totalShippingFee }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-slate-500">نسبة التسليم: {{ report.deliveryRate }}%</div>
      </button>

      <button
        type="button"
        class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-right transition hover:-translate-y-0.5 hover:border-purple-500 hover:shadow-md dark:border-slate-800 dark:bg-navy-900/70"
        @click="goToShipments({ external: '1' })"
      >
        <div class="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>مستحقات الوكيل الخارجي</span>
          <span class="text-purple-600 opacity-75 transition group-hover:opacity-100">التفاصيل ↗</span>
        </div>
        <div class="mt-2 text-3xl font-extrabold text-purple-600 dark:text-purple-400">{{ report.totalAgentCost }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">نسبة المرتجع: {{ report.returnRate }}%</div>
      </button>

      <button
        type="button"
        class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-right transition hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-md dark:border-slate-800 dark:bg-navy-900/70"
        @click="navigateTo('/admin/packaging')"
      >
        <div class="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>مبيعات مواد التغليف</span>
          <span class="text-orange-600 opacity-75 transition group-hover:opacity-100">التفاصيل ↗</span>
        </div>
        <div class="mt-2 text-3xl font-extrabold text-orange-600 dark:text-orange-400">{{ report.packagingCost }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-slate-500">COD محصل: {{ report.totalCod }} ج.م</div>
      </button>

      <button
        type="button"
        class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-right transition hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md dark:border-slate-800 dark:bg-navy-900/70"
        @click="goToShipments({ status: 'delivered' })"
      >
        <div class="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>صافي ربح ريتش إكسبريس</span>
          <span class="text-emerald-600 opacity-75 transition group-hover:opacity-100">التفاصيل ↗</span>
        </div>
        <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ report.companyNetProfit }} ج.م</div>
        <div class="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">رصيد تجار قيد التسوية: {{ report.pendingFromShipments }} ج.م</div>
      </button>
    </div>

    <!-- Interactive Status Breakdown + Top Governorates -->
    <div v-if="report" class="mt-6 grid gap-6 lg:grid-cols-12">
      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">ملخص حالات الشحنات ({{ report.totalShipments }} شحنة)</h2>
          <button type="button" class="text-xs font-bold text-blue-600 hover:underline" @click="goToShipments()">عرض الكل ↗</button>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            v-for="st in report.statusBreakdown"
            :key="st.status"
            type="button"
            class="flex cursor-pointer items-center justify-between rounded-2xl border border-transparent bg-slate-50 px-4 py-3 text-right transition hover:border-orange-500/40 hover:bg-orange-500/5 dark:bg-navy-950"
            @click="goToShipments({ status: st.status })"
          >
            <span class="text-sm font-bold text-slate-800 dark:text-slate-200">{{ st.label }}</span>
            <span class="rounded-full bg-orange-500 px-3 py-0.5 text-xs font-extrabold text-white">{{ st.count }}</span>
          </button>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-navy-900/70">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">أعلى المحافظات نشاطاً</h2>
        <div class="mt-4 space-y-2.5">
          <button
            v-for="gov in report.topGovernorates"
            :key="gov.govId"
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-transparent bg-slate-50 px-4 py-3 text-right transition hover:border-blue-500/40 hover:bg-blue-500/5 dark:bg-navy-950"
            @click="goToShipments({ gov: gov.govId })"
          >
            <div>
              <div class="text-sm font-extrabold text-slate-900 dark:text-white">{{ gov.name }}</div>
              <div class="text-xs font-bold text-emerald-600 dark:text-emerald-400">تحصيل: {{ gov.cod }} ج.م</div>
            </div>
            <span class="rounded-xl bg-blue-500/15 px-3 py-1 text-xs font-extrabold text-blue-700 dark:text-blue-300">
              {{ gov.count }} شحنة
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Interactive Merchant Balances & Full Financial Control -->
    <div class="mt-6 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">أرصدة التجار والتسويات المالية (تعديل مباشر)</h2>
          <p class="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            يمكنك تعديل رصيد أي تاجر مباشرة أو الدخول إلى شحناته لمراجعة وتعديل رسوم الشحن والتحصيل.
          </p>
        </div>
      </div>

      <div class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[640px] text-right text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-xs font-extrabold text-slate-500 dark:border-slate-800">
              <th class="pb-3">اسم التاجر / الشركة</th>
              <th class="pb-3">رقم الهاتف</th>
              <th class="pb-3">الرصيد الافتتاحي / المحفظة</th>
              <th class="pb-3">إجراءات الحسابات</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="m in merchants" :key="m.id" class="hover:bg-slate-50/70 dark:hover:bg-navy-950/50">
              <td class="py-3.5 font-extrabold text-slate-900 dark:text-white">
                {{ m.companyName || m.fullName }}
              </td>
              <td dir="ltr" class="py-3.5 text-right font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                {{ m.phone }}
              </td>
              <td class="py-3.5">
                <div v-if="editingMerchantId === m.id" class="flex items-center gap-2">
                  <input
                    v-model.number="editingBalance"
                    type="number"
                    dir="ltr"
                    class="w-28 rounded-xl border border-blue-500 bg-white px-2.5 py-1.5 text-left text-xs font-extrabold dark:bg-navy-950 dark:text-white"
                  />
                  <button
                    type="button"
                    class="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    @click="saveMerchantBalance(m)"
                  >
                    حفظ
                  </button>
                  <button
                    type="button"
                    class="rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    @click="editingMerchantId = null"
                  >
                    إلغاء
                  </button>
                </div>
                <span v-else class="font-extrabold text-emerald-600 dark:text-emerald-400">
                  {{ m.balance || 0 }} ج.م
                </span>
              </td>
              <td class="py-3.5">
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
                    @click="startBalanceEdit(m)"
                  >
                    تعديل الرصيد
                  </button>
                  <button
                    type="button"
                    class="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500"
                    @click="goToShipments({ merchantId: m.id })"
                  >
                    شحنات التاجر ↗
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </DashboardShell>
</template>
