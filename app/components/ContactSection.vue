<script setup lang="ts">
import { businessInfo } from '~/data/business'
</script>

<template>
  <section id="contact" class="border-t border-slate-200/70 bg-slate-100/70 py-16 sm:py-24 dark:border-slate-800/70 dark:bg-navy-900/40">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div
        class="overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-navy-900 via-navy-950 to-slate-950 p-8 text-white shadow-2xl sm:p-12"
        data-aos="fade-up"
      >
        <div class="grid items-center gap-8 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <span class="inline-block rounded-full bg-orange-500/20 px-4 py-1 text-xs font-bold text-orange-400">
              ابدأ الشحن معنا اليوم
            </span>
            <h2 class="mt-4 text-3xl font-extrabold sm:text-4xl">
              هل لديك متجر إلكتروني أو شحنة مستعجلة؟
            </h2>
            <p class="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              فريق مبيعات وحسابات الشركات في ريتش إكسبريس جاهز لتقديم باقات أسعار مخصصة لمتجرك وتفعيل حسابك في دقائق.
            </p>

            <div class="mt-7 flex flex-wrap gap-3.5">
              <NuxtLink
                to="/dashboard?new=1"
                class="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110"
              >
                <span>أنشئ شحنتك الأولى الآن</span>
                <span>←</span>
              </NuxtLink>
              <a
                :href="businessInfo.phones[0].whatsapp"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-emerald-400 hover:bg-emerald-500/20"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>تواصل واتساب للتجار</span>
              </a>
            </div>
          </div>

          <div class="space-y-3 lg:col-span-5">
            <a
              v-for="phone in businessInfo.phones"
              :key="phone.display"
              :href="phone.tel"
              class="flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 p-4 transition hover:border-orange-400/50 hover:bg-white/10"
            >
              <div>
                <div class="text-xs text-slate-400">{{ phone.label }}</div>
                <div dir="ltr" class="mt-1 text-right text-xl font-extrabold text-orange-400">
                  {{ phone.display }}
                </div>
              </div>
              <span class="rounded-xl bg-orange-500/20 px-3 py-1.5 text-xs font-bold text-orange-300">
                اتصال مباشر
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
