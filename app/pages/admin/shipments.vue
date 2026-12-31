<script setup lang="ts">
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'
import { useAuth } from '~/composables/useAuth'
import { useRealtimeShipments } from '~/composables/useRealtimeShipments'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'إدارة الشحنات والمندوبين | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const shipments = ref<any[]>([])
const search = ref('')
const statusFilter = ref('all')
const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const currentPage = ref(1)
const pageSize = ref(10)
const waybillShipment = ref<any | null>(null)
const editTarget = ref<any | null>(null)
const toast = ref('')

const editForm = reactive({
  status: 'created' as ShipmentStatus,
  statusNote: '',
  courierName: '',
  courierPhone: '',
  returnPaidByRecipient: false,
})

const allStatuses: ShipmentStatus[] = [
  'created',
  'in_hub',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'abnormal',
  'returned',
]

async function loadShipments(silent = false) {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  if (statusFilter.value !== 'all') params.status = statusFilter.value
  if (search.value.trim()) params.q = search.value.trim()
  const res = await $fetch<{ shipments: any[] }>('/api/shipments', {
    params,
    headers: silent ? { 'x-silent-loader': '1' } : undefined,
  })
  shipments.value = res.shipments || []
  if (!silent) currentPage.value = 1
}

const { isLive } = useRealtimeShipments(() => {
  if (user.value && !editTarget.value) {
    loadShipments(true)
  }
})

async function inlinePatch(s: any, payload: Record<string, any>, label: string) {
  await $fetch(`/api/shipments/${s.id}`, {
    method: 'PATCH',
    headers: { 'x-silent-loader': '1' },
    body: payload,
  })
  Object.assign(s, payload)
  toast.value = `تم تحديث ${label} للشحنة ${s.trackingNumber || s.tracking_number}`
  setTimeout(() => (toast.value = ''), 2500)
}

const agentPresets = [
  'وكيل المحافظات (Speedaf)',
  'مندوب الإسكندرية المباشر',
  'كابتن إسلام حسن (مندوب مباشر)',
  'كابتن محمود عادل (مندوب مباشر)',
]

watch([period, fromDate, toDate, statusFilter], () => {
  if (user.value) loadShipments()
})

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  await loadShipments()
})

const filtered = computed(() => {
  return shipments.value.filter((s) => {
    const okStatus = statusFilter.value === 'all' || s.status === statusFilter.value
    const q = search.value.trim().toLowerCase()
    if (!q) return okStatus
    const tn = String(s.trackingNumber || s.tracking_number || '').toLowerCase()
    const rn = String(s.recipientName || s.recipient_name || '').toLowerCase()
    const sn = String(s.senderName || s.sender_name || '').toLowerCase()
    return okStatus && (tn.includes(q) || rn.includes(q) || sn.includes(q))
  })
})

watch([search, statusFilter], () => {
  currentPage.value = 1
})

const paginatedShipments = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

function openEditModal(s: any) {
  editTarget.value = s
  editForm.status = s.status
  editForm.statusNote = s.statusNote || s.status_note || ''
  editForm.courierName = s.courierName || s.courier_name || ''
  editForm.courierPhone = s.courierPhone || s.courier_phone || ''
  editForm.returnPaidByRecipient = Boolean(s.returnPaidByRecipient)
}

async function saveOrderUpdate() {
  if (!editTarget.value) return
  await $fetch(`/api/shipments/${editTarget.value.id}`, {
    method: 'PATCH',
    body: {
      status: editForm.status,
      statusNote: editForm.statusNote,
      courierName: editForm.courierName,
      courierPhone: editForm.courierPhone,
      returnPaidByRecipient: editForm.returnPaidByRecipient,
    },
  })
  editTarget.value = null
  toast.value = 'تم تحديث حالة الأوردر وبيانات المندوب بنجاح'
  setTimeout(() => (toast.value = ''), 3500)
  await loadShipments()
}

