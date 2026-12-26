<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'الربط الخارجي (Speedaf) | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const syncing = ref(false)
const syncResult = ref<any | null>(null)

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
})

async function runSync() {
  syncing.value = true
  try {
    syncResult.value = await $fetch('/api/integrations/speedaf/sync', { method: 'POST' })
  } finally {
    syncing.value = false
  }
}
</script>

<template>
  <DashboardShell mode="admin" title="الربط الخارجي (Speedaf)" subtitle="مزامنة تلقائية لحالات شحنات المحافظات مع الشريك الخارجي">

      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-navy-900/70">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400">
              External Partner API Sync
            </span>
            <h2 class="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
              ربط وكيل المحافظات الخارجي (Speedaf)
            </h2>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
              مزامنة تلقائية لحالات الشحنات المتجهة خارج الإسكندرية مع بوابة الشريك الخارجي.
            </p>
          </div>
          <button
            type="button"
            :disabled="syncing"
            class="rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow disabled:opacity-60"
            @click="runSync"
          >
            {{ syncing ? 'جارٍ المزامنة...' : 'تشغيل المزامنة التلقائية الآن' }}
          </button>
        </div>

        <div class="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 text-xs sm:grid-cols-2 dark:bg-navy-950">
          <div>
            <span class="text-slate-500">رابط البوابة:</span>
            <div dir="ltr" class="mt-1 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
              https://csp.speedaf.com
            </div>
          </div>
          <div>
            <span class="text-slate-500">كود الحساب المربوط:</span>
            <div dir="ltr" class="mt-1 text-right font-mono font-bold text-slate-900 dark:text-white">
              EG002476001
            </div>
          </div>
        </div>

        <div v-if="syncResult" class="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm">
          <div class="font-bold text-emerald-700 dark:text-emerald-300">
            تمت المزامنة بنجاح في {{ syncResult.syncedAt }} — تم تحديث {{ syncResult.syncedCount }} شحنات
          </div>
          <div v-if="syncResult.syncedCodes?.length" dir="ltr" class="mt-2 text-right font-mono text-xs text-slate-700 dark:text-slate-200">
            {{ syncResult.syncedCodes.join(', ') }}
          </div>
        </div>
      </div>
  </DashboardShell>
</template>
