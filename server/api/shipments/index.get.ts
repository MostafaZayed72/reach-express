import { extractShipmentCategory } from '~/data/shipping'
import { getSessionUser, requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

function getDateBounds(period?: string, from?: string, to?: string): { start: string; end: string } | null {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const todayStr = fmt(now)

  if (period === 'day') {
    return { start: todayStr, end: todayStr }
  }
  if (period === 'yesterday') {
    const d = new Date(now)
    d.setDate(now.getDate() - 1)
    const yStr = fmt(d)
    return { start: yStr, end: yStr }
  }
  if (period === 'week') {
    const startDt = new Date(now)
    startDt.setDate(now.getDate() - 7)
    return { start: fmt(startDt), end: todayStr }
  }
  if (period === 'month') {
    const startDt = new Date(now)
    startDt.setDate(now.getDate() - 30)
    return { start: fmt(startDt), end: todayStr }
  }
  if (period === 'year') {
    const startDt = new Date(now)
    startDt.setFullYear(now.getFullYear() - 1)
    return { start: fmt(startDt), end: todayStr }
  }
  if (period === 'custom' && (from || to)) {
    return { start: from || '2000-01-01', end: to || '2099-12-31' }
  }
  return null
}

function normalizeRow(s: Record<string, any>) {
  const events = Array.isArray(s.shipment_events) ? s.shipment_events : []
  const followUps = Array.isArray(s.shipment_follow_ups) ? s.shipment_follow_ups : []
  return {
    id: s.id,
    trackingNumber: s.tracking_number,
    externalWaybill: s.external_waybill,
    merchantId: s.merchant_id,
    senderName: s.sender_name,
    senderPhone: s.sender_phone,
    recipientName: s.recipient_name,
    recipientPhone: s.recipient_phone,
    fromGovId: s.from_gov_id,
    toGovId: s.to_gov_id,
    address: s.address,
    category: extractShipmentCategory(s.package_description),
    packageDescription: s.package_description,
    weightKg: Number(s.weight_kg || 1),
    serviceType: s.service_type,
    codAmount: Number(s.cod_amount || 0),
    shippingFee: Number(s.shipping_fee || 0),
    agentCost: Number(s.agent_cost || 0),
    isExternalAgent: Boolean(s.is_external_agent),
    settlementStatus: s.settlement_status || 'pending',
    status: s.status,
    statusNote: s.status_note || '',
    returnPaidByRecipient:
      typeof s.return_paid_by_recipient === 'boolean'
        ? s.return_paid_by_recipient
        : String(s.status_note || '').includes('دفع العميل الشحن للمندوب'),
    returnFee:
      s.status === 'returned'
        ? typeof s.return_fee === 'number'
          ? Number(s.return_fee)
          : String(s.status_note || '').includes('دفع العميل الشحن للمندوب')
            ? 0
            : Math.round(Number(s.shipping_fee || 0) * 0.5)
        : 0,
    courierName: s.courier_name || '',
    courierPhone: s.courier_phone || '',
    pickupDate: String(s.pickup_date || ''),
    expectedDeliveryDate: String(s.expected_delivery_date || ''),
    pickupSlot: s.pickup_slot || 'صباحي (9 ص - 1 م)',
    isPacked: Boolean(s.is_packed),
    packedAt: s.packed_at,
    packedBy: s.packed_by,
    scanCount: Number(s.scan_count || 0),
    createdAt: String(s.created_at || '').slice(0, 16).replace('T', ' '),
    history: events.map((ev: any) => ({
      status: ev.status,
      title: ev.title,
      location: ev.location,
      note: ev.note,
      timestamp: String(ev.created_at || '').slice(0, 16).replace('T', ' '),
    })),
    followUps: followUps.map((f: any) => ({
      id: f.id,
      note: f.note,
      by: f.created_by,
      timestamp: String(f.created_at || '').slice(0, 16).replace('T', ' '),
    })),
  }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const tracking = String(query.tracking || '').trim().toUpperCase()
  const period = String(query.period || '')
  const from = String(query.from || '')
  const to = String(query.to || '')
  const merchantFilter = String(query.merchantId || '')
  const statusFilter = String(query.status || '')
  const searchFilter = String(query.q || '').trim()

  const supabase = getSupabaseAdmin()

  // Public single-shipment tracking lookup (matches tracking_number OR external_waybill)
  if (tracking) {
    if (supabase) {
      const { data: s } = await supabase
        .from('shipments')
        .select('*, shipment_events(*)')
        .or(`tracking_number.eq.${tracking},external_waybill.eq.${tracking}`)
        .maybeSingle()
      return { shipment: s ? normalizeRow(s) : null }
    }
    const db = getMemoryDb()
    const found = db.shipments.find(
      (s) =>
        s.trackingNumber.toUpperCase() === tracking ||
        (s.externalWaybill || '').toUpperCase() === tracking
    )
    return { shipment: found || null }
  }

  // Authenticated list
  const user = getSessionUser(event) || requireAuth(event)
  const bounds = getDateBounds(period, from, to)

  if (supabase) {
    let q = supabase
      .from('shipments')
      .select('*, shipment_events(*), shipment_follow_ups(*)')
      .order('pickup_date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(0, 999)
    if (user.role === 'merchant') {
      q = q.eq('merchant_id', user.id)
    } else {
      const branchGov = user.governorateId || 'alexandria'
      q = q.eq('from_gov_id', branchGov)
      if (merchantFilter) q = q.eq('merchant_id', merchantFilter)
    }
    if (bounds) {
      q = q.gte('pickup_date', bounds.start).lte('pickup_date', bounds.end)
    }
    if (statusFilter && statusFilter !== 'all') {
      q = q.eq('status', statusFilter)
    }
    if (searchFilter) {
      q = q.or(
        `tracking_number.ilike.%${searchFilter}%,external_waybill.ilike.%${searchFilter}%,recipient_name.ilike.%${searchFilter}%,sender_name.ilike.%${searchFilter}%,recipient_phone.ilike.%${searchFilter}%`
      )
    }
    const { data, error } = await q
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })
    return { shipments: (data || []).map(normalizeRow) }
  }

  const db = getMemoryDb()
  let list = [...db.shipments]

  if (user.role === 'merchant') {
    list = list.filter((s) => s.merchantId === user.id)
  } else {
    const branchGov = user.governorateId || 'alexandria'
    list = list.filter((s) => s.fromGovId === branchGov)
    if (merchantFilter) list = list.filter((s) => s.merchantId === merchantFilter)
  }

  if (bounds) {
    list = list.filter((s) => s.pickupDate >= bounds.start && s.pickupDate <= bounds.end)
  }

  return { shipments: list }
})
