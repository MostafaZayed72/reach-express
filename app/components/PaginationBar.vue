<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    totalItems: number
    currentPage: number
    pageSize?: number
  }>(),
  { pageSize: 10 }
)

const emit = defineEmits<{
  'update:currentPage': [page: number]
  'update:pageSize': [size: number]
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.totalItems / props.pageSize)))

const startItem = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.currentPage - 1) * props.pageSize + 1
})

const endItem = computed(() => Math.min(props.totalItems, props.currentPage * props.pageSize))

const pageNumbers = computed(() => {
  const pages: number[] = []
  const maxVisible = 5
  let start = Math.max(1, props.currentPage - 2)
  const end = Math.min(totalPages.value, start + maxVisible - 1)
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

function goTo(p: number) {
  const clamped = Math.min(Math.max(1, p), totalPages.value)
  emit('update:currentPage', clamped)
}

function changeSize(event: Event) {
  const size = Number((event.target as HTMLSelectElement).value) || 10
  emit('update:pageSize', size)
  emit('update:currentPage', 1)
}
</script>

<template>
  <div
    class="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs font-bold text-slate-700 sm:flex-row sm:px-5 sm:py-3.5 dark:border-slate-800 dark:bg-navy-950/60 dark:text-slate-200"
  >
    <div class="flex items-center gap-3">
      <span>عرض {{ startItem }} - {{ endItem }} من أصل {{ totalItems }}</span>
      <select
        :value="pageSize"
        class="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        @change="changeSize"
      >
        <option :value="5">5 / صفحة</option>
        <option :value="10">10 / صفحة</option>
        <option :value="20">20 / صفحة</option>
        <option :value="50">50 / صفحة</option>
      </select>
    </div>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        :disabled="currentPage <= 1"
        class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200"
        @click="goTo(currentPage - 1)"
      >
        السابق
      </button>

      <button
        v-for="p in pageNumbers"
        :key="p"
        type="button"
        class="h-8 min-w-[32px] rounded-lg px-2 text-xs font-extrabold transition"
        :class="
          p === currentPage
            ? 'bg-orange-500 text-white shadow-sm'
            : 'border border-slate-300 bg-white text-slate-700 hover:border-orange-500 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200'
        "
        @click="goTo(p)"
      >
        {{ p }}
      </button>

      <button
        type="button"
        :disabled="currentPage >= totalPages"
        class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200"
        @click="goTo(currentPage + 1)"
      >
        التالي
      </button>
    </div>
  </div>
</template>
