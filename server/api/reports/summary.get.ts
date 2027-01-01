import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'

function resolveDateRange(period: string, from: string, to: string) {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const todayStr = fmt(now)

  if (period === 'day') return { start: todayStr, end: todayStr }
  if (period === 'yesterday') {
    const d = new Date(now)
    d.setDate(now.getDate() - 1)
    const yStr = fmt(d)
    return { start: yStr, end: yStr }
  }
  if (period === 'week') {
    const d = new Date(now)
    d.setDate(now.getDate() - 7)
    return { start: fmt(d), end: todayStr }
  }
  if (period === 'month') {
    const d = new Date(now)
    d.setDate(now.getDate() - 30)
    return { start: fmt(d), end: todayStr }
  }
  if (period === 'year') {
    const d = new Date(now)
    d.setFullYear(now.getFullYear() - 1)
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
    returnFee: number
    isExternalAgent: boolean
    settlementStatus: string
    pickupDate: string
    toGovId: string
    senderName: string
  }> = []
  let packagingCost = 0
  let openingBalance = 0

  if (supabase) {
    if (user.role === 'merchant' || merchantFilter) {
      const targetId = user.role === 'merchant' ? user.id : merchantFilter
      const { data: prof } = await supabase.from('profiles').select('balance').eq('id', targetId).single()
      openingBalance = Number(prof?.balance || 0)
    }

    // Fetch all matching rows in pages of 1000 (Supabase default row limit is 1000)
    const allData: any[] = []
    let page = 0
    while (page < 10) {
      let q = supabase.from('shipments').select('status, cod_amount, shipping_fee, agent_cost, is_external_agent, settlement_status, pickup_date, to_gov_id, sender_name, status_note')
      if (user.role === 'merchant') {
        q = q.eq('merchant_id', user.id)
      } else {
        const branchGov = user.governorateId || 'alexandria'
        q = q.eq('from_gov_id', branchGov)
        if (merchantFilter) q = q.eq('merchant_id', merchantFilter)
      }
      if (bounds) q = q.gte('pickup_date', bounds.start).lte('pickup_date', bounds.end)
      const { data: chunk } = await q.range(page * 1000, page * 1000 + 999)
      if (!chunk || chunk.length === 0) break
      allData.push(...chunk)
      if (chunk.length < 1000) break
      page++
    }
    const data = allData
    rows = (data || []).map((s) => {
      const fee = Number(s.shipping_fee || 0)
      const isRet = s.status === 'returned'
      const paidByRecip = String(s.status_note || '').includes('دفع العميل الشحن للمندوب') || Boolean(s.return_paid_by_recipient)
      const retFee = isRet ? (typeof s.return_fee === 'number' ? Number(s.return_fee) : paidByRecip ? 0 : Math.round(fee * 0.5)) : 0
      return {
        status: s.status as ShipmentStatus,
        codAmount: Number(s.cod_amount || 0),
        shippingFee: fee,
        agentCost: Number(s.agent_cost || 0),
        returnFee: retFee,
        isExternalAgent: Boolean(s.is_external_agent),
        settlementStatus: String(s.settlement_status || 'pending'),
        pickupDate: String(s.pickup_date),
        toGovId: String(s.to_gov_id || 'alexandria'),
        senderName: String(s.sender_name || ''),
      }
    })

    let dq = supabase.from('packaging_deductions').select('total_cost, created_at')
    if (user.role === 'merchant') dq = dq.eq('merchant_id', user.id)
    else if (merchantFilter) dq = dq.eq('merchant_id', merchantFilter)
    const { data: deds } = await dq
    const filteredDeds = bounds
      ? (deds || []).filter((d) => {
          const dt = String(d.created_at).slice(0, 10)
          return dt >= bounds.start && dt <= bounds.end
        })
      : deds || []
    packagingCost = filteredDeds.reduce((sum, d) => sum + Number(d.total_cost || 0), 0)
  } else {
    const db = getMemoryDb()
    let list = [...db.shipments]
    if (user.role === 'merchant') {
      list = list.filter((s) => s.merchantId === user.id)
    } else {
      const branchGov = user.governorateId || 'alexandria'
      list = list.filter((s) => s.fromGovId === branchGov)
      if (merchantFilter) list = list.filter((s) => s.merchantId === merchantFilter)
    }
    if (bounds) list = list.filter((s) => s.pickupDate >= bounds.start && s.pickupDate <= bounds.end)

    rows = list.map((s) => ({
      status: s.status,
      codAmount: s.codAmount,
      shippingFee: s.shippingFee,
      agentCost: s.agentCost,
      returnFee: s.status === 'returned' ? (s.returnFee ?? (s.returnPaidByRecipient ? 0 : Math.round(s.shippingFee * 0.5))) : 0,
      isExternalAgent: s.isExternalAgent,
      settlementStatus: s.settlementStatus,
      pickupDate: s.pickupDate,
      toGovId: s.toGovId,
      senderName: s.senderName,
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
  }

  const totalShipments = rows.length
  const deliveredRows = rows.filter((r) => r.status === 'delivered')
  const returnedRows = rows.filter((r) => r.status === 'returned')
  const activeRows = rows.filter((r) => r.status !== 'delivered' && r.status !== 'returned')

  const totalCod = deliveredRows.reduce((s, r) => s + r.codAmount, 0)
  const expectedCodActive = activeRows.reduce((s, r) => s + r.codAmount, 0)
  const deliveredShippingFee = deliveredRows.reduce((s, r) => s + r.shippingFee, 0)
  const totalShippingFee = rows.filter((r) => r.status !== 'returned').reduce((s, r) => s + r.shippingFee, 0)
  const totalReturnFees = returnedRows.reduce((s, r) => s + r.returnFee, 0)
  const totalAgentCost = rows.filter((r) => r.status !== 'returned' && r.isExternalAgent).reduce((s, r) => s + r.agentCost, 0)

  // Real shipment-linked merchant balance:
  // Earned from delivered shipments (COD - shippingFee) minus settled payouts minus packaging & unpaid return fees (50%)
  const settledFromShipments = deliveredRows
    .filter((r) => r.settlementStatus === 'settled')
    .reduce((s, r) => s + Math.max(0, r.codAmount - r.shippingFee), 0)
  const pendingFromShipments = deliveredRows
    .filter((r) => r.settlementStatus !== 'settled')
    .reduce((s, r) => s + Math.max(0, r.codAmount - r.shippingFee), 0)

  const merchantNetProfit = Math.max(0, totalCod - deliveredShippingFee - packagingCost - totalReturnFees)
  const merchantBalance = openingBalance + pendingFromShipments - packagingCost - totalReturnFees
  const companyNetProfit = totalShippingFee + totalReturnFees - totalAgentCost

  const closedCount = deliveredRows.length + returnedRows.length
  const deliveryRate = closedCount > 0 ? Math.round((deliveredRows.length / closedCount) * 100) : 0
  const returnRate = closedCount > 0 ? Math.round((returnedRows.length / closedCount) * 100) : 0

  const statusBreakdown = (Object.keys(SHIPMENT_STATUS_META) as ShipmentStatus[]).map((st) => ({
    status: st,
    label: SHIPMENT_STATUS_META[st].label,
    count: rows.filter((r) => r.status === st).length,
  }))

  // Top governorates breakdown
  const govMap = new Map<string, { govId: string; name: string; count: number; cod: number }>()
  for (const r of rows) {
    const govName = EGYPT_GOVERNORATES.find((g) => g.id === r.toGovId)?.name || r.toGovId
    const entry = govMap.get(r.toGovId) || { govId: r.toGovId, name: govName, count: 0, cod: 0 }
    entry.count += 1
    entry.cod += r.codAmount
    govMap.set(r.toGovId, entry)
  }
  const topGovernorates = Array.from(govMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  return {
    period,
    bounds,
    totalShipments,
    deliveredCount: deliveredRows.length,
    returnedCount: returnedRows.length,
    activeCount: activeRows.length,
    deliveryRate,
    returnRate,
    totalCod,
    expectedCodActive,
    deliveredShippingFee,
    totalShippingFee,
    totalAgentCost,
    totalReturnFees,
    packagingCost,
    settledFromShipments,
    pendingFromShipments,
    openingBalance,
    merchantNetProfit,
    merchantBalance,
    companyNetProfit,
    statusBreakdown,
    topGovernorates,
  }
})
