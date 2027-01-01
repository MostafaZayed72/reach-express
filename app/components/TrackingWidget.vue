<script setup lang="ts">
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'
import { useShipments } from '~/composables/useShipments'

const props = withDefaults(
  defineProps<{
    initialCode?: string
  }>(),
  { initialCode: 'EG021113636268' }
)

const { shipments, findByTracking } = useShipments()

const trackingInput = ref(props.initialCode)
const serverShipment = ref<any | null>(null)
const activeShipment = computed(() => serverShipment.value || findByTracking(trackingInput.value))
const copied = ref(false)

async function fetchServerTracking(code: string) {
  const clean = code.trim().toUpperCase()
  if (!clean) {
    serverShipment.value = null
    return
  }
  try {
    const res = await $fetch<{ shipment: any | null }>('/api/shipments', {
      params: { tracking: clean },
    })
    serverShipment.value = res.shipment
  } catch {
    serverShipment.value = null
  }
}

watch(
  trackingInput,
  (val) => {
    fetchServerTracking(val)
  },
  { immediate: true }
)

watch(
  () => props.initialCode,
  (val) => {
    if (val) trackingInput.value = val
  }
)

const orderedSteps: ShipmentStatus[] = [
  'created',
  'picked_up',
  'in_hub',
  'in_transit',
  'out_for_delivery',
  'delivered',
]

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}

function copyTrackingLink(code: string) {
  if (!import.meta.client) return
  const url = `${window.location.origin}/track?code=${code}`
  navigator.clipboard?.writeText(url)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 2000)
}
</script>

