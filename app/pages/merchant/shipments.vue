<script setup lang="ts">
import { EGYPT_GOVERNORATES, SERVICE_TYPES, SHIPMENT_CATEGORIES, SHIPMENT_STATUS_META, extractShipmentCategory, type ServiceType, type ShipmentStatus } from '~/data/shipping'
import { useAuth } from '~/composables/useAuth'
import { useRealtimeShipments } from '~/composables/useRealtimeShipments'
import type { PeriodOption } from '~/components/DateRangeFilter.vue'

useSeoMeta({
  title: 'شحنات التاجر وطباعة البوالص | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()
const shipments = ref<any[]>([])
const period = ref<PeriodOption>('all')
const fromDate = ref('2026-12-01')
const toDate = ref('2026-12-31')
const categoryFilter = ref('all')
const currentPage = ref(1)
const pageSize = ref(10)
const showCreateModal = ref(false)

const filteredShipments = computed(() => {
  if (categoryFilter.value === 'all') return shipments.value
  return shipments.value.filter(
    (s) => (s.category || extractShipmentCategory(s.packageDescription || s.package_description)) === categoryFilter.value
  )
})

const paginatedShipments = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredShipments.value.slice(start, start + pageSize.value)
})
const waybillShipment = ref<any | null>(null)
const toast = ref('')

const form = reactive({
  recipientName: '',
  recipientPhone: '',
  toGovId: 'cairo',
  address: '',
  category: 'ملابس',
  packageDescription: '',
  weightKg: 2,
  serviceType: 'standard' as ServiceType,
  codAmount: 850,
  pickupDate: '2026-12-26',
})

async function loadShipments(silent = false) {
  const params: Record<string, string> = { period: period.value }
  if (period.value === 'custom') {
    params.from = fromDate.value
    params.to = toDate.value
  }
  const res = await $fetch<{ shipments: any[] }>('/api/shipments', {
    params,
    headers: silent ? { 'x-silent-loader': '1' } : undefined,
  })
  shipments.value = res.shipments || []
  if (!silent) currentPage.value = 1
}

useRealtimeShipments(() => {
  if (user.value) loadShipments(true)
})

watch([period, fromDate, toDate], () => {
  if (user.value) loadShipments()
})

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  if (user.value.role !== 'merchant') return navigateTo('/admin/shipments')
  await loadShipments()
})

async function createSingle() {
  const res = await $fetch<{ shipments: any[] }>('/api/shipments', {
    method: 'POST',
    body: { items: [form] },
  })
  showCreateModal.value = false
  waybillShipment.value = res.shipments[0]
  toast.value = `تم إنشاء الشحنة برقم ${res.shipments[0].trackingNumber}`
  setTimeout(() => (toast.value = ''), 3500)
  form.recipientName = ''
  form.recipientPhone = ''
  form.address = ''
  form.packageDescription = ''
  await loadShipments()
}

async function handleCsvUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const text = await file.text()
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return

  const items = lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim())
    const gov = EGYPT_GOVERNORATES.find((g) => g.name.includes(cols[2] || ''))?.id || 'cairo'
    return {
      recipientName: cols[0] || 'عميل',
      recipientPhone: cols[1] || '01000000000',
      toGovId: gov,
      address: cols[3] || 'العنوان غير محدد',
      packageDescription: cols[4] || 'طرد تجاري',
      weightKg: Number(cols[5]) || 2,
      codAmount: Number(cols[6]) || 0,
    }
  })

  await $fetch('/api/shipments', { method: 'POST', body: { items } })
  toast.value = `تم رفع ${items.length} شحنات بنجاح`
  setTimeout(() => (toast.value = ''), 3500)
  await loadShipments()
}

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}

function exportSpeedafExcel() {
  const ok = exportShipmentsToSpeedafExcel(filteredShipments.value, 'merchant-speedaf-orders')
  if (!ok) {
    toast.value = 'لا توجد شحنات مطابقة للتصدير'
    setTimeout(() => (toast.value = ''), 3000)
    return
  }
  toast.value = `تم تصدير ${filteredShipments.value.length} شحنة لشيت سبيداف بنجاح`
  setTimeout(() => (toast.value = ''), 3500)
}
</script>

