<script setup lang="ts">
import { EGYPT_GOVERNORATES, SHIPMENT_CATEGORIES, SHIPMENT_STATUS_META, extractShipmentCategory, type ShipmentStatus } from '~/data/shipping'
import { useAuth } from '~/composables/useAuth'
import { useRealtimeShipments } from '~/composables/useRealtimeShipments'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'إدارة الشحنات والمندوبين | لوحة الأدمن',
})

const route = useRoute()
const { user, fetchMe } = useAuth()
const shipments = ref<any[]>([])
const search = ref('')
const statusFilter = ref('all')
const regionFilter = ref<'all' | 'alexandria' | 'nasr_city' | 'other'>('all')
const categoryFilter = ref('all')
const govFilter = ref('')
const merchantFilter = ref('')
const externalOnly = ref(false)
const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const currentPage = ref(1)
const pageSize = ref(10)
const waybillShipment = ref<any | null>(null)
const editTarget = ref<any | null>(null)
const packagingTarget = ref<any | null>(null)
const packagingMaterials = ref<any[]>([])
const packagingForm = reactive({
  materialId: '',
  quantity: 1,
  note: '',
})
const expandedRowIds = ref<string[]>([])
const toast = ref('')

function toggleRow(id: string) {
  const idx = expandedRowIds.value.indexOf(id)
  if (idx === -1) expandedRowIds.value.push(id)
  else expandedRowIds.value.splice(idx, 1)
}

