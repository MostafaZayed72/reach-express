<script setup lang="ts">
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META } from '~/data/shipping'
import { useShipments } from '~/composables/useShipments'

const { shipments } = useShipments()

const currentYear = ref(2026)
const currentMonth = ref(11) // 0-indexed: 11 = December 2026
const selectedDate = ref('2026-12-21')

const monthNames = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

const weekDays = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']

function prevMonth() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

function nextMonth() {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

const calendarDays = computed(() => {
  const firstDay = new Date(currentYear.value, currentMonth.value, 1)
  const daysInMonth = new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
  // JS getDay(): 0=Sun..6=Sat. We want Saturday=0, Sunday=1, ..., Friday=6
  const startOffset = (firstDay.getDay() + 1) % 7

  const cells: {
    dateStr: string | null
    dayNum: number | null
    pickupsCount: number
    deliveriesCount: number
  }[] = []

  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateStr: null, dayNum: null, pickupsCount: 0, deliveriesCount: 0 })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(currentMonth.value + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    const dateStr = `${currentYear.value}-${mm}-${dd}`
    const pickupsCount = shipments.value.filter((s) => s.pickupDate === dateStr).length
    const deliveriesCount = shipments.value.filter((s) => s.expectedDeliveryDate === dateStr).length
    cells.push({ dateStr, dayNum: d, pickupsCount, deliveriesCount })
  }

  return cells
})

const selectedDayPickups = computed(() =>
  shipments.value.filter((s) => s.pickupDate === selectedDate.value)
)

const selectedDayDeliveries = computed(() =>
  shipments.value.filter((s) => s.expectedDeliveryDate === selectedDate.value)
)

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-12">
    <!-- Calendar Grid -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-8 dark:border-slate-800 dark:bg-navy-900/70"
    >
      <!-- Header -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 class="text-xl font-bold text-slate-900 dark:text-white">
            {{ monthNames[currentMonth] }} {{ currentYear }}
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            اضغط على أي يوم لعرض مواعيد الاستلام والتسليم المجدولة
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-500 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
            @click="prevMonth"
          >
            الشهر السابق
          </button>
          <button
            type="button"
            class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-500 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-200"
            @click="nextMonth"
          >
            الشهر التالي
          </button>
        </div>
      </div>

      <!-- Weekdays -->
      <div class="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
        <div v-for="wd in weekDays" :key="wd" class="py-2">
          {{ wd }}
        </div>
      </div>

      <!-- Days -->
      <div class="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
        <div
          v-for="(cell, idx) in calendarDays"
          :key="idx"
          class="min-h-[72px] rounded-2xl border p-1.5 transition sm:min-h-[86px] sm:p-2"
          :class="
            !cell.dateStr
              ? 'border-transparent bg-transparent'
              : selectedDate === cell.dateStr
                ? 'cursor-pointer border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/50'
                : 'cursor-pointer border-slate-200/80 bg-slate-50/70 hover:border-blue-400/60 dark:border-slate-800 dark:bg-navy-950/60'
          "
          @click="cell.dateStr && (selectedDate = cell.dateStr)"
        >
          <template v-if="cell.dateStr">
            <div class="flex items-center justify-between">
              <span
                class="text-xs font-bold sm:text-sm"
                :class="
                  selectedDate === cell.dateStr
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-slate-800 dark:text-slate-200'
                "
              >
                {{ cell.dayNum }}
              </span>
              <span
                v-if="cell.dateStr === '2026-12-21'"
                class="hidden rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-blue-600 sm:inline dark:text-blue-300"
              >
                اليوم
              </span>
            </div>

            <div class="mt-1.5 flex flex-col gap-1">
              <div
                v-if="cell.pickupsCount > 0"
                class="truncate rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300"
              >
                استلام: {{ cell.pickupsCount }}
              </div>
              <div
                v-if="cell.deliveriesCount > 0"
                class="truncate rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
              >
                تسليم: {{ cell.deliveriesCount }}
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- Legend -->
      <div class="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
        <div class="flex items-center gap-2">
          <span class="h-3 w-3 rounded bg-blue-500/60" />
          <span class="text-slate-600 dark:text-slate-300">مواعيد استلام من الراسل</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="h-3 w-3 rounded bg-emerald-500/60" />
          <span class="text-slate-600 dark:text-slate-300">مواعيد تسليم متوقعة للمستلم</span>
        </div>
      </div>
    </div>

    <!-- Selected Day Details -->
    <div
      class="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-navy-900/70"
    >
      <div>
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <span class="text-xs font-semibold text-orange-600 dark:text-orange-400">جدول اليوم المحدد</span>
            <h4 dir="ltr" class="mt-0.5 text-right font-mono text-lg font-extrabold text-slate-900 dark:text-white">
              {{ selectedDate }}
            </h4>
          </div>
          <NuxtLink
            :to="`/dashboard?new=1&date=${selectedDate}`"
            class="rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-orange-400"
          >
            + حجز استلام
          </NuxtLink>
        </div>

        <!-- Pickups -->
        <div class="mt-5">
          <h5 class="text-xs font-bold text-blue-600 dark:text-blue-400">
            شحنات مجدولة للاستلام ({{ selectedDayPickups.length }})
          </h5>
          <div v-if="selectedDayPickups.length" class="mt-2.5 space-y-2.5">
            <div
              v-for="s in selectedDayPickups"
              :key="`p-${s.id}`"
              class="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-navy-950/70"
            >
              <div class="flex items-center justify-between">
                <NuxtLink :to="`/track?code=${s.trackingNumber}`" dir="ltr" class="font-mono font-bold text-blue-600 hover:underline dark:text-blue-400">
                  {{ s.trackingNumber }}
                </NuxtLink>
                <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold" :class="SHIPMENT_STATUS_META[s.status].badgeClass">
                  {{ SHIPMENT_STATUS_META[s.status].shortLabel }}
                </span>
              </div>
              <div class="mt-1 font-semibold text-slate-800 dark:text-slate-200">{{ s.senderName }}</div>
              <div class="mt-0.5 text-slate-500 dark:text-slate-400">
                {{ getGovName(s.fromGovId) }} • {{ s.pickupSlot }}
              </div>
            </div>
          </div>
          <p v-else class="mt-2 text-xs text-slate-400">لا توجد مواعيد استلام في هذا اليوم.</p>
        </div>

        <!-- Deliveries -->
        <div class="mt-6">
          <h5 class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            شحنات متوقع تسليمها ({{ selectedDayDeliveries.length }})
          </h5>
          <div v-if="selectedDayDeliveries.length" class="mt-2.5 space-y-2.5">
            <div
              v-for="s in selectedDayDeliveries"
              :key="`d-${s.id}`"
              class="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-navy-950/70"
            >
              <div class="flex items-center justify-between">
                <NuxtLink :to="`/track?code=${s.trackingNumber}`" dir="ltr" class="font-mono font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                  {{ s.trackingNumber }}
                </NuxtLink>
                <span class="font-bold text-slate-700 dark:text-slate-200">{{ s.codAmount }} ج.م</span>
              </div>
              <div class="mt-1 font-semibold text-slate-800 dark:text-slate-200">{{ s.recipientName }}</div>
              <div class="mt-0.5 text-slate-500 dark:text-slate-400">
                إلى {{ getGovName(s.toGovId) }}
              </div>
            </div>
          </div>
          <p v-else class="mt-2 text-xs text-slate-400">لا توجد شحنات متوقع تسليمها في هذا اليوم.</p>
        </div>
      </div>
    </div>
  </div>
</template>
