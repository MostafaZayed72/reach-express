import * as XLSX from 'xlsx'
import { EGYPT_GOVERNORATES, type ServiceType } from '~/data/shipping'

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

export interface SpeedafImportedShipmentInput {
  trackingNumber?: string
  packageDescription: string
  weightKg: number
  codAmount: number
  statusNote?: string
  recipientName: string
  recipientPhone: string
  toGovId: string
  address: string
  serviceType: ServiceType
}

/**
 * Exact 15-column headers from Speedaf's official Arabic Batch Order template (Row 2: A2:O2).
 */
export const SPEEDAF_EXPORT_COLUMNS = [
  'رقم بوليصة العميل',
  'نوع البضاعة',
  'اسم البضاعة',
  'العدد',
  'وزن الطلب',
  'قيمة التحصيل',
  'ملبغ ضمان السعر',
  'ما إذا كان سيتم السماح بفتح الحزمة أم لا',
  'ملاحظة',
  'الاسم',
  'هاتف',
  'منطقة',
  'عنوان المرسل إليه',
  'البريد الإلكتروني المستلم',
  'طريقة التوصيل',
] as const

const GOV_TO_SPEEDAF_ZONE: Record<string, string> = {
  alexandria: 'قسم سيدى جابر/الإسكندرية',
  cairo: 'مدينة نصر/مدينة نصر',
  giza: 'الهرم/الهرم',
  qalyubia: 'بنها/بنها',
  dakahlia: 'المنصورة/المنصورة',
  gharbia: 'طنطا/طنطا',
  sharqia: 'الزقازيق/الشرقية',
  monufia: 'شبين الكوم/المنوفية',
  beheira: 'دمنهور/البحيرة',
  kafr_el_sheikh: 'كفر الشيخ/كفر الشيخ',
  damietta: 'دمياط/دمياط',
  port_said: 'بورسعيد/بورسعيد',
  ismailia: 'الاسماعيلية/الإسماعيلية',
  suez: 'السويس/السويس',
  fayoum: 'مركز الفيوم/الفيوم',
  beni_suef: 'ببا/بني سويف',
  minya: 'المنيا/المنيا',
  asyut: 'اسيوط شرق/أسيوط',
  sohag: 'سوهاج/سوهاج',
  qena: 'قنا/قنا',
  luxor: 'الاقصر/الأقصر',
  aswan: 'مدينه اسوان/أسوان',
  red_sea: 'الغردقة/الغردقة',
  matrouh: 'مرسى مطروح/مطروح',
  south_sinai: 'شرم الشيخ/شرم الشيخ',
}

function resolveSpeedafZone(toGovId?: string, address?: string): string {
  const addr = (address || '').trim()
  if (addr.includes('مدينة نصر') || addr.includes('مدينه نصر')) return 'مدينة نصر/مدينة نصر'
  if (addr.includes('المعادي') || addr.includes('المعادى')) return 'المعادي/المعادي'
  if (addr.includes('التجمع') || addr.includes('القاهرة الجديدة')) return 'القاهرة الجديدة/القاهرة الجديدة'
  if (addr.includes('الشيخ زايد') || addr.includes('اكتوبر') || addr.includes('أكتوبر')) return 'مدينه السادس من اكتوبر/السادس من أكتوبر'
  if (addr.includes('فيصل')) return 'فيصل/فيصل'
  if (addr.includes('الهرم')) return 'الهرم/الهرم'
  if (addr.includes('العجمي')) return 'العجمي/العجمي'
  if (addr.includes('السيوف')) return 'السيوف/الإسكندرية'
  if (toGovId && GOV_TO_SPEEDAF_ZONE[toGovId]) return GOV_TO_SPEEDAF_ZONE[toGovId]
  const govName = EGYPT_GOVERNORATES.find((g) => g.id === toGovId)?.name || 'القاهرة'
  return `${govName}/${govName}`
}