const editForm = reactive({
  status: 'created' as ShipmentStatus,
  statusNote: '',
  courierName: '',
  courierPhone: '',
  recipientName: '',
  recipientPhone: '',
  address: '',
  codAmount: 0,
  shippingFee: 0,
  agentCost: 0,
  settlementStatus: 'pending' as 'pending' | 'settled',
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

const editingCell = ref<{ id: string; field: 'recipientName' | 'courierName' | 'codAmount' | 'staffNote' } | null>(null)
const editingValue = ref<string | number>('')

function latestStaffNote(s: any): string {
  const list = Array.isArray(s.followUps) ? s.followUps : []
  if (!list.length) return ''
  return list[list.length - 1]?.note || list[0]?.note || ''
}

function startCellEdit(s: any, field: 'recipientName' | 'courierName' | 'codAmount' | 'staffNote') {
  editingCell.value = { id: s.id, field }
  if (field === 'recipientName') editingValue.value = s.recipientName || s.recipient_name || ''
  else if (field === 'courierName') editingValue.value = s.courierName || s.courier_name || ''
  else if (field === 'staffNote') editingValue.value = ''
  else editingValue.value = Number(s.codAmount ?? s.cod_amount ?? 0)
}

async function commitCellEdit(s: any) {
  if (!editingCell.value || editingCell.value.id !== s.id) return
  const field = editingCell.value.field
  if (field === 'recipientName') {
    await inlinePatch(s, { recipientName: String(editingValue.value) }, 'اسم العميل')
  } else if (field === 'courierName') {
    await inlinePatch(s, { courierName: String(editingValue.value) }, 'الوكيل / المندوب')
  } else if (field === 'staffNote') {
    const noteText = String(editingValue.value).trim()
    if (noteText) {
      await $fetch(`/api/shipments/${s.id}`, {
        method: 'PATCH',
        headers: { 'x-silent-loader': '1' },
        body: { followUpNote: noteText },
      })
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ')
      s.followUps = [{ id: `fu-${Date.now()}`, note: noteText, by: user.value?.fullName || 'الستاف', timestamp: nowStr }, ...(s.followUps || [])]
      toast.value = `تمت إضافة ملاحظة الستاف للشحنة ${s.trackingNumber || s.tracking_number}`
      setTimeout(() => (toast.value = ''), 2500)
    }
  } else if (field === 'codAmount') {
    await inlinePatch(s, { codAmount: Number(editingValue.value) }, 'سعر التحصيل')
  }
  editingCell.value = null
}

const { isLive } = useRealtimeShipments(() => {
  if (user.value && !editTarget.value && !editingCell.value) {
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

watch(
  () => route.query.status,
  (val) => {
    const next = val ? String(val) : 'all'
    if (statusFilter.value !== next) {
      statusFilter.value = next
    }
  }
)

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  if (route.query.status) statusFilter.value = String(route.query.status)
  if (route.query.q) search.value = String(route.query.q)
  if (route.query.gov) govFilter.value = String(route.query.gov)
  if (route.query.merchantId) merchantFilter.value = String(route.query.merchantId)
  if (route.query.external === '1') externalOnly.value = true
  if (route.query.period) period.value = String(route.query.period) as PeriodOption
  if (route.query.from) fromDate.value = String(route.query.from)
  if (route.query.to) toDate.value = String(route.query.to)
  await loadShipments()
  try {
    const pkgRes = await $fetch<{ materials: any[] }>('/api/packaging')
    packagingMaterials.value = pkgRes.materials || []
    if (packagingMaterials.value.length) {
      packagingForm.materialId = packagingMaterials.value[0].id
    }
  } catch {
    packagingMaterials.value = []
  }
})

const filtered = computed(() => {
  return shipments.value.filter((s) => {
    const okStatus = statusFilter.value === 'all' || s.status === statusFilter.value
    const okGov = !govFilter.value || (s.toGovId || s.to_gov_id) === govFilter.value
    const okMerchant = !merchantFilter.value || (s.merchantId || s.merchant_id) === merchantFilter.value
    const okExternal = !externalOnly.value || Boolean(s.isExternalAgent ?? s.is_external_agent)
    if (!okStatus || !okGov || !okMerchant || !okExternal) return false

    if (regionFilter.value !== 'all') {
      const gov = String(s.toGovId || s.to_gov_id || '').toLowerCase()
      const addr = String(s.address || '').toLowerCase()
      const isAlex = gov === 'alexandria' || addr.includes('اسكندرية') || addr.includes('إسكندرية') || addr.includes('الإسكندرية')
      const isNasrCity = addr.includes('مدينة نصر') || addr.includes('مدينه نصر') || addr.includes('nasr city')
      if (regionFilter.value === 'alexandria' && !isAlex) return false
      if (regionFilter.value === 'nasr_city' && !isNasrCity) return false
      if (regionFilter.value === 'other' && (isAlex || isNasrCity)) return false
    }

    if (categoryFilter.value !== 'all') {
      const cat = s.category || extractShipmentCategory(s.packageDescription || s.package_description)
      if (cat !== categoryFilter.value) return false
    }

    const q = search.value.trim().toLowerCase()
    if (!q) return true
    const tn = String(s.trackingNumber || s.tracking_number || '').toLowerCase()
    const rn = String(s.recipientName || s.recipient_name || '').toLowerCase()
    const sn = String(s.senderName || s.sender_name || '').toLowerCase()
    return tn.includes(q) || rn.includes(q) || sn.includes(q)
  })
})

watch([search, statusFilter, regionFilter, categoryFilter, govFilter, merchantFilter, externalOnly], () => {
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
  editForm.recipientName = s.recipientName || s.recipient_name || ''
  editForm.recipientPhone = s.recipientPhone || s.recipient_phone || ''
  editForm.address = s.address || ''
  editForm.codAmount = Number(s.codAmount ?? s.cod_amount ?? 0)
  editForm.shippingFee = Number(s.shippingFee ?? s.shipping_fee ?? 0)
  editForm.agentCost = Number(s.agentCost ?? s.agent_cost ?? 0)
  editForm.settlementStatus = (s.settlementStatus || s.settlement_status || 'pending') as 'pending' | 'settled'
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
      recipientName: editForm.recipientName,
      recipientPhone: editForm.recipientPhone,
      address: editForm.address,
      codAmount: Number(editForm.codAmount) || 0,
      shippingFee: Number(editForm.shippingFee) || 0,
      agentCost: Number(editForm.agentCost) || 0,
      settlementStatus: editForm.settlementStatus,
      returnPaidByRecipient: editForm.returnPaidByRecipient,
    },
  })
  editTarget.value = null
  toast.value = 'تم تحديث كافة بيانات وتفاصيل الأوردر بنجاح'
  setTimeout(() => (toast.value = ''), 3500)
  await loadShipments()
}

async function syncExternal() {
  const res = await $fetch<{ syncedCount: number }>('/api/integrations/speedaf/sync', { method: 'POST' })
  toast.value = `تمت المزامنة التلقائية: تحديث ${res.syncedCount} شحنات`
  setTimeout(() => (toast.value = ''), 3500)
  await loadShipments()
}

function openPackagingModal(s: any) {
  packagingTarget.value = s
  packagingForm.quantity = 1
  packagingForm.note = ''
  if (!packagingForm.materialId && packagingMaterials.value.length) {
    packagingForm.materialId = packagingMaterials.value[0].id
  }
}

const selectedPackagingMaterial = computed(() =>
  packagingMaterials.value.find((m) => m.id === packagingForm.materialId) || null
)

async function submitShipmentPackaging() {
  if (!packagingTarget.value || !packagingForm.materialId) return
  const s = packagingTarget.value
  const res = await $fetch<{ deduction: any; newMerchantBalance: number }>('/api/packaging/deduct', {
    method: 'POST',
    body: {
      merchantId: s.merchantId || s.merchant_id,
      senderName: s.senderName || s.sender_name,
      trackingNumber: s.trackingNumber || s.tracking_number,
      materialId: packagingForm.materialId,
      quantity: Number(packagingForm.quantity) || 1,
      note: packagingForm.note,
    },
  })
  packagingTarget.value = null
  toast.value = `تم إضافة مادة التغليف وخصم ${res.deduction?.total_cost ?? res.deduction?.totalCost ?? 0} ج.م من حساب التاجر`
  setTimeout(() => (toast.value = ''), 3500)
}

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}

