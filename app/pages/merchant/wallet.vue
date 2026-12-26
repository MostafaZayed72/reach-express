<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'المحفظة وخصومات مواد التغليف | Reach Express ريتش إكسبريس',
})

const { user, fetchMe } = useAuth()
const deductions = ref<any[]>([])
const merchantBalance = ref(0)

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  const res = await $fetch<{ deductions: any[]; merchantBalance: number }>('/api/packaging')
  deductions.value = res.deductions || []
  merchantBalance.value = res.merchantBalance || 0
})

const totalPackagingDeducted = computed(() =>
  deductions.value.reduce((acc, d) => acc + Number(d.totalCost || 0), 0)
)
</script>

<template>
  <div class="py-10 sm:py-16">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <NuxtLink to="/merchant/dashboard" class="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
            ← العودة للوحة التاجر
          </NuxtLink>
          <h1 class="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            الرصيد المالي وخصومات مواد التغليف
          </h1>
        </div>
      </div>

      <div class="mt-8 grid gap-4 sm:grid-cols-2">
        <div class="rounded-3xl border border-blue-500/30 bg-gradient-to-l from-navy-900 to-navy-950 p-6 text-white">
          <div class="text-xs text-slate-300">الرصيد الحالي المتاح في حسابك</div>
          <div class="mt-2 text-4xl font-extrabold text-orange-400">{{ merchantBalance }} ج.م</div>
        </div>
        <div class="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="text-xs text-slate-500 dark:text-slate-400">إجمالي خصومات مواد التغليف</div>
          <div class="mt-2 text-4xl font-extrabold text-rose-600 dark:text-rose-400">{{ totalPackagingDeducted }} ج.م</div>
        </div>
      </div>

      <div class="mt-8 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
        <div class="border-b border-slate-100 p-5 dark:border-slate-800">
          <h2 class="text-base font-bold text-slate-900 dark:text-white">سجل خصومات مواد التغليف</h2>
        </div>
        <table class="w-full min-w-[680px] text-right text-sm">
          <thead class="bg-slate-50/80 text-xs font-bold text-slate-600 dark:bg-navy-950/60 dark:text-slate-300">
            <tr>
              <th class="px-5 py-3.5">مادة التغليف</th>
              <th class="px-5 py-3.5">الكمية</th>
              <th class="px-5 py-3.5">سعر الوحدة</th>
              <th class="px-5 py-3.5">الإجمالي المخصوم</th>
              <th class="px-5 py-3.5">ملاحظة والتاريخ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="d in deductions" :key="d.id">
              <td class="px-5 py-3.5 font-bold text-slate-900 dark:text-white">{{ d.materialName }}</td>
              <td class="px-5 py-3.5">{{ d.quantity }}</td>
              <td class="px-5 py-3.5">{{ d.unitPrice }} ج.م</td>
              <td class="px-5 py-3.5 font-extrabold text-rose-600 dark:text-rose-400">-{{ d.totalCost }} ج.م</td>
              <td class="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                <div>{{ d.note }}</div>
                <div dir="ltr" class="mt-0.5 text-right font-mono">{{ d.createdAt }}</div>
              </td>
            </tr>
            <tr v-if="!deductions.length">
              <td colspan="5" class="px-5 py-8 text-center text-xs text-slate-400">لا توجد خصومات تغليف مسجلة حتى الآن.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
