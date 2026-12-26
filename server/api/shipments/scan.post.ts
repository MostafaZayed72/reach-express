import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

function extractTrackingCode(rawInput: string): string {
  const trimmed = rawInput.trim()
  // Handle full URL QR codes like https://reach-express.vercel.app/track?code=RE-849201
  const match = trimmed.match(/code=([A-Za-z0-9-]+)/i)
  if (match && match[1]) {
    return match[1].toUpperCase()
  }
  return trimmed.toUpperCase()
}

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff'])
  const body = await readBody<{ code?: string }>(event)
  const trackingNumber = extractTrackingCode(body?.code || '')

  if (!trackingNumber) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى مسح أو إدخال كود البوليصة' })
  }

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const nowStr = `${todayStr} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data: shipment, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('tracking_number', trackingNumber)
      .single()

    if (error || !shipment) {
      throw createError({ statusCode: 404, statusMessage: `لا توجد شحنة مسجلة بالكود ${trackingNumber}` })
    }

    const isDuplicate = Boolean(shipment.is_packed) || Number(shipment.scan_count || 0) > 0
    const nextScanCount = Number(shipment.scan_count || 0) + 1

    await supabase.from('shipment_scans').insert({
      shipment_id: shipment.id,
      tracking_number: trackingNumber,
      scanned_by: user.fullName,
      is_duplicate: isDuplicate,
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
      duplicate: isDuplicate,
      message: isDuplicate
        ? `تنبيه تكرار! الشحنة ${trackingNumber} تم مسحها مسبقاً (إجمالي المسح: ${nextScanCount})`
        : `تم تكويد وخروج الشحنة ${trackingNumber} بنجاح`,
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
  const nextScanCount = (current.scanCount || 0) + 1
  const nextStatus = current.status === 'created' ? 'picked_up' : current.status

  const updated = {
    ...current,
    isPacked: true,
    packedAt: current.packedAt || nowStr,
    packedBy: current.packedBy || user.fullName,
    scanCount: nextScanCount,
    status: nextStatus,
    history: isDuplicate
      ? current.history
      : [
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
    isDuplicate,
    scanDate: todayStr,
    timestamp: nowStr,
  })

  return {
    duplicate: isDuplicate,
    message: isDuplicate
      ? `تنبيه تكرار! الشحنة ${trackingNumber} تم مسحها مسبقاً (إجمالي المسح: ${nextScanCount})`
      : `تم تكويد وخروج الشحنة ${trackingNumber} بنجاح`,
    shipment: updated,
  }
})
