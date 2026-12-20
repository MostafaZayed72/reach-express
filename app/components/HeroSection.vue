<script setup lang="ts">
import { businessInfo } from '~/data/business'

const router = useRouter()
const quickTrackCode = ref('')

function goTrack() {
  const code = quickTrackCode.value.trim() || 'RE-849201'
  router.push(`/track?code=${encodeURIComponent(code)}`)
}
</script>

<template>
  <section
    id="hero"
    class="relative flex min-h-[calc(100svh-4.5rem)] w-full items-center overflow-hidden bg-navy-950 py-14 sm:py-20"
  >
    <!-- Full-bleed Background Video -->
    <video
      autoplay
      loop
      muted
      playsinline
      preload="metadata"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
    >
      <source src="/videos/hero-shipping.mp4" type="video/mp4" />
    </video>

    <!-- Adaptive Contrast Overlay -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/90 via-navy-950/80 to-navy-950/95 lg:bg-gradient-to-l lg:from-navy-950/95 lg:via-navy-950/80 lg:to-navy-950/65"
    />

    <!-- Brand Ambient Glows (Blue + Orange) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute bottom-10 left-1/4 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl"
    />

    <div class="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
        <!-- Text Content -->
        <div class="text-center lg:col-span-7 lg:text-right" data-aos="fade-up">
          <div
            class="inline-flex items-center gap-2 rounded-full border border-orange-400/40 bg-orange-500/15 px-4 py-1.5 text-xs font-semibold text-orange-300 backdrop-blur-sm sm:text-sm"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-orange-400" />
            <span>{{ businessInfo.area }} • {{ businessInfo.slogan }}</span>
          </div>

          <h1
            class="mt-6 text-3xl font-extrabold leading-snug text-white sm:text-5xl sm:leading-tight"
          >
            ريتش إكسبريس
            <span class="block bg-gradient-to-l from-orange-400 via-amber-400 to-blue-400 bg-clip-text text-transparent">
              {{ businessInfo.subtitle }}
            </span>
          </h1>

          <p class="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg lg:mx-0">
            {{ businessInfo.tagline }}
          </p>

          <!-- Quick Track Input -->
          <form
            class="mx-auto mt-7 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md sm:flex-row lg:mx-0"
            @submit.prevent="goTrack"
          >
            <input
              v-model="quickTrackCode"
              type="text"
              dir="ltr"
              placeholder="RE-849201 :أدخل رقم التتبع"
              class="flex-1 rounded-xl bg-navy-950/70 px-4 py-3 text-left text-sm font-bold text-white placeholder-slate-400 outline-none ring-1 ring-white/10 focus:ring-orange-400"
            />
            <button
              type="submit"
              class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110"
            >
              تتبع شحنتك
            </button>
          </form>

          <!-- CTAs -->
          <div class="mt-6 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
            <NuxtLink
              to="/dashboard"
              class="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-500"
            >
              <span>لوحة تحكم الراسل</span>
              <span>←</span>
            </NuxtLink>

            <NuxtLink
              to="/calendar"
              class="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:border-orange-400 hover:bg-orange-500/20"
            >
              <span>تقويم الاستلام والتسليم</span>
            </NuxtLink>
          </div>

          <!-- Highlights Strip -->
          <div class="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div
              v-for="item in businessInfo.highlights"
              :key="item.label"
              class="rounded-2xl border border-white/15 bg-white/10 p-3.5 text-center backdrop-blur-md"
            >
              <div class="text-base font-extrabold text-orange-400 sm:text-lg">
                {{ item.value }}
              </div>
              <div class="mt-0.5 text-xs text-slate-200">
                {{ item.label }}
              </div>
            </div>
          </div>
        </div>

        <!-- Circular Emblem Showcase -->
        <div
          class="flex flex-col items-center justify-center lg:col-span-5"
          data-aos="fade-up"
          data-aos-delay="150"
        >
          <div class="relative flex items-center justify-center p-4">
            <BrandLogo size="xl" decorative />

            <!-- Floating badge 1 -->
            <div
              class="absolute -bottom-1 right-0 rounded-2xl border border-white/15 bg-navy-950/90 px-4 py-2.5 shadow-xl backdrop-blur-md sm:right-2"
            >
              <div class="flex items-center gap-2">
                <span class="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500/20 text-orange-400">
                  ⚡
                </span>
                <div class="text-right">
                  <div class="text-xs font-bold text-white">توصيل إكسبريس</div>
                  <div class="text-[11px] text-slate-300">خلال ٢٤ ساعة للمحافظات</div>
                </div>
              </div>
            </div>

            <!-- Floating badge 2 -->
            <div
              class="absolute -top-1 left-0 rounded-2xl border border-white/15 bg-navy-950/90 px-4 py-2.5 shadow-xl backdrop-blur-md sm:left-2"
            >
              <div class="flex items-center gap-2">
                <span class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
                  ✓
                </span>
                <div class="text-right">
                  <div class="text-xs font-bold text-white">تتبع لحظي COD</div>
                  <div class="text-[11px] text-slate-300">تحويل فوري خلال ٤٨ ساعة</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