async function syncExternal() {
  const res = await $fetch<{ syncedCount: number }>('/api/integrations/speedaf/sync', { method: 'POST' })
  toast.value = `تمت المزامنة التلقائية: تحديث ${res.syncedCount} شحنات`
  setTimeout(() => (toast.value = ''), 3500)
  await loadShipments()
}

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}
</script>

<template>
  <DashboardShell mode="admin" title="إدارة الشحنات والمندوبين" subtitle="متابعة الأوردرات، تعيين المندوب، وتحديث الحالات يدوياً أو تلقائياً">
    <template #actions>
      <div class="flex items-center gap-2.5">
        <span class="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
          <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>{{ isLive ? 'مزامنة لايف (Realtime)' : 'تحديث تلقائي' }}</span>
        </span>
        <button
          type="button"
          class="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-500"
          @click="syncExternal"
        >
          مزامنة تلقائية (Speedaf)
        </button>
      </div>
    </template>

    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

    <!-- Controls -->
    <div class="space-y-3">
      <DateRangeFilter
        v-model:period="period"
        v-model:from-date="fromDate"
        v-model:to-date="toDate"
      />
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900/70">
        <input
          v-model="search"
          type="text"
          placeholder="ابحث برقم التتبع، التاجر، أو المستلم..."
          class="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        />
        <select
          v-model="statusFilter"
          class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="all">جميع الحالات</option>
          <option v-for="st in allStatuses" :key="st" :value="st">{{ SHIPMENT_STATUS_META[st].label }}</option>
        </select>
      </div>
    </div>

    <!-- Table -->
    <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
      <table class="w-full min-w-[980px] text-right text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-800 dark:border-slate-800 dark:bg-navy-950 dark:text-slate-100">
          <tr>
            <th class="px-5 py-4">التتبع والتكويد</th>
            <th class="px-5 py-4">التاجر / المستلم</th>
            <th class="px-5 py-4">المندوب المسؤول</th>
            <th class="px-5 py-4">الحالة والملاحظة</th>
            <th class="px-5 py-4">التحصيل</th>
            <th class="px-5 py-4">إجراءات</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="s in paginatedShipments" :key="s.id" class="hover:bg-slate-50/70 dark:hover:bg-navy-950/40">
            <td class="px-5 py-4">
              <div dir="ltr" class="text-right font-mono text-base font-extrabold text-blue-600 dark:text-blue-400">
                {{ s.trackingNumber || s.tracking_number }}
              </div>
              <span
                class="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="s.isPacked || s.is_packed ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'"
              >
                {{ s.isPacked || s.is_packed ? `تم المسح (${s.scanCount || s.scan_count || 1})` : 'لم يُمسح بعد' }}
              </span>
            </td>
            <td class="px-4 py-3.5">
              <input
                :value="s.recipientName || s.recipient_name"
                type="text"
                class="w-full min-w-[140px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-extrabold text-slate-900 transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-navy-950"
                @change="inlinePatch(s, { recipientName: ($event.target as HTMLInputElement).value }, 'اسم العميل')"
              />
              <div class="mt-0.5 px-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {{ s.senderName || s.sender_name }} ← {{ getGovName(s.toGovId || s.to_gov_id) }}
              </div>
            </td>
            <td class="px-4 py-3.5">
              <input
                :value="s.courierName || s.courier_name || ''"
                list="agents-datalist"
                type="text"
                placeholder="حدد الوكيل أو المندوب"
                class="w-full min-w-[165px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-extrabold text-slate-900 transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-navy-950"
                @change="inlinePatch(s, { courierName: ($event.target as HTMLInputElement).value }, 'الوكيل / المندوب')"
              />
              <div dir="ltr" class="mt-0.5 px-2 text-right font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                {{ s.courierPhone || s.courier_phone || '—' }}
              </div>
            </td>
            <td class="px-4 py-3.5">
              <select
                :value="s.status"
                class="rounded-xl border px-3 py-1.5 text-xs font-extrabold outline-none transition"
                :class="SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.badgeClass"
                @change="inlinePatch(s, { status: ($event.target as HTMLSelectElement).value }, 'الحالة')"
              >
                <option
                  v-for="st in allStatuses"
                  :key="st"
                  :value="st"
                  class="bg-white text-slate-900 dark:bg-navy-950 dark:text-white"
                >
                  {{ SHIPMENT_STATUS_META[st].label }}
                </option>
              </select>
              <div v-if="s.statusNote || s.status_note" class="mt-1.5 max-w-[230px] text-xs font-semibold text-slate-700 dark:text-slate-300">
                {{ s.statusNote || s.status_note }}
              </div>
            </td>
            <td class="px-4 py-3.5">
              <div class="flex items-center gap-1">
                <input
                  :value="s.codAmount ?? s.cod_amount"
                  type="number"
                  min="0"
                  step="5"
                  dir="ltr"
                  class="w-20 rounded-lg border border-transparent bg-transparent px-2 py-1 text-left font-mono text-sm font-extrabold text-emerald-600 transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-emerald-400 dark:hover:border-slate-700 dark:focus:bg-navy-950"
                  @change="inlinePatch(s, { codAmount: Number(($event.target as HTMLInputElement).value) }, 'سعر التحصيل')"
                />
                <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">ج.م</span>
              </div>
            </td>
            <td class="px-5 py-4">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-400"
                  @click="openEditModal(s)"
                >
                  تعديل / مندوب
                </button>
                <button
                  type="button"
                  class="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:text-slate-200"
                  @click="waybillShipment = s"
                >
                  QR
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <PaginationBar
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total-items="filtered.length"
      />
    </div>

      <!-- Update Status + Note + Courier Modal -->
      <div v-if="editTarget" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">
              تحديث الأوردر • <span dir="ltr" class="font-mono text-blue-600">{{ editTarget.trackingNumber || editTarget.tracking_number }}</span>
            </h2>
            <button type="button" class="text-sm font-bold text-slate-500" @click="editTarget = null">✕</button>
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="saveOrderUpdate">
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">حالة الشحنة</label>
              <select v-model="editForm.status" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                <option v-for="st in allStatuses" :key="st" :value="st">{{ SHIPMENT_STATUS_META[st].label }}</option>
              </select>
            </div>

            <div v-if="editForm.status === 'returned'" class="space-y-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5">
              <div class="text-xs font-extrabold text-rose-700 dark:text-rose-300">سياسة مصاريف المرتجع:</div>
              <label class="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <input v-model="editForm.returnPaidByRecipient" type="radio" :value="false" class="mt-0.5" />
                <span>رفض الاستلام بدون دفع الشحن / تهرب من الاستلام (خصم 50% من قيمة الشحن على التاجر)</span>
              </label>
              <label class="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <input v-model="editForm.returnPaidByRecipient" type="radio" :value="true" class="mt-0.5" />
                <span>رفض الاستلام مع دفع العميل قيمة الشحن للمندوب (0 ج.م مصاريف على التاجر)</span>
              </label>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">ملاحظة بجانب الحالة (تظهر للتاجر)</label>
              <textarea
                v-model="editForm.statusNote"
                rows="2"
                placeholder="مثال: العميل طلب التأجيل ليوم الغد الساعة 3 عصراً..."
                class="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">اسم المندوب الموصل</label>
                <input v-model="editForm.courierName" type="text" placeholder="كابتن إسلام حسن" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">رقم تليفون المندوب</label>
                <input v-model="editForm.courierPhone" type="text" dir="ltr" placeholder="01145829103" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
            </div>

            <button type="submit" class="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-400">
              حفظ التحديثات
            </button>
          </form>
        </div>
      </div>

      <datalist id="agents-datalist">
      <option v-for="ag in agentPresets" :key="ag" :value="ag" />
    </datalist>

    <WaybillQrModal :shipment="waybillShipment" @close="waybillShipment = null" />
  </DashboardShell>
</template>
