<script setup lang="ts">
import { EGYPT_GOVERNORATES, SERVICE_TYPES, type ServiceType } from '~/data/shipping'
import { calculateShippingQuote } from '~/composables/useShipments'

const fromGovId = ref('alexandria')
const toGovId = ref('cairo')
const weightKg = ref(3)
const serviceType = ref<ServiceType>('standard')
const codAmount = ref(1200)

const quote = computed(() =>
  calculateShippingQuote(
    fromGovId.value,
    toGovId.value,
    weightKg.value,
    serviceType.value,
    codAmount.value
  )
)

const zones = computed(() => {
  const map = new Map<string, typeof EGYPT_GOVERNORATES>()
  for (const g of EGYPT_GOVERNORATES) {
    if (!map.has(g.zone)) map.set(g.zone, [])
    map.get(g.zone)!.push(g)
  }
  return Array.from(map.entries())
})
</script>

<template>
  <section id="calculator" class="py-16 sm:py-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span
          class="inline-block rounded-full bg-orange-500/10 px-4 py-1 text-sm font-semibold text-orange-600 dark:text-orange-400"
        >
          حاسبة الأسعار والمحافظات
        </span>
        <h2 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          احسب تكلفة شحنتك داخل مصر فوراً
        </h2>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          تسعير شفاف لجميع محافظات مصر الـ ٢٧ يشمل أول ٥ كيلوجرامات مع خيارات الشحن السريع والتحصيل النقدي.
        </p>
      </div>

      <div class="mt-12 grid gap-8 lg:grid-cols-12" data-aos="fade-up" data-aos-delay="100">
        <!-- Calculator Form -->
        <div
          class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-navy-900/70"
        >
          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                من محافظة (الراسل)
              </label>
              <select
                v-model="fromGovId"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option v-for="gov in EGYPT_GOVERNORATES" :key="gov.id" :value="gov.id">
                  {{ gov.name }} ({{ gov.zone }})
                </option>
              </select>
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                إلى محافظة (المستلم)
              </label>
              <select
                v-model="toGovId"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option v-for="gov in EGYPT_GOVERNORATES" :key="gov.id" :value="gov.id">
                  {{ gov.name }} ({{ gov.zone }})
                </option>
              </select>
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                الوزن التقريبي (كيلوجرام)
              </label>
              <input
                v-model.number="weightKg"
                type="number"
                min="0.5"
                max="200"
                step="0.5"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                مبلغ التحصيل عند الاستلام (ج.م)
              </label>
              <input
                v-model.number="codAmount"
                type="number"
                min="0"
                step="50"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
            </div>
          </div>

          <div class="mt-6">
            <label class="mb-2.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              نوع خدمة الشحن
            </label>
            <div class="grid gap-3 sm:grid-cols-2">
              <button
                v-for="srv in SERVICE_TYPES"
                :key="srv.id"
                type="button"
                class="rounded-2xl border p-3.5 text-right transition"
                :class="
                  serviceType === srv.id
                    ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/50'
                    : 'border-slate-200 bg-slate-50/70 hover:border-blue-400/50 dark:border-slate-800 dark:bg-navy-950/60'
                "
                @click="serviceType = srv.id"
              >
                <div class="text-sm font-bold text-slate-900 dark:text-white">{{ srv.label }}</div>
                <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ srv.description }}</div>
              </button>
            </div>
          </div>
        </div>

        <!-- Live Quote Result -->
        <div
          class="flex flex-col justify-between rounded-3xl border border-blue-500/30 bg-gradient-to-br from-navy-900 via-navy-950 to-slate-950 p-6 text-white shadow-xl sm:p-8 lg:col-span-5"
        >
          <div>
            <div class="flex items-center justify-between">
              <span class="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-300">
                التكلفة التقديرية
              </span>
              <span class="text-xs text-slate-300">
                مدة التوصيل: <strong class="text-orange-400">{{ quote.estimatedDays }}</strong>
              </span>
            </div>

            <div class="mt-6 flex items-baseline gap-2">
              <span class="text-5xl font-extrabold text-orange-400">{{ quote.totalFee }}</span>
              <span class="text-lg font-bold text-slate-200">جنيه مصري</span>
            </div>

            <div class="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
              <div class="flex justify-between text-slate-300">
                <span>خط السير:</span>
                <span class="font-semibold text-white">{{ quote.fromGov.name }} ← {{ quote.toGov.name }}</span>
              </div>
              <div class="flex justify-between text-slate-300">
                <span>مركز الفرز المستلم:</span>
                <span class="font-medium text-blue-300">{{ quote.toGov.hubName }}</span>
              </div>
              <div class="flex justify-between text-slate-300">
                <span>رسوم الشحن الأساسية + الوزن:</span>
                <span class="font-semibold text-white">{{ quote.serviceFee }} ج.م</span>
              </div>
              <div class="flex justify-between text-slate-300">
                <span>رسوم خدمة التحصيل (COD):</span>
                <span class="font-semibold text-white">
                  {{ quote.codFee === 0 ? 'مجاناً' : `${quote.codFee} ج.م` }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-8 flex flex-col gap-3">
            <NuxtLink
              :to="`/dashboard?new=1&from=${fromGovId}&to=${toGovId}&weight=${weightKg}&service=${serviceType}&cod=${codAmount}`"
              class="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110"
            >
              <span>إنشاء شحنة وإصدار رقم تتبع</span>
              <span>←</span>
            </NuxtLink>
            <p class="text-center text-xs text-slate-400">
              يشمل التغليف الأساسي والتتبع اللحظي للمرسل والمستلم
            </p>
            <p class="rounded-xl bg-white/5 px-3 py-2 text-center text-[11px] leading-relaxed text-slate-300">
              سياسة المرتجعات: ٥٠٪ من قيمة الشحن في حال رفض الاستلام دون دفع الشحن أو التهرب، و٠ ج.م في حال دفع العميل قيمة الشحن للمندوب.
            </p>
          </div>
        </div>
      </div>

      <!-- Governorate Zones Quick Price Table -->
      <div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-aos="fade-up" data-aos-delay="150">
        <div
          v-for="[zoneName, govs] in zones"
          :key="zoneName"
          class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900/60"
        >
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 class="text-sm font-bold text-navy-950 dark:text-white">{{ zoneName }}</h3>
            <span class="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              {{ govs.length }} محافظات
            </span>
          </div>
          <div class="mt-3 space-y-2">
            <div
              v-for="g in govs"
              :key="g.id"
              class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
            >
              <span>{{ g.name }}</span>
              <span class="font-bold text-orange-600 dark:text-orange-400">
                من {{ g.basePrice }} ج.م • {{ g.estimatedDays }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
