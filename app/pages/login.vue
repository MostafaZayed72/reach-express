<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'تسجيل الدخول | Reach Express ريتش إكسبريس',
})

const { user, fetchMe, login, loading } = useAuth()
const email = ref('')
const password = ref('')
const errorMsg = ref('')

onMounted(async () => {
  await fetchMe()
  if (user.value) {
    return navigateTo(user.value.role === 'merchant' ? '/merchant/dashboard' : '/admin/shipments')
  }
})

async function handleLogin() {
  errorMsg.value = ''
  try {
    const user = await login(email.value, password.value)
    if (user.role === 'merchant') {
      await navigateTo('/merchant/dashboard')
    } else {
      await navigateTo('/admin/shipments')
    }
  } catch (err: unknown) {
    const e = err as { data?: { statusMessage?: string }; statusMessage?: string }
    errorMsg.value = e?.data?.statusMessage || e?.statusMessage || 'تعذر تسجيل الدخول'
  }
}

function fillDemo(e: string, p: string) {
  email.value = e
  password.value = p
}
</script>

<template>
  <div class="flex min-h-[75vh] items-center justify-center px-4 py-14">
    <div class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-navy-900/80">
      <div class="text-center">
        <BrandLogo size="md" />
        <h1 class="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
          تسجيل الدخول للمنصة
        </h1>
        <p class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          بوابة التجار ولوحة تحكم الإدارة والتشغيل
        </p>
      </div>

      <form class="mt-6 space-y-4" @submit.prevent="handleLogin">
        <div>
          <label class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">البريد الإلكتروني</label>
          <input
            v-model="email"
            type="email"
            dir="ltr"
            required
            placeholder="name@company.eg"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">كلمة المرور</label>
          <input
            v-model="password"
            type="password"
            dir="ltr"
            required
            placeholder="••••••••"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>

        <p v-if="errorMsg" class="rounded-xl bg-rose-500/10 p-3 text-xs font-bold text-rose-600 dark:text-rose-400">
          {{ errorMsg }}
        </p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 disabled:opacity-60"
        >
          {{ loading ? 'جارٍ التحقق...' : 'دخول إلى الحساب' }}
        </button>
      </form>

      <!-- Quick Demo Accounts -->
      <div class="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
        <div class="mb-2.5 text-center text-[11px] font-bold text-slate-400">
          حسابات تجريبية سريعة لاختبار الصلاحيات
        </div>
        <div class="grid grid-cols-3 gap-2 text-[11px]">
          <button
            type="button"
            class="rounded-xl border border-purple-500/30 bg-purple-500/10 py-2 font-bold text-purple-700 hover:bg-purple-500/20 dark:text-purple-300"
            @click="fillDemo('admin@reachexpress.eg', 'admin123')"
          >
            الأدمن
          </button>
          <button
            type="button"
            class="rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            @click="fillDemo('staff@reachexpress.eg', 'staff123')"
          >
            الموظف
          </button>
          <button
            type="button"
            class="rounded-xl border border-orange-500/30 bg-orange-500/10 py-2 font-bold text-orange-700 hover:bg-orange-500/20 dark:text-orange-300"
            @click="fillDemo('elite@merchant.eg', 'merchant123')"
          >
            التاجر
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
