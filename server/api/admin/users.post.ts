import { applyCustomShippingFee, applyMerchantShippingRates, type MerchantShippingRates } from '~/data/shipping'
import { requireAuth, type UserRole } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin'])

  const body = await readBody<{
    email: string
    password: string
    fullName: string
    phone: string
    role: UserRole
    companyName?: string
    governorateId?: string
    balance?: number
    customShippingFee?: number | null
    shippingRates?: Partial<MerchantShippingRates>
    permissions?: string[]
  }>(event)

  if (!body?.email || !body?.password || !body?.fullName || !body?.phone) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى استكمال كافة البيانات المطلوبة' })
  }

  const email = body.email.trim().toLowerCase()
  const role: UserRole = body.role || 'merchant'
  const basePermissions =
    body.permissions ||
    (role === 'super_admin'
      ? ['all']
      : role === 'staff'
        ? ['shipments.view', 'shipments.update_status', 'shipments.assign_courier', 'scanner.use']
        : ['merchant.portal'])
  const withSingleFee = applyCustomShippingFee(basePermissions, body.customShippingFee)
  const permissions = applyMerchantShippingRates(withSingleFee, body.shippingRates)

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        email,
        password_hash: body.password.trim(),
        full_name: body.fullName.trim(),
        phone: body.phone.trim(),
        role,
        company_name: body.companyName?.trim() || body.fullName.trim(),
        governorate_id: body.governorateId || 'alexandria',
        balance: Number(body.balance || 0),
        is_active: true,
        permissions,
      })
      .select('id, email, full_name, phone, role, company_name, governorate_id, balance, is_active, permissions, created_at')
      .single()

    if (error) {
      throw createError({ statusCode: 400, statusMessage: error.message })
    }
    return { user: data }
  }

  const db = getMemoryDb()
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    throw createError({ statusCode: 400, statusMessage: 'هذا البريد الإلكتروني مسجل بالفعل' })
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    email,
    password: body.password.trim(),
    fullName: body.fullName.trim(),
    phone: body.phone.trim(),
    role,
    companyName: body.companyName?.trim() || body.fullName.trim(),
    governorateId: body.governorateId || 'alexandria',
    balance: Number(body.balance || 0),
    isActive: true,
    permissions,
    createdAt: new Date().toISOString().slice(0, 10),
  }
  db.users.unshift(newUser)

  const { password: _pw, ...safeUser } = newUser
  return { user: safeUser }
})
