<script setup lang="ts">
import {
  EGYPT_GOVERNORATES,
  SERVICE_TYPES,
  SHIPMENT_STATUS_META,
  type ServiceType,
  type Shipment,
  type ShipmentStatus,
} from '~/data/shipping'
import { calculateShippingQuote, useShipments } from '~/composables/useShipments'

useSeoMeta({
  title: 'لوحة تحكم الراسل والحسابات | Reach Express ريتش إكسبريس',
  description: 'إدارة الشحنات، متابعات العملاء، حسابات الوكيل والتجار، وتغيير حالة الشحنة لحظياً.',
})

const route = useRoute()
const { shipments, updateStatus, addFollowUp, toggleSettlement, createShipment, resetDemoData } =
  useShipments()

const activeTab = ref<'shipments' | 'accounting'>('shipments')
const searchQuery = ref('')
const statusFilter = ref<string>('all')
const showNewModal = ref(false)
const waybillShipment = ref<Shipment | null>(null)
const followUpShipment = ref<Shipment | null>(null)
const newFollowUpNote = ref('')
const newFollowUpBy = ref('خدمة العملاء')
const toastMessage = ref('')

// Keep followUpShipment synced with reactive shipments
const activeFollowUpTarget = computed(() =>
  followUpShipment.value
    ? shipments.value.find((s) => s.id === followUpShipment.value!.id) || null
    : null
)

// New Shipment Form (Alexandria HQ default)
const form = reactive({
  senderName: 'متجر إيليت للأزياء',
  senderPhone: '01098452310',
  recipientName: '',
  recipientPhone: '',
  fromGovId: 'alexandria',
  toGovId: 'cairo',
  address: '',
  packageDescription: '',
  weightKg: 2,
  serviceType: 'standard' as ServiceType,
  codAmount: 850,
  pickupDate: '2026-12-21',
  pickupSlot: 'صباحي (9 ص - 1 م)' as 'صباحي (9 ص - 1 م)' | 'مسائي (2 م - 7 م)',
})

onMounted(() => {
  if (route.query.new === '1') {
    if (route.query.from) form.fromGovId = String(route.query.from)
    if (route.query.to) form.toGovId = String(route.query.to)
    if (route.query.weight) form.weightKg = Number(route.query.weight) || 2
    if (route.query.service) form.serviceType = String(route.query.service) as ServiceType
    if (route.query.cod) form.codAmount = Number(route.query.cod) || 0
    if (route.query.date) form.pickupDate = String(route.query.date)
    showNewModal.value = true
  }
})

const liveQuote = computed(() =>
  calculateShippingQuote(
    form.fromGovId,
    form.toGovId,
    form.weightKg,
    form.serviceType,
    form.codAmount
  )
)

const filteredShipments = computed(() => {
  return shipments.value.filter((s) => {
    const matchesStatus = statusFilter.value === 'all' || s.status === statusFilter.value
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return matchesStatus
    return (
      matchesStatus &&
      (s.trackingNumber.toLowerCase().includes(q) ||
        s.recipientName.toLowerCase().includes(q) ||
        s.senderName.toLowerCase().includes(q) ||
        s.recipientPhone.includes(q))
    )
  })
})