function exportSpeedafExcel() {
  const ok = exportShipmentsToSpeedafExcel(filtered.value, 'reach-express-speedaf')
  if (!ok) {
    toast.value = 'لا توجد شحنات مطابقة للتصدير'
    setTimeout(() => (toast.value = ''), 3000)
    return
  }
  toast.value = `تم تصدير ${filtered.value.length} شحنة لشيت سبيداف بنجاح`
  setTimeout(() => (toast.value = ''), 3500)
}

async function handleSpeedafExcelImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const items = await parseSpeedafExcelFile(file)
    if (!items.length) {
      toast.value = 'لم يتم العثور على أوردرات صالحة داخل ملف الإكسيل'
      setTimeout(() => (toast.value = ''), 3500)
      return
    }
    const res = await $fetch<{ shipments: any[] }>('/api/shipments', {
      method: 'POST',
      body: { items },
    })
    toast.value = `تم استيراد ${res.shipments?.length || items.length} أوردر من شيت سبيداف بنجاح`
    setTimeout(() => (toast.value = ''), 4000)
    await loadShipments()
  } catch {
    toast.value = 'تعذر قراءة ملف الإكسيل، تأكد من صيغة الملف وترتيب الأعمدة'
    setTimeout(() => (toast.value = ''), 4000)
  } finally {
    input.value = ''
  }
}
</script>

