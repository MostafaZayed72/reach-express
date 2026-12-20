<script setup lang="ts">
import { businessInfo } from '~/data/business'
</script>

<template>
  <section
    id="why-us"
    class="border-y border-slate-200/70 bg-slate-100/70 py-16 sm:py-24 dark:border-slate-800/70 dark:bg-navy-900/40"
  >
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-orange-500/10 px-4 py-1 text-sm font-semibold text-orange-600 dark:text-orange-400"
        >
          لماذا ريتش إكسبريس؟
        </span>
        <h2 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          {{ businessInfo.slogan }}
        </h2>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          ثلاث ركائز أساسية تجعلنا الشريك اللوجستي المفضل لآلاف المتاجر والعملاء في مصر.
        </p>
      </div>

      <div class="mt-12 grid gap-6 md:grid-cols-3">
        <div
          v-for="(pillar, idx) in businessInfo.pillars"
          :key="pillar.title"
          class="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:border-blue-500/40 dark:border-slate-800 dark:bg-navy-900/80"
          data-aos="fade-up"
          :data-aos-delay="idx * 100"
        >
          <div
            class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-orange-500 text-lg font-extrabold text-white shadow-md"
          >
            0{{ idx + 1 }}
          </div>
          <h3 class="mt-5 text-xl font-bold text-slate-900 dark:text-white">
            {{ pillar.title }}
          </h3>
          <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {{ pillar.description }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
