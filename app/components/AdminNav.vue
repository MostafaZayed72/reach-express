<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

const route = useRoute()
const { user, dbMode, logout } = useAuth()

const links = computed(() => {
  const base = [
    { label: 'الشحنات والمندوبين', to: '/admin/shipments' },
    { label: 'ماسح QR الليزر', to: '/admin/scanner' },
    { label: 'مواد التغليف', to: '/admin/packaging' },
    { label: 'الحسابات والتقارير', to: '/admin/finance' },
    { label: 'الربط الخارجي', to: '/admin/integrations' },
    { label: 'التقويم', to: '/calendar' },
  ]
  if (user.value?.role === 'super_admin') {
    base.splice(3, 0, { label: 'التجار والصلاحيات', to: '/admin/users' })
  }
  return base
})
</script>

<template>
  <div class="mb-8 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="rounded-full bg-purple-500/15 px-3 py-0.5 text-[11px] font-bold text-purple-700 dark:text-purple-300">
            {{ user?.role === 'super_admin' ? 'الأدمن الرئيسي (Super Admin)' : 'موظف تشغيل (Staff)' }}
          </span>
          <span
            class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            :class="
              dbMode === 'supabase'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            "
          >
            {{ dbMode === 'supabase' ? 'متصل بقاعدة بيانات Supabase' : 'وضع التشغيل التجريبي (بانتظار مفاتيح Supabase)' }}
          </span>
        </div>
        <h1 class="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
          لوحة إدارة ريتش إكسبريس
        </h1>
      </div>

      <div class="flex items-center gap-3">
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">{{ user?.fullName }}</span>
        <button
          type="button"
          class="rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
          @click="logout"
        >
          تسجيل الخروج
        </button>
      </div>
    </div>

    <nav class="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
      <NuxtLink
        v-for="l in links"
        :key="l.to"
        :to="l.to"
        class="rounded-xl px-4 py-2 text-xs font-bold transition"
        :class="
          route.path === l.to
            ? 'bg-navy-950 text-white shadow-sm dark:bg-orange-500'
            : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-navy-900 dark:text-slate-300'
        "
      >
        {{ l.label }}
      </NuxtLink>
    </nav>
  </div>
</template>
