import { requireAuth } from '../../../utils/auth'
import { getMemoryDb } from '../../../utils/store'
import { getSupabaseAdmin } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff'])
  const config = useRuntimeConfig(event)
  const body = await readBody<{ trackingNumbers?: string[] }>(event)

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`

  // Probe Speedaf CSP endpoint availability
  let speedafReachable = false
  try {
    const res = await fetch(`${config.speedafBaseUrl}/`, { method: 'HEAD' })
    speedafReachable = res.ok || res.status < 500
  } catch {
    speedafReachable = false
  }

  const supabase = getSupabaseAdmin()
  let syncedCount = 0
  const syncedCodes: string[] = []

  if (supabase) {
    let q = supabase.from('shipments').select('*').eq('is_external_agent', true)
    if (body?.trackingNumbers?.length) {
      q = q.in('tracking_number', body.trackingNumbers)
    }
    const { data: extShips } = await q
    for (const s of extShips || []) {
      if (s.status === 'in_hub' || s.status === 'picked_up') {
        await supabase
          .from('shipments')
          .update({
            status: 'in_transit',
            status_note: 'تمت المزامنة التلقائية مع وكيل المحافظات (Speedaf)',
          })
          .eq('id', s.id)
        syncedCount++
        syncedCodes.push(s.tracking_number)
      }
    }
  } else {
    const db = getMemoryDb()
    for (let i = 0; i < db.shipments.length; i++) {
      const s = db.shipments[i]
      if (!s.isExternalAgent) continue
      if (body?.trackingNumbers?.length && !body.trackingNumbers.includes(s.trackingNumber)) continue

      if (s.status === 'in_hub' || s.status === 'picked_up') {
        db.shipments[i] = {
          ...s,
          status: 'in_transit',
          statusNote: 'تمت المزامنة التلقائية مع وكيل المحافظات (Speedaf)',
          history: [
            ...s.history,
            {
              status: 'in_transit',
              title: 'في الطريق للمحافظة (مزامنة Speedaf)',
              location: 'شبكة وكيل المحافظات',
              timestamp: nowStr,
              note: `مزامنة تلقائية بواسطة ${user.fullName}`,
            },
          ],
        }
        syncedCount++
        syncedCodes.push(s.trackingNumber)
      }
    }
  }

  return {
    ok: true,
    speedafBaseUrl: config.speedafBaseUrl,
    speedafAccount: config.speedafUsername || 'EG002476001',
    speedafReachable,
    syncedCount,
    syncedCodes,
    syncedAt: nowStr,
  }
})
