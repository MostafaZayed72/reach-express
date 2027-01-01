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
    recipientName?: string
    recipientPhone?: string
    address?: string
    toGovId?: string
    senderName?: string
    codAmount?: number
    shippingFee?: number
    agentCost?: number
    isExternalAgent?: boolean
    settlementStatus?: 'pending' | 'settled'
    followUpNote?: string
    returnPaidByRecipient?: boolean
  }>(event)

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data: existingRow } = await supabase.from('shipments').select('shipping_fee, status_note').eq('id', id).single()
    const shipFee =
      typeof body.shippingFee === 'number' && !Number.isNaN(body.shippingFee)
        ? Math.max(0, body.shippingFee)
        : Number(existingRow?.shipping_fee || 0)

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (body.status) patch.status = body.status

    let computedNote = body.statusNote
    if (body.status === 'returned') {
      const paidByRecipient = Boolean(body.returnPaidByRecipient)
      const returnFee = paidByRecipient ? 0 : Math.round(shipFee * 0.5)
      const policyText = paidByRecipient
        ? 'رفض الاستلام مع دفع العميل الشحن للمندوب (0 ج.م على التاجر)'
        : `رفض الاستلام / تهرب بدون دفع الشحن (خصم 50% = ${returnFee} ج.م)`
      computedNote = body.statusNote?.trim() ? `${body.statusNote.trim()} — ${policyText}` : policyText
    }

    if (typeof computedNote === 'string') patch.status_note = computedNote
    if (typeof body.courierName === 'string') patch.courier_name = body.courierName
    if (typeof body.courierPhone === 'string') patch.courier_phone = body.courierPhone
    if (typeof body.recipientName === 'string' && body.recipientName.trim()) {
      patch.recipient_name = body.recipientName.trim()
    }
    if (typeof body.recipientPhone === 'string' && body.recipientPhone.trim()) {
      patch.recipient_phone = body.recipientPhone.trim()
    }
    if (typeof body.address === 'string' && body.address.trim()) {
      patch.address = body.address.trim()
    }
    if (typeof body.toGovId === 'string' && body.toGovId.trim()) {
      patch.to_gov_id = body.toGovId.trim()
    }
    if (typeof body.senderName === 'string' && body.senderName.trim()) {
      patch.sender_name = body.senderName.trim()
    }
    if (typeof body.codAmount === 'number' && !Number.isNaN(body.codAmount)) {
      patch.cod_amount = Math.max(0, body.codAmount)
    }
    if (typeof body.shippingFee === 'number' && !Number.isNaN(body.shippingFee)) {
      patch.shipping_fee = Math.max(0, body.shippingFee)
    }
    if (typeof body.agentCost === 'number' && !Number.isNaN(body.agentCost)) {
      patch.agent_cost = Math.max(0, body.agentCost)
    }
    if (typeof body.isExternalAgent === 'boolean') {
      patch.is_external_agent = body.isExternalAgent
    }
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
        note: computedNote || meta.description,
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
  if (typeof body.recipientName === 'string' && body.recipientName.trim()) {
    updated.recipientName = body.recipientName.trim()
  }
  if (typeof body.recipientPhone === 'string' && body.recipientPhone.trim()) {
    updated.recipientPhone = body.recipientPhone.trim()
  }
  if (typeof body.address === 'string' && body.address.trim()) {
    updated.address = body.address.trim()
  }
  if (typeof body.toGovId === 'string' && body.toGovId.trim()) {
    updated.toGovId = body.toGovId.trim()
  }
  if (typeof body.senderName === 'string' && body.senderName.trim()) {
    updated.senderName = body.senderName.trim()
  }
  if (typeof body.codAmount === 'number' && !Number.isNaN(body.codAmount)) {
    updated.codAmount = Math.max(0, body.codAmount)
  }
  if (typeof body.shippingFee === 'number' && !Number.isNaN(body.shippingFee)) {
    updated.shippingFee = Math.max(0, body.shippingFee)
  }
  if (typeof body.agentCost === 'number' && !Number.isNaN(body.agentCost)) {
    updated.agentCost = Math.max(0, body.agentCost)
  }
  if (typeof body.isExternalAgent === 'boolean') {
    updated.isExternalAgent = body.isExternalAgent
  }
  if (body.settlementStatus) updated.settlementStatus = body.settlementStatus

  if (body.status) {
    const meta = SHIPMENT_STATUS_META[body.status]
    const toGov = EGYPT_GOVERNORATES.find((g) => g.id === current.toGovId)
    updated.status = body.status
    if (body.status === 'returned') {
      const paidByRecipient = Boolean(body.returnPaidByRecipient)
      const returnFee = paidByRecipient ? 0 : Math.round(current.shippingFee * 0.5)
      updated.returnPaidByRecipient = paidByRecipient
      updated.returnFee = returnFee
      const policyText = paidByRecipient
        ? 'رفض الاستلام مع دفع العميل الشحن للمندوب (0 ج.م على التاجر)'
        : `رفض الاستلام / تهرب بدون دفع الشحن (خصم 50% = ${returnFee} ج.م)`
      updated.statusNote = body.statusNote?.trim() ? `${body.statusNote.trim()} — ${policyText}` : policyText
    } else {
      updated.returnPaidByRecipient = false
      updated.returnFee = 0
      updated.statusNote = body.statusNote?.trim() || meta.description
    }
    updated.history = [
      ...current.history,
      {
        status: body.status,
        title: meta.label,
        location: toGov?.name || 'مركز التوزيع',
        timestamp: nowStr,
        note: updated.statusNote,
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
