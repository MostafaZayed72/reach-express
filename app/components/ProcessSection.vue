<script setup lang="ts">
import { businessInfo } from '~/data/business'
</script>

<template>
  <section id="process" class="py-16 sm:py-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-blue-500/10 px-4 py-1 text-sm font-semibold text-blue-600 dark:text-blue-400"
        >
          آلية العمل
        </span>
        <h2 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          رحلة شحنتك في ٤ خطوات بسيطة
        </h2>
      </div>

      <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="(item, idx) in businessInfo.processSteps"
          :key="item.step"
          class="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-navy-900/70"
          data-aos="fade-up"
          :data-aos-delay="idx * 80"
        >
          <span class="font-mono text-4xl font-extrabold text-orange-500/25">
            {{ item.step }}
          </span>
          <h3 class="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            {{ item.title }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {{ item.description }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
