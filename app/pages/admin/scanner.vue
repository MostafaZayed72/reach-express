<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'محطة مسح QR Code والليزر | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()
const scanInput = ref('')
const inputEl = ref<HTMLInputElement | null>(null)
const lastResult = ref<{
  ok: boolean
  duplicate: boolean
  message: string
  trackingNumber?: string
} | null>(null)

const now = new Date()
const pad = (n: number) => String(n).padStart(2, '0')
const selectedDate = ref(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)

const scanStats = ref<{
  logs: any[]
  totalScans: number
  uniquePacked: number
  duplicatesCaught: number
}>({
  logs: [],
  totalScans: 0,
  uniquePacked: 0,
  duplicatesCaught: 0,
})

const currentPage = ref(1)
const pageSize = ref(10)

const paginatedLogs = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return scanStats.value.logs.slice(start, start + pageSize.value)
})

function playBeep(success: boolean) {
  if (!import.meta.client) return
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = success ? 880 : 280
    gain.gain.value = 0.1
    osc.start()
    setTimeout(() => {
      osc.stop()
      ctx.close()
    }, success ? 120 : 320)
  } catch {
    // Ignore audio errors
  }
}

async function loadScans() {
  const res = await $fetch<typeof scanStats.value>('/api/shipments/scans', {
    params: { date: selectedDate.value },
  })
  scanStats.value = res
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  await loadScans()
  inputEl.value?.focus()
})

watch(selectedDate, loadScans)

async function handleScan(codeOverride?: string) {
  const code = (codeOverride ?? scanInput.value).trim()
  if (!code) return

  try {
    const res = await $fetch<{
      duplicate: boolean
      message: string
      shipment: { trackingNumber?: string; tracking_number?: string }
    }>('/api/shipments/scan', {
      method: 'POST',
      body: { code },
    })

    lastResult.value = {
      ok: !res.duplicate,
      duplicate: res.duplicate,
      message: res.message,
      trackingNumber: res.shipment.trackingNumber || res.shipment.tracking_number,
    }
    playBeep(!res.duplicate)
  } catch (err: unknown) {
    const e = err as { data?: { statusMessage?: string }; statusMessage?: string }
    lastResult.value = {
      ok: false,
      duplicate: false,
      message: e?.data?.statusMessage || 'لم يتم العثور على شحنة بهذا الكود',
    }
    playBeep(false)
  } finally {
    scanInput.value = ''
    await loadScans()
    nextTick(() => inputEl.value?.focus())
  }
}
</script>

<template>
  <DashboardShell mode="admin" title="محطة مسح QR Code والليزر" subtitle="تسجيل خروج الشحنات وكشف التكرار وتقرير التكويد اليومي">

      <!-- Laser Scanner Input Box -->
      <div class="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-navy-900 to-navy-950 p-6 text-white shadow-xl sm:p-8">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-400">
              جاهز لجهاز الليزر (Barcode / QR Scanner)
            </span>
            <h2 class="mt-2 text-2xl font-extrabold">امسح البوليصة لتسجيل الخروج وكشف التكرار</h2>
            <p class="mt-1 text-xs text-slate-300">
              ضع المؤشر في الخانة واضرب البوليصة بجهاز الليزر — سيسجل النظام الشحنة فوراً وينبهك إذا تكرر المسح.
            </p>
          </div>
        </div>

        <form class="mt-5 flex flex-col gap-3 sm:flex-row" @submit.prevent="handleScan()">
          <input
            ref="inputEl"
            v-model="scanInput"
            type="text"
            dir="ltr"
            autofocus
            placeholder="Scan QR / Barcode e.g. RE-849201"
            class="flex-1 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-left font-mono text-lg font-bold text-white placeholder-slate-400 outline-none focus:border-orange-400"
          />
          <button
            type="submit"
            class="rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-8 py-4 text-sm font-bold text-white shadow-lg hover:brightness-110"
          >
            تسجيل المسح
          </button>
        </form>

        <!-- Quick test codes -->
        <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-300">
          <span>اختبار سريع بالضغط:</span>
          <button
            v-for="code in ['RE-849201', 'RE-552190', 'RE-774105', 'RE-903117']"
            :key="code"
            type="button"
            dir="ltr"
            class="rounded-full border border-white/20 bg-white/5 px-3 py-1 font-mono hover:border-orange-400"
            @click="handleScan(code)"
          >
            {{ code }}
          </button>
        </div>

        <!-- Instant Feedback Banner -->
        <div
          v-if="lastResult"
          class="mt-5 rounded-2xl border p-4 text-sm font-bold"
          :class="
            lastResult.duplicate
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : lastResult.ok
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-rose-400 bg-rose-500/20 text-rose-200'
          "
        >
          {{ lastResult.message }}
        </div>
      </div>

      <!-- Daily Scan Report -->
      <div class="mt-8 grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي عمليات المسح</div>
          <div class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{{ scanStats.totalScans }}</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">شحنات تم تكويدها وخروجها</div>
          <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ scanStats.uniquePacked }}</div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">حالات تكرار تم كشفها</div>
          <div class="mt-2 text-3xl font-extrabold text-amber-600 dark:text-amber-400">{{ scanStats.duplicatesCaught }}</div>
        </div>
      </div>

      <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">سجل التكويد اليومي</h3>
          <input v-model="selectedDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
        <table class="w-full min-w-[680px] text-right text-sm">
          <thead class="bg-slate-50/80 text-xs font-bold text-slate-600 dark:bg-navy-950/60 dark:text-slate-300">
            <tr>
              <th class="px-5 py-3.5">رقم التتبع</th>
              <th class="px-5 py-3.5">التاجر / المستلم</th>
              <th class="px-5 py-3.5">الحالة</th>
              <th class="px-5 py-3.5">بواسطة / التوقيت</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="log in paginatedLogs" :key="log.id">
              <td dir="ltr" class="px-5 py-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                {{ log.trackingNumber }}
              </td>
              <td class="px-5 py-3.5">
                <div class="font-bold text-slate-900 dark:text-white">{{ log.recipientName }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">{{ log.senderName }}</div>
              </td>
              <td class="px-5 py-3.5">
                <span
                  class="rounded-full px-3 py-1 text-xs font-bold"
                  :class="log.isDuplicate ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'"
                >
                  {{ log.isDuplicate ? 'تكرار مسح ⚠️' : 'خروج سليم ✓' }}
                </span>
              </td>
              <td class="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                <div>{{ log.scannedBy }}</div>
                <div dir="ltr" class="text-right font-mono">{{ log.timestamp }}</div>
              </td>
            </tr>
            <tr v-if="!scanStats.logs.length">
              <td colspan="4" class="px-5 py-8 text-center text-xs text-slate-400">لا توجد عمليات مسح مسجلة في هذا التاريخ.</td>
            </tr>
          </tbody>
        </table>
        <PaginationBar
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total-items="scanStats.logs.length"
        />
      </div>
  </DashboardShell>
</template>
