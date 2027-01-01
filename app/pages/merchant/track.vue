<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: 'dashboard' })

useSeoMeta({
  title: 'تتبع شحنة | بوابة التاجر',
})

const route = useRoute()
const { user, fetchMe } = useAuth()
const initialCode = computed(() => String(route.query.code || 'RE-849201'))

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  if (user.value.role !== 'merchant') return navigateTo('/admin/track')
})
</script>

<template>
  <DashboardShell mode="merchant" title="تتبع الشحنات" subtitle="متابعة مسار شحناتك لحظة بلحظة برقم التتبع أو البوليصة">
    <TrackingWidget :initial-code="initialCode" />
  </DashboardShell>
</template>