export function resolveGovIdFromSpeedafZone(zoneRaw?: string, addressRaw?: string): string {
  const combined = `${zoneRaw || ''} ${addressRaw || ''}`.toLowerCase()
  if (/إسكندرية|اسكندرية|الإسكندرية|العجمي|محرم بك|سيدي جابر|السيوف|ابوقير|المعمور|المنتزة|الرمل|كرموز/.test(combined)) return 'alexandria'
  if (/مدينة نصر|مدينه نصر|المعادي|المعادى|القاهرة|التجمع|الرحاب|الشروق|المقطم|زيتون|الزيتون|وسط البلد|رمسيس|شبرا مصر|حلوان|عين شمس|المرج|مصر الجديد|العباسية/.test(combined)) return 'cairo'
  if (/الجيزة|الهرم|فيصل|الدقي|المهندسين|الزمالك|العجوزة|اكتوبر|أكتوبر|الشيخ زايد|كرداسة|البدرشين|الفردوس|حدائق الاهرام|امبابه|الوراق/.test(combined)) return 'giza'
  if (/قليوب|شبرا الخيمة|بنها|العبور|الخانكة|طوخ/.test(combined)) return 'qalyubia'
  if (/المنصورة|دكرنس|الدقهلية|بلقاس|ميت غمر|طلخا/.test(combined)) return 'dakahlia'
  if (/طنطا|المحلة|كفر الزيات|الغربية|زفتا|سمنود/.test(combined)) return 'gharbia'
  if (/الشرقية|الزقازيق|العاشر من رمضان|فاقوس|بلبيس/.test(combined)) return 'sharqia'
  if (/المنوفية|شبين الكوم|السادات|منوف|قويسنا|اشمون/.test(combined)) return 'monufia'
  if (/البحيرة|دمنهور|كفر الدوار|ابو المطامير|إيتاي|رشيد/.test(combined)) return 'beheira'
  if (/كفر الشيخ|دسوق|الحامول|بلطيم|بيلا/.test(combined)) return 'kafr_el_sheikh'
  if (/دمياط|رأس البر|فارسكور/.test(combined)) return 'damietta'
  if (/بورسعيد|بور فؤاد|بورفؤاد/.test(combined)) return 'port_said'
  if (/الإسماعيلية|الاسماعيلية|فايد/.test(combined)) return 'ismailia'
  if (/السويس|العين السخنه/.test(combined)) return 'suez'
  if (/الفيوم/.test(combined)) return 'fayoum'
  if (/بني سويف/.test(combined)) return 'beni_suef'
  if (/المنيا|ملوى|سمالوط/.test(combined)) return 'minya'
  if (/أسيوط|اسيوط|ديروط|القوصية/.test(combined)) return 'asyut'
  if (/سوهاج|جرجا|اخميم|طهطا/.test(combined)) return 'sohag'
  if (/قنا|نجع حمادي|فرشوط|أبو تشت/.test(combined)) return 'qena'
  if (/الأقصر|الاقصر|اسنا|أرمنت/.test(combined)) return 'luxor'
  if (/أسوان|اسوان|ادفو|كوم امبو/.test(combined)) return 'aswan'
  if (/الغردقة|البحر الأحمر|سفاجا|مرسى علم/.test(combined)) return 'red_sea'
  if (/مطروح|الساحل الشمالي|العلمين|الحمام|سيوة/.test(combined)) return 'matrouh'
  if (/شرم الشيخ|جنوب سيناء|دهب/.test(combined)) return 'south_sinai'
  return 'cairo'
}

export function mapShipmentToSpeedafRow(s: SpeedafExportableShipment): (string | number)[] {
  const tracking = (s.externalWaybill || s.trackingNumber || '').trim()
  const cod = Number(s.codAmount) || 0
  const zone = resolveSpeedafZone(s.toGovId, s.address)
  const deliveryType = s.serviceType === 'express' ? 'توصيل سريع' : 'توصيل للمنزل'

  return [
    tracking,
    'عادي',
    (s.packageDescription || 'طرد تجاري').trim(),
    1,
    Number(s.weightKg) || 1,
    cod,
    0,
    'نعم',
    (s.statusNote || 'ممنوع الفتح او المعاينه او التجزئه').trim(),
    (s.recipientName || '').trim(),
    (s.recipientPhone || '').trim(),
    zone,
    (s.address || '').trim(),
    '',
    deliveryType,
  ]
}

