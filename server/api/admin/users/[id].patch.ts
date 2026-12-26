import { requireAuth, type UserRole } from '../../../utils/auth'
import { getMemoryDb } from '../../../utils/store'
import { getSupabaseAdmin } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin'])
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'معرف المستخدم مطلوب' })

  const body = await readBody<{
    isActive?: boolean
    role?: UserRole
    permissions?: string[]
    balance?: number
  }>(event)

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const patch: Record<string, unknown> = {}
    if (typeof body.isActive === 'boolean') patch.is_active = body.isActive
    if (body.role) patch.role = body.role
    if (Array.isArray(body.permissions)) patch.permissions = body.permissions
    if (typeof body.balance === 'number') patch.balance = body.balance

    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select('id, email, full_name, phone, role, company_name, governorate_id, balance, is_active, permissions')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    return { user: data }
  }

  const db = getMemoryDb()
  const idx = db.users.findIndex((u) => u.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'المستخدم غير موجود' })

  const target = db.users[idx]
  db.users[idx] = {
    ...target,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : target.isActive,
    role: body.role || target.role,
    permissions: Array.isArray(body.permissions) ? body.permissions : target.permissions,
    balance: typeof body.balance === 'number' ? body.balance : target.balance,
  }
  const { password: _pw, ...safeUser } = db.users[idx]
  return { user: safeUser }
})
