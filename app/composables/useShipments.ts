import {
  EGYPT_GOVERNORATES,
  INITIAL_SHIPMENTS,
  SERVICE_TYPES,
  SHIPMENT_STATUS_META,
  type ServiceType,
  type Shipment,
  type ShipmentStatus,
} from '~/data/shipping'

const STORAGE_KEY = 'reach_express_shipments_v2'

export function calculateShippingQuote(
  fromGovId: string,
  toGovId: string,
  weightKg: number,
  serviceType: ServiceType,
  codAmount = 0
) {
  const fromGov = EGYPT_GOVERNORATES.find((g) => g.id === fromGovId) || EGYPT_GOVERNORATES[0]
  const toGov = EGYPT_GOVERNORATES.find((g) => g.id === toGovId) || EGYPT_GOVERNORATES[1]
  const service = SERVICE_TYPES.find((s) => s.id === serviceType) || SERVICE_TYPES[0]

  const safeWeight = Math.max(0.5, Number(weightKg) || 1)
  const extraKg = Math.max(0, Math.ceil(safeWeight - 5))
  const sameGovDiscount = fromGov.id === toGov.id ? 0.85 : 1

  const rawBase = (toGov.basePrice + extraKg * toGov.extraKgPrice) * sameGovDiscount
  const serviceFee = Math.round(rawBase * service.multiplier)
  const codFee = codAmount > 1000 ? Math.min(45, Math.round(codAmount * 0.01)) : 0
  const totalFee = serviceFee + codFee

  // External agent is used when destination is outside Alexandria
  const isExternalAgent = toGov.id !== 'alexandria'
  const agentCost = isExternalAgent ? Math.round(totalFee * 0.65) : 0

  return {
    fromGov,
    toGov,
    service,
    baseFee: Math.round(rawBase),
    serviceFee,
    codFee,
    totalFee,
    isExternalAgent,
    agentCost,
    estimatedDays: serviceType === 'express' ? '24 ساعة كحد أقصى' : toGov.estimatedDays,
  }
}

