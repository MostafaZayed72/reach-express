import { getCustomShippingFee, getMerchantShippingRates } from '~/data/shipping'
import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin', 'staff'])

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, role, company_name, governorate_id, balance, is_active, permissions, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    return {
      users: (data || []).map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        phone: u.phone,
        role: u.role,
        companyName: u.company_name || '',
        governorateId: u.governorate_id || 'alexandria',
        balance: Number(u.balance || 0),
        isActive: Boolean(u.is_active),
        permissions: Array.isArray(u.permissions) ? u.permissions : [],
        customShippingFee: getCustomShippingFee(Array.isArray(u.permissions) ? u.permissions : []),
        shippingRates: getMerchantShippingRates(Array.isArray(u.permissions) ? u.permissions : []),
        createdAt: String(u.created_at).slice(0, 10),
      })),
    }
  }

  const db = getMemoryDb()
  return {
    users: db.users.map(({ password: _pw, ...rest }) => ({
      ...rest,
      customShippingFee: getCustomShippingFee(rest.permissions),
      shippingRates: getMerchantShippingRates(rest.permissions),
    })),
  }
})
