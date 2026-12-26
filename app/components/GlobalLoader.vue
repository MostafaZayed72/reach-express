<script setup lang="ts">
import { useGlobalLoader } from '~/composables/useGlobalLoader'

const { isLoading } = useGlobalLoader()
</script>

<template>
  <Transition
    enter-active-class="transition duration-150 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isLoading"
      class="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-navy-950/55 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="جارٍ تحميل البيانات"
    >
      <div class="relative flex h-28 w-28 items-center justify-center">
        <!-- Spinning Outer Ring -->
        <div
          class="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-orange-500 border-r-blue-500"
        />
        <!-- Spinning Inner Logo -->
        <div
          class="h-20 w-20 animate-[spin_2.2s_linear_infinite] overflow-hidden rounded-full border-2 border-orange-400/70 bg-navy-950 shadow-2xl shadow-orange-500/30"
        >
          <img
            src="/images/logo.jpg"
            alt="Reach Express"
            class="h-full w-full scale-105 object-cover"
          />
        </div>
      </div>
      <span class="mt-4 rounded-full bg-navy-950/90 px-4 py-1.5 text-xs font-extrabold text-white shadow-lg">
        جارٍ تحميل البيانات...
      </span>
    </div>
  </Transition>
</template>
