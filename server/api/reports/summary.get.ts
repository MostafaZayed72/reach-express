import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'
import { SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'

function resolveDateRange(period: string, from: string, to: string) {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const todayStr = fmt(now)

  if (period === 'day') return { start: todayStr, end: todayStr }
  if (period === 'week') {
    const d = new Date(now)
    d.setDate(now.getDate() - 7)
    return { start: fmt(d), end: todayStr }
  }
  if (period === 'month') {
    const d = new Date(now.getFullYear(), now.getMonth(), 1)
    return { start: fmt(d), end: todayStr }
  }
  if (period === 'custom' && (from || to)) {
    return { start: from || '2000-01-01', end: to || '2099-12-31' }
  }
  return null
}

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff', 'merchant'])
  const query = getQuery(event)
  const period = String(query.period || 'all')
  const from = String(query.from || '')
  const to = String(query.to || '')
  const merchantFilter = String(query.merchantId || '')

  const bounds = resolveDateRange(period, from, to)
  const supabase = getSupabaseAdmin()

  let rows: Array<{
    status: ShipmentStatus
    codAmount: number
    shippingFee: number
    agentCost: number
    isExternalAgent: boolean
    settlementStatus: string
    pickupDate: string
  }> = []
  let packagingCost = 0
  let merchantBalance = 0

  if (supabase) {
    let q = supabase.from('shipments').select('*')
    if (user.role === 'merchant') q = q.eq('merchant_id', user.id)
    else if (merchantFilter) q = q.eq('merchant_id', merchantFilter)
    if (bounds) q = q.gte('pickup_date', bounds.start).lte('pickup_date', bounds.end)

    const { data } = await q
    rows = (data || []).map((s) => ({
      status: s.status as ShipmentStatus,
      codAmount: Number(s.cod_amount || 0),
      shippingFee: Number(s.shipping_fee || 0),
      agentCost: Number(s.agent_cost || 0),
      isExternalAgent: Boolean(s.is_external_agent),
      settlementStatus: String(s.settlement_status || 'pending'),
      pickupDate: String(s.pickup_date),
    }))

    let dq = supabase.from('packaging_deductions').select('total_cost, created_at')
    if (user.role === 'merchant') dq = dq.eq('merchant_id', user.id)
    else if (merchantFilter) dq = dq.eq('merchant_id', merchantFilter)
    const { data: deds } = await dq
    packagingCost = (deds || []).reduce((sum, d) => sum + Number(d.total_cost || 0), 0)

    if (user.role === 'merchant') {
      const { data: prof } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      merchantBalance = Number(prof?.balance || 0)
    }
  } else {
    const db = getMemoryDb()
    let list = [...db.shipments]
    if (user.role === 'merchant') list = list.filter((s) => s.merchantId === user.id)
    else if (merchantFilter) list = list.filter((s) => s.merchantId === merchantFilter)
    if (bounds) list = list.filter((s) => s.pickupDate >= bounds.start && s.pickupDate <= bounds.end)

    rows = list.map((s) => ({
      status: s.status,
      codAmount: s.codAmount,
      shippingFee: s.shippingFee,
      agentCost: s.agentCost,
      isExternalAgent: s.isExternalAgent,
      settlementStatus: s.settlementStatus,
      pickupDate: s.pickupDate,
    }))

    let deds = [...db.deductions]
    if (user.role === 'merchant') deds = deds.filter((d) => d.merchantId === user.id)
    else if (merchantFilter) deds = deds.filter((d) => d.merchantId === merchantFilter)
    if (bounds) {
      deds = deds.filter((d) => {
        const dt = d.createdAt.slice(0, 10)
        return dt >= bounds.start && dt <= bounds.end
      })
    }
    packagingCost = deds.reduce((sum, d) => sum + d.totalCost, 0)

    if (user.role === 'merchant') {
      merchantBalance = db.users.find((u) => u.id === user.id)?.balance || 0
    }
  }

  const totalShipments = rows.length
  const deliveredRows = rows.filter((r) => r.status === 'delivered')
  const returnedRows = rows.filter((r) => r.status === 'returned')
  const activeRows = rows.filter((r) => r.status !== 'delivered' && r.status !== 'returned')

  const totalCod = deliveredRows.reduce((s, r) => s + r.codAmount, 0)
  const totalShippingFee = rows.filter((r) => r.status !== 'returned').reduce((s, r) => s + r.shippingFee, 0)
  const totalAgentCost = rows.filter((r) => r.status !== 'returned' && r.isExternalAgent).reduce((s, r) => s + r.agentCost, 0)

  const merchantNetProfit = Math.max(0, totalCod - totalShippingFee - packagingCost)
  const companyNetProfit = totalShippingFee - totalAgentCost

  const statusBreakdown = (Object.keys(SHIPMENT_STATUS_META) as ShipmentStatus[]).map((st) => ({
    status: st,
    label: SHIPMENT_STATUS_META[st].label,
    count: rows.filter((r) => r.status === st).length,
  }))

  return {
    period,
    bounds,
    totalShipments,
    deliveredCount: deliveredRows.length,
    returnedCount: returnedRows.length,
    activeCount: activeRows.length,
    totalCod,
    totalShippingFee,
    totalAgentCost,
    packagingCost,
    merchantNetProfit,
    companyNetProfit,
    merchantBalance,
    statusBreakdown,
  }
})