const stats = computed(() => {
  const total = shipments.value.length
  const delivered = shipments.value.filter((s) => s.status === 'delivered').length
  const active = shipments.value.filter(
    (s) => s.status !== 'delivered' && s.status !== 'returned'
  ).length
  const deliveredList = shipments.value.filter((s) => s.status === 'delivered')
  const totalCod = deliveredList.reduce((acc, s) => acc + s.codAmount, 0)
  const totalShippingRevenue = shipments.value
    .filter((s) => s.status !== 'returned')
    .reduce((acc, s) => acc + s.shippingFee, 0)
  const totalAgentCost = shipments.value
    .filter((s) => s.status !== 'returned' && s.isExternalAgent)
    .reduce((acc, s) => acc + (s.agentCost || 0), 0)
  const netProfit = totalShippingRevenue - totalAgentCost
  const pendingMerchantPayout = deliveredList
    .filter((s) => s.settlementStatus === 'pending')
    .reduce((acc, s) => acc + Math.max(0, s.codAmount - s.shippingFee), 0)

  return {
    total,
    delivered,
    active,
    totalCod,
    totalShippingRevenue,
    totalAgentCost,
    netProfit,
    pendingMerchantPayout,
  }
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

function notify(msg: string) {
  toastMessage.value = msg
  setTimeout(() => {
    toastMessage.value = ''
  }, 3500)
}

function handleStatusChange(shipment: Shipment, event: Event) {
  const newStatus = (event.target as HTMLSelectElement).value as ShipmentStatus
  updateStatus(shipment.id, newStatus)
  notify(`تم تحديث حالة الشحنة ${shipment.trackingNumber} إلى "${SHIPMENT_STATUS_META[newStatus].label}"`)
}

function handleAddFollowUp() {
  if (!activeFollowUpTarget.value || !newFollowUpNote.value.trim()) return
  addFollowUp(activeFollowUpTarget.value.id, newFollowUpNote.value, newFollowUpBy.value)
  newFollowUpNote.value = ''
  notify('تم حفظ ملاحظة المتابعة بنجاح')
}

function handleCreateShipment() {
  if (!form.recipientName.trim() || !form.recipientPhone.trim() || !form.address.trim()) {
    notify('يرجى إدخال اسم المستلم ورقم الهاتف والعنوان')
    return
  }
  const created = createShipment({ ...form })
  showNewModal.value = false
  waybillShipment.value = created
  notify(`تم إنشاء الشحنة بنجاح برقم تتبع ${created.trackingNumber}`)
  form.recipientName = ''
  form.recipientPhone = ''
  form.address = ''
  form.packageDescription = ''
}

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}
</script>

<template>
  <div class="py-10 sm:py-16">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Toast -->
      <div
        v-if="toastMessage"
        class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl border border-emerald-400/40 bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl"
      >
        {{ toastMessage }}
      </div>

      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="text-xs font-bold text-orange-600 dark:text-orange-400">
            إدارة التشغيل • الإسكندرية (مباشر) ووكيل المحافظات
          </span>
          <h1 class="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            لوحة تحكم الراسل والحسابات والمتابعات
          </h1>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <NuxtLink
            to="/portal"
            class="rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-500/20 dark:text-blue-300"
          >
            بوابة التاجر (رفع شيت)
          </NuxtLink>
          <button
            type="button"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-slate-300 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-300"
            @click="resetDemoData(); notify('تم استعادة الشحنات الافتراضية')"
          >
            إعادة تعيين
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 transition hover:brightness-110"
            @click="showNewModal = true"
          >
            <span>+ شحنة جديدة</span>
          </button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="mt-7 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          class="rounded-xl px-5 py-2.5 text-sm font-bold transition"
          :class="
            activeTab === 'shipments'
              ? 'bg-navy-950 text-white shadow-sm dark:bg-orange-500'
              : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-navy-900 dark:text-slate-300'
          "
          @click="activeTab = 'shipments'"
        >
          إدارة الشحنات ومتابعة العملاء ({{ shipments.length }})
        </button>
        <button
          type="button"
          class="rounded-xl px-5 py-2.5 text-sm font-bold transition"
          :class="
            activeTab === 'accounting'
              ? 'bg-navy-950 text-white shadow-sm dark:bg-orange-500'
              : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-navy-900 dark:text-slate-300'
          "
          @click="activeTab = 'accounting'"
        >
          الحسابات والتسويات المالية (التجار والوكيل)
        </button>
      </div>

      <!-- TAB 1: SHIPMENTS & FOLLOW-UPS -->
      <template v-if="activeTab === 'shipments'">
        <!-- KPI Cards -->
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي الشحنات</div>
            <div class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{{ stats.total }}</div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">شحنات نشطة قيد التنفيذ</div>
            <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">{{ stats.active }}</div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">تم التسليم بنجاح</div>
            <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ stats.delivered }}</div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">تحصيل COD المحصل</div>
            <div class="mt-2 text-3xl font-extrabold text-orange-600 dark:text-orange-400">{{ stats.totalCod }} ج.م</div>
          </div>
        </div>

        <!-- Filters -->
        <div class="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-navy-900/70">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="ابحث برقم التتبع، اسم المستلم، التاجر، أو رقم الهاتف..."
            class="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
          <select
            v-model="statusFilter"
            class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          >
            <option value="all">جميع الحالات</option>
            <option v-for="st in allStatuses" :key="st" :value="st">
              {{ SHIPMENT_STATUS_META[st].label }}
            </option>
          </select>
        </div>

        <!-- Table -->
        <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
          <table class="w-full min-w-[980px] text-right text-sm">
            <thead class="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-navy-950/60 dark:text-slate-300">
              <tr>
                <th class="px-5 py-4">رقم التتبع</th>
                <th class="px-5 py-4">الراسل / المستلم</th>
                <th class="px-5 py-4">نطاق التنفيذ</th>
                <th class="px-5 py-4">التحصيل والشحن</th>
                <th class="px-5 py-4">تغيير الحالة</th>
                <th class="px-5 py-4">متابعات وإجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr
                v-for="s in filteredShipments"
                :key="s.id"
                class="transition hover:bg-slate-50/70 dark:hover:bg-navy-950/40"
              >
                <td class="px-5 py-4">
                  <NuxtLink
                    :to="`/track?code=${s.trackingNumber}`"
                    dir="ltr"
                    class="font-mono text-sm font-extrabold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {{ s.trackingNumber }}
                  </NuxtLink>
                  <div class="mt-1 text-[11px] text-slate-400">{{ s.pickupDate }}</div>
                </td>
                <td class="px-5 py-4">
                  <div class="font-bold text-slate-900 dark:text-white">{{ s.recipientName }}</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400">
                    من: {{ s.senderName }} • <span dir="ltr">{{ s.recipientPhone }}</span>
                  </div>
                </td>
                <td class="px-5 py-4">
                  <div class="font-semibold text-slate-800 dark:text-slate-200">
                    {{ getGovName(s.fromGovId) }} ← {{ getGovName(s.toGovId) }}
                  </div>
                  <span
                    class="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    :class="
                      s.isExternalAgent
                        ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    "
                  >
                    {{ s.isExternalAgent ? 'عبر وكيل المحافظات' : 'توصيل مباشر (الإسكندرية)' }}
                  </span>
                </td>
                <td class="px-5 py-4">
                  <div class="font-bold text-emerald-600 dark:text-emerald-400">{{ s.codAmount }} ج.م COD</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400">شحن: {{ s.shippingFee }} ج.م</div>
                </td>
                <td class="px-5 py-4">
                  <select
                    :value="s.status"
                    class="rounded-xl border px-3 py-1.5 text-xs font-bold outline-none transition"
                    :class="SHIPMENT_STATUS_META[s.status].badgeClass"
                    @change="handleStatusChange(s, $event)"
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
                <td class="px-5 py-4">
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      class="rounded-lg bg-orange-500/10 px-2.5 py-1.5 text-xs font-bold text-orange-600 transition hover:bg-orange-500/20 dark:text-orange-400"
                      @click="followUpShipment = s"
                    >
                      متابعة ({{ s.followUps?.length || 0 }})
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-500 hover:text-orange-600 dark:border-slate-700 dark:text-slate-200"
                      @click="waybillShipment = s"
                    >
                      البوليصة
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- TAB 2: ACCOUNTING & SETTLEMENTS -->
      <template v-else>
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي إيرادات الشحن</div>
            <div class="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">
              {{ stats.totalShippingRevenue }} ج.م
            </div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">مستحقات وكيل المحافظات</div>
            <div class="mt-2 text-3xl font-extrabold text-purple-600 dark:text-purple-400">
              {{ stats.totalAgentCost }} ج.م
            </div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">صافي ربح ريتش إكسبريس</div>
            <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {{ stats.netProfit }} ج.م
            </div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">مستحقات التجار قيد التسوية</div>
            <div class="mt-2 text-3xl font-extrabold text-orange-600 dark:text-orange-400">
              {{ stats.pendingMerchantPayout }} ج.م
            </div>
          </div>
        </div>

        <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
          <table class="w-full min-w-[920px] text-right text-sm">
            <thead class="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-600 dark:border-slate-800 dark:bg-navy-950/60 dark:text-slate-300">
              <tr>
                <th class="px-5 py-4">رقم التتبع والتاجر</th>
                <th class="px-5 py-4">التحصيل (COD)</th>
                <th class="px-5 py-4">رسوم الشحن</th>
                <th class="px-5 py-4">حصة الوكيل</th>
                <th class="px-5 py-4">صافي ربحنا</th>
                <th class="px-5 py-4">صافي مستحق التاجر</th>
                <th class="px-5 py-4">التسوية</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr v-for="s in shipments" :key="`acc-${s.id}`" class="transition hover:bg-slate-50/70 dark:hover:bg-navy-950/40">
                <td class="px-5 py-4">
                  <div dir="ltr" class="text-right font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                    {{ s.trackingNumber }}
                  </div>
                  <div class="font-bold text-slate-900 dark:text-white">{{ s.senderName }}</div>
                </td>
                <td class="px-5 py-4 font-bold text-slate-900 dark:text-white">{{ s.codAmount }} ج.م</td>
                <td class="px-5 py-4 font-semibold text-blue-600 dark:text-blue-400">{{ s.shippingFee }} ج.م</td>
                <td class="px-5 py-4 font-semibold text-purple-600 dark:text-purple-400">
                  {{ s.isExternalAgent ? `${s.agentCost} ج.م` : '0 (مباشر)' }}
                </td>
                <td class="px-5 py-4 font-bold text-emerald-600 dark:text-emerald-400">
                  {{ s.shippingFee - (s.agentCost || 0) }} ج.م
                </td>
                <td class="px-5 py-4 font-extrabold text-orange-600 dark:text-orange-400">
                  {{ Math.max(0, s.codAmount - s.shippingFee) }} ج.م
                </td>
                <td class="px-5 py-4">
                  <button
                    type="button"
                    class="rounded-xl border px-3 py-1.5 text-xs font-bold transition"
                    :class="
                      s.settlementStatus === 'settled'
                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                    "
                    @click="toggleSettlement(s.id); notify('تم تحديث حالة التسوية المالية')"
                  >
                    {{ s.settlementStatus === 'settled' ? 'تمت التسوية ✓' : 'تسوية الحساب الآن' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- Customer Follow-up Modal -->
      <div
        v-if="activeFollowUpTarget"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      >
        <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 class="text-lg font-bold text-slate-900 dark:text-white">
                سجل متابعة العميل • <span dir="ltr" class="font-mono text-blue-600 dark:text-blue-400">{{ activeFollowUpTarget.trackingNumber }}</span>
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                المستلم: {{ activeFollowUpTarget.recipientName }} ({{ activeFollowUpTarget.recipientPhone }})
              </p>
            </div>
            <button type="button" class="rounded-lg px-2.5 py-1 text-sm font-bold text-slate-500" @click="followUpShipment = null">
              ✕
            </button>
          </div>

          <form class="mt-4 space-y-3" @submit.prevent="handleAddFollowUp">
            <textarea
              v-model="newFollowUpNote"
              rows="2"
              required
              placeholder="أضف ملاحظة متابعة (مثال: تم الاتصال بالعميل وتأكيد الاستلام غداً صباحاً)..."
              class="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
            <div class="flex items-center justify-between gap-3">
              <input
                v-model="newFollowUpBy"
                type="text"
                placeholder="اسم الموظف"
                class="w-40 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
              <button
                type="submit"
                class="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white transition hover:bg-orange-400"
              >
                حفظ المتابعة
              </button>
            </div>
          </form>

          <div class="mt-6 space-y-3">
            <div v-if="activeFollowUpTarget.followUps?.length">
              <div
                v-for="fu in activeFollowUpTarget.followUps"
                :key="fu.id"
                class="mb-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-navy-950/70"
              >
                <div class="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span class="font-bold text-blue-600 dark:text-blue-400">{{ fu.by }}</span>
                  <span dir="ltr" class="font-mono">{{ fu.timestamp }}</span>
                </div>
                <p class="mt-1.5 text-sm text-slate-800 dark:text-slate-200">{{ fu.note }}</p>
              </div>
            </div>
            <p v-else class="text-center text-xs text-slate-400">لا توجد متابعات مسجلة لهذه الشحنة بعد.</p>
          </div>
        </div>
      </div>

      <!-- Create New Shipment Modal -->
      <div
        v-if="showNewModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      >
        <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 class="text-xl font-bold text-slate-900 dark:text-white">إنشاء شحنة جديدة وإصدار رقم تتبع</h2>
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              @click="showNewModal = false"
            >
              ✕
            </button>
          </div>

          <form class="mt-5 space-y-4" @submit.prevent="handleCreateShipment">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">اسم الراسل / المتجر</label>
                <input v-model="form.senderName" required type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">هاتف الراسل</label>
                <input v-model="form.senderPhone" required type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">اسم المرسل إليه *</label>
                <input v-model="form.recipientName" required type="text" placeholder="مثال: كريم محمد" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">هاتف المرسل إليه *</label>
                <input v-model="form.recipientPhone" required type="text" placeholder="010XXXXXXXX" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">من محافظة</label>
                <select v-model="form.fromGovId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                  <option v-for="g in EGYPT_GOVERNORATES" :key="g.id" :value="g.id">{{ g.name }}</option>
                </select>
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">إلى محافظة</label>
                <select v-model="form.toGovId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                  <option v-for="g in EGYPT_GOVERNORATES" :key="g.id" :value="g.id">{{ g.name }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">العنوان بالتفصيل *</label>
              <input v-model="form.address" required type="text" placeholder="الحي، الشارع، رقم العمارة والشقة" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">الوزن (كجم)</label>
                <input v-model.number="form.weightKg" type="number" min="0.5" step="0.5" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">مبلغ التحصيل COD (ج.م)</label>
                <input v-model.number="form.codAmount" type="number" min="0" step="10" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">نوع الخدمة</label>
                <select v-model="form.serviceType" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                  <option v-for="srv in SERVICE_TYPES" :key="srv.id" :value="srv.id">{{ srv.label }}</option>
                </select>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">تاريخ الاستلام (Calendar)</label>
                <input v-model="form.pickupDate" type="date" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">فترة الاستلام</label>
                <select v-model="form.pickupSlot" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                  <option value="صباحي (9 ص - 1 م)">صباحي (9 ص - 1 م)</option>
                  <option value="مسائي (2 م - 7 م)">مسائي (2 م - 7 م)</option>
                </select>
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">وصف المحتويات</label>
              <input v-model="form.packageDescription" type="text" placeholder="مثال: طرد ملابس، أجهزة إلكترونية..." class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>

            <div class="flex items-center justify-between rounded-2xl bg-navy-950 p-4 text-white">
              <div>
                <div class="text-xs text-slate-300">
                  {{ liveQuote.isExternalAgent ? 'تنفيذ عبر وكيل المحافظات' : 'تنفيذ مباشر داخل الإسكندرية' }}
                </div>
                <div class="text-xl font-extrabold text-orange-400">{{ liveQuote.totalFee }} ج.م</div>
              </div>
              <button
                type="submit"
                class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg"
              >
                تأكيد وإصدار البوليصة
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Waybill Preview Modal -->
      <div
        v-if="waybillShipment"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      >
        <div class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-200 pb-4">
            <div class="flex items-center gap-3">
              <img src="/images/logo.jpg" alt="Reach Express" class="h-10 w-10 rounded-full object-cover" />
              <div>
                <div class="text-sm font-extrabold text-navy-950">REACH EXPRESS</div>
                <div class="text-[11px] font-semibold text-orange-600">بوليصة شحن رسمية</div>
              </div>
            </div>
            <button type="button" class="text-sm font-bold text-slate-500" @click="waybillShipment = null">✕</button>
          </div>

          <div class="mt-4 rounded-2xl bg-slate-100 p-4 text-center">
            <div class="text-xs text-slate-500">رقم تتبع المرسل إليه</div>
            <div dir="ltr" class="mt-1 font-mono text-2xl font-extrabold tracking-widest text-navy-950">
              {{ waybillShipment.trackingNumber }}
            </div>
            <div class="mt-2 flex justify-center gap-1" aria-hidden="true">
              <span v-for="n in 24" :key="n" class="h-8 bg-slate-900" :style="{ width: n % 3 === 0 ? '3px' : '1.5px' }" />
            </div>
          </div>

          <div class="mt-4 space-y-2.5 text-xs">
            <div class="flex justify-between">
              <span class="text-slate-500">الراسل:</span>
              <span class="font-bold">{{ waybillShipment.senderName }} ({{ getGovName(waybillShipment.fromGovId) }})</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">المرسل إليه:</span>
              <span class="font-bold">{{ waybillShipment.recipientName }} ({{ getGovName(waybillShipment.toGovId) }})</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">العنوان:</span>
              <span class="max-w-[260px] text-left font-medium">{{ waybillShipment.address }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">المطلوب تحصيله (COD):</span>
              <span class="text-sm font-extrabold text-emerald-700">{{ waybillShipment.codAmount }} ج.م</span>
            </div>
          </div>

          <div class="mt-6 flex gap-3">
            <NuxtLink
              :to="`/track?code=${waybillShipment.trackingNumber}`"
              class="flex-1 rounded-xl bg-blue-600 py-2.5 text-center text-xs font-bold text-white hover:bg-blue-500"
            >
              فتح صفحة التتبع
            </NuxtLink>
            <button
              type="button"
              class="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              @click="waybillShipment = null"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