<template>
  <DashboardShell mode="admin" title="إدارة الشحنات والمندوبين" subtitle="متابعة الأوردرات، تعيين المندوب، وتحديث الحالات يدوياً أو تلقائياً">
    <template #actions>
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-700 sm:px-3 sm:py-2 sm:text-xs dark:text-emerald-300">
          <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>{{ isLive ? 'مزامنة لايف' : 'تحديث تلقائي' }}</span>
        </span>
        <label class="cursor-pointer rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 sm:px-4 sm:py-2.5 sm:text-sm dark:text-emerald-300">
          <span>استيراد شيت Speedaf (Excel)</span>
          <input type="file" accept=".xlsx,.xls,.csv" class="hidden" @change="handleSpeedafExcelImport" />
        </label>
        <button
          type="button"
          class="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 sm:px-4 sm:py-2.5 sm:text-sm"
          @click="exportSpeedafExcel"
        >
          تصدير شيت Speedaf (Excel)
        </button>
        <button
          type="button"
          class="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 sm:px-4 sm:py-2.5 sm:text-sm"
          @click="syncExternal"
        >
          مزامنة Speedaf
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
      <div class="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 dark:border-slate-800 dark:bg-navy-900/70">
        <input
          v-model="search"
          type="text"
          placeholder="ابحث برقم التتبع، التاجر، أو المستلم..."
          class="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        />
        <select
          v-model="categoryFilter"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold sm:w-auto dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="all">جميع التصنيفات</option>
          <option v-for="cat in SHIPMENT_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
        </select>
        <select
          v-model="regionFilter"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold sm:w-auto dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="all">جميع المناطق</option>
          <option value="alexandria">عملاء الإسكندرية</option>
          <option value="nasr_city">عملاء مدينة نصر</option>
          <option value="other">باقي المحافظات</option>
        </select>
        <select
          v-model="statusFilter"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold sm:w-auto dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="all">جميع الحالات</option>
          <option v-for="st in allStatuses" :key="st" :value="st">{{ SHIPMENT_STATUS_META[st].label }}</option>
        </select>
      </div>
      <div v-if="govFilter || merchantFilter || externalOnly" class="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs font-bold text-blue-800 dark:text-blue-200">
        <span>فلاتر التقارير النشطة:</span>
        <span v-if="govFilter" class="rounded-lg bg-white/80 px-2.5 py-1 dark:bg-navy-900">المحافظة: {{ getGovName(govFilter) }}</span>
        <span v-if="externalOnly" class="rounded-lg bg-white/80 px-2.5 py-1 dark:bg-navy-900">شحنات الوكيل الخارجي فقط</span>
        <span v-if="merchantFilter" class="rounded-lg bg-white/80 px-2.5 py-1 dark:bg-navy-900">تاجر محدد</span>
        <button
          type="button"
          class="mr-auto rounded-lg bg-blue-600 px-3 py-1 text-white hover:bg-blue-500"
          @click="govFilter = ''; merchantFilter = ''; externalOnly = false"
        >
          إزالة الفلاتر الإضافية ✕
        </button>
      </div>
    </div>

    <!-- Mobile Cards View (< md) -->
    <div class="mt-4 space-y-3 md:hidden">
      <div
        v-for="(s, idx) in paginatedShipments"
        :key="`m-${s.id}`"
        class="cursor-pointer rounded-2xl border border-slate-200 p-4 shadow-sm transition dark:border-slate-800"
        :class="idx % 2 === 0 ? 'bg-white dark:bg-navy-900/80' : 'bg-slate-50/90 dark:bg-navy-950/70'"
        @click="toggleRow(s.id)"
      >
        <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
          <div>
            <div dir="ltr" class="text-right font-mono text-sm font-extrabold text-blue-600 dark:text-blue-400">
              {{ s.trackingNumber || s.tracking_number }}
            </div>
            <span
              class="mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold"
              :class="s.isPacked || s.is_packed ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'"
            >
              {{ s.isPacked || s.is_packed ? `تم المسح (${s.scanCount || s.scan_count || 1})` : 'لم يُمسح بعد' }}
            </span>
          </div>

          <!-- COD Mobile -->
          <div v-if="editingCell?.id === s.id && editingCell.field === 'codAmount'" class="flex items-center gap-1">
            <input v-model.number="editingValue" type="number" dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="w-16 rounded-lg border border-blue-500 px-1.5 py-1 text-left text-xs font-extrabold dark:bg-navy-950 dark:text-white" @keyup.enter="commitCellEdit(s)" />
            <button type="button" class="rounded bg-emerald-500 px-1.5 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
          </div>
          <div v-else class="flex items-center gap-1">
            <span dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              {{ Number(s.codAmount ?? s.cod_amount ?? 0).toLocaleString('en-US') }} EGP
            </span>
            <button type="button" class="p-1 text-slate-400 hover:text-orange-500" @click="startCellEdit(s, 'codAmount')">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
          </div>
        </div>

        <!-- Recipient & Agent Mobile -->
        <div class="mt-2.5 space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <div v-if="editingCell?.id === s.id && editingCell.field === 'recipientName'" class="flex flex-1 items-center gap-1">
              <input v-model="editingValue" type="text" class="flex-1 rounded-lg border border-blue-500 px-2 py-1 text-xs font-bold dark:bg-navy-950 dark:text-white" @keyup.enter="commitCellEdit(s)" />
              <button type="button" class="rounded bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
            </div>
            <div v-else class="flex items-center gap-1 font-extrabold text-slate-900 dark:text-white">
              <span>{{ s.recipientName || s.recipient_name }}</span>
              <button type="button" class="p-0.5 text-slate-400 hover:text-orange-500" @click="startCellEdit(s, 'recipientName')">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
            </div>
            <span class="font-bold text-slate-500">{{ getGovName(s.toGovId || s.to_gov_id) }}</span>
          </div>

          <div class="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
            <div v-if="editingCell?.id === s.id && editingCell.field === 'courierName'" class="flex flex-1 items-center gap-1">
              <input v-model="editingValue" list="agents-datalist" type="text" class="flex-1 rounded-lg border border-blue-500 px-2 py-1 text-xs font-bold dark:bg-navy-950 dark:text-white" @keyup.enter="commitCellEdit(s)" />
              <button type="button" class="rounded bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
            </div>
            <div v-else class="flex items-center gap-1 font-bold">
              <span>{{ s.courierName || s.courier_name || 'غير معين' }}</span>
              <button type="button" class="p-0.5 text-slate-400 hover:text-orange-500" @click="startCellEdit(s, 'courierName')">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
            </div>
            <span class="truncate">{{ s.senderName || s.sender_name }}</span>
          </div>
        </div>

        <!-- Status & Actions Mobile -->
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800" @click.stop>
          <select
            :value="s.status"
            class="max-w-[190px] rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold outline-none"
            :class="SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.badgeClass"
            @change="inlinePatch(s, { status: ($event.target as HTMLSelectElement).value }, 'الحالة')"
          >
            <option v-for="st in allStatuses" :key="st" :value="st" class="bg-white text-slate-900 dark:bg-navy-950 dark:text-white">
              {{ SHIPMENT_STATUS_META[st].label }}
            </option>
          </select>
          <div class="flex items-center gap-1.5">
            <button type="button" class="rounded-xl bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300" @click="openPackagingModal(s)">تغليف</button>
            <button type="button" class="rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white" @click="openEditModal(s)">تعديل</button>
            <button type="button" class="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700" @click="waybillShipment = s">QR</button>
          </div>
        </div>

        <!-- Mobile Expanded Details -->
        <div v-if="expandedRowIds.includes(s.id)" class="mt-3 grid gap-2 rounded-xl border border-slate-200 bg-white/90 p-3 text-xs dark:border-slate-800 dark:bg-navy-950/90" @click.stop>
          <div><span class="font-bold text-slate-500">موبايل التاجر:</span> <span dir="ltr" class="font-mono font-extrabold text-slate-900 dark:text-white">{{ s.senderPhone || s.sender_phone || '—' }}</span></div>
          <div><span class="font-bold text-slate-500">موبايل المستلم:</span> <span dir="ltr" class="font-mono font-extrabold text-blue-600 dark:text-blue-400">{{ s.recipientPhone || s.recipient_phone || '—' }}</span></div>
          <div><span class="font-bold text-slate-500">العنوان:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">{{ s.address || '—' }}</span></div>
          <div v-if="s.statusNote || s.status_note"><span class="font-bold text-slate-500">الملاحظة:</span> <span class="font-semibold text-slate-700 dark:text-slate-300">{{ s.statusNote || s.status_note }}</span></div>
        </div>
      </div>

      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900">
        <PaginationBar v-model:current-page="currentPage" v-model:page-size="pageSize" :total-items="filtered.length" />
      </div>
    </div>

    <!-- Desktop Table (>= md) -->
    <div class="mt-6 hidden overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-800 dark:bg-navy-900/70">
      <table class="w-full min-w-[980px] border-collapse text-right text-sm">
        <thead class="border-b border-slate-200 bg-slate-100 text-xs font-extrabold text-slate-800 dark:border-slate-800 dark:bg-navy-950 dark:text-slate-100">
          <tr class="divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800">
            <th class="px-4 py-3.5 whitespace-nowrap">التتبع</th>
            <th class="px-4 py-3.5 whitespace-nowrap">المستلم</th>
            <th class="px-4 py-3.5 whitespace-nowrap">المندوب المسؤول</th>
            <th class="px-4 py-3.5 whitespace-nowrap">الحالة</th>
            <th class="px-4 py-3.5 whitespace-nowrap">ملاحظات الستاف</th>
            <th class="px-4 py-3.5 whitespace-nowrap">التحصيل</th>
            <th class="px-4 py-3.5 whitespace-nowrap">إجراءات</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
          <template v-for="(s, idx) in paginatedShipments" :key="s.id">
            <tr
              class="cursor-pointer divide-x divide-x-reverse divide-slate-200 transition hover:bg-blue-50/60 dark:divide-slate-800 dark:hover:bg-navy-800/50"
              :class="idx % 2 === 0 ? 'bg-white dark:bg-navy-900/70' : 'bg-slate-50/90 dark:bg-navy-950/60'"
              @click="toggleRow(s.id)"
            >
              <td class="px-4 py-3 whitespace-nowrap">
                <div class="flex items-center gap-2">
                  <span class="text-xs text-slate-400 transition-transform" :class="expandedRowIds.includes(s.id) ? 'rotate-180 text-orange-500' : ''">▾</span>
                  <span dir="ltr" class="font-mono text-sm font-extrabold text-blue-600 dark:text-blue-400">
                    {{ s.trackingNumber || s.tracking_number }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
                <div v-if="editingCell?.id === s.id && editingCell.field === 'recipientName'" class="flex items-center gap-1.5">
                  <input
                    v-model="editingValue"
                    type="text"
                    autofocus
                    class="w-full min-w-[140px] rounded-lg border border-blue-500 bg-white px-2.5 py-1 text-sm font-bold text-slate-900 outline-none dark:bg-navy-950 dark:text-white"
                    @keyup.enter="commitCellEdit(s)"
                    @keyup.escape="editingCell = null"
                  />
                  <button type="button" class="rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
                  <button type="button" class="rounded-lg bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingCell = null">✕</button>
                </div>
                <div v-else class="flex items-center gap-1.5">
                  <span class="text-sm font-extrabold text-slate-900 dark:text-white" @click="toggleRow(s.id)">{{ s.recipientName || s.recipient_name }}</span>
                  <button
                    type="button"
                    title="تعديل اسم العميل"
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400"
                    @click="startCellEdit(s, 'recipientName')"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
                <div v-if="editingCell?.id === s.id && editingCell.field === 'courierName'" class="flex items-center gap-1.5">
                  <input
                    v-model="editingValue"
                    list="agents-datalist"
                    type="text"
                    autofocus
                    class="w-full min-w-[155px] rounded-lg border border-blue-500 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 outline-none dark:bg-navy-950 dark:text-white"
                    @keyup.enter="commitCellEdit(s)"
                    @keyup.escape="editingCell = null"
                  />
                  <button type="button" class="rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
                  <button type="button" class="rounded-lg bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingCell = null">✕</button>
                </div>
                <div v-else class="flex items-center gap-1.5">
                  <span class="text-xs font-extrabold text-slate-900 dark:text-white" @click="toggleRow(s.id)">{{ s.courierName || s.courier_name || 'غير معين' }}</span>
                  <button
                    type="button"
                    title="تعديل الوكيل أو المندوب"
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400"
                    @click="startCellEdit(s, 'courierName')"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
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
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
                <div v-if="editingCell?.id === s.id && editingCell.field === 'staffNote'" class="flex items-center gap-1.5">
                  <input
                    v-model="editingValue"
                    type="text"
                    autofocus
                    placeholder="اكتب ملاحظة الستاف..."
                    class="w-full min-w-[160px] rounded-lg border border-blue-500 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 outline-none dark:bg-navy-950 dark:text-white"
                    @keyup.enter="commitCellEdit(s)"
                    @keyup.escape="editingCell = null"
                  />
                  <button type="button" class="rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
                  <button type="button" class="rounded-lg bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingCell = null">✕</button>
                </div>
                <div v-else class="flex items-center gap-1.5">
                  <span
                    class="max-w-[170px] truncate text-xs font-semibold"
                    :class="latestStaffNote(s) ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400'"
                    :title="latestStaffNote(s)"
                    @click="toggleRow(s.id)"
                  >
                    {{ latestStaffNote(s) || 'إضافة ملاحظة...' }}
                  </span>
                  <button
                    type="button"
                    title="إضافة ملاحظة للستاف"
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400"
                    @click="startCellEdit(s, 'staffNote')"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
                <div v-if="editingCell?.id === s.id && editingCell.field === 'codAmount'" class="flex items-center gap-1.5">
                  <input
                    v-model.number="editingValue"
                    type="number"
                    min="0"
                    step="5"
                    dir="ltr"
                    autofocus
                    style="font-family: ui-sans-serif, system-ui, sans-serif"
                    class="w-20 rounded-lg border border-blue-500 bg-white px-2 py-1 text-left text-sm font-extrabold text-slate-900 outline-none dark:bg-navy-950 dark:text-white"
                    @keyup.enter="commitCellEdit(s)"
                    @keyup.escape="editingCell = null"
                  />
                  <button type="button" class="rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-white" @click="commitCellEdit(s)">✓</button>
                  <button type="button" class="rounded-lg bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingCell = null">✕</button>
                </div>
                <div v-else class="flex items-center gap-1.5">
                  <span
                    dir="ltr"
                    style="font-family: ui-sans-serif, system-ui, sans-serif"
                    class="text-sm font-extrabold text-emerald-600 dark:text-emerald-400"
                    @click="toggleRow(s.id)"
                  >
                    {{ Number(s.codAmount ?? s.cod_amount ?? 0).toLocaleString('en-US') }}
                  </span>
                  <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">EGP</span>
                  <button
                    type="button"
                    title="تعديل سعر التحصيل"
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400"
                    @click="startCellEdit(s, 'codAmount')"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap" @click.stop>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    class="rounded-xl bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                    @click="openPackagingModal(s)"
                  >
                    تغليف
                  </button>
                  <button
                    type="button"
                    class="rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-400"
                    @click="openEditModal(s)"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    class="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-navy-800"
                    @click="waybillShipment = s"
                  >
                    QR
                  </button>
                </div>
              </td>
            </tr>

            <!-- Expanded Extra Details Row -->
            <tr v-if="expandedRowIds.includes(s.id)" class="bg-blue-50/40 dark:bg-navy-950/90">
              <td colspan="7" class="px-6 py-4">
                <div class="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-navy-900">
                  <div>
                    <div class="font-bold text-slate-400">بيانات التاجر (الراسل)</div>
                    <div class="mt-1 font-extrabold text-slate-900 dark:text-white">{{ s.senderName || s.sender_name || '—' }}</div>
                    <div class="mt-0.5 font-bold text-slate-600 dark:text-slate-300">
                      موبايل التاجر:
                      <span dir="ltr" class="font-mono font-extrabold text-blue-600 dark:text-blue-400">{{ s.senderPhone || s.sender_phone || '—' }}</span>
                    </div>
                  </div>
                  <div>
                    <div class="font-bold text-slate-400">بيانات المستلم والعنوان</div>
                    <div class="mt-1 font-extrabold text-slate-900 dark:text-white">{{ getGovName(s.toGovId || s.to_gov_id) }}</div>
                    <div class="mt-0.5 font-bold text-slate-600 dark:text-slate-300">
                      موبايل المستلم:
                      <span dir="ltr" class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">{{ s.recipientPhone || s.recipient_phone || '—' }}</span>
                    </div>
                    <div class="mt-0.5 text-slate-500 dark:text-slate-400">{{ s.address || '—' }}</div>
                  </div>
                  <div>
                    <div class="font-bold text-slate-400">تفاصيل الطرد وملاحظات الستاف</div>
                    <div class="mt-1 flex flex-wrap items-center gap-1.5">
                      <span class="rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-extrabold text-orange-700 dark:text-orange-300">
                        {{ s.category || extractShipmentCategory(s.packageDescription || s.package_description) }}
                      </span>
                      <span class="font-bold text-slate-800 dark:text-slate-200">{{ s.packageDescription || s.package_description || 'طرد تجاري' }} ({{ s.weightKg || s.weight_kg || 1 }} كجم)</span>
                    </div>
                    <div class="mt-1 text-slate-600 dark:text-slate-300">{{ s.statusNote || s.status_note || 'لا توجد ملاحظات حالة' }}</div>
                    <div v-if="Array.isArray(s.followUps) && s.followUps.length" class="mt-2 space-y-1 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                      <div v-for="fu in s.followUps.slice(0, 3)" :key="fu.id" class="text-[11px] font-bold text-orange-700 dark:text-orange-300">
                        • {{ fu.note }} <span class="font-normal text-slate-400">({{ fu.by }})</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div class="font-bold text-slate-400">التكاليف والتكويد</div>
                    <div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-bold text-slate-700 dark:text-slate-200">
                      <span>الشحن: {{ s.shippingFee ?? s.shipping_fee ?? 0 }} ج.م</span>
                      <span>الوكيل: {{ s.agentCost ?? s.agent_cost ?? 0 }} ج.م</span>
                    </div>
                    <div class="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                        :class="s.isPacked || s.is_packed ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'"
                      >
                        {{ s.isPacked || s.is_packed ? `تم المسح (${s.scanCount || s.scan_count || 1})` : 'لم يُمسح بعد' }}
                      </span>
                      <span v-if="s.externalWaybill || s.external_waybill" dir="ltr" class="font-mono text-[11px] font-bold text-slate-500">
                        {{ s.externalWaybill || s.external_waybill }}
                      </span>
                    </div>
                    <div dir="ltr" class="mt-1 text-right font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      هاتف المندوب: {{ s.courierPhone || s.courier_phone || '—' }}
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </template>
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
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">اسم المستلم</label>
                <input v-model="editForm.recipientName" type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">هاتف المستلم</label>
                <input v-model="editForm.recipientPhone" type="text" dir="ltr" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">العنوان بالتفصيل</label>
              <input v-model="editForm.address" type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">سعر التحصيل (ج.م)</label>
                <input v-model.number="editForm.codAmount" type="number" min="0" dir="ltr" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">رسوم الشحن (ج.م)</label>
                <input v-model.number="editForm.shippingFee" type="number" min="0" dir="ltr" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">تكلفة الوكيل (ج.م)</label>
                <input v-model.number="editForm.agentCost" type="number" min="0" dir="ltr" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">اسم المندوب الموصل</label>
                <input v-model="editForm.courierName" type="text" placeholder="كابتن إسلام حسن" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">رقم تليفون المندوب</label>
                <input v-model="editForm.courierPhone" type="text" dir="ltr" placeholder="01145829103" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">حالة التسوية المالية</label>
                <select v-model="editForm.settlementStatus" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                  <option value="pending">قيد التسوية</option>
                  <option value="settled">تمت التسوية</option>
                </select>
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

    <!-- Per-Shipment Packaging Modal -->
    <div v-if="packagingTarget" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-navy-900">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
            إضافة تغليف للشحنة • <span dir="ltr" class="font-mono text-blue-600">{{ packagingTarget.trackingNumber || packagingTarget.tracking_number }}</span>
          </h2>
          <button type="button" class="text-sm font-bold text-slate-500" @click="packagingTarget = null">✕</button>
        </div>

        <form class="mt-4 space-y-4" @submit.prevent="submitShipmentPackaging">
          <div class="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:bg-navy-950 dark:text-slate-300">
            التاجر: <span class="font-extrabold text-slate-900 dark:text-white">{{ packagingTarget.senderName || packagingTarget.sender_name }}</span>
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">مادة التغليف</label>
            <select v-model="packagingForm.materialId" required class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="mat in packagingMaterials" :key="mat.id" :value="mat.id">
                {{ mat.name }} ({{ mat.unitPrice ?? mat.unit_price }} ج.م)
              </option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">الكمية</label>
              <input v-model.number="packagingForm.quantity" type="number" min="1" required class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">الإجمالي المخصوم</label>
              <div class="flex h-[42px] items-center rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 text-sm font-extrabold text-rose-700 dark:text-rose-300">
                {{ (Number(selectedPackagingMaterial?.unitPrice ?? selectedPackagingMaterial?.unit_price ?? 0) * (Number(packagingForm.quantity) || 1)) }} ج.م
              </div>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">ملاحظة (اختياري)</label>
            <input v-model="packagingForm.note" type="text" placeholder="مثال: تغليف إضافي للطلب" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          </div>

          <button type="submit" class="w-full rounded-xl bg-amber-600 py-3 text-sm font-bold text-white hover:bg-amber-500">
            تأكيد الخصم على حساب التاجر
          </button>
        </form>
      </div>
    </div>

    <WaybillQrModal :shipment="waybillShipment" @close="waybillShipment = null" />
  </DashboardShell>
</template>
