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
  if (period === 'week') {
    const startDt = new Date(now)
    startDt.setDate(now.getDate() - 7)
    return { start: fmt(startDt), end: todayStr }
  }
  if (period === 'month') {
    const startDt = new Date(now.getFullYear(), now.getMonth(), 1)
    return { start: fmt(startDt), end: todayStr }
  }
  if (period === 'custom' && (from || to)) {
    return { start: from || '2000-01-01', end: to || '2099-12-31' }
  }
  return null
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const tracking = String(query.tracking || '').trim().toUpperCase()
  const period = String(query.period || '')
  const from = String(query.from || '')
  const to = String(query.to || '')
  const merchantFilter = String(query.merchantId || '')

  const supabase = getSupabaseAdmin()

  // Public single-shipment tracking lookup
  if (tracking) {
    if (supabase) {
      const { data: s } = await supabase
        .from('shipments')
        .select('*, shipment_events(*)')
        .eq('tracking_number', tracking)
        .single()
      return { shipment: s || null }
    }
    const db = getMemoryDb()
    const found = db.shipments.find((s) => s.trackingNumber.toUpperCase() === tracking)
    return { shipment: found || null }
  }

  // Authenticated list
  const user = getSessionUser(event) || requireAuth(event)
  const bounds = getDateBounds(period, from, to)

  if (supabase) {
    let q = supabase.from('shipments').select('*, shipment_events(*), shipment_follow_ups(*)').order('created_at', { ascending: false })
    if (user.role === 'merchant') {
      q = q.eq('merchant_id', user.id)
    } else if (merchantFilter) {
      q = q.eq('merchant_id', merchantFilter)
    }
    if (bounds) {
      q = q.gte('pickup_date', bounds.start).lte('pickup_date', bounds.end)
    }
    const { data, error } = await q
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })
    return { shipments: data || [] }
  }

  const db = getMemoryDb()
  let list = [...db.shipments]

  if (user.role === 'merchant') {
    list = list.filter((s) => s.merchantId === user.id)
  } else if (merchantFilter) {
    list = list.filter((s) => s.merchantId === merchantFilter)
  }

  if (bounds) {
    list = list.filter((s) => s.pickupDate >= bounds.start && s.pickupDate <= bounds.end)
  }

  return { shipments: list }
})
