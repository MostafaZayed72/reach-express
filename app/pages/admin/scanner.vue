<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'محطة مسح QR Code والليزر | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()
const scanInput = ref('')
const scanMode = ref<'register' | 'dispatch'>('register')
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
const sessionRejectedDuplicates = ref(0)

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
    osc.frequency.value = success ? 880 : 240
    gain.gain.value = 0.12
    osc.start()
    setTimeout(() => {
      osc.stop()
      ctx.close()
    }, success ? 120 : 350)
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
      body: { code, mode: scanMode.value },
    })

    lastResult.value = {
      ok: !res.duplicate,
      duplicate: res.duplicate,
      message: res.message,
      trackingNumber: res.shipment.trackingNumber || res.shipment.tracking_number,
    }
    playBeep(!res.duplicate)
  } catch (err: unknown) {
    const e = err as { statusCode?: number; data?: { statusMessage?: string; message?: string }; statusMessage?: string }
    const msg = e?.data?.statusMessage || e?.data?.message || e?.statusMessage || 'حدث خطأ أثناء المسح'
    const isDup = e?.statusCode === 409 || msg.includes('مسجلة بالفعل')
    if (isDup) sessionRejectedDuplicates.value += 1
    lastResult.value = {
      ok: false,
      duplicate: isDup,
      message: msg,
    }
    playBeep(false)
  } finally {
    scanInput.value = ''
    await loadScans()
    nextTick(() => inputEl.value?.focus())
  }
}

function exportExcelCsv() {
  const rows = scanStats.value.logs
  if (!rows.length) return

  const header = 'الباركود,تاريخ ووقت المسح'
  const csvRows = rows.map((r) => `${r.trackingNumber},${r.timestamp}`)
  const csvContent = '\uFEFF' + [header, ...csvRows].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `reach-express-scans-${selectedDate.value}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <DashboardShell mode="admin" title="محطة مسح QR Code والليزر" subtitle="تسجيل أوردرات جديدة بالباركود، منع التكرار، وتصدير شيت إكسل">
    <template #actions>
      <button
        type="button"
        :disabled="!scanStats.logs.length"
        class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-40 sm:text-sm"
        @click="exportExcelCsv"
      >
        تصدير إكسل شيت (CSV)
      </button>
    </template>

    <!-- Laser Scanner Input Box -->
    <div class="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-navy-900 to-navy-950 p-5 text-white shadow-xl sm:p-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-400">
            جاهز لجهاز الليزر (Barcode / QR Scanner)
          </span>
          <h2 class="mt-2 text-xl font-extrabold sm:text-2xl">
            {{ scanMode === 'register' ? 'تسجيل أوردر جديد بمسح الـ QR Code' : 'تسجيل خروج شحنة موجودة' }}
          </h2>
          <p class="mt-1 text-xs text-slate-300">
            {{
              scanMode === 'register'
                ? 'امسح الباركود ليتم تسجيله فوراً بالتاريخ والساعة، وإذا كان مسجلاً من قبل سيظهر لك خطأ فوري.'
                : 'امسح كود شحنة مسجلة مسبقاً لتأكيد خروجها من المخزن.'
            }}
          </p>
        </div>

        <!-- Mode Toggle -->
        <div class="flex rounded-2xl border border-white/15 bg-white/5 p-1 text-xs font-bold">
          <button
            type="button"
            class="rounded-xl px-3.5 py-2 transition"
            :class="scanMode === 'register' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:text-white'"
            @click="scanMode = 'register'; inputEl?.focus()"
          >
            تسجيل أوردر جديد
          </button>
          <button
            type="button"
            class="rounded-xl px-3.5 py-2 transition"
            :class="scanMode === 'dispatch' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'"
            @click="scanMode = 'dispatch'; inputEl?.focus()"
          >
            خروج شحنة موجودة
          </button>
        </div>
      </div>

      <form class="mt-5 flex flex-col gap-3 sm:flex-row" @submit.prevent="handleScan()">
        <input
          ref="inputEl"
          v-model="scanInput"
          type="text"
          dir="ltr"
          autofocus
          placeholder="Scan QR / Barcode e.g. EG021113999001"
          class="flex-1 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-left font-mono text-lg font-bold text-white placeholder-slate-400 outline-none focus:border-orange-400"
        />
        <button
          type="submit"
          class="rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-8 py-4 text-sm font-bold text-white shadow-lg hover:brightness-110"
        >
          تسجيل المسح
        </button>
      </form>

      <!-- Instant Feedback Banner -->
      <div
        v-if="lastResult"
        class="mt-5 rounded-2xl border p-4 text-sm font-extrabold"
        :class="
          !lastResult.ok
            ? 'border-rose-500 bg-rose-600 text-white shadow-lg shadow-rose-600/30'
            : 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
        "
      >
        {{ lastResult.message }}
      </div>
    </div>

    <!-- Stats -->
    <div class="mt-6 grid gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-500 dark:text-slate-400">إجمالي عمليات المسح</div>
        <div class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{{ scanStats.totalScans }}</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-500 dark:text-slate-400">شحنات مسجلة بنجاح</div>
        <div class="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ scanStats.uniquePacked }}</div>
      </div>
      <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="text-xs font-bold text-slate-500 dark:text-slate-400">حالات تكرار مرفوضة</div>
        <div class="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">{{ scanStats.duplicatesCaught + sessionRejectedDuplicates }}</div>
      </div>
    </div>

    <!-- Two-Column Table: Barcode + Date & Time -->
    <div class="mt-6 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white">جدول الباركود المسجل (عمودان)</h3>
        <div class="flex items-center gap-2.5">
          <input v-model="selectedDate" type="date" class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <button
            type="button"
            :disabled="!scanStats.logs.length"
            class="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
            @click="exportExcelCsv"
          >
            تصدير إكسل
          </button>
        </div>
      </div>

      <table class="w-full text-right text-sm">
        <thead class="bg-slate-50 text-sm font-extrabold text-slate-800 dark:bg-navy-950 dark:text-slate-100">
          <tr>
            <th class="px-5 py-3.5">الباركود / رقم الشحنة</th>
            <th class="px-5 py-3.5">تاريخ ووقت المسح (اليوم والساعة)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="log in paginatedLogs" :key="log.id" class="hover:bg-slate-50/70 dark:hover:bg-navy-950/40">
            <td dir="ltr" class="px-5 py-3.5 text-right font-mono text-base font-extrabold text-blue-600 dark:text-blue-400">
              {{ log.trackingNumber }}
            </td>
            <td dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="px-5 py-3.5 text-right text-sm font-bold text-slate-800 dark:text-slate-200">
              {{ log.timestamp }}
            </td>
          </tr>
          <tr v-if="!scanStats.logs.length">
            <td colspan="2" class="px-5 py-8 text-center text-sm font-bold text-slate-400">لا توجد عمليات مسح مسجلة في هذا التاريخ.</td>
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