<template>
  <div class="space-y-6">
    <!-- Search Bar + Sample Chips -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-navy-900/70"
    >
      <form class="flex flex-col gap-3 sm:flex-row" @submit.prevent>
        <div class="relative flex-1">
          <input
            v-model="trackingInput"
            type="text"
            dir="ltr"
            placeholder="أدخل رقم التتبع مثل: RE-849201"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-left text-base font-bold tracking-wider text-slate-900 uppercase outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>
        <button
          type="submit"
          class="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/20 transition hover:brightness-110"
        >
          <span>تتبع الشحنة الآن</span>
        </button>
      </form>

      <!-- Quick sample tracking numbers -->
      <div class="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span class="font-semibold text-slate-500 dark:text-slate-400">أرقام تتبع تجريبية:</span>
        <button
          v-for="sample in shipments.slice(0, 5)"
          :key="sample.id"
          type="button"
          dir="ltr"
          class="rounded-full border px-3 py-1 font-mono font-semibold transition"
          :class="
            trackingInput.toUpperCase() === sample.trackingNumber
              ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-400'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-400 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-300'
          "
          @click="trackingInput = sample.trackingNumber"
        >
          {{ sample.trackingNumber }}
        </button>
      </div>
    </div>

    <!-- Result Card -->
    <div
      v-if="activeShipment"
      class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-navy-900/70"
    >
      <!-- Top Summary -->
      <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
        <div>
          <div class="flex flex-wrap items-center gap-3">
            <span dir="ltr" class="font-mono text-2xl font-extrabold text-navy-950 dark:text-white">
              {{ activeShipment.trackingNumber }}
            </span>
            <span
              class="rounded-full border px-3.5 py-1 text-xs font-bold"
              :class="SHIPMENT_STATUS_META[activeShipment.status].badgeClass"
            >
              {{ SHIPMENT_STATUS_META[activeShipment.status].label }}
            </span>
          </div>
          <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {{ activeShipment.packageDescription }} • {{ activeShipment.weightKg }} كجم
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
            @click="copyTrackingLink(activeShipment.trackingNumber)"
          >
            <span>{{ copied ? 'تم نسخ رابط التتبع ✓' : 'نسخ رابط التتبع للمستلم' }}</span>
          </button>
          <NuxtLink
            to="/dashboard"
            class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-500"
          >
            <span>تغيير الحالة من الداشبورد</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Vertical 6-Step Tracking Path -->
      <div v-if="activeShipment.status !== 'returned'" class="my-8">
        <h3 class="mb-4 text-base font-bold text-slate-900 dark:text-white">مسار الشحنة</h3>
        <div class="relative space-y-5 border-r-2 border-slate-200 pr-6 dark:border-slate-700">
          <div
            v-for="(stepKey, idx) in orderedSteps"
            :key="stepKey"
            class="relative flex items-start justify-between gap-4 rounded-2xl border p-4 transition-all"
            :class="
              idx === (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                ? 'border-orange-500/50 bg-orange-500/5 shadow-sm'
                : idx < (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-slate-100 bg-slate-50/50 opacity-70 dark:border-slate-800 dark:bg-navy-950/40'
            "
          >
            <span
              class="absolute -right-[37px] top-4 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all"
              :class="
                idx === (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                  ? 'border-orange-500 bg-orange-500 text-white ring-4 ring-orange-500/20'
                  : idx < (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-navy-900'
              "
            >
              {{ idx <= (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0) ? '✓' : idx + 1 }}
            </span>

            <div class="min-w-0 flex-1">
              <div class="text-sm font-extrabold text-slate-900 dark:text-white">
                {{ SHIPMENT_STATUS_META[stepKey].label }}
              </div>
              <p class="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {{ SHIPMENT_STATUS_META[stepKey].description }}
              </p>
            </div>

            <span
              class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
              :class="
                idx === (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                  ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                  : idx < (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              "
            >
              {{
                idx === (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                  ? 'المرحلة الحالية'
                  : idx < (SHIPMENT_STATUS_META[activeShipment.status]?.stepIndex ?? 0)
                    ? 'مكتمل'
                    : 'قادم'
              }}
            </span>
          </div>
        </div>
      </div>

      <!-- Details Grid -->
      <div class="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-navy-950/60">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">الراسل</div>
          <div class="mt-1 text-sm font-bold text-slate-900 dark:text-white">{{ activeShipment.senderName }}</div>
          <div class="text-xs text-blue-600 dark:text-blue-400">{{ getGovName(activeShipment.fromGovId) }}</div>
        </div>
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">المرسل إليه</div>
          <div class="mt-1 text-sm font-bold text-slate-900 dark:text-white">{{ activeShipment.recipientName }}</div>
          <div class="text-xs text-orange-600 dark:text-orange-400">{{ getGovName(activeShipment.toGovId) }}</div>
        </div>
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">المندوب المسؤول</div>
          <div class="mt-1 text-sm font-bold text-slate-900 dark:text-white">{{ activeShipment.courierName }}</div>
          <div dir="ltr" class="text-right text-xs text-slate-500 dark:text-slate-400">{{ activeShipment.courierPhone }}</div>
        </div>
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">التحصيل النقدي (COD)</div>
          <div class="mt-1 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
            {{ activeShipment.codAmount }} ج.م
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400">التسليم المتوقع: {{ activeShipment.expectedDeliveryDate }}</div>
        </div>
      </div>

      <!-- History Timeline -->
      <div class="mt-8">
        <h3 class="text-base font-bold text-slate-900 dark:text-white">سجل تحركات الشحنة</h3>
        <div class="mt-4 space-y-4 border-r-2 border-blue-500/30 pr-5">
          <div
            v-for="(ev, i) in [...activeShipment.history].reverse()"
            :key="i"
            class="relative"
          >
            <span
              class="absolute -right-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-navy-900"
              :class="i === 0 ? 'bg-orange-500 ring-4 ring-orange-500/20' : 'bg-blue-500'"
            />
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-sm font-bold text-slate-900 dark:text-white">{{ ev.title }}</div>
              <time dir="ltr" class="font-mono text-xs text-slate-500 dark:text-slate-400">{{ ev.timestamp }}</time>
            </div>
            <div class="mt-0.5 text-xs font-medium text-blue-600 dark:text-blue-400">{{ ev.location }}</div>
            <p v-if="ev.note" class="mt-1 text-xs text-slate-600 dark:text-slate-300">{{ ev.note }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Not Found -->
    <div
      v-else
      class="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-navy-900/50"
    >
      <div class="text-lg font-bold text-slate-900 dark:text-white">لم يتم العثور على شحنة بهذا الرقم</div>
      <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
        تأكد من كتابة رقم التتبع بشكل صحيح أو اختر أحد أرقام التتبع التجريبية أعلاه.
      </p>
    </div>
  </div>
</template>
