import { requireAuth } from '../../utils/auth'
import { getMemoryDb } from '../../utils/store'
import { getSupabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['super_admin', 'staff'])
  const query = getQuery(event)
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const dateFilter = String(query.date || todayStr)

  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data } = await supabase
      .from('shipment_scans')
      .select('*, shipments(recipient_name, sender_name)')
      .eq('scan_date', dateFilter)
      .order('created_at', { ascending: false })

    const seen = new Set<string>()
    const logs = (data || [])
      .filter((row: Record<string, unknown>) => !row.is_duplicate)
      .map((row: Record<string, unknown>) => ({
        id: row.id,
        trackingNumber: String(row.tracking_number || ''),
        scannedBy: row.scanned_by,
        isDuplicate: false,
        scanDate: row.scan_date,
        timestamp: new Date(String(row.created_at)).toLocaleString('sv-SE', { timeZone: 'Africa/Cairo' }),
        recipientName: (row.shipments as { recipient_name?: string } | null)?.recipient_name || '',
        senderName: (row.shipments as { sender_name?: string } | null)?.sender_name || '',
      }))
      .filter((row) => {
        const key = row.trackingNumber.toUpperCase()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
    return {
      date: dateFilter,
      logs,
      totalScans: logs.length,
      uniquePacked: logs.length,
      duplicatesCaught: (data || []).filter((row: Record<string, unknown>) => Boolean(row.is_duplicate)).length,
    }
  }

  const db = getMemoryDb()
  const seenMem = new Set<string>()
  const logs = db.scans
    .filter((s) => s.scanDate === dateFilter && !s.isDuplicate)
    .filter((s) => {
      const key = s.trackingNumber.toUpperCase()
      if (!key || seenMem.has(key)) return false
      seenMem.add(key)
      return true
    })
  return {
    date: dateFilter,
    logs,
    totalScans: logs.length,
    uniquePacked: logs.filter((l) => !l.isDuplicate).length,
    duplicatesCaught: logs.filter((l) => l.isDuplicate).length,
  }
})
