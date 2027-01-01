import * as XLSX from 'xlsx'
import { EGYPT_GOVERNORATES } from '~/data/shipping'

export interface SpeedafExportableShipment {
  trackingNumber?: string
  externalWaybill?: string
  senderName?: string
  senderPhone?: string
  recipientName?: string
  recipientPhone?: string
  fromGovId?: string
  toGovId?: string
  address?: string
  packageDescription?: string
  weightKg?: number
  serviceType?: string
  codAmount?: number
  statusNote?: string
}

/**
 * Ordered column headers matching Speedaf CSP Batch Order Excel import layout.
 * Update this array if Speedaf changes column order or exact header strings.
 */
export const SPEEDAF_EXPORT_COLUMNS = [
  'Customer Order No.',
  'Waybill No.',
  'Sender Name',
  'Sender Phone',
  'Sender Province',
  'Sender City',
  'Sender Address',
  'Receiver Name',
  'Receiver Phone',
  'Receiver Province',
  'Receiver City',
  'Receiver Address',
  'Goods Type',
  'Goods Name',
  'Weight (kg)',
  'Pieces',
  'COD Amount',
  'Payment Method',
  'Delivery Type',
  'Allow Open',
  'Remark',
] as const

function resolveGovName(govId?: string, fallback = 'القاهرة') {
  if (!govId) return fallback
  return EGYPT_GOVERNORATES.find((g) => g.id === govId)?.name || govId
}

function normalizeSenderName(name?: string) {
  const clean = (name || 'Reach Express').trim()
  return clean.toUpperCase().startsWith('RE-') ? clean : `RE-${clean}`
}

export function mapShipmentToSpeedafRow(s: SpeedafExportableShipment): Record<(typeof SPEEDAF_EXPORT_COLUMNS)[number], string | number> {
  const tracking = (s.trackingNumber || '').trim()
  const orderNo = (s.externalWaybill || tracking).trim()
  const waybillNo = tracking.toUpperCase().startsWith('EG02') ? tracking : ''
  const cod = Number(s.codAmount) || 0
  const fromGov = resolveGovName(s.fromGovId, 'الإسكندرية')
  const toGov = resolveGovName(s.toGovId, 'القاهرة')

  return {
    'Customer Order No.': orderNo,
    'Waybill No.': waybillNo,
    'Sender Name': normalizeSenderName(s.senderName),
    'Sender Phone': (s.senderPhone || '01031177852').trim(),
    'Sender Province': fromGov,
    'Sender City': fromGov,
    'Sender Address': 'سيدي بشر',
    'Receiver Name': (s.recipientName || '').trim(),
    'Receiver Phone': (s.recipientPhone || '').trim(),
    'Receiver Province': toGov,
    'Receiver City': toGov,
    'Receiver Address': (s.address || '').trim(),
    'Goods Type': 'Normal',
    'Goods Name': (s.packageDescription || 'طرد تجاري').trim(),
    'Weight (kg)': Number(s.weightKg) || 1,
    'Pieces': 1,
    'COD Amount': cod,
    'Payment Method': cod > 0 ? 'Cash' : 'Prepaid',
    'Delivery Type': s.serviceType === 'express' ? 'Express' : 'Standard',
    'Allow Open': 'Yes',
    'Remark': (s.statusNote || 'ممنوع الفتح او المعاينه او التجزئه').trim(),
  }
}

export function exportShipmentsToSpeedafExcel(
  shipments: SpeedafExportableShipment[],
  filenamePrefix = 'speedaf-orders',
) {
  if (!shipments.length) return false

  const rows = shipments.map(mapShipmentToSpeedafRow)
  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: [...SPEEDAF_EXPORT_COLUMNS],
  })

  worksheet['!cols'] = SPEEDAF_EXPORT_COLUMNS.map((col) => ({
    wch: Math.max(col.length + 4, 18),
  }))

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders')

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `${filenamePrefix}-${stamp}.xlsx`)
  return true
}
