import crypto from 'node:crypto'
import type { H3Event } from 'h3'

export type UserRole = 'super_admin' | 'staff' | 'merchant'

export interface SessionUser {
  id: string
  email: string
  fullName: string
  phone: string
  role: UserRole
  companyName?: string
  governorateId?: string
  permissions: string[]
}

const COOKIE_NAME = 're_session'

function signPayload(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url')
}

export function setSessionCookie(event: H3Event, user: SessionUser) {
  const config = useRuntimeConfig(event)
  const payloadB64 = Buffer.from(JSON.stringify(user), 'utf-8').toString('base64url')
  const sig = signPayload(payloadB64, config.authSecret)
  const token = `${payloadB64}.${sig}`

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
}

export function clearSessionCookie(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

export function getSessionUser(event: H3Event): SessionUser | null {
  const token = getCookie(event, COOKIE_NAME)
  if (!token || !token.includes('.')) return null

  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return null

  const config = useRuntimeConfig(event)
  const expectedSig = signPayload(payloadB64, config.authSecret)
  if (sig.length !== expectedSig.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null
  }

  try {
    return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as SessionUser
  } catch {
    return null
  }
}

export function requireAuth(event: H3Event, allowedRoles?: UserRole[]): SessionUser {
  const user = getSessionUser(event)
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'يجب تسجيل الدخول أولاً',
    })
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'ليس لديك صلاحية للوصول إلى هذا الإجراء',
    })
  }
  return user
}
