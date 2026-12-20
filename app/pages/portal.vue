<script setup lang="ts">
import { EGYPT_GOVERNORATES } from '~/data/shipping'
import { useShipments } from '~/composables/useShipments'

useSeoMeta({
  title: 'بوابة العميل لرفع البيانات والشحنات | Reach Express ريتش إكسبريس',
  description: 'مكان مخصص للتاجر والعميل لرفع بيانات الشحنات دفعة واحدة (CSV) أو إرسال طلب استلام فردي.',
})

const { createShipment } = useShipments()

const merchantName = ref('متجر إيليت للأزياء')
const merchantPhone = ref('01098452310')
const pickupDate = ref('2026-12-22')
const uploadedRows = ref<
  {
    recipientName: string
    recipientPhone: string
    toGovId: string
    address: string
    packageDescription: string
    weightKg: number
    codAmount: number
  }[]
>([])
const importSuccessCount = ref(0)
const fileError = ref('')

// Single quick upload form
const single = reactive({
  recipientName: '',
  recipientPhone: '',
  toGovId: 'cairo',
  address: '',
  packageDescription: '',
  weightKg: 2,
  codAmount: 750,
})
const singleCreatedCode = ref('')

function resolveGovId(nameOrId: string): string {
  const clean = nameOrId.trim().toLowerCase()
  const found = EGYPT_GOVERNORATES.find(
    (g) => g.id === clean || g.name.includes(nameOrId.trim())
  )
  return found ? found.id : 'cairo'
}

function handleFileUpload(event: Event) {
  fileError.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    try {
      const text = String(reader.result || '')
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)

      if (lines.length < 2) {
        fileError.value = 'الملف لا يحتوي على بيانات كافية. تأكد من وجود صف العناوين وصف واحد على الأقل.'
        return
      }

      const parsed = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim())
        return {
          recipientName: cols[0] || 'عميل',
          recipientPhone: cols[1] || '01000000000',
          toGovId: resolveGovId(cols[2] || 'القاهرة'),
          address: cols[3] || 'العنوان غير محدد',
          packageDescription: cols[4] || 'طرد تجاري',
          weightKg: Number(cols[5]) || 2,
          codAmount: Number(cols[6]) || 0,
        }
      })

      uploadedRows.value = parsed
    } catch {
      fileError.value = 'حدث خطأ أثناء قراءة الملف. يرجى استخدام صيغة CSV.'
    }
  }
  reader.readAsText(file, 'utf-8')
}

function loadDemoBatch() {
  fileError.value = ''
  uploadedRows.value = [
    {
      recipientName: 'مريم عادل حسن',
      recipientPhone: '01012345678',
      toGovId: 'cairo',
      address: 'المعادي، شارع 9، عمارة 14',
      packageDescription: 'طرد ملابس صيفي',
      weightKg: 2,
      codAmount: 950,
    },
    {
      recipientName: 'أحمد سامي إبراهيم',
      recipientPhone: '01298765432',
      toGovId: 'alexandria',
      address: 'ميامي، شارع خالد بن الوليد',
      packageDescription: 'أحذية رياضية',
      weightKg: 1.5,
      codAmount: 1200,
    },
    {
      recipientName: 'هدى محمود علي',
      recipientPhone: '01122334466',
      toGovId: 'dakahlia',
      address: 'المنصورة، شارع قناة السويس',
      packageDescription: 'مستحضرات تجميل',
      weightKg: 1,
      codAmount: 650,
    },
  ]
}

function downloadCsvTemplate() {
  const csv = [
    'اسم_المستلم,رقم_الهاتف,المحافظة,العنوان,الوصف,الوزن_كجم,مبلغ_التحصيل',
    'محمد أحمد,01011223344,القاهرة,مدينة نصر شارع مكرم عبيد,طرد ملابس,2,850',
    'سارة علي,01233445566,الإسكندرية,سموحة شارع فوزي معاذ,إكسسوارات,1.5,500',
  ].join('\n')

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'reach-express-template.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function confirmBatchImport() {
  if (!uploadedRows.value.length) return
  for (const row of uploadedRows.value) {
    createShipment({
      senderName: merchantName.value,
      senderPhone: merchantPhone.value,
      recipientName: row.recipientName,
      recipientPhone: row.recipientPhone,
      fromGovId: 'alexandria',
      toGovId: row.toGovId,
      address: row.address,
      packageDescription: row.packageDescription,
      weightKg: row.weightKg,
      serviceType: 'standard',
      codAmount: row.codAmount,
      pickupDate: pickupDate.value,
      pickupSlot: 'صباحي (9 ص - 1 م)',
    })
  }
  importSuccessCount.value = uploadedRows.value.length
  uploadedRows.value = []
}

function submitSingleOrder() {
  if (!single.recipientName || !single.recipientPhone || !single.address) return
  const created = createShipment({
    senderName: merchantName.value,
    senderPhone: merchantPhone.value,
    recipientName: single.recipientName,
    recipientPhone: single.recipientPhone,
    fromGovId: 'alexandria',
    toGovId: single.toGovId,
    address: single.address,
    packageDescription: single.packageDescription || 'طرد تجاري',
    weightKg: single.weightKg,
    serviceType: 'standard',
    codAmount: single.codAmount,
    pickupDate: pickupDate.value,
    pickupSlot: 'صباحي (9 ص - 1 م)',
  })
  singleCreatedCode.value = created.trackingNumber
  single.recipientName = ''
  single.recipientPhone = ''
  single.address = ''
  single.packageDescription = ''
}

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}
</script>

