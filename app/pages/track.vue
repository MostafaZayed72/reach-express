<script setup lang="ts">
const route = useRoute()
const initialCode = computed(() => String(route.query.code || 'EG021113636268'))

useSeoMeta({
  title: 'تتبع الشحنة | Reach Express ريتش إكسبريس',
  description: 'تتبع حالة شحنتك لحظة بلحظة عبر رقم البوليصة في شبكة ريتش إكسبريس داخل محافظات مصر.',
})
</script>

<template>
  <div class="py-12 sm:py-20">
    <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      <div class="mb-10 text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-blue-500/10 px-4 py-1 text-sm font-semibold text-blue-600 dark:text-blue-400"
        >
          التتبع اللحظي للشحنات
        </span>
        <h1 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          تتبع شحنتك برقم البوليصة
        </h1>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          أدخل رقم التتبع المرسل إليك لمعرفة موقع الشحنة الحالي، بيانات المندوب، وتوقيت التسليم المتوقع.
        </p>
      </div>

      <TrackingWidget :initial-code="initialCode" />
    </div>
  </div>
</template>