export function useShipments() {
  const shipments = useState<Shipment[]>('reach_express_shipments_v2', () => [...INITIAL_SHIPMENTS])
  const hydrated = useState<boolean>('reach_express_hydrated_v2', () => false)

  onMounted(() => {
    if (hydrated.value) return
    hydrated.value = true
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Shipment[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          shipments.value = parsed
        }
      }
    } catch {
      // Fallback to initial shipments
    }
  })

  function persist() {
    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(shipments.value))
      } catch {
        // Ignore storage errors
      }
    }
  }

  function formatNow() {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  }

  function findByTracking(code: string): Shipment | undefined {
    const normalized = code.trim().toUpperCase()
    return shipments.value.find((s) => s.trackingNumber.toUpperCase() === normalized)
  }

  function updateStatus(shipmentId: string, newStatus: ShipmentStatus, customNote?: string) {
    const idx = shipments.value.findIndex((s) => s.id === shipmentId)
    if (idx === -1) return

    const current = shipments.value[idx]
    const meta = SHIPMENT_STATUS_META[newStatus]
    const toGov = EGYPT_GOVERNORATES.find((g) => g.id === current.toGovId)
    const fromGov = EGYPT_GOVERNORATES.find((g) => g.id === current.fromGovId)

    let location = toGov?.hubName || 'مركز التوزيع'
    if (newStatus === 'created' || newStatus === 'picked_up') {
      location = fromGov?.name || 'محطة الاستلام'
    } else if (newStatus === 'out_for_delivery' || newStatus === 'delivered') {
      location = `${toGov?.name || ''} - ${current.address.split('،')[0] || 'عنوان المستلم'}`
    }

    const newEvent = {
      status: newStatus,
      title: meta.label,
      location,
      timestamp: formatNow(),
      note: customNote || meta.description,
    }

    shipments.value[idx] = {
      ...current,
      status: newStatus,
      history: [...current.history, newEvent],
    }
    persist()
  }

  function addFollowUp(shipmentId: string, note: string, by = 'خدمة العملاء') {
    const idx = shipments.value.findIndex((s) => s.id === shipmentId)
    if (idx === -1 || !note.trim()) return

    const current = shipments.value[idx]
    const entry = {
      id: `fu-${Date.now()}`,
      note: note.trim(),
      by,
      timestamp: formatNow(),
    }

    shipments.value[idx] = {
      ...current,
      followUps: [entry, ...(current.followUps || [])],
    }
    persist()
  }

  function toggleSettlement(shipmentId: string) {
    const idx = shipments.value.findIndex((s) => s.id === shipmentId)
    if (idx === -1) return

    const current = shipments.value[idx]
    shipments.value[idx] = {
      ...current,
      settlementStatus: current.settlementStatus === 'settled' ? 'pending' : 'settled',
    }
    persist()
  }

  function createShipment(payload: {
    senderName: string
    senderPhone: string
    recipientName: string
    recipientPhone: string
    fromGovId: string
    toGovId: string
    address: string
    packageDescription: string
    weightKg: number
    serviceType: ServiceType
    codAmount: number
    pickupDate: string
    pickupSlot: 'صباحي (9 ص - 1 م)' | 'مسائي (2 م - 7 م)'
  }): Shipment {
    const quote = calculateShippingQuote(
      payload.fromGovId,
      payload.toGovId,
      payload.weightKg,
      payload.serviceType,
      payload.codAmount
    )

    const randomNum = Math.floor(100000 + Math.random() * 899999)
    const trackingNumber = `RE-${randomNum}`

    const pickupDt = new Date(payload.pickupDate || '2026-12-21')
    const daysToAdd = payload.serviceType === 'express' ? 1 : 2
    pickupDt.setDate(pickupDt.getDate() + daysToAdd)
    const expectedDeliveryDate = pickupDt.toISOString().slice(0, 10)

    const newShipment: Shipment = {
      id: `shp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      trackingNumber,
      senderName: payload.senderName,
      senderPhone: payload.senderPhone,
      recipientName: payload.recipientName,
      recipientPhone: payload.recipientPhone,
      fromGovId: payload.fromGovId,
      toGovId: payload.toGovId,
      address: payload.address,
      packageDescription: payload.packageDescription || 'طرد تجاري',
      weightKg: payload.weightKg,
      serviceType: payload.serviceType,
      codAmount: payload.codAmount,
      shippingFee: quote.totalFee,
      agentCost: quote.agentCost,
      isExternalAgent: quote.isExternalAgent,
      settlementStatus: 'pending',
      status: 'created',
      pickupDate: payload.pickupDate,
      expectedDeliveryDate,
      pickupSlot: payload.pickupSlot,
      courierName: quote.isExternalAgent
        ? `وكيل المحافظات (${quote.toGov.name})`
        : 'كابتن إسلام حسن (مندوب مباشر)',
      courierPhone: quote.isExternalAgent ? '19885' : '01145829103',
      createdAt: formatNow(),
      history: [
        {
          status: 'created',
          title: 'تم تسجيل الطلب',
          location: `${quote.fromGov.name} - بانتظار المندوب`,
          timestamp: formatNow(),
          note: quote.isExternalAgent
            ? `تم إصدار رقم التتبع ${trackingNumber} (شحن محافظات عبر الوكيل)`
            : `تم إصدار رقم التتبع ${trackingNumber} (توصيل مباشر داخل الإسكندرية)`,
        },
      ],
      followUps: [],
    }

    shipments.value = [newShipment, ...shipments.value]
    persist()
    return newShipment
  }

  function resetDemoData() {
    shipments.value = [...INITIAL_SHIPMENTS]
    persist()
  }

  return {
    shipments,
    findByTracking,
    updateStatus,
    addFollowUp,
    toggleSettlement,
    createShipment,
    resetDemoData,
  }
}
