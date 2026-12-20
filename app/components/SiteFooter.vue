<script setup lang="ts">
import { businessInfo } from '~/data/business'
</script>

<template>
  <footer class="border-t border-slate-200 bg-navy-950 text-slate-300 dark:border-slate-800/80">
    <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <!-- Brand -->
        <div class="space-y-4">
          <div class="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <div class="text-base font-extrabold text-white">ريتش إكسبريس</div>
              <div class="text-xs font-semibold text-orange-400">{{ businessInfo.slogan }}</div>
            </div>
          </div>
          <p class="text-sm leading-relaxed text-slate-400">
            {{ businessInfo.tagline }}
          </p>
        </div>

        <!-- Quick Links -->
        <div>
          <h3 class="text-sm font-bold text-white">نظام الشحن والخدمات</h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li>
              <NuxtLink to="/track" class="transition hover:text-orange-400">تتبع الشحنة برقم البوليصة</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/dashboard" class="transition hover:text-orange-400">لوحة تحكم الراسل والتجار</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/calendar" class="transition hover:text-orange-400">تقويم مواعيد الاستلام والتسليم</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/#calculator" class="transition hover:text-orange-400">حاسبة أسعار المحافظات</NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Content -->
        <div>
          <h3 class="text-sm font-bold text-white">روابط مهمة</h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li>
              <NuxtLink to="/#services" class="transition hover:text-orange-400">خدمات الشحن</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/#testimonials" class="transition hover:text-orange-400">آراء العملاء</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/articles" class="transition hover:text-orange-400">المدونة والمقالات</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/#contact" class="transition hover:text-orange-400">تواصل معنا</NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Contact -->
        <div>
          <h3 class="text-sm font-bold text-white">التواصل المباشر</h3>
          <ul class="mt-4 space-y-3 text-sm">
            <li class="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
              <span class="text-slate-400">الخط الساخن:</span>
              <a :href="businessInfo.phones[0].tel" dir="ltr" class="font-bold text-orange-400 hover:underline">
                {{ businessInfo.hotline }}
              </a>
            </li>
            <li class="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
              <span class="text-slate-400">دعم التجار:</span>
              <a :href="businessInfo.phones[1].tel" dir="ltr" class="font-bold text-blue-400 hover:underline">
                {{ businessInfo.phones[1].display }}
              </a>
            </li>
            <li class="text-xs text-slate-400">
              {{ businessInfo.availability }}
            </li>
          </ul>
        </div>
      </div>

      <div class="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-xs text-slate-400 sm:flex-row">
        <p>© {{ new Date().getFullYear() }} ريتش إكسبريس للشحن السريع. جميع الحقوق محفوظة.</p>
        <p class="text-slate-500">تغطية ٢٧ محافظة داخل جمهورية مصر العربية</p>
      </div>
    </div>
  </footer>
</template>
