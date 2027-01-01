import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin'])
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'معرف المادة مطلوب' })

  const body = await readBody<{
    name?: string
    unitPrice?: number
    stockQty?: number
  }>(event)

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const patch: Record<string, unknown> = {}
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim()
    if (typeof body.unitPrice === 'number' && body.unitPrice > 0) patch.unit_price = body.unitPrice
    if (typeof body.stockQty === 'number' && body.stockQty >= 0) patch.stock_qty = body.stockQty

    const { data, error } = await supabase
      .from('packaging_materials')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    return { material: data }
  }

  const db = getMemoryDb()
  const idx = db.materials.findIndex((m) => m.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'مادة التغليف غير موجودة' })

  const current = db.materials[idx]
  db.materials[idx] = {
    ...current,
    name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : current.name,
    unitPrice: typeof body.unitPrice === 'number' && body.unitPrice > 0 ? body.unitPrice : current.unitPrice,
    stockQty: typeof body.stockQty === 'number' && body.stockQty >= 0 ? body.stockQty : current.stockQty,
  }
  return { material: db.materials[idx] }
})
