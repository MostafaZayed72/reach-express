<script setup lang="ts">
useSeoMeta({
  title: 'تقويم مواعيد الاستلام والتسليم | Reach Express ريتش إكسبريس',
  description: 'استعرض مواعيد استلام الشحنات من التجار وتوقعات التسليم في المحافظات عبر تقويم ريتش إكسبريس التفاعلي.',
})
</script>

<template>
  <div class="py-12 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mb-10 text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-orange-500/10 px-4 py-1 text-sm font-semibold text-orange-600 dark:text-orange-400"
        >
          الجدولة الذكية للشحنات
        </span>
        <h1 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          تقويم الاستلام والتسليم (Calendar)
        </h1>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          تابع خطة الاستلام اليومية من مخازن التجار ومواعيد التسليم المتوقعة في جميع المحافظات.
        </p>
      </div>

      <CalendarWidget />
    </div>
  </div>
</template>
