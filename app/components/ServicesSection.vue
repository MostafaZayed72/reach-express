<script setup lang="ts">
import { businessInfo } from '~/data/business'
</script>

<template>
  <section id="services" class="py-16 sm:py-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-blue-500/10 px-4 py-1 text-sm font-semibold text-blue-600 dark:text-blue-400"
        >
          خدماتنا اللوجستية
        </span>
        <h2 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          حلول شحن متكاملة للأفراد والمتاجر
        </h2>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          نجمع بين سرعة التوصيل، أمان التغليف، وسهولة الإدارة الرقمية في منصة واحدة تغطي كل مصر.
        </p>
      </div>

      <div class="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(service, idx) in businessInfo.services"
          :key="service.id"
          class="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-xl dark:border-slate-800 dark:bg-navy-900/70"
          data-aos="fade-up"
          :data-aos-delay="(idx % 3) * 80"
        >
          <div class="relative aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-navy-950">
            <img
              :src="service.image"
              :alt="service.title"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <span
              class="absolute top-3 right-3 rounded-full bg-navy-950/85 px-3 py-1 text-xs font-bold text-orange-400 backdrop-blur-sm"
            >
              {{ service.badge }}
            </span>
          </div>

          <div class="flex flex-1 flex-col justify-between p-6">
            <div>
              <h3 class="text-lg font-bold text-slate-900 dark:text-white">
                {{ service.title }}
              </h3>
              <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {{ service.description }}
              </p>
            </div>

            <div class="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <NuxtLink
                to="/dashboard?new=1"
                class="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 transition hover:text-orange-500 dark:text-orange-400"
              >
                <span>اطلب الخدمة الآن</span>
                <span>←</span>
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
