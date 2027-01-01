import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin'])
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'معرف المادة مطلوب' })

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { error } = await supabase.from('packaging_materials').delete().eq('id', id)
    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    return { ok: true }
  }

  const db = getMemoryDb()
  const idx = db.materials.findIndex((m) => m.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'مادة التغليف غير موجودة' })

  db.materials.splice(idx, 1)
  return { ok: true }
})
