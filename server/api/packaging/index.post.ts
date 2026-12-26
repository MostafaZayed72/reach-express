import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin'])
  const body = await readBody<{ name?: string; unitPrice?: number; stockQty?: number }>(event)

  if (!body?.name?.trim() || Number(body.unitPrice) <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى إدخال اسم مادة التغليف وسعرها بشكل صحيح' })
  }

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data, error } = await supabase
      .from('packaging_materials')
      .insert({
        name: body.name.trim(),
        unit_price: Number(body.unitPrice),
        stock_qty: Number(body.stockQty || 100),
      })
      .select('*')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    return { material: data }
  }

  const db = getMemoryDb()
  const newMat = {
    id: `mat-${Date.now()}`,
    name: body.name.trim(),
    unitPrice: Number(body.unitPrice),
    stockQty: Number(body.stockQty || 100),
    isActive: true,
    createdAt: new Date().toISOString().slice(0, 10),
  }
  db.materials.unshift(newMat)
  return { material: newMat }
})
