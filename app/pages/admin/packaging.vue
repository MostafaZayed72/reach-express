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

const editingMatId = ref<string | null>(null)
const editMatForm = reactive({ name: '', unitPrice: 0, stockQty: 0 })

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

function showToast(msg: string) {
  toast.value = msg
  setTimeout(() => (toast.value = ''), 3200)
}

async function addMaterial() {
  await $fetch('/api/packaging', { method: 'POST', body: matForm })
  matForm.name = ''
  matForm.unitPrice = 15
  matForm.stockQty = 100
  showToast('تمت إضافة مادة التغليف بنجاح')
  await loadData()
}

function startEditMaterial(m: any) {
  editingMatId.value = m.id
  editMatForm.name = m.name
  editMatForm.unitPrice = Number(m.unitPrice)
  editMatForm.stockQty = Number(m.stockQty || 0)
}

async function saveEditMaterial(id: string) {
  await $fetch(`/api/packaging/${id}`, {
    method: 'PATCH',
    body: {
      name: editMatForm.name,
      unitPrice: Number(editMatForm.unitPrice),
      stockQty: Number(editMatForm.stockQty),
    },
  })
  editingMatId.value = null
  showToast('تم تحديث مادة التغليف وسعرها بنجاح')
  await loadData()
}

async function deleteMaterial(m: any) {
  await $fetch(`/api/packaging/${m.id}`, { method: 'DELETE' })
  if (dedForm.materialId === m.id) dedForm.materialId = ''
  showToast(`تم حذف "${m.name}" من قائمة التغليف`)
  await loadData()
}

async function deductFromMerchant() {
  const res = await $fetch<{ newMerchantBalance: number }>('/api/packaging/deduct', {
    method: 'POST',
    body: dedForm,
  })
  dedForm.note = ''
  dedForm.quantity = 1
  showToast(`تم الخصم من رصيد التاجر بنجاح (الرصيد: ${res.newMerchantBalance} EGP)`)
  await loadData()
}
</script>

<template>
  <DashboardShell mode="admin" title="قسم مواد التغليف والخصومات" subtitle="إضافة وتعديل وحذف مواد التغليف وأسعارها وخصمها من رصيد التاجر">
    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

    <div class="grid gap-6 lg:grid-cols-12">
      <!-- Manage Materials (Add / Edit / Delete) -->
      <div class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-navy-900/70 lg:col-span-5">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">١. إدارة مواد التغليف وأسعارها</h2>
        <form class="mt-4 space-y-3" @submit.prevent="addMaterial">
          <input v-model="matForm.name" required type="text" placeholder="اسم المادة (مثال: كرتونة مقاس كبير)" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-500">السعر (EGP)</label>
              <input v-model.number="matForm.unitPrice" required type="number" min="1" dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-500">المخزون</label>
              <input v-model.number="matForm.stockQty" type="number" min="0" dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
          </div>
          <button type="submit" class="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500">
            + إضافة لقائمة التغليف
          </button>
        </form>

        <!-- Materials List with Edit & Delete -->
        <div class="mt-6 space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div
            v-for="m in materials"
            :key="m.id"
            class="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-navy-950"
          >
            <!-- Edit Mode -->
            <div v-if="editingMatId === m.id" class="space-y-2.5">
              <input v-model="editMatForm.name" type="text" class="w-full rounded-lg border border-blue-500 bg-white px-3 py-1.5 text-xs font-bold dark:bg-navy-900 dark:text-white" />
              <div class="grid grid-cols-2 gap-2">
                <input v-model.number="editMatForm.unitPrice" type="number" min="1" dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" placeholder="السعر" class="w-full rounded-lg border border-blue-500 bg-white px-2.5 py-1.5 text-left text-xs font-bold dark:bg-navy-900 dark:text-white" />
                <input v-model.number="editMatForm.stockQty" type="number" min="0" dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" placeholder="المخزون" class="w-full rounded-lg border border-blue-500 bg-white px-2.5 py-1.5 text-left text-xs font-bold dark:bg-navy-900 dark:text-white" />
              </div>
              <div class="flex gap-2">
                <button type="button" class="flex-1 rounded-lg bg-emerald-500 py-1.5 text-xs font-bold text-white" @click="saveEditMaterial(m.id)">حفظ التعديل ✓</button>
                <button type="button" class="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingMatId = null">إلغاء</button>
              </div>
            </div>

            <!-- Display Mode -->
            <div v-else class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="truncate text-sm font-extrabold text-slate-900 dark:text-white">{{ m.name }}</div>
                <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  المتوفر: <span dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif">{{ m.stockQty }}</span>
                </div>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <span dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="text-sm font-extrabold text-orange-600 dark:text-orange-400">
                  {{ m.unitPrice }} EGP
                </span>
                <button
                  type="button"
                  title="تعديل المادة والسعر"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-300"
                  @click="startEditMaterial(m)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
                <button
                  type="button"
                  title="حذف المادة"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-500 hover:text-white dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
                  @click="deleteMaterial(m)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Deduct from Merchant -->
      <div class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-navy-900/70 lg:col-span-7">
        <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">٢. خصم مواد تغليف من رصيد التاجر</h2>
        <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="deductFromMerchant">
          <select v-model="dedForm.merchantId" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
            <option v-for="m in merchants" :key="m.id" :value="m.id">
              {{ m.companyName || m.fullName }}
            </option>
          </select>
          <select v-model="dedForm.materialId" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
            <option v-for="mat in materials" :key="mat.id" :value="mat.id">
              {{ mat.name }} ({{ mat.unitPrice }} EGP)
            </option>
          </select>
          <input v-model.number="dedForm.quantity" type="number" min="1" placeholder="الكمية" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <input v-model="dedForm.note" type="text" placeholder="ملاحظة (اختياري)" class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
          <button type="submit" class="sm:col-span-2 rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 py-3 text-sm font-bold text-white shadow">
            تأكيد الخصم من رصيد التاجر
          </button>
        </form>

        <h3 class="mt-7 text-sm font-extrabold text-slate-900 dark:text-white">سجل الخصومات الأخيرة</h3>
        <div class="mt-3 space-y-2.5">
          <div v-for="d in deductions" :key="d.id" class="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-navy-950">
            <div>
              <div class="text-sm font-extrabold text-slate-900 dark:text-white">{{ d.merchantName }} — {{ d.materialName }} ({{ d.quantity }}×)</div>
              <div class="mt-0.5 font-semibold text-slate-500 dark:text-slate-400">{{ d.note }} • {{ d.createdAt }}</div>
            </div>
            <span dir="ltr" style="font-family: ui-sans-serif, system-ui, sans-serif" class="shrink-0 text-sm font-extrabold text-rose-600 dark:text-rose-400">
              -{{ Number(d.totalCost).toLocaleString('en-US') }} EGP
            </span>
          </div>
        </div>
      </div>
    </div>
  </DashboardShell>
</template>
