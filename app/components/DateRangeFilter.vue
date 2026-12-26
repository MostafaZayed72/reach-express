<script setup lang="ts">
export type PeriodOption = 'all' | 'day' | 'yesterday' | 'week' | 'month' | 'year' | 'custom'

const props = defineProps<{
  period: PeriodOption
  fromDate: string
  toDate: string
}>()

const emit = defineEmits<{
  'update:period': [val: PeriodOption]
  'update:fromDate': [val: string]
  'update:toDate': [val: string]
}>()

const options: { id: PeriodOption; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'day', label: 'اليوم' },
  { id: 'yesterday', label: 'أمس' },
  { id: 'week', label: 'آخر أسبوع' },
  { id: 'month', label: 'آخر شهر' },
  { id: 'year', label: 'آخر سنة' },
  { id: 'custom', label: 'تاريخ محدد' },
]
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900/70">
    <span class="text-xs font-extrabold text-slate-600 dark:text-slate-300">الفترة الزمنية:</span>

    <button
      v-for="opt in options"
      :key="opt.id"
      type="button"
      class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
      :class="
        props.period === opt.id
          ? 'bg-navy-950 text-white shadow-sm dark:bg-orange-500'
          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-navy-950 dark:text-slate-200'
      "
      @click="emit('update:period', opt.id)"
    >
      {{ opt.label }}
    </button>

    <div v-if="props.period === 'custom'" class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-bold text-slate-600 dark:text-slate-300">من:</span>
      <input
        :value="props.fromDate"
        type="date"
        class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        @input="emit('update:fromDate', ($event.target as HTMLInputElement).value)"
      />
      <span class="text-xs font-bold text-slate-600 dark:text-slate-300">إلى:</span>
      <input
        :value="props.toDate"
        type="date"
        class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        @input="emit('update:toDate', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>
