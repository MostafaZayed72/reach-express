import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

function extractTrackingCode(rawInput: string): string {
  const trimmed = rawInput.trim()
  const match = trimmed.match(/code=([A-Za-z0-9-]+)/i)
  if (match && match[1]) {
    return match[1].toUpperCase()
  }
  return trimmed.toUpperCase()
}

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff'])
  const body = await readBody<{ code?: string; mode?: 'register' | 'dispatch' }>(event)
  const trackingNumber = extractTrackingCode(body?.code || '')
  const mode = body?.mode || 'register'

  if (!trackingNumber) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى مسح أو إدخال كود البوليصة' })
  }

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  const nowStr = `${todayStr} ${timeStr}`

  const supabase = getSupabaseAdmin()

  if (mode === 'register') {
    if (supabase) {
      const { data: existing } = await supabase
        .from('shipments')
        .select('id, tracking_number, created_at')
        .or(`tracking_number.eq.${trackingNumber},external_waybill.eq.${trackingNumber}`)
        .maybeSingle()

      if (existing) {
        throw createError({
          statusCode: 409,
          statusMessage: `هذه الشحنة مسجلة بالفعل (${trackingNumber})`,
        })
      }

      const { data: created, error: insErr } = await supabase
        .from('shipments')
        .insert({
          tracking_number: trackingNumber,
          sender_name: 'تسجيل سريع بالباركود',
          sender_phone: user.phone || '19885',
          recipient_name: `شحنة ${trackingNumber}`,
          recipient_phone: '',
          from_gov_id: 'alexandria',
          to_gov_id: 'alexandria',
          address: 'تم التسجيل عبر مسح QR Code',
          package_description: 'طلب مسجل بالباركود',
          weight_kg: 1,
          service_type: 'standard',
          cod_amount: 0,
          shipping_fee: 45,
          agent_cost: 0,
          is_external_agent: false,
          status: 'picked_up',
          status_note: `تم تسجيل الأوردر عبر مسح QR في ${nowStr}`,
          courier_name: 'مندوب الإسكندرية المباشر',
          courier_phone: '19885',
          pickup_date: todayStr,
          expected_delivery_date: todayStr,
          is_packed: true,
          packed_at: now.toISOString(),
          packed_by: user.fullName,
          scan_count: 1,
        })
        .select('*')
        .single()

      if (insErr) {
        throw createError({ statusCode: 400, statusMessage: insErr.message })
      }

      await supabase.from('shipment_scans').insert({
        shipment_id: created.id,
        tracking_number: trackingNumber,
        scanned_by: user.fullName,
        is_duplicate: false,
        scan_date: todayStr,
      })

      return {
        duplicate: false,
        message: `تم تسجيل الشحنة الجديدة (${trackingNumber}) في ${nowStr}`,
        shipment: created,
        scanTimestamp: nowStr,
      }
    }

    const db = getMemoryDb()
    const existingMem = db.shipments.find((s) => s.trackingNumber.toUpperCase() === trackingNumber)
    if (existingMem) {
      throw createError({
        statusCode: 409,
        statusMessage: `هذه الشحنة مسجلة بالفعل (${trackingNumber})`,
      })
    }

    const newShip = {
      id: `shp-${Date.now()}`,
      trackingNumber,
      merchantId: user.id,
      senderName: 'تسجيل سريع بالباركود',
      senderPhone: user.phone || '19885',
      recipientName: `شحنة ${trackingNumber}`,
      recipientPhone: '',
      fromGovId: 'alexandria',
      toGovId: 'alexandria',
      address: 'تم التسجيل عبر مسح QR Code',
      packageDescription: 'طلب مسجل بالباركود',
      weightKg: 1,
      serviceType: 'standard' as const,
      codAmount: 0,
      shippingFee: 45,
      agentCost: 0,
      isExternalAgent: false,
      settlementStatus: 'pending' as const,
      status: 'picked_up' as const,
      statusNote: `تم تسجيل الأوردر عبر مسح QR في ${nowStr}`,
      pickupDate: todayStr,
      expectedDeliveryDate: todayStr,
      pickupSlot: 'صباحي (9 ص - 1 م)' as const,
      courierName: 'مندوب الإسكندرية المباشر',
      courierPhone: '19885',
      createdAt: nowStr,
      isPacked: true,
      packedAt: nowStr,
      packedBy: user.fullName,
      scanCount: 1,
      history: [
        {
          status: 'picked_up' as const,
          title: 'تم التسجيل بالمسح (QR)',
          location: 'الإسكندرية - محطة التكويد',
          timestamp: nowStr,
          note: `تم التسجيل بواسطة ${user.fullName}`,
        },
      ],
      followUps: [],
    }
    db.shipments.unshift(newShip)
    db.scans.unshift({
      id: `scn-${Date.now()}`,
      shipmentId: newShip.id,
      trackingNumber,
      recipientName: newShip.recipientName,
      senderName: newShip.senderName,
      scannedBy: user.fullName,
      isDuplicate: false,
      scanDate: todayStr,
      timestamp: nowStr,
    })

    return {
      duplicate: false,
      message: `تم تسجيل الشحنة الجديدة (${trackingNumber}) في ${nowStr}`,
      shipment: newShip,
      scanTimestamp: nowStr,
    }
  }

  // Dispatch mode for existing orders
  if (supabase) {
    const { data: shipment, error } = await supabase
      .from('shipments')
      .select('*')
      .or(`tracking_number.eq.${trackingNumber},external_waybill.eq.${trackingNumber}`)
      .maybeSingle()

    if (error || !shipment) {
      throw createError({ statusCode: 404, statusMessage: `لا توجد شحنة مسجلة بالكود ${trackingNumber}` })
    }

    const isDuplicate = Boolean(shipment.is_packed) || Number(shipment.scan_count || 0) > 0
    if (isDuplicate) {
      throw createError({
        statusCode: 409,
        statusMessage: `هذه الشحنة مسجلة بالفعل (${trackingNumber}) — ممنوع تكرار الشحنة في الشيت`,
      })
    }

    const nextScanCount = Number(shipment.scan_count || 0) + 1

    await supabase.from('shipment_scans').insert({
      shipment_id: shipment.id,
      tracking_number: trackingNumber,
      scanned_by: user.fullName,
      is_duplicate: false,
      scan_date: todayStr,
    })

    const nextStatus = shipment.status === 'created' ? 'picked_up' : shipment.status
    await supabase
      .from('shipments')
      .update({
        is_packed: true,
        packed_at: shipment.packed_at || new Date().toISOString(),
        packed_by: shipment.packed_by || user.fullName,
        scan_count: nextScanCount,
        status: nextStatus,
      })
      .eq('id', shipment.id)

    return {
      duplicate: false,
      message: `تم تكويد وخروج الشحنة ${trackingNumber} بنجاح`,
      shipment: {
        ...shipment,
        isPacked: true,
        scanCount: nextScanCount,
        status: nextStatus,
      },
    }
  }

  const db = getMemoryDb()
  const idx = db.shipments.findIndex((s) => s.trackingNumber.toUpperCase() === trackingNumber)
  if (idx === -1) {
    throw createError({ statusCode: 404, statusMessage: `لا توجد شحنة مسجلة بالكود ${trackingNumber}` })
  }

  const current = db.shipments[idx]
  const isDuplicate = current.isPacked || current.scanCount > 0
  if (isDuplicate) {
    throw createError({
      statusCode: 409,
      statusMessage: `هذه الشحنة مسجلة بالفعل (${trackingNumber}) — ممنوع تكرار الشحنة في الشيت`,
    })
  }

  const nextScanCount = (current.scanCount || 0) + 1
  const nextStatus = current.status === 'created' ? 'picked_up' : current.status

  const updated = {
    ...current,
    isPacked: true,
    packedAt: current.packedAt || nowStr,
    packedBy: current.packedBy || user.fullName,
    scanCount: nextScanCount,
    status: nextStatus,
    history: [
      ...current.history,
      {
        status: nextStatus,
        title: 'تم المسح بالليزر (خروج من المخزن)',
        location: 'الإسكندرية - محطة التكويد',
        timestamp: nowStr,
        note: `تم مسح البوليصة بواسطة ${user.fullName}`,
      },
    ],
  }

  db.shipments[idx] = updated
  db.scans.unshift({
    id: `scn-${Date.now()}`,
    shipmentId: updated.id,
    trackingNumber: updated.trackingNumber,
    recipientName: updated.recipientName,
    senderName: updated.senderName,
    scannedBy: user.fullName,
    isDuplicate: false,
    scanDate: todayStr,
    timestamp: nowStr,
  })

  return {
    duplicate: false,
    message: `تم تكويد وخروج الشحنة ${trackingNumber} بنجاح`,
    shipment: updated,
  }
})
