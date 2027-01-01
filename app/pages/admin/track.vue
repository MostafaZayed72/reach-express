<script setup lang="ts">
import { useAuth } from '~/composables/useAuth'

definePageMeta({ layout: 'dashboard' })

useSeoMeta({
  title: 'تتبع شحنة | لوحة الإدارة',
})

const route = useRoute()
const { user, fetchMe } = useAuth()
const initialCode = computed(() => String(route.query.code || 'EG021113636268'))

onMounted(async () => {
  await fetchMe()
  if (!user.value) return navigateTo('/login')
  if (user.value.role === 'merchant') return navigateTo('/merchant/track')
})
</script>

<template>
  <DashboardShell mode="admin" title="تتبع الشحنات" subtitle="متابعة مسار أي شحنة لحظة بلحظة برقم التتبع أو البوليصة">
    <TrackingWidget :initial-code="initialCode" />
  </DashboardShell>
</template>
