<script setup lang="ts">
import QRCode from 'qrcode'
import { EGYPT_GOVERNORATES } from '~/data/shipping'

const props = defineProps<{
  shipment: {
    trackingNumber: string
    senderName: string
    recipientName: string
    recipientPhone: string
    fromGovId: string
    toGovId: string
    address: string
    packageDescription?: string
    weightKg: number
    codAmount: number
    courierName?: string
    courierPhone?: string
  } | null
}>()

const emit = defineEmits<{
  close: []
}>()

const qrDataUrl = ref('')

watch(
  () => props.shipment?.trackingNumber,
  async (code) => {
    if (!code) {
      qrDataUrl.value = ''
      return
    }
    try {
      qrDataUrl.value = await QRCode.toDataURL(code, {
        width: 180,
        margin: 1,
        color: {
          dark: '#041638',
          light: '#ffffff',
        },
      })
    } catch {
      qrDataUrl.value = ''
    }
  },
  { immediate: true }
)

function getGovName(id: string) {
  return EGYPT_GOVERNORATES.find((g) => g.id === id)?.name || id
}

function printWaybill() {
  if (import.meta.client) {
    window.print()
  }
}
</script>

<template>
  <div
    v-if="shipment"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
  >
    <div class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-200 pb-4">
        <div class="flex items-center gap-3">
          <img src="/images/logo.jpg" alt="Reach Express" class="h-10 w-10 rounded-full object-cover" />
          <div>
            <div class="text-sm font-extrabold text-navy-950">REACH EXPRESS</div>
            <div class="text-[11px] font-semibold text-orange-600">بوليصة شحن رسمية (QR Code)</div>
          </div>
        </div>
        <button type="button" class="text-sm font-bold text-slate-500 print:hidden" @click="emit('close')">
          ✕
        </button>
      </div>

      <!-- QR + Tracking Number -->
      <div class="mt-4 flex flex-col items-center justify-between gap-4 rounded-2xl bg-slate-100 p-4 sm:flex-row">
        <div class="text-center sm:text-right">
          <div class="text-xs font-semibold text-slate-500">رقم تتبع المرسل إليه</div>
          <div dir="ltr" class="mt-1 font-mono text-2xl font-extrabold tracking-widest text-navy-950">
            {{ shipment.trackingNumber }}
          </div>
          <div class="mt-1 text-[11px] text-slate-500">
            امسح الكود بجهاز الليزر لتسجيل الخروج والتكويد
          </div>
        </div>

        <div class="shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
          <img v-if="qrDataUrl" :src="qrDataUrl" :alt="shipment.trackingNumber" class="h-28 w-28" />
        </div>
      </div>

      <!-- Details -->
      <div class="mt-4 space-y-2 text-xs">
        <div class="flex justify-between">
          <span class="text-slate-500">الراسل:</span>
          <span class="font-bold">{{ shipment.senderName }} ({{ getGovName(shipment.fromGovId) }})</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">المرسل إليه:</span>
          <span class="font-bold">{{ shipment.recipientName }} ({{ getGovName(shipment.toGovId) }})</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">هاتف المستلم:</span>
          <span dir="ltr" class="font-mono font-bold">{{ shipment.recipientPhone }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">العنوان:</span>
          <span class="max-w-[260px] text-left font-medium">{{ shipment.address }}</span>
        </div>
        <div v-if="shipment.courierName" class="flex justify-between">
          <span class="text-slate-500">المندوب المسؤول:</span>
          <span class="font-bold text-blue-700">{{ shipment.courierName }} {{ shipment.courierPhone ? `(${shipment.courierPhone})` : '' }}</span>
        </div>
        <div class="flex justify-between border-t border-slate-200 pt-2">
          <span class="text-slate-500">المطلوب تحصيله (COD):</span>
          <span class="text-sm font-extrabold text-emerald-700">{{ shipment.codAmount }} ج.م</span>
        </div>
      </div>

      <div class="mt-6 flex gap-3 print:hidden">
        <button
          type="button"
          class="flex-1 rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white hover:bg-orange-400"
          @click="printWaybill"
        >
          طباعة البوليصة
        </button>
        <NuxtLink
          :to="`/track?code=${shipment.trackingNumber}`"
          class="flex-1 rounded-xl bg-blue-600 py-2.5 text-center text-xs font-bold text-white hover:bg-blue-500"
        >
          صفحة التتبع
        </NuxtLink>
        <button
          type="button"
          class="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          @click="emit('close')"
        >
          إغلاق
        </button>
      </div>
    </div>
  </div>
</template>