<template>
  <div class="py-12 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
        <span class="inline-block rounded-full bg-blue-500/10 px-4 py-1 text-sm font-semibold text-blue-600 dark:text-blue-400">
          بوابة العميل والتاجر
        </span>
        <h1 class="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
          ارفع بيانات شحناتك بسهولة
        </h1>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-400">
          مكان مخصص للعملاء والتجار لرفع شيت الطلبات دفعة واحدة أو تسجيل طلب استلام فردي وإصدار أرقام التتبع فوراً.
        </p>
      </div>

      <!-- Merchant Identity Bar -->
      <div class="mt-10 grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-3 dark:border-slate-800 dark:bg-navy-900/70">
        <div>
          <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">اسم المتجر / العميل</label>
          <input v-model="merchantName" type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">رقم تليفون التاجر</label>
          <input v-model="merchantPhone" type="text" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">موعد الاستلام المفضل</label>
          <input v-model="pickupDate" type="date" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
        </div>
      </div>

      <div class="mt-8 grid gap-8 lg:grid-cols-12">
        <!-- Bulk CSV Upload -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-navy-900/70">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-xl font-bold text-slate-900 dark:text-white">١. رفع شيت شحنات (ملف بيانات)</h2>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:text-slate-200"
                @click="downloadCsvTemplate"
              >
                تحميل نموذج جاهز
              </button>
              <button
                type="button"
                class="rounded-xl bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-500/20 dark:text-blue-400"
                @click="loadDemoBatch"
              >
                تجربة رفع 3 شحنات
              </button>
            </div>
          </div>

          <label class="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-8 text-center transition hover:border-orange-500 dark:border-slate-700 dark:bg-navy-950/50">
            <span class="text-sm font-bold text-slate-700 dark:text-slate-200">اضغط لاختيار ملف الطلبات بصيغة قياسية</span>
            <span class="mt-1 text-xs text-slate-500 dark:text-slate-400">الأعمدة: الاسم، الهاتف، المحافظة، العنوان، الوصف، الوزن، التحصيل</span>
            <input type="file" accept=".csv" class="hidden" @change="handleFileUpload" />
          </label>

          <p v-if="fileError" class="mt-3 text-xs font-bold text-rose-500">{{ fileError }}</p>

          <div v-if="importSuccessCount > 0" class="mt-4 flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-700 dark:text-emerald-300">
            <span>تم استيراد {{ importSuccessCount }} شحنات وإصدار أرقام التتبع بنجاح!</span>
            <NuxtLink to="/dashboard" class="underline">عرضها في الداشبورد ←</NuxtLink>
          </div>

          <!-- Preview Table -->
          <div v-if="uploadedRows.length" class="mt-6">
            <div class="mb-3 flex items-center justify-between">
              <span class="text-sm font-bold text-slate-900 dark:text-white">معاينة البيانات ({{ uploadedRows.length }} طلبات)</span>
              <button
                type="button"
                class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-5 py-2 text-xs font-bold text-white shadow"
                @click="confirmBatchImport"
              >
                اعتماد ورفع الشحنات للنظام
              </button>
            </div>
            <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table class="w-full text-right text-xs">
                <thead class="bg-slate-50 dark:bg-navy-950">
                  <tr>
                    <th class="p-3">المستلم</th>
                    <th class="p-3">المحافظة</th>
                    <th class="p-3">التحصيل</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr v-for="(r, i) in uploadedRows" :key="i">
                    <td class="p-3 font-bold">{{ r.recipientName }} ({{ r.recipientPhone }})</td>
                    <td class="p-3">{{ getGovName(r.toGovId) }}</td>
                    <td class="p-3 font-bold text-emerald-600">{{ r.codAmount }} ج.م</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Single Order Upload -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5 dark:border-slate-800 dark:bg-navy-900/70">
          <h2 class="text-xl font-bold text-slate-900 dark:text-white">٢. إرسال طلب شحنة فردي</h2>
          <form class="mt-5 space-y-3.5" @submit.prevent="submitSingleOrder">
            <input v-model="single.recipientName" required type="text" placeholder="اسم المستلم *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <input v-model="single.recipientPhone" required type="text" placeholder="رقم هاتف المستلم *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <select v-model="single.toGovId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="g in EGYPT_GOVERNORATES" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
            <input v-model="single.address" required type="text" placeholder="العنوان التفصيلي *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <div class="grid grid-cols-2 gap-3">
              <input v-model.number="single.weightKg" type="number" min="0.5" step="0.5" placeholder="الوزن (كجم)" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              <input v-model.number="single.codAmount" type="number" min="0" step="10" placeholder="التحصيل ج.م" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <input v-model="single.packageDescription" type="text" placeholder="وصف محتويات الطرد" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <button type="submit" class="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-500">
              رفع الطلب وإصدار رقم تتبع
            </button>
          </form>

          <div v-if="singleCreatedCode" class="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-xs font-bold text-emerald-700 dark:text-emerald-300">
            تم تسجيل الشحنة بنجاح! رقم التتبع:
            <NuxtLink :to="`/track?code=${singleCreatedCode}`" dir="ltr" class="mx-1 font-mono underline">
              {{ singleCreatedCode }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
