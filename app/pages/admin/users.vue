<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

useSeoMeta({
  title: 'إدارة التجار والصلاحيات | لوحة الأدمن',
})

const { user, fetchMe } = useAuth()
const users = ref<any[]>([])
const currentPage = ref(1)
const pageSize = ref(10)
const showModal = ref(false)

const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return users.value.slice(start, start + pageSize.value)
})
const toast = ref('')

const form = reactive({
  fullName: '',
  companyName: '',
  email: '',
  phone: '',
  password: '',
  role: 'merchant' as 'merchant' | 'staff' | 'super_admin',
  governorateId: 'alexandria',
  balance: 0,
  shippingRates: {
    alexandria: null as number | null,
    cairoGiza: null as number | null,
    delta: null as number | null,
  },
})

const editingFeeUserId = ref<string | null>(null)
const editingRates = reactive({
  alexandria: 0,
  cairoGiza: 0,
  delta: 0,
})

function startFeeEdit(u: any) {
  editingFeeUserId.value = u.id
  editingRates.alexandria = Number(u.shippingRates?.alexandria || u.customShippingFee || 0)
  editingRates.cairoGiza = Number(u.shippingRates?.cairoGiza || u.customShippingFee || 0)
  editingRates.delta = Number(u.shippingRates?.delta || u.customShippingFee || 0)
}

async function saveCustomFee(u: any) {
  const shippingRates = {
    alexandria: editingRates.alexandria > 0 ? Number(editingRates.alexandria) : null,
    cairoGiza: editingRates.cairoGiza > 0 ? Number(editingRates.cairoGiza) : null,
    delta: editingRates.delta > 0 ? Number(editingRates.delta) : null,
  }
  await $fetch(`/api/admin/users/${u.id}`, {
    method: 'PATCH',
    body: { shippingRates },
  })
  u.shippingRates = shippingRates
  editingFeeUserId.value = null
  toast.value = `تم تحديث أسعار الشحن الخاصة بالتاجر ${u.companyName || u.fullName} بنجاح`
  setTimeout(() => (toast.value = ''), 3000)
}

async function loadUsers() {
  const res = await $fetch<{ users: any[] }>('/api/admin/users')
  users.value = res.users || []
}

onMounted(async () => {
  await fetchMe()
  if (!user.value || user.value.role !== 'super_admin') return navigateTo('/admin/shipments')
  await loadUsers()
})

async function createUser() {
  await $fetch('/api/admin/users', { method: 'POST', body: form })
  showModal.value = false
  toast.value = 'تم إنشاء الحساب بنجاح'
  setTimeout(() => (toast.value = ''), 3000)
  form.fullName = ''
  form.companyName = ''
  form.email = ''
  form.phone = ''
  form.password = ''
  form.balance = 0
  form.shippingRates.alexandria = null
  form.shippingRates.cairoGiza = null
  form.shippingRates.delta = null
  await loadUsers()
}

async function toggleActive(u: any) {
  await $fetch(`/api/admin/users/${u.id}`, {
    method: 'PATCH',
    body: { isActive: !u.isActive },
  })
  await loadUsers()
}

async function changeRole(u: any, event: Event) {
  const role = (event.target as HTMLSelectElement).value
  await $fetch(`/api/admin/users/${u.id}`, {
    method: 'PATCH',
    body: { role },
  })
  toast.value = 'تم تحديث الدور والصلاحيات'
  setTimeout(() => (toast.value = ''), 3000)
  await loadUsers()
}

async function changeBranch(u: any, event: Event) {
  const governorateId = (event.target as HTMLSelectElement).value
  await $fetch(`/api/admin/users/${u.id}`, {
    method: 'PATCH',
    body: { governorateId },
  })
  u.governorateId = governorateId
  toast.value = `تم تحديد فرع الحساب إلى ${governorateId === 'nasr_city' ? 'القاهرة (مدينة نصر)' : 'الإسكندرية'}`
  setTimeout(() => (toast.value = ''), 3000)
}
</script>

