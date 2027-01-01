import { applyCustomShippingFee, applyMerchantShippingRates, getCustomShippingFee, getMerchantShippingRates, type MerchantShippingRates } from '~/data/shipping'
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
    governorateId?: string
    permissions?: string[]
    balance?: number
    customShippingFee?: number | null
    shippingRates?: Partial<MerchantShippingRates>
  }>(event)

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const patch: Record<string, unknown> = {}
    if (typeof body.isActive === 'boolean') patch.is_active = body.isActive
    if (body.role) patch.role = body.role
    if (typeof body.governorateId === 'string' && body.governorateId.trim()) {
      patch.governorate_id = body.governorateId.trim()
    }
    if (Array.isArray(body.permissions)) patch.permissions = body.permissions
    if (typeof body.balance === 'number') patch.balance = body.balance
    if (body.customShippingFee !== undefined || body.shippingRates !== undefined) {
      let basePerms = Array.isArray(body.permissions) ? body.permissions : undefined
      if (!basePerms) {
        const { data: existing } = await supabase.from('profiles').select('permissions').eq('id', id).single()
        basePerms = Array.isArray(existing?.permissions) ? existing.permissions : []
      }
      if (body.customShippingFee !== undefined) {
        basePerms = applyCustomShippingFee(basePerms, body.customShippingFee)
      }
      if (body.shippingRates !== undefined) {
        basePerms = applyMerchantShippingRates(basePerms, body.shippingRates)
      }
      patch.permissions = basePerms
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select('id, email, full_name, phone, role, company_name, governorate_id, balance, is_active, permissions')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    const perms = Array.isArray(data?.permissions) ? data.permissions : []
    return {
      user: {
        ...data,
        customShippingFee: getCustomShippingFee(perms),
        shippingRates: getMerchantShippingRates(perms),
      },
    }
  }

  const db = getMemoryDb()
  const idx = db.users.findIndex((u) => u.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'المستخدم غير موجود' })

  const target = db.users[idx]
  let nextPerms = Array.isArray(body.permissions) ? body.permissions : target.permissions
  if (body.customShippingFee !== undefined) {
    nextPerms = applyCustomShippingFee(nextPerms, body.customShippingFee)
  }
  if (body.shippingRates !== undefined) {
    nextPerms = applyMerchantShippingRates(nextPerms, body.shippingRates)
  }
  db.users[idx] = {
    ...target,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : target.isActive,
    role: body.role || target.role,
    governorateId: body.governorateId || target.governorateId,
    permissions: nextPerms,
    balance: typeof body.balance === 'number' ? body.balance : target.balance,
  }
  const { password: _pw, ...safeUser } = db.users[idx]
  return {
    user: {
      ...safeUser,
      customShippingFee: getCustomShippingFee(nextPerms),
      shippingRates: getMerchantShippingRates(nextPerms),
    },
  }
})