<template>
  <DashboardShell mode="merchant" title="شحناتي وبوالص الـ QR Code" subtitle="متابعة حالة الشحنات، بيانات المندوب، وطباعة البوالص">
    <template #actions>
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-500"
          @click="exportSpeedafExcel"
        >
          تصدير شيت Speedaf (Excel)
        </button>
        <label class="cursor-pointer rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-500/20 dark:text-blue-300">
          <span>رفع شيت CSV</span>
          <input type="file" accept=".csv" class="hidden" @change="handleCsvUpload" />
        </label>
        <button
          type="button"
          class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow"
          @click="showCreateModal = true"
        >
          + شحنة جديدة
        </button>
      </div>
    </template>

    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

    <div class="space-y-3">
      <DateRangeFilter
        v-model:period="period"
        v-model:from-date="fromDate"
        v-model:to-date="toDate"
      />
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-navy-900/70">
        <span class="text-xs font-extrabold text-slate-600 dark:text-slate-300">تصفية حسب قسم / نوع الشحنة:</span>
        <select
          v-model="categoryFilter"
          class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          @change="currentPage = 1"
        >
          <option value="all">جميع التصنيفات</option>
          <option v-for="cat in SHIPMENT_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>

    <!-- Mobile Cards View (< md) -->
    <div class="mt-4 space-y-3 md:hidden">
      <div
        v-for="s in paginatedShipments"
        :key="`ms-${s.id}`"
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-navy-900/80"
      >
        <div class="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
          <span dir="ltr" class="font-mono text-sm font-extrabold text-blue-600 dark:text-blue-400">
            {{ s.trackingNumber || s.tracking_number }}
          </span>
          <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold" :class="SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.badgeClass">
            {{ SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.shortLabel }}
          </span>
        </div>
        <div class="mt-2.5 space-y-1 text-xs">
          <div class="font-extrabold text-slate-900 dark:text-white">
            {{ s.recipientName || s.recipient_name }} • {{ getGovName(s.toGovId || s.to_gov_id) }}
          </div>
          <div class="font-semibold text-slate-600 dark:text-slate-300">
            المندوب: {{ s.courierName || s.courier_name || 'بانتظار التعيين' }}
          </div>
          <div class="flex items-center justify-between pt-2">
            <span dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              {{ Number(s.codAmount ?? s.cod_amount ?? 0).toLocaleString('en-US') }} EGP
            </span>
            <button type="button" class="rounded-xl bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-600 dark:text-orange-400" @click="waybillShipment = s">
              QR بوليصة
            </button>
          </div>
        </div>
      </div>
      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900">
        <PaginationBar v-model:current-page="currentPage" v-model:page-size="pageSize" :total-items="shipments.length" />
      </div>
    </div>

    <!-- Shipments Table (>= md) -->
    <div class="mt-6 hidden overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-800 dark:bg-navy-900/70">
        <table class="w-full min-w-[920px] text-right text-sm">
          <thead class="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-navy-950/60 dark:text-slate-300">
            <tr>
              <th class="px-5 py-4">رقم التتبع</th>
              <th class="px-5 py-4">المستلم والمحافظة</th>
              <th class="px-5 py-4">المندوب المخصص للأوردر</th>
              <th class="px-5 py-4">الحالة والملاحظة</th>
              <th class="px-5 py-4">التحصيل</th>
              <th class="px-5 py-4">البوليصة</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="s in paginatedShipments" :key="s.id" class="hover:bg-slate-50/70 dark:hover:bg-navy-950/40">
              <td class="px-5 py-4">
                <span dir="ltr" class="font-mono font-extrabold text-blue-600 dark:text-blue-400">
                  {{ s.trackingNumber || s.tracking_number }}
                </span>
                <div class="text-[11px] text-slate-400">{{ s.pickupDate || s.pickup_date }}</div>
                <span class="mt-1 inline-block rounded-full bg-orange-500/10 px-2 py-0.5 text-[10px] font-extrabold text-orange-700 dark:text-orange-300">
                  {{ s.category || extractShipmentCategory(s.packageDescription || s.package_description) }}
                </span>
              </td>
              <td class="px-5 py-4">
                <div class="font-bold text-slate-900 dark:text-white">{{ s.recipientName || s.recipient_name }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">
                  {{ getGovName(s.toGovId || s.to_gov_id) }} • <span dir="ltr">{{ s.recipientPhone || s.recipient_phone }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="font-bold text-slate-800 dark:text-slate-200">
                  {{ s.courierName || s.courier_name || 'بانتظار التعيين' }}
                </div>
                <div v-if="s.courierPhone || s.courier_phone" dir="ltr" class="text-right font-mono text-xs text-blue-600 dark:text-blue-400">
                  {{ s.courierPhone || s.courier_phone }}
                </div>
              </td>
              <td class="px-5 py-4">
                <span
                  class="inline-block rounded-full border px-3 py-1 text-xs font-bold"
                  :class="SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.badgeClass"
                >
                  {{ SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.label }}
                </span>
                <div v-if="s.statusNote || s.status_note" class="mt-1 max-w-[220px] text-[11px] text-slate-500 dark:text-slate-400">
                  {{ s.statusNote || s.status_note }}
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="font-extrabold text-slate-900 dark:text-white">
                  تحصيل: {{ s.codAmount ?? s.cod_amount }} ج.م
                </div>
                <div class="text-xs font-bold text-slate-500 dark:text-slate-400">
                  شحن: {{ s.shippingFee ?? s.shipping_fee }} ج.م
                </div>
                <div
                  v-if="s.status === 'delivered'"
                  class="mt-0.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400"
                >
                  صافي مضاف للرصيد: {{ Math.max(0, (s.codAmount ?? s.cod_amount) - (s.shippingFee ?? s.shipping_fee)) }} ج.م
                </div>
                <div
                  v-else-if="s.status === 'returned'"
                  class="mt-0.5 text-xs font-extrabold"
                  :class="s.returnFee > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'"
                >
                  {{ s.returnFee > 0 ? `مصاريف مرتجع (50%): -${s.returnFee} ج.م` : 'دفع العميل الشحن (0 ج.م مصاريف)' }}
                </div>
              </td>
              <td class="px-5 py-4">
                <button
                  type="button"
                  class="rounded-xl bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-600 hover:bg-orange-500/25 dark:text-orange-400"
                  @click="waybillShipment = s"
                >
                  QR بوليصة
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <PaginationBar
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total-items="filteredShipments.length"
        />
      </div>

      <!-- Create Single Modal -->
      <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">إنشاء شحنة جديدة</h2>
            <button type="button" class="text-sm font-bold text-slate-500" @click="showCreateModal = false">✕</button>
          </div>
          <form class="mt-4 space-y-3" @submit.prevent="createSingle">
            <input v-model="form.recipientName" required type="text" placeholder="اسم المستلم *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <input v-model="form.recipientPhone" required type="text" placeholder="هاتف المستلم *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <select v-model="form.toGovId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="g in EGYPT_GOVERNORATES" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
            <input v-model="form.address" required type="text" placeholder="العنوان بالتفصيل *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <div class="grid grid-cols-2 gap-3">
              <input v-model.number="form.weightKg" type="number" min="0.5" step="0.5" placeholder="الوزن كجم" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              <input v-model.number="form.codAmount" type="number" min="0" step="10" placeholder="التحصيل COD" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <select v-model="form.serviceType" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="srv in SERVICE_TYPES" :key="srv.id" :value="srv.id">{{ srv.label }}</option>
            </select>
            <select v-model="form.category" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="cat in SHIPMENT_CATEGORIES" :key="cat" :value="cat">تصنيف الشحنة: {{ cat }}</option>
            </select>
            <input v-model="form.packageDescription" type="text" placeholder="وصف المحتويات" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <button type="submit" class="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-400">
              تأكيد وإصدار بوليصة QR
            </button>
          </form>
        </div>
      </div>

      <!-- QR Waybill Modal -->
      <WaybillQrModal :shipment="waybillShipment" @close="waybillShipment = null" />
  </DashboardShell>
</template>
