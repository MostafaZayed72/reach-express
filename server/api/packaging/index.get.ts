import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff', 'merchant'])
  const supabase = getSupabaseAdmin()

  if (supabase) {
    const { data: materials } = await supabase
      .from('packaging_materials')
      .select('*')
      .order('created_at', { ascending: false })

    let dq = supabase
      .from('packaging_deductions')
      .select('*, profiles!packaging_deductions_merchant_id_fkey(company_name, full_name)')
      .order('created_at', { ascending: false })

    if (user.role === 'merchant') {
      dq = dq.eq('merchant_id', user.id)
    }
    const { data: deductions } = await dq

    let merchantBalance = 0
    if (user.role === 'merchant') {
      const { data: delivShips } = await supabase
        .from('shipments')
        .select('cod_amount, shipping_fee, settlement_status')
        .eq('merchant_id', user.id)
        .eq('status', 'delivered')

      const pendingFromShips = (delivShips || [])
        .filter((s) => s.settlement_status !== 'settled')
        .reduce((sum, s) => sum + Math.max(0, Number(s.cod_amount || 0) - Number(s.shipping_fee || 0)), 0)

      const totalPack = (deductions || []).reduce((sum, d: any) => sum + Number(d.total_cost || 0), 0)
      merchantBalance = pendingFromShips - totalPack
    }

    return {
      materials: (materials || []).map((m) => ({
        id: m.id,
        name: m.name,
        unitPrice: Number(m.unit_price),
        stockQty: Number(m.stock_qty),
        isActive: Boolean(m.is_active),
      })),
      deductions: (deductions || []).map((d: Record<string, unknown>) => ({
        id: d.id,
        merchantId: d.merchant_id,
        merchantName:
          (d.profiles as { company_name?: string; full_name?: string } | null)?.company_name ||
          (d.profiles as { full_name?: string } | null)?.full_name ||
          'تاجر',
        materialName: d.material_name,
        quantity: Number(d.quantity),
        unitPrice: Number(d.unit_price),
        totalCost: Number(d.total_cost),
        note: d.note || '',
        createdBy: d.created_by || '',
        createdAt: String(d.created_at).slice(0, 16).replace('T', ' '),
      })),
      merchantBalance,
    }
  }

  const db = getMemoryDb()
  const deductions =
    user.role === 'merchant'
      ? db.deductions.filter((d) => d.merchantId === user.id)
      : db.deductions

  const merchantBalance =
    user.role === 'merchant'
      ? db.users.find((u) => u.id === user.id)?.balance || 0
      : 0

  return {
    materials: db.materials,
    deductions,
    merchantBalance,
  }
})