export function exportShipmentsToSpeedafExcel(
  shipments: SpeedafExportableShipment[],
  filenamePrefix = 'speedaf-orders',
) {
  if (!shipments.length) return false

  const groupHeaderRow = [
    'المعلومات الأساسية', '', '', '', '', '', '', '', '',
    'معلومات المرسل إليه', '', '', '', '',
    'معلومات إضافية',
  ]
  const columnHeaderRow = [...SPEEDAF_EXPORT_COLUMNS]
  const dataRows = shipments.map(mapShipmentToSpeedafRow)

  const worksheet = XLSX.utils.aoa_to_sheet([groupHeaderRow, columnHeaderRow, ...dataRows])
  worksheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 0, c: 9 }, e: { r: 0, c: 13 } },
  ]
  worksheet['!cols'] = SPEEDAF_EXPORT_COLUMNS.map((col) => ({
    wch: Math.max(col.length + 6, 18),
  }))

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '0')

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `${filenamePrefix}-${stamp}.xlsx`)
  return true
}

export async function parseSpeedafExcelFile(file: File): Promise<SpeedafImportedShipmentInput[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const sheetName = workbook.SheetNames[0]
  if (!sheetName) return []

  const sheet = workbook.Sheets[sheetName]
  const aoa = XLSX.utils.sheet_to_json<(string | number | undefined)[]>(sheet, { header: 1, defval: '' })
  if (!aoa.length) return []

  // Detect header row (Row 2 in official Speedaf template, or Row 1 in flat sheets)
  let headerRowIdx = aoa.findIndex((row) =>
    row.some((cell) => {
      const text = String(cell || '').trim()
      return text.includes('رقم بوليصة العميل') || text === 'الاسم' || text.includes('قيمة التحصيل')
    })
  )
  if (headerRowIdx === -1) headerRowIdx = 0

  const headerRow = aoa[headerRowIdx].map((c) => String(c || '').trim())
  const colIdx = (candidates: string[], fallbackIdx: number) => {
    const found = headerRow.findIndex((h) => candidates.some((c) => h.includes(c)))
    return found !== -1 ? found : fallbackIdx
  }

  const iTracking = colIdx(['رقم بوليصة العميل', 'بوليصة', 'التتبع'], 0)
  const iGoodsName = colIdx(['اسم البضاعة', 'الوصف'], 2)
  const iWeight = colIdx(['وزن الطلب', 'الوزن'], 4)
  const iCod = colIdx(['قيمة التحصيل', 'التحصيل'], 5)
  const iNote = colIdx(['ملاحظة'], 8)
  const iName = colIdx(['الاسم', 'المستلم'], 9)
  const iPhone = colIdx(['هاتف', 'تليفون', 'موبايل'], 10)
  const iZone = colIdx(['منطقة', 'المحافظة'], 11)
  const iAddress = colIdx(['عنوان المرسل إليه', 'العنوان'], 12)
  const iDelivery = colIdx(['طريقة التوصيل'], 14)

  const items: SpeedafImportedShipmentInput[] = []
  for (let r = headerRowIdx + 1; r < aoa.length; r++) {
    const row = aoa[r]
    if (!row || row.every((c) => String(c || '').trim() === '')) continue

    const recipientName = String(row[iName] || '').trim()
    const recipientPhone = String(row[iPhone] || '').trim()
    const address = String(row[iAddress] || '').trim()
    const zone = String(row[iZone] || '').trim()
    if (!recipientName && !recipientPhone && !address) continue

    const trackingNumber = String(row[iTracking] || '').trim().toUpperCase() || undefined
    const packageDescription = String(row[iGoodsName] || 'طرد تجاري').trim()
    const weightKg = Math.max(0.5, Number(row[iWeight]) || 1)
    const codAmount = Math.max(0, Number(row[iCod]) || 0)
    const statusNote = String(row[iNote] || '').trim() || undefined
    const deliveryText = String(row[iDelivery] || '').trim()
    const serviceType: ServiceType = /سريع|express/i.test(deliveryText) ? 'express' : 'standard'
    const toGovId = resolveGovIdFromSpeedafZone(zone, address)

    items.push({
      trackingNumber,
      packageDescription,
      weightKg,
      codAmount,
      statusNote,
      recipientName: recipientName || 'عميل',
      recipientPhone: recipientPhone || '01000000000',
      toGovId,
      address: address || zone || 'العنوان غير محدد',
      serviceType,
    })
  }

  return items
}
