import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'
import { EGYPT_GOVERNORATES, SHIPMENT_STATUS_META, type ShipmentStatus } from '~/data/shipping'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event, ['super_admin', 'staff'])
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'معرف الشحنة مطلوب' })

  const body = await readBody<{
    status?: ShipmentStatus
    statusNote?: string
    courierName?: string
    courierPhone?: string
    settlementStatus?: 'pending' | 'settled'
    followUpNote?: string
  }>(event)

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (body.status) patch.status = body.status
    if (typeof body.statusNote === 'string') patch.status_note = body.statusNote
    if (typeof body.courierName === 'string') patch.courier_name = body.courierName
    if (typeof body.courierPhone === 'string') patch.courier_phone = body.courierPhone
    if (body.settlementStatus) patch.settlement_status = body.settlementStatus

    const { data, error } = await supabase
      .from('shipments')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw createError({ statusCode: 400, statusMessage: error.message })

    if (body.status) {
      const meta = SHIPMENT_STATUS_META[body.status]
      await supabase.from('shipment_events').insert({
        shipment_id: id,
        status: body.status,
        title: meta.label,
        location: data.to_gov_id,
        note: body.statusNote || meta.description,
        created_by: user.fullName,
      })
    }

    if (body.followUpNote?.trim()) {
      await supabase.from('shipment_follow_ups').insert({
        shipment_id: id,
        note: body.followUpNote.trim(),
        created_by: user.fullName,
      })
    }

    return { shipment: data }
  }

  const db = getMemoryDb()
  const idx = db.shipments.findIndex((s) => s.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'الشحنة غير موجودة' })

  const current = db.shipments[idx]
  const updated = { ...current }

  if (typeof body.courierName === 'string') updated.courierName = body.courierName.trim()
  if (typeof body.courierPhone === 'string') updated.courierPhone = body.courierPhone.trim()
  if (body.settlementStatus) updated.settlementStatus = body.settlementStatus

  if (body.status) {
    const meta = SHIPMENT_STATUS_META[body.status]
    const toGov = EGYPT_GOVERNORATES.find((g) => g.id === current.toGovId)
    updated.status = body.status
    updated.statusNote = body.statusNote?.trim() || meta.description
    updated.history = [
      ...current.history,
      {
        status: body.status,
        title: meta.label,
        location: toGov?.name || 'مركز التوزيع',
        timestamp: nowStr,
        note: body.statusNote?.trim() || meta.description,
      },
    ]
  } else if (typeof body.statusNote === 'string' && body.statusNote.trim()) {
    updated.statusNote = body.statusNote.trim()
  }

  if (body.followUpNote?.trim()) {
    updated.followUps = [
      {
        id: `fu-${Date.now()}`,
        note: body.followUpNote.trim(),
        by: user.fullName,
        timestamp: nowStr,
      },
      ...(current.followUps || []),
    ]
  }

  db.shipments[idx] = updated
  return { shipment: updated }
})
