import { requireAuth } from '../../utils/auth'
import { getMemoryDb, type ServerShipment } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'
import { EGYPT_GOVERNORATES, SERVICE_TYPES, formatPackageWithCategory, resolveMerchantRateForGov, type ServiceType } from '~/data/shipping'

function calcQuote(fromGovId: string, toGovId: string, weightKg: number, serviceType: ServiceType, codAmount: number) {
  const toGov = EGYPT_GOVERNORATES.find((g) => g.id === toGovId) || EGYPT_GOVERNORATES[1]
  const srv = SERVICE_TYPES.find((s) => s.id === serviceType) || SERVICE_TYPES[0]
  const safeWeight = Math.max(0.5, Number(weightKg) || 1)
  const extraKg = Math.max(0, Math.ceil(safeWeight - 5))
  const sameGovDiscount = fromGovId === toGovId ? 0.85 : 1
  const rawBase = (toGov.basePrice + extraKg * toGov.extraKgPrice) * sameGovDiscount
  const serviceFee = Math.round(rawBase * srv.multiplier)
  const codFee = codAmount > 1000 ? Math.min(45, Math.round(codAmount * 0.01)) : 0
  const totalFee = serviceFee + codFee
  const isExternalAgent = toGov.id !== 'alexandria'
  const agentCost = isExternalAgent ? Math.round(totalFee * 0.65) : 0
  return { toGov, totalFee, isExternalAgent, agentCost }
}

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff', 'merchant'])
  const body = await readBody<{
    items?: Array<{
      trackingNumber?: string
      senderName?: string
      senderPhone?: string
      recipientName: string
      recipientPhone: string
      fromGovId?: string
      toGovId: string
      address: string
      category?: string
      packageDescription?: string
      statusNote?: string
      weightKg?: number
      serviceType?: ServiceType
      codAmount?: number
      shippingFee?: number
      pickupDate?: string
      pickupSlot?: 'صباحي (9 ص - 1 م)' | 'مسائي (2 م - 7 م)'
      merchantId?: string
    }>
  }>(event)

  const items = Array.isArray(body?.items) ? body.items : []
  if (!items.length) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى إرسال بيانات شحنة واحدة على الأقل' })
  }

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  const todayStr = nowStr.slice(0, 10)

  const created: ServerShipment[] = []
  const db = getMemoryDb()
  const supabase = getSupabaseAdmin()
  const merchantPermsCache = new Map<string, string[]>()

  async function resolveMerchantPermissions(mId: string): Promise<string[]> {
    if (merchantPermsCache.has(mId)) return merchantPermsCache.get(mId) ?? []
    let perms: string[] = []
    if (supabase) {
      const { data: prof } = await supabase.from('profiles').select('permissions').eq('id', mId).maybeSingle()
      perms = Array.isArray(prof?.permissions) ? prof.permissions : []
    } else {
      const u = db.users.find((x) => x.id === mId)
      perms = Array.isArray(u?.permissions) ? u.permissions : []
    }
    merchantPermsCache.set(mId, perms)
    return perms
  }

  for (const item of items) {
    const defaultFromGov = user.role !== 'merchant' && user.governorateId ? user.governorateId : 'alexandria'
    const fromGovId = item.fromGovId || defaultFromGov
    const toGovId = item.toGovId || 'cairo'
    const weightKg = Number(item.weightKg) || 2
    const serviceType: ServiceType = item.serviceType || 'standard'
    const codAmount = Number(item.codAmount) || 0
    const quote = calcQuote(fromGovId, toGovId, weightKg, serviceType, codAmount)

    const trackingNumber =
      user.role !== 'merchant' && item.trackingNumber?.trim()
        ? item.trackingNumber.trim().toUpperCase()
        : `RE-${Math.floor(100000 + Math.random() * 899999)}`
    const pickupDate = item.pickupDate || todayStr
    const expDt = new Date(pickupDate)
    expDt.setDate(expDt.getDate() + (serviceType === 'express' ? 1 : 2))
    const expectedDeliveryDate = expDt.toISOString().slice(0, 10)

    const merchantId = user.role === 'merchant' ? user.id : item.merchantId || user.id
    const merchantPerms = await resolveMerchantPermissions(merchantId)
    const merchantCustomFee = resolveMerchantRateForGov(merchantPerms, toGovId)
    const finalShippingFee =
      user.role !== 'merchant' && typeof item.shippingFee === 'number' && item.shippingFee > 0
        ? Math.round(item.shippingFee)
        : merchantCustomFee || quote.totalFee
    const finalAgentCost = quote.isExternalAgent ? Math.round(finalShippingFee * 0.65) : 0
    const senderName = item.senderName || user.companyName || user.fullName
    const senderPhone = item.senderPhone || user.phone

    const newShip: ServerShipment = {
      id: `shp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      trackingNumber,
      merchantId,
      senderName,
      senderPhone,
      recipientName: item.recipientName,
      recipientPhone: item.recipientPhone,
      fromGovId,
      toGovId,
      address: item.address,
      packageDescription: formatPackageWithCategory(item.category, item.packageDescription),
      weightKg,
      serviceType,
      codAmount,
      shippingFee: finalShippingFee,
      agentCost: finalAgentCost,
      isExternalAgent: quote.isExternalAgent,
      settlementStatus: 'pending',
      status: 'created',
      statusNote: item.statusNote?.trim() || 'تم تسجيل الطلب وإصدار رقم التتبع',
      pickupDate,
      expectedDeliveryDate,
      pickupSlot: item.pickupSlot || 'صباحي (9 ص - 1 م)',
      courierName: quote.isExternalAgent ? `وكيل المحافظات (${quote.toGov.name})` : 'بانتظار تعيين المندوب',
      courierPhone: quote.isExternalAgent ? '19885' : '',
      createdAt: nowStr,
      isPacked: false,
      scanCount: 0,
      history: [
        {
          status: 'created',
          title: 'تم تسجيل الطلب',
          location: 'الإسكندرية - المقر الرئيسي',
          timestamp: nowStr,
          note: `تم إصدار رقم التتبع ${trackingNumber}`,
        },
      ],
      followUps: [],
    }

    if (supabase) {
      await supabase.from('shipments').insert({
        tracking_number: newShip.trackingNumber,
        merchant_id: newShip.merchantId,
        sender_name: newShip.senderName,
        sender_phone: newShip.senderPhone,
        recipient_name: newShip.recipientName,
        recipient_phone: newShip.recipientPhone,
        from_gov_id: newShip.fromGovId,
        to_gov_id: newShip.toGovId,
        address: newShip.address,
        package_description: newShip.packageDescription,
        weight_kg: newShip.weightKg,
        service_type: newShip.serviceType,
        cod_amount: newShip.codAmount,
        shipping_fee: newShip.shippingFee,
        agent_cost: newShip.agentCost,
        is_external_agent: newShip.isExternalAgent,
        status: newShip.status,
        status_note: newShip.statusNote,
        courier_name: newShip.courierName,
        courier_phone: newShip.courierPhone,
        pickup_date: newShip.pickupDate,
        expected_delivery_date: newShip.expectedDeliveryDate,
        pickup_slot: newShip.pickupSlot,
      })
    } else {
      db.shipments.unshift(newShip)
    }

    created.push(newShip)
  }

  return { shipments: created, count: created.length }
})
