<script setup lang="ts">
import { businessInfo } from '~/data/business'

const row1Doubled = computed(() => [
  ...businessInfo.testimonialsRow1,
  ...businessInfo.testimonialsRow1,
])

const row2Doubled = computed(() => [
  ...businessInfo.testimonialsRow2,
  ...businessInfo.testimonialsRow2,
])
</script>

<template>
  <section
    id="testimonials"
    class="overflow-hidden border-y border-slate-200/70 bg-slate-100/70 py-16 sm:py-24 dark:border-slate-800/70 dark:bg-navy-900/40"
  >
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-orange-500/10 px-4 py-1 text-sm font-semibold text-orange-600 dark:text-orange-400"
        >
          آراء عملائنا
        </span>
        <h2 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          ماذا يقول التجار والعملاء عن ريتش إكسبريس؟
        </h2>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          شركاء نجاح من مختلف محافظات مصر يشاركون تجربتهم مع سرعة التوصيل ودقة التحصيل.
        </p>
      </div>
    </div>

    <!-- Dual Marquee Container -->
    <div class="marquee-container relative mt-12 space-y-6">
      <!-- Gradient Edge Fades -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-slate-100 to-transparent sm:w-28 dark:from-navy-950"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-slate-100 to-transparent sm:w-28 dark:from-navy-950"
      />

      <!-- Row 1: Right to Left -->
      <div dir="ltr" class="overflow-hidden">
        <div class="animate-marquee-rtl flex w-max gap-5">
          <article
            v-for="(review, idx) in row1Doubled"
            :key="`r1-${review.id}-${idx}`"
            dir="rtl"
            class="flex w-[320px] shrink-0 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-orange-500/50 sm:w-[370px] dark:border-slate-800 dark:bg-navy-900/90"
          >
            <div>
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1 text-orange-500" aria-label="تقييم ٥ من ٥">
                  <svg
                    v-for="star in review.rating"
                    :key="star"
                    xmlns="http://www.w3.org/2000/svg"
                    class="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    />
                  </svg>
                </div>
                <span class="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                  {{ review.service }}
                </span>
              </div>

              <p class="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                "{{ review.quote }}"
              </p>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div>
                <div class="text-sm font-bold text-slate-900 dark:text-white">{{ review.name }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">{{ review.role }}</div>
              </div>
              <span class="text-xs font-semibold text-orange-600 dark:text-orange-400">{{ review.area }}</span>
            </div>
          </article>
        </div>
      </div>

      <!-- Row 2: Left to Right -->
      <div dir="ltr" class="overflow-hidden">
        <div class="animate-marquee-ltr flex w-max gap-5">
          <article
            v-for="(review, idx) in row2Doubled"
            :key="`r2-${review.id}-${idx}`"
            dir="rtl"
            class="flex w-[320px] shrink-0 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-500/50 sm:w-[370px] dark:border-slate-800 dark:bg-navy-900/90"
          >
            <div>
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1 text-orange-500" aria-label="تقييم ٥ من ٥">
                  <svg
                    v-for="star in review.rating"
                    :key="star"
                    xmlns="http://www.w3.org/2000/svg"
                    class="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    />
                  </svg>
                </div>
                <span class="rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                  {{ review.service }}
                </span>
              </div>

              <p class="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                "{{ review.quote }}"
              </p>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div>
                <div class="text-sm font-bold text-slate-900 dark:text-white">{{ review.name }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400">{{ review.role }}</div>
              </div>
              <span class="text-xs font-semibold text-blue-600 dark:text-blue-400">{{ review.area }}</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>
