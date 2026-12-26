<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'قسم مواد التغليف والخصومات | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const materials = ref<any[]>([])
const deductions = ref<any[]>([])
const merchants = ref<any[]>([])
const toast = ref('')

const matForm = reactive({ name: '', unitPrice: 15, stockQty: 100 })
const dedForm = reactive({ merchantId: '', materialId: '', quantity: 1, note: '' })

async function loadData() {
  const [packRes, usersRes] = await Promise.all([
    $fetch<{ materials: any[]; deductions: any[] }>('/api/packaging'),
    $fetch<{ users: any[] }>('/api/admin/users'),
  ])
  materials.value = packRes.materials || []
  deductions.value = packRes.deductions || []
  merchants.value = (usersRes.users || []).filter((u) => u.role === 'merchant')
  if (!dedForm.merchantId && merchants.value.length) dedForm.merchantId = merchants.value[0].id
  if (!dedForm.materialId && materials.value.length) dedForm.materialId = materials.value[0].id
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role === 'merchant') return navigateTo('/login')
  await loadData()
})

async function addMaterial() {
  await $fetch('/api/packaging', { method: 'POST', body: matForm })
  matForm.name = ''
  matForm.unitPrice = 15
  toast.value = 'تمت إضافة مادة التغليف بنجاح'
  setTimeout(() => (toast.value = ''), 3000)
  await loadData()
}

async function deductFromMerchant() {
  const res = await $fetch<{ newMerchantBalance: number }>('/api/packaging/deduct', {
    method: 'POST',
    body: dedForm,
  })
  dedForm.note = ''
  dedForm.quantity = 1
  toast.value = `تم الخصم من رصيد التاجر بنجاح (الرصيد الحالي: ${res.newMerchantBalance} ج.م)`
  setTimeout(() => (toast.value = ''), 3500)
  await loadData()
}
</script>

<template>
  <DashboardShell mode="admin" title="قسم مواد التغليف والخصومات" subtitle="إضافة أسعار مواد التغليف وخصمها تلقائياً من رصيد التاجر">
    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

      <div class="grid gap-8 lg:grid-cols-12">
        <!-- Add Material (Admin) -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70 lg:col-span-5">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">١. إضافة مادة تغليف وتسعيرها</h2>
          <form class="mt-4 space-y-3" @submit.prevent="addMaterial">
            <input v-model="matForm.name" required type="text" placeholder="اسم المادة (مثال: كرتونة مقاس كبير)" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <div class="grid grid-cols-2 gap-3">
              <input v-model.number="matForm.unitPrice" required type="number" min="1" placeholder="السعر ج.م" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              <input v-model.number="matForm.stockQty" type="number" min="1" placeholder="الكمية المتوفرة" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <button type="submit" class="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-500">
              إضافة لقائمة التغليف
            </button>
          </form>

          <div class="mt-6 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div v-for="m in materials" :key="m.id" class="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-navy-950">
              <span class="font-bold text-slate-900 dark:text-white">{{ m.name }}</span>
              <span class="font-extrabold text-orange-600 dark:text-orange-400">{{ m.unitPrice }} ج.م</span>
            </div>
          </div>
        </div>

        <!-- Deduct from Merchant -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900/70 lg:col-span-7">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">٢. خصم مواد تغليف من رصيد التاجر</h2>
          <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="deductFromMerchant">
            <select v-model="dedForm.merchantId" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="m in merchants" :key="m.id" :value="m.id">
                {{ m.companyName || m.fullName }} (رصيد: {{ m.balance }} ج.م)
              </option>
            </select>
            <select v-model="dedForm.materialId" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
              <option v-for="mat in materials" :key="mat.id" :value="mat.id">
                {{ mat.name }} ({{ mat.unitPrice }} ج.م)
              </option>
            </select>
            <input v-model.number="dedForm.quantity" type="number" min="1" placeholder="الكمية" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <input v-model="dedForm.note" type="text" placeholder="ملاحظة (اختياري)" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <button type="submit" class="sm:col-span-2 rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 py-3 text-sm font-bold text-white shadow">
              تأكيد الخصم من رصيد التاجر
            </button>
          </form>

          <h3 class="mt-7 text-sm font-bold text-slate-900 dark:text-white">سجل الخصومات الأخيرة</h3>
          <div class="mt-3 space-y-2.5">
            <div v-for="d in deductions" :key="d.id" class="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-navy-950">
              <div>
                <div class="font-bold text-slate-900 dark:text-white">{{ d.merchantName }} — {{ d.materialName }} ({{ d.quantity }}×)</div>
                <div class="text-slate-500 dark:text-slate-400">{{ d.note }} • {{ d.createdAt }}</div>
              </div>
              <span class="font-extrabold text-rose-600 dark:text-rose-400">-{{ d.totalCost }} ج.م</span>
            </div>
          </div>
        </div>
      </div>
  </DashboardShell>
</template>