<template>
  <DashboardShell mode="admin" title="إدارة التجار والصلاحيات" subtitle="إنشاء حسابات التجار وتوزيع أدوار الموظفين (User Roles)">
    <template #actions>
      <button
        type="button"
        class="rounded-xl bg-gradient-to-l from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow"
        @click="showModal = true"
      >
        + إضافة حساب جديد
      </button>
    </template>

    <div v-if="toast" class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-navy-950 px-5 py-3 text-sm font-bold text-white shadow-2xl">
      {{ toast }}
    </div>

    <div class="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900/70">
      <table class="w-full min-w-[820px] text-right text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-800 dark:border-slate-800 dark:bg-navy-950 dark:text-slate-100">
          <tr>
            <th class="px-5 py-4">الاسم / الشركة</th>
            <th class="px-5 py-4">البريد والهاتف</th>
            <th class="px-5 py-4">الدور (Role)</th>
            <th class="px-5 py-4">أسعار الشحن الخاصة</th>
            <th class="px-5 py-4">الرصيد</th>
            <th class="px-5 py-4">الحالة</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="u in paginatedUsers" :key="u.id">
            <td class="px-5 py-4">
              <div class="text-base font-bold text-slate-900 dark:text-white">{{ u.fullName }}</div>
              <div class="text-xs font-semibold text-slate-600 dark:text-slate-300">{{ u.companyName }}</div>
            </td>
            <td class="px-5 py-4 text-sm font-semibold">
              <div dir="ltr" class="text-right font-mono font-bold text-blue-600 dark:text-blue-400">{{ u.email }}</div>
              <div dir="ltr" class="text-right font-mono text-xs font-bold text-slate-600 dark:text-slate-300">{{ u.phone }}</div>
            </td>
            <td class="px-5 py-4">
              <div class="space-y-1.5">
                <select
                  :value="u.role"
                  class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  @change="changeRole(u, $event)"
                >
                  <option value="merchant">تاجر (Merchant)</option>
                  <option value="staff">موظف تشغيل (Staff)</option>
                  <option value="super_admin">أدمن رئيسي (Super Admin)</option>
                </select>
                <select
                  v-if="u.role !== 'merchant'"
                  :value="u.governorateId || 'alexandria'"
                  class="block rounded-xl border border-blue-500/30 bg-blue-500/5 px-3 py-1.5 text-[11px] font-extrabold text-blue-700 dark:text-blue-300"
                  @change="changeBranch(u, $event)"
                >
                  <option value="alexandria">فرع الإسكندرية</option>
                  <option value="nasr_city">فرع القاهرة (مدينة نصر)</option>
                </select>
              </div>
            </td>
            <td class="px-5 py-4">
              <div v-if="u.role !== 'merchant'" class="text-xs font-bold text-slate-400">—</div>
              <div v-else-if="editingFeeUserId === u.id" class="space-y-1.5">
                <div class="grid grid-cols-3 gap-1.5">
                  <div>
                    <span class="block text-[10px] font-bold text-slate-500">إسكندرية</span>
                    <input v-model.number="editingRates.alexandria" type="number" min="0" dir="ltr" class="w-full rounded-lg border border-blue-500 bg-white px-2 py-1 text-left text-xs font-extrabold dark:bg-navy-950 dark:text-white" />
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold text-slate-500">قاهرة/جيزة</span>
                    <input v-model.number="editingRates.cairoGiza" type="number" min="0" dir="ltr" class="w-full rounded-lg border border-blue-500 bg-white px-2 py-1 text-left text-xs font-extrabold dark:bg-navy-950 dark:text-white" />
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold text-slate-500">الدلتا</span>
                    <input v-model.number="editingRates.delta" type="number" min="0" dir="ltr" class="w-full rounded-lg border border-blue-500 bg-white px-2 py-1 text-left text-xs font-extrabold dark:bg-navy-950 dark:text-white" />
                  </div>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" class="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white" @click="saveCustomFee(u)">حفظ ✓</button>
                  <button type="button" class="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200" @click="editingFeeUserId = null">إلغاء</button>
                </div>
              </div>
              <div v-else class="flex items-center gap-2">
                <div class="space-y-0.5 text-xs font-bold">
                  <div v-if="!u.shippingRates?.alexandria && !u.shippingRates?.cairoGiza && !u.shippingRates?.delta" class="text-slate-500">
                    {{ u.customShippingFee ? `${u.customShippingFee} ج.م (موحد)` : 'افتراضي (حسب المحافظة)' }}
                  </div>
                  <template v-else>
                    <div class="text-blue-600 dark:text-blue-400">إسكندرية: {{ u.shippingRates.alexandria || 'افتراضي' }} ج.م</div>
                    <div class="text-emerald-600 dark:text-emerald-400">القاهرة والجيزة: {{ u.shippingRates.cairoGiza || 'افتراضي' }} ج.م</div>
                    <div class="text-orange-600 dark:text-orange-400">الدلتا: {{ u.shippingRates.delta || 'افتراضي' }} ج.م</div>
                  </template>
                </div>
                <button
                  type="button"
                  title="تعديل أسعار الشحن الخاصة بالتاجر"
                  class="rounded-md p-1 text-slate-400 hover:bg-orange-500/15 hover:text-orange-600"
                  @click="startFeeEdit(u)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
              </div>
            </td>
            <td class="px-5 py-4 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
              {{ u.role === 'merchant' ? `${u.balance} ج.م` : '—' }}
            </td>
            <td class="px-5 py-4">
              <button
                type="button"
                class="rounded-full px-3.5 py-1 text-xs font-extrabold"
                :class="u.isActive ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'"
                @click="toggleActive(u)"
              >
                {{ u.isActive ? 'نشط ✓' : 'موقوف' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <PaginationBar
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total-items="users.length"
      />
    </div>

      <!-- Add User Modal -->
      <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-navy-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 class="text-lg font-bold text-slate-900 dark:text-white">إضافة حساب تاجر أو موظف</h3>
            <button type="button" class="text-sm font-bold text-slate-500" @click="showModal = false">✕</button>
          </div>
          <form class="mt-4 space-y-3" @submit.prevent="createUser">
            <input v-model="form.fullName" required type="text" placeholder="الاسم الكامل *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <input v-model="form.companyName" type="text" placeholder="اسم المتجر / الشركة" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <div class="grid grid-cols-2 gap-3">
              <input v-model="form.email" required type="email" dir="ltr" placeholder="email@domain.eg" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              <input v-model="form.phone" required type="text" dir="ltr" placeholder="010XXXXXXXX" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <input v-model="form.password" required type="text" dir="ltr" placeholder="كلمة المرور *" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
              <select v-model="form.role" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                <option value="merchant">تاجر (Merchant)</option>
                <option value="staff">موظف تشغيل (Staff)</option>
                <option value="super_admin">أدمن رئيسي</option>
              </select>
            </div>
            <div v-if="form.role !== 'merchant'">
              <label class="mb-1 block text-xs font-bold text-slate-500">فرع الحساب (عزل الأوردرات):</label>
              <select v-model="form.governorateId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white">
                <option value="alexandria">فرع الإسكندرية</option>
                <option value="nasr_city">فرع القاهرة (مدينة نصر)</option>
              </select>
            </div>
            <div v-if="form.role === 'merchant'" class="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-navy-950/60">
              <input v-model.number="form.balance" type="number" placeholder="رصيد افتتاحي (ج.م)" class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white" />
              <div class="text-xs font-extrabold text-slate-600 dark:text-slate-300">أسعار الشحن الخاصة بالتاجر (اختياري):</div>
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="mb-1 block text-[11px] font-bold text-slate-500">سعر الإسكندرية</label>
                  <input v-model.number="form.shippingRates.alexandria" type="number" min="0" placeholder="ج.م" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] font-bold text-slate-500">القاهرة والجيزة</label>
                  <input v-model.number="form.shippingRates.cairoGiza" type="number" min="0" placeholder="ج.م" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] font-bold text-slate-500">سعر الدلتا</label>
                  <input v-model.number="form.shippingRates.delta" type="number" min="0" placeholder="ج.م" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white" />
                </div>
              </div>
            </div>
            <button type="submit" class="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-400">
              إنشاء وتفعيل الحساب
            </button>
          </form>
        </div>
      </div>
  </DashboardShell>
</template>
