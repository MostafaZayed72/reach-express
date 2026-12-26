<script setup lang="ts">
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'إدارة الشحنات والمندوبين | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const shipments = ref<any[]>([])
const search = ref('')
const statusFilter = ref('all')
const waybillShipment = ref<any | null>(null)
const editTarget = ref<any | null>(null)
const toast = ref('')

const editForm = reactive({
  status: 'created' as ShipmentStatus,
  statusNote: '',
  courierName: '',
  courierPhone: '',
})

const allStatuses: ShipmentStatus[] = [
  'created',
  'picked_up',
  'in_hub',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'returned',
]

async function loadShipments() {
  const res = await $fetch<{ shipments: any[] }>('/api/shipments')
  shipments.value = res.shipments || []
}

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

function openEditModal(s: any) {
  editTarget.value = s
  editForm.status = s.status
  editForm.statusNote = s.statusNote || s.status_note || ''
  editForm.courierName = s.courierName || s.courier_name || ''
  editForm.courierPhone = s.courierPhone || s.courier_phone || ''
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
  <div class="py-10 sm:py-16">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
        {{ toast }}
      </div>

      <AdminNav />

      <!-- Controls -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900/70">
        <input
          v-model="search"
          type="text"
          placeholder="ابحث برقم التتبع، التاجر، أو المستلم..."
          class="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        />
        <select
          v-model="statusFilter"
          class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="all">جميع الحالات</option>
          <option v-for="st in allStatuses" :key="st" :value="st">{{ SHIPMENT_STATUS_META[st].label }}</option>
        </select>
        <button
          type="button"
          class="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-500"
          @click="syncExternal"
        >
          مزامنة تلقائية (Speedaf)
        </button>
      </div>

      <!-- Table -->
      <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
        <table class="w-full min-w-[980px] text-right text-sm">
          <thead class="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-navy-950/60 dark:text-slate-300">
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
            <tr v-for="s in filtered" :key="s.id" class="hover:bg-slate-50/70 dark:hover:bg-navy-950/40">
              <td class="px-5 py-4">
                <div dir="ltr" class="text-right font-mono font-extrabold text-blue-600 dark:text-blue-400">
                  {{ s.trackingNumber || s.tracking_number }}
                </div>
                <span
                  class="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="s.isPacked || s.is_packed ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'"
                >
                  {{ s.isPacked || s.is_packed ? `تم المسح (${s.scanCount || s.scan_count || 1})` : 'لم يُمسح بعد' }}
                </span>
              </td>
              <td class="px-5 py-4">
                <div class="font-bold text-slate-900 dark:text-white">{{ s.recipientName || s.recipient_name }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">
                  {{ s.senderName || s.sender_name }} ← {{ getGovName(s.toGovId || s.to_gov_id) }}
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="font-bold text-slate-800 dark:text-slate-200">
                  {{ s.courierName || s.courier_name || 'غير معين' }}
                </div>
                <div dir="ltr" class="text-right font-mono text-xs text-blue-600 dark:text-blue-400">
                  {{ s.courierPhone || s.courier_phone || '—' }}
                </div>
              </td>
              <td class="px-5 py-4">
                <span class="inline-block rounded-full border px-3 py-1 text-xs font-bold" :class="SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.badgeClass">
                  {{ SHIPMENT_STATUS_META[(s.status as ShipmentStatus)]?.label }}
                </span>
                <div v-if="s.statusNote || s.status_note" class="mt-1 max-w-[200px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {{ s.statusNote || s.status_note }}
                </div>
              </td>
              <td class="px-5 py-4 font-bold text-emerald-600 dark:text-emerald-400">
                {{ s.codAmount ?? s.cod_amount }} ج.م
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-400"
                    @click="openEditModal(s)"
                  >
                    تعديل / مندوب
                  </button>
                  <button
                    type="button"
                    class="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    @click="waybillShipment = s"
                  >
                    QR
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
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

      <WaybillQrModal :shipment="waybillShipment" @close="waybillShipment = null" />
    </div>
  </div>
</template>
