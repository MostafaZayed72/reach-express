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
  balance: 0,
})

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
              <select
                :value="u.role"
                class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                @change="changeRole(u, $event)"
              >
                <option value="merchant">تاجر (Merchant)</option>
                <option value="staff">موظف تشغيل (Staff)</option>
                <option value="super_admin">أدمن رئيسي (Super Admin)</option>
              </select>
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
            <input v-if="form.role === 'merchant'" v-model.number="form.balance" type="number" placeholder="رصيد افتتاحي (ج.م)" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white" />
            <button type="submit" class="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-400">
              إنشاء وتفعيل الحساب
            </button>
          </form>
        </div>
      </div>
  </DashboardShell>
</template>
