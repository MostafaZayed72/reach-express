<script setup lang="ts">
interface Props {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  decorative?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  decorative: false,
})

const sizeClasses: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-11 w-11 ring-2',
  md: 'h-14 w-14 sm:h-16 sm:w-16 ring-2',
  lg: 'h-48 w-48 sm:h-56 sm:w-56 ring-4',
  xl: 'h-64 w-64 sm:h-80 sm:w-80 lg:h-[360px] lg:w-[360px] ring-4',
}
</script>

<template>
  <div class="relative inline-flex items-center justify-center">
    <div
      v-if="decorative"
      aria-hidden="true"
      class="absolute -inset-4 rounded-full bg-gradient-to-tr from-orange-500/30 via-blue-500/20 to-sky-400/20 blur-2xl"
    />
    <div
      :class="[
        sizeClasses[props.size],
        'relative overflow-hidden rounded-full bg-navy-950 ring-orange-500/85 shadow-xl shadow-blue-950/30 transition-all duration-300 dark:ring-orange-400/90 dark:shadow-blue-500/20',
      ]"
    >
      <img
        src="/images/logo.jpg"
        alt="شعار ريتش إكسبريس للشحن السريع Reach Express"
        class="h-full w-full scale-[1.04] rounded-full object-cover object-center"
        loading="eager"
      />
    </div>
  </div>
</template>
