import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'
import { setSessionCookie, type SessionUser, type UserRole } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event)
  const email = (body?.email || '').trim().toLowerCase()
  const password = (body?.password || '').trim()

  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'يرجى إدخال البريد الإلكتروني وكلمة المرور' })
  }

  const supabase = getSupabaseAdmin()
  let sessionUser: SessionUser | null = null

  if (supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .eq('password_hash', password)
      .single()

    if (error || !data) {
      throw createError({ statusCode: 401, statusMessage: 'بيانات الدخول غير صحيحة' })
    }
    if (!data.is_active) {
      throw createError({ statusCode: 403, statusMessage: 'هذا الحساب موقوف حالياً، تواصل مع الإدارة' })
    }

    sessionUser = {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      phone: data.phone,
      role: data.role as UserRole,
      companyName: data.company_name,
      governorateId: data.governorate_id || 'alexandria',
      permissions: Array.isArray(data.permissions) ? data.permissions : [],
    }
  } else {
    const db = getMemoryDb()
    const found = db.users.find(
      (u) => u.email.toLowerCase() === email && u.password === password
    )
    if (!found) {
      throw createError({ statusCode: 401, statusMessage: 'بيانات الدخول غير صحيحة' })
    }
    if (!found.isActive) {
      throw createError({ statusCode: 403, statusMessage: 'هذا الحساب موقوف حالياً، تواصل مع الإدارة' })
    }

    sessionUser = {
      id: found.id,
      email: found.email,
      fullName: found.fullName,
      phone: found.phone,
      role: found.role,
      companyName: found.companyName,
      governorateId: found.governorateId || 'alexandria',
      permissions: found.permissions,
    }
  }

  setSessionCookie(event, sessionUser)
  return { user: sessionUser }
})
