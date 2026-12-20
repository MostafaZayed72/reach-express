<script setup lang="ts">
import { businessInfo } from '~/data/business'

const config = useRuntimeConfig()
const requestUrl = useRequestURL()
const siteOrigin = requestUrl.origin || config.public.siteUrl
const canonicalUrl = `${siteOrigin}/`
const ogImageUrl = `${siteOrigin}/images/logo.jpg`

useSeoMeta({
  title: `${businessInfo.fullName} | ${businessInfo.slogan}`,
  description: businessInfo.tagline,
  keywords:
    'شركة شحن في مصر, ريتش اكسبريس, Reach Express, شحن محافظات مصر, تتبع الشحنات, تحصيل نقدي COD, شحن سريع',
  ogSiteName: businessInfo.fullName,
  ogLocale: 'ar_AR',
  ogType: 'website',
  ogUrl: canonicalUrl,
  ogTitle: `${businessInfo.fullName} | ${businessInfo.slogan}`,
  ogDescription: businessInfo.tagline,
  ogImage: ogImageUrl,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <div>
    <HeroSection />

    <!-- Interactive Platform Shortcuts -->
    <section class="relative z-20 -mt-8 px-4 sm:px-6 lg:px-8">
      <div class="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink
          to="/track"
          class="group rounded-3xl border border-slate-200 bg-white p-6 shadow-lg transition hover:-translate-y-1 hover:border-orange-500/50 dark:border-slate-800 dark:bg-navy-900"
        >
          <div class="flex items-center justify-between">
            <span class="rounded-xl bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-600 dark:text-orange-400">
              للمرسل والمستلم
            </span>
            <span class="text-blue-500 transition group-hover:-translate-x-1">←</span>
          </div>
          <h2 class="mt-4 text-base font-extrabold text-slate-900 dark:text-white">تتبع الشحنة برقم البوليصة</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            استعلم برقم التتبع لمعرفة موقع الطرد الحالي، بيانات المندوب، وسجل التحركات.
          </p>
        </NuxtLink>

        <NuxtLink
          to="/dashboard"
          class="group rounded-3xl border border-slate-200 bg-white p-6 shadow-lg transition hover:-translate-y-1 hover:border-blue-500/50 dark:border-slate-800 dark:bg-navy-900"
        >
          <div class="flex items-center justify-between">
            <span class="rounded-xl bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400">
              الحسابات والمتابعات
            </span>
            <span class="text-orange-500 transition group-hover:-translate-x-1">←</span>
          </div>
          <h2 class="mt-4 text-base font-extrabold text-slate-900 dark:text-white">لوحة الراسل والحسابات</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            تغيير الحالات، متابعات العملاء، وحسابات الوكيل والتجار والتسويات المالية.
          </p>
        </NuxtLink>

        <NuxtLink
          to="/portal"
          class="group rounded-3xl border border-slate-200 bg-white p-6 shadow-lg transition hover:-translate-y-1 hover:border-purple-500/50 dark:border-slate-800 dark:bg-navy-900"
        >
          <div class="flex items-center justify-between">
            <span class="rounded-xl bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-600 dark:text-purple-400">
              بوابة العميل
            </span>
            <span class="text-purple-500 transition group-hover:-translate-x-1">←</span>
          </div>
          <h2 class="mt-4 text-base font-extrabold text-slate-900 dark:text-white">رفع بيانات الشحنات</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            مكان مخصص للتاجر لرفع شيت الطلبات دفعة واحدة أو تسجيل شحنة فردية.
          </p>
        </NuxtLink>

        <NuxtLink
          to="/calendar"
          class="group rounded-3xl border border-slate-200 bg-white p-6 shadow-lg transition hover:-translate-y-1 hover:border-emerald-500/50 dark:border-slate-800 dark:bg-navy-900"
        >
          <div class="flex items-center justify-between">
            <span class="rounded-xl bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              نظام التقويم
            </span>
            <span class="text-emerald-500 transition group-hover:-translate-x-1">←</span>
          </div>
          <h2 class="mt-4 text-base font-extrabold text-slate-900 dark:text-white">تقويم الاستلام والتسليم</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            استعرض جدول الاستلام اليومي من التجار ومواعيد التسليم المتوقعة.
          </p>
        </NuxtLink>
      </div>
    </section>

    <ShippingCalculatorSection />
    <ServicesSection />
    <WhyUsSection />
    <ProcessSection />
    <TestimonialsSection />
    <ArticlesSection />
    <ContactSection />
  </div>
</template>
