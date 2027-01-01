import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff'])
  const body = await readBody<{
    merchantId?: string
    senderName?: string
    trackingNumber?: string
    materialId?: string
    quantity?: number
    note?: string
  }>(event)

  const qty = Math.max(1, Number(body?.quantity || 1))
  if ((!body?.merchantId && !body?.senderName) || !body?.materialId) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى اختيار التاجر ومادة التغليف' })
  }

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data: mat } = await supabase.from('packaging_materials').select('*').eq('id', body.materialId).single()
    let merch: any = null
    if (body.merchantId) {
      const { data } = await supabase.from('profiles').select('*').eq('id', body.merchantId).maybeSingle()
      merch = data
    }
    if (!merch && body.senderName) {
      const cleanSender = body.senderName.replace(/^RE-/i, '').trim()
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'merchant')
        .or(`company_name.ilike.%${cleanSender}%,full_name.ilike.%${cleanSender}%`)
        .limit(1)
        .maybeSingle()
      merch = data
    }
    if (!mat || !merch) {
      throw createError({ statusCode: 404, statusMessage: 'التاجر أو مادة التغليف غير موجودة' })
    }

    const totalCost = Number(mat.unit_price) * qty
    const nextBalance = Number(merch.balance || 0) - totalCost

    await supabase.from('profiles').update({ balance: nextBalance }).eq('id', merch.id)
    await supabase
      .from('packaging_materials')
      .update({ stock_qty: Math.max(0, Number(mat.stock_qty) - qty) })
      .eq('id', mat.id)

    const defaultNote = body.trackingNumber
      ? `تغليف شحنة ${body.trackingNumber}: ${qty} × ${mat.name}`
      : `خصم ${qty} × ${mat.name}`
    const finalNote = body.note?.trim()
      ? body.trackingNumber
        ? `[${body.trackingNumber}] ${body.note.trim()}`
        : body.note.trim()
      : defaultNote

    const { data: ded, error } = await supabase
      .from('packaging_deductions')
      .insert({
        merchant_id: merch.id,
        material_id: mat.id,
        material_name: mat.name,
        quantity: qty,
        unit_price: mat.unit_price,
        total_cost: totalCost,
        note: finalNote,
        created_by: user.fullName,
      })
      .select('*')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    return { deduction: ded, newMerchantBalance: nextBalance }
  }

  const db = getMemoryDb()
  const mat = db.materials.find((m) => m.id === body.materialId)
  const merchIdx = db.users.findIndex((u) => u.id === body.merchantId)
  if (!mat || merchIdx === -1) {
    throw createError({ statusCode: 404, statusMessage: 'التاجر أو مادة التغليف غير موجودة' })
  }

  const totalCost = mat.unitPrice * qty
  db.users[merchIdx].balance -= totalCost
  mat.stockQty = Math.max(0, mat.stockQty - qty)

  const deduction = {
    id: `ded-${Date.now()}`,
    merchantId: db.users[merchIdx].id,
    merchantName: db.users[merchIdx].companyName || db.users[merchIdx].fullName,
    materialId: mat.id,
    materialName: mat.name,
    quantity: qty,
    unitPrice: mat.unitPrice,
    totalCost,
    note: body.note?.trim() || `خصم ${qty} × ${mat.name}`,
    createdBy: user.fullName,
    createdAt: nowStr,
  }
  db.deductions.unshift(deduction)

  return { deduction, newMerchantBalance: db.users[merchIdx].balance }
})
