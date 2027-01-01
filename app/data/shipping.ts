export type ShipmentStatus =
  | 'created'
  | 'picked_up'
  | 'in_hub'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'abnormal'
  | 'returned'

export type ServiceType = 'standard' | 'express' | 'fragile' | 'b2b'

export const SHIPMENT_CATEGORIES = [
  'ملابس',
  'أدوات منزلية',
  'إلكترونيات',
  'أحذية وحقائب',
  'مستحضرات تجميل',
  'مستلزمات أطفال',
  'كتب وهدايا',
  'أخرى',
] as const

export type ShipmentCategory = (typeof SHIPMENT_CATEGORIES)[number]

export function formatPackageWithCategory(category?: string, description?: string): string {
  const cleanDesc = (description || 'طرد تجاري').trim()
  const cleanCat = (category || '').trim()
  if (!cleanCat) return cleanDesc
  if (cleanDesc.startsWith(`[${cleanCat}]`)) return cleanDesc
  return `[${cleanCat}] ${cleanDesc.replace(/^\[[^\]]+\]\s*/, '')}`
}

export function extractShipmentCategory(description?: string): string {
  const text = (description || '').trim()
  const bracketMatch = text.match(/^\[([^\]]+)\]/)
  if (bracketMatch?.[1]) return bracketMatch[1].trim()
  const lower = text.toLowerCase()
  if (/ملابس|فستان|تيشيرت|بنطلون|جاكيت|عباية|قميص|طرح|أزياء|fashion|clothes/.test(lower)) return 'ملابس'
  if (/منزل|مطبخ|أدوات|حلة|كوباية|طقم|مفروشات|ستائر|home/.test(lower)) return 'أدوات منزلية'
  if (/موبايل|سماعة|شاحن|لابتوب|إلكترون|شاشة|ساعة|electronic/.test(lower)) return 'إلكترونيات'
  if (/حذاء|شنطة|حقيبة|كوتشي|أحذية|حقائب|shoes|bag/.test(lower)) return 'أحذية وحقائب'
  if (/ميكب|برفان|تجميل|عطر|كريم|سيروم|beauty|cosmetic/.test(lower)) return 'مستحضرات تجميل'
  if (/أطفال|لعبة|بيبي|رضاعة|kids|baby/.test(lower)) return 'مستلزمات أطفال'
  if (/كتاب|كتب|هدية|هدايا|book|gift/.test(lower)) return 'كتب وهدايا'
  return 'أخرى'
}

export interface MerchantShippingRates {
  alexandria: number | null
  cairoGiza: number | null
  delta: number | null
}

function parseFeeTag(permissions: string[], prefix: string): number | null {
  const tag = permissions.find((p) => typeof p === 'string' && p.startsWith(prefix))
  if (!tag) return null
  const val = Number(tag.slice(prefix.length))
  return Number.isFinite(val) && val > 0 ? val : null
}

export function getCustomShippingFee(permissions?: string[]): number | null {
  if (!Array.isArray(permissions)) return null
  return parseFeeTag(permissions, 'shipping_fee:')
}

export function getMerchantShippingRates(permissions?: string[]): MerchantShippingRates {
  if (!Array.isArray(permissions)) return { alexandria: null, cairoGiza: null, delta: null }
  return {
    alexandria: parseFeeTag(permissions, 'shipping_fee_alex:'),
    cairoGiza: parseFeeTag(permissions, 'shipping_fee_cairo:'),
    delta: parseFeeTag(permissions, 'shipping_fee_delta:'),
  }
}

export function applyCustomShippingFee(permissions: string[] = [], fee: number | null | undefined): string[] {
  const cleaned = permissions.filter((p) => typeof p === 'string' && !p.startsWith('shipping_fee:'))
  if (typeof fee === 'number' && Number.isFinite(fee) && fee > 0) {
    cleaned.push(`shipping_fee:${Math.round(fee)}`)
  }
  return cleaned
}

export function applyMerchantShippingRates(
  permissions: string[] = [],
  rates: Partial<MerchantShippingRates> | null | undefined,
): string[] {
  const cleaned = permissions.filter(
    (p) =>
      typeof p === 'string' &&
      !p.startsWith('shipping_fee_alex:') &&
      !p.startsWith('shipping_fee_cairo:') &&
      !p.startsWith('shipping_fee_delta:')
  )
  if (!rates) return cleaned
  if (typeof rates.alexandria === 'number' && Number.isFinite(rates.alexandria) && rates.alexandria > 0) {
    cleaned.push(`shipping_fee_alex:${Math.round(rates.alexandria)}`)
  }
  if (typeof rates.cairoGiza === 'number' && Number.isFinite(rates.cairoGiza) && rates.cairoGiza > 0) {
    cleaned.push(`shipping_fee_cairo:${Math.round(rates.cairoGiza)}`)
  }
  if (typeof rates.delta === 'number' && Number.isFinite(rates.delta) && rates.delta > 0) {
    cleaned.push(`shipping_fee_delta:${Math.round(rates.delta)}`)
  }
  return cleaned
}

const DELTA_GOV_IDS = new Set([
  'qalyubia',
  'dakahlia',
  'gharbia',
  'sharqia',
  'monufia',
  'beheira',
  'kafr_el_sheikh',
  'damietta',
  'port_said',
  'ismailia',
  'suez',
])

export function resolveMerchantRateForGov(permissions: string[] | undefined, toGovId: string): number | null {
  const rates = getMerchantShippingRates(permissions)
  if (toGovId === 'alexandria' && rates.alexandria) return rates.alexandria
  if ((toGovId === 'cairo' || toGovId === 'giza') && rates.cairoGiza) return rates.cairoGiza
  if (DELTA_GOV_IDS.has(toGovId) && rates.delta) return rates.delta
  return getCustomShippingFee(permissions)
}

export type SettlementStatus = 'pending' | 'settled'

export interface Governorate {
  id: string
  name: string
  zone: string
  basePrice: number // EGP for up to 5 kg
  extraKgPrice: number // EGP per additional kg
  estimatedDays: string
  hubName: string
}

export interface ShipmentEvent {
  status: ShipmentStatus
  title: string
  location: string
  timestamp: string
  note?: string
}

export interface CustomerFollowUp {
  id: string
  note: string
  by: string
  timestamp: string
}

export interface Shipment {
  id: string
  trackingNumber: string
  senderName: string
  senderPhone: string
  recipientName: string
  recipientPhone: string
  fromGovId: string
  toGovId: string
  address: string
  packageDescription: string
  weightKg: number
  serviceType: ServiceType
  codAmount: number
  shippingFee: number
  agentCost: number
  isExternalAgent: boolean
  settlementStatus: SettlementStatus
  status: ShipmentStatus
  pickupDate: string // YYYY-MM-DD
  expectedDeliveryDate: string // YYYY-MM-DD
  pickupSlot: 'صباحي (9 ص - 1 م)' | 'مسائي (2 م - 7 م)'
  courierName: string
  courierPhone: string
  createdAt: string
  history: ShipmentEvent[]
  followUps: CustomerFollowUp[]
}

export const SHIPMENT_STATUS_META: Record<
  ShipmentStatus,
  {
    label: string
    shortLabel: string
    badgeClass: string
    stepIndex: number
    description: string
  }
> = {
  created: {
    label: 'تم تسجيل الطلب (Ordered)',
    shortLabel: 'مسجل',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30',
    stepIndex: 0,
    description: 'تم إنشاء بوليصة الشحن وإصدار رقم التتبع بانتظار المندوب.',
  },
  picked_up: {
    label: 'تم الاستلام من الراسل (Picked Up)',
    shortLabel: 'تم الاستلام',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/30',
    stepIndex: 1,
    description: 'استلم مندوب ريتش إكسبريس الشحنة من عنوان الراسل.',
  },
  in_hub: {
    label: 'في مركز الفرز (Shipping)',
    shortLabel: 'مركز الفرز',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/30',
    stepIndex: 2,
    description: 'تم فحص الشحنة وتوجيهها لخط السير الخاص بالمحافظة المستلمة.',
  },
  in_transit: {
    label: 'في الطريق للمحافظة (In Transit)',
    shortLabel: 'قيد النقل',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30',
    stepIndex: 3,
    description: 'الشحنة تتحرك عبر شبكة النقل أو الوكيل المعتمد للمحافظات.',
  },
  out_for_delivery: {
    label: 'خرج للتوصيل مع المندوب (Delivering)',
    shortLabel: 'مع المندوب',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-400/30',
    stepIndex: 4,
    description: 'المندوب في طريقه الآن لتسليم الشحنة للمستلم.',
  },
  delivered: {
    label: 'تم التسليم والتحصيل (Collected)',
    shortLabel: 'تم التسليم',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
    stepIndex: 5,
    description: 'تم تسليم الشحنة للمستلم وتأكيد التوقيع والتحصيل.',
  },
  abnormal: {
    label: 'حالة استثنائية / مشكلة تسليم (Abnormal)',
    shortLabel: 'مشكلة تسليم',
    badgeClass: 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
    stepIndex: 4,
    description: 'الشحنة مسجلة بحالة استثنائية (هاتف مغلق / تأجيل موعد / تغيير عنوان).',
  },
  returned: {
    label: 'مرتجع (Returned)',
    shortLabel: 'مرتجع',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30',
    stepIndex: 5,
    description: 'تعذر الوصول للمستلم أو تم رفض الاستلام وجارٍ إعادة الشحنة للراسل.',
  },
}

export const SERVICE_TYPES: {
  id: ServiceType
  label: string
  multiplier: number
  description: string
}[] = [
  {
    id: 'standard',
    label: 'شحن قياسي (24-72 ساعة)',
    multiplier: 1,
    description: 'التوصيل الاقتصادي الموثوق لجميع المحافظات',
  },
  {
    id: 'express',
    label: 'شحن إكسبريس سريع (نفس اليوم / 24 ساعة)',
    multiplier: 1.45,
    description: 'أولوية قصوى في الفرز والنقل السريع',
  },
  {
    id: 'fragile',
    label: 'شحن حساس ومغلف (إلكترونيات / زجاج)',
    multiplier: 1.25,
    description: 'تغليف إضافي وعناية فائقة ضد الصدمات',
  },
  {
    id: 'b2b',
    label: 'شحن تجاري وتوزيع جملة (B2B)',
    multiplier: 0.9,
    description: 'تعريفة مخفضة للشركات والمتاجر ذات الكميات',
  },
]

export const EGYPT_GOVERNORATES: Governorate[] = [
  { id: 'alexandria', name: 'الإسكندرية', zone: 'المقر الرئيسي (توصيل مباشر)', basePrice: 45, extraKgPrice: 8, estimatedDays: 'نفس اليوم / 24 ساعة', hubName: 'مركز ريتش إكسبريس الرئيسي - سموحة' },
  { id: 'cairo', name: 'القاهرة', zone: 'القاهرة الكبرى', basePrice: 65, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - مدينة نصر والعبور' },
  { id: 'giza', name: 'الجيزة', zone: 'القاهرة الكبرى', basePrice: 65, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - المهندسين وأكتوبر' },
  { id: 'qalyubia', name: 'القليوبية', zone: 'القاهرة الكبرى', basePrice: 65, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - بنها وشبرا' },
  { id: 'matrouh', name: 'مطروح', zone: 'الساحل ومطروح', basePrice: 90, extraKgPrice: 15, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - مرسى مطروح' },
  { id: 'dakahlia', name: 'الدقهلية', zone: 'الدلتا', basePrice: 70, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - المنصورة' },
  { id: 'gharbia', name: 'الغربية', zone: 'الدلتا', basePrice: 70, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - طنطا' },
  { id: 'sharqia', name: 'الشرقية', zone: 'الدلتا', basePrice: 70, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - الزقازيق' },
  { id: 'monufia', name: 'المنوفية', zone: 'الدلتا', basePrice: 70, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - شبين الكوم' },
  { id: 'beheira', name: 'البحيرة', zone: 'الدلتا', basePrice: 60, extraKgPrice: 10, estimatedDays: '24 ساعة', hubName: 'مكتب الوكيل - دمنهور' },
  { id: 'kafr-el-sheikh', name: 'كفر الشيخ', zone: 'الدلتا', basePrice: 70, extraKgPrice: 12, estimatedDays: '24 - 48 ساعة', hubName: 'مكتب الوكيل - كفر الشيخ' },
  { id: 'damietta', name: 'دمياط', zone: 'الدلتا', basePrice: 75, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - دمياط' },
  { id: 'ismailia', name: 'الإسماعيلية', zone: 'القناة وسيناء', basePrice: 75, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - الإسماعيلية' },
  { id: 'port-said', name: 'بورسعيد', zone: 'القناة وسيناء', basePrice: 75, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - بورسعيد' },
  { id: 'suez', name: 'السويس', zone: 'القناة وسيناء', basePrice: 75, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - السويس' },
  { id: 'south-sinai', name: 'جنوب سيناء', zone: 'القناة وسيناء', basePrice: 110, extraKgPrice: 18, estimatedDays: '48 - 72 ساعة', hubName: 'مكتب الوكيل - شرم الشيخ' },
  { id: 'north-sinai', name: 'شمال سيناء', zone: 'القناة وسيناء', basePrice: 115, extraKgPrice: 20, estimatedDays: '72 ساعة', hubName: 'مكتب الوكيل - العريش' },
  { id: 'fayoum', name: 'الفيوم', zone: 'شمال الصعيد', basePrice: 80, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - الفيوم' },
  { id: 'beni-suef', name: 'بني سويف', zone: 'شمال الصعيد', basePrice: 80, extraKgPrice: 14, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - بني سويف' },
  { id: 'minya', name: 'المنيا', zone: 'شمال الصعيد', basePrice: 85, extraKgPrice: 15, estimatedDays: '48 ساعة', hubName: 'مكتب الوكيل - المنيا' },
  { id: 'asyut', name: 'أسيوط', zone: 'وسط الصعيد', basePrice: 90, extraKgPrice: 15, estimatedDays: '48 - 72 ساعة', hubName: 'مكتب الوكيل - أسيوط' },
  { id: 'sohag', name: 'سوهاج', zone: 'جنوب الصعيد', basePrice: 95, extraKgPrice: 16, estimatedDays: '48 - 72 ساعة', hubName: 'مكتب الوكيل - سوهاج' },
  { id: 'qena', name: 'قنا', zone: 'جنوب الصعيد', basePrice: 100, extraKgPrice: 18, estimatedDays: '72 ساعة', hubName: 'مكتب الوكيل - قنا' },
  { id: 'luxor', name: 'الأقصر', zone: 'جنوب الصعيد', basePrice: 105, extraKgPrice: 18, estimatedDays: '72 ساعة', hubName: 'مكتب الوكيل - الأقصر' },
  { id: 'aswan', name: 'أسوان', zone: 'جنوب الصعيد', basePrice: 110, extraKgPrice: 20, estimatedDays: '72 ساعة', hubName: 'مكتب الوكيل - أسوان' },
  { id: 'red-sea', name: 'البحر الأحمر', zone: 'البحر الأحمر والوادي', basePrice: 105, extraKgPrice: 18, estimatedDays: '48 - 72 ساعة', hubName: 'مكتب الوكيل - الغردقة' },
  { id: 'new-valley', name: 'الوادي الجديد', zone: 'البحر الأحمر والوادي', basePrice: 120, extraKgPrice: 22, estimatedDays: '72 - 96 ساعة', hubName: 'مكتب الوكيل - الخارجة' },
]

export const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'shp-1',
    trackingNumber: 'RE-849201',
    senderName: 'متجر إيليت للأزياء',
    senderPhone: '01098452310',
    recipientName: 'أحمد محمود عبد الرحمن',
    recipientPhone: '01223456789',
    fromGovId: 'alexandria',
    toGovId: 'alexandria',
    address: 'سموحة، شارع فوزي معاذ، برج الصفوة الدور الرابع',
    packageDescription: 'طرد ملابس وأحذية (3 قطع)',
    weightKg: 3,
    serviceType: 'express',
    codAmount: 1450,
    shippingFee: 55,
    agentCost: 0,
    isExternalAgent: false,
    settlementStatus: 'pending',
    status: 'out_for_delivery',
    pickupDate: '2026-12-20',
    expectedDeliveryDate: '2026-12-21',
    pickupSlot: 'صباحي (9 ص - 1 م)',
    courierName: 'كابتن إسلام حسن (مندوب مباشر)',
    courierPhone: '01145829103',
    createdAt: '2026-12-20 09:30',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - محطة الرمل', timestamp: '2026-12-20 09:30' },
      { status: 'picked_up', title: 'تم الاستلام من الراسل', location: 'الإسكندرية - محطة الرمل', timestamp: '2026-12-20 12:15' },
      { status: 'in_hub', title: 'في مركز الفرز الرئيسي', location: 'مركز ريتش إكسبريس الرئيسي - سموحة', timestamp: '2026-12-20 16:40' },
      { status: 'out_for_delivery', title: 'خرج للتوصيل مع المندوب', location: 'الإسكندرية - سموحة', timestamp: '2026-12-21 09:10', note: 'المندوب سيتواصل قبل الوصول بـ 20 دقيقة' },
    ],
    followUps: [
      { id: 'fu-1', note: 'تم الاتصال بالعميل وتأكيد تواجده في سموحة بعد الساعة 11 صباحاً', by: 'خدمة العملاء', timestamp: '2026-12-21 09:15' },
    ],
  },
  {
    id: 'shp-2',
    trackingNumber: 'RE-552190',
    senderName: 'تكنو ستور الإسكندرية',
    senderPhone: '01011223344',
    recipientName: 'سارة إبراهيم منصور',
    recipientPhone: '01067891234',
    fromGovId: 'alexandria',
    toGovId: 'cairo',
    address: 'القاهرة، مدينة نصر، شارع عباس العقاد',
    packageDescription: 'لابتوب وإكسسوارات مغلفة',
    weightKg: 4,
    serviceType: 'fragile',
    codAmount: 18500,
    shippingFee: 125,
    agentCost: 75,
    isExternalAgent: true,
    settlementStatus: 'pending',
    status: 'in_transit',
    pickupDate: '2026-12-20',
    expectedDeliveryDate: '2026-12-22',
    pickupSlot: 'مسائي (2 م - 7 م)',
    courierName: 'وكيل المحافظات (القاهرة)',
    courierPhone: '01092837465',
    createdAt: '2026-12-20 14:00',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - لوران', timestamp: '2026-12-20 14:00' },
      { status: 'picked_up', title: 'تم الاستلام من الراسل', location: 'الإسكندرية - لوران', timestamp: '2026-12-20 16:20' },
      { status: 'in_hub', title: 'في مركز الفرز الرئيسي', location: 'مركز ريتش إكسبريس الرئيسي - سموحة', timestamp: '2026-12-20 20:10' },
      { status: 'in_transit', title: 'تم التسليم لوكيل المحافظات', location: 'طريق الإسكندرية - القاهرة الصحراوي', timestamp: '2026-12-21 01:15', note: 'مسجلة لدى الوكيل برقم بوليصة داخلي' },
    ],
    followUps: [
      { id: 'fu-2', note: 'تم إرسال رابط التتبع للمستلم عبر واتساب والتنبيه على قيمة التحصيل', by: 'أحمد (متابعة)', timestamp: '2026-12-20 21:00' },
    ],
  },
  {
    id: 'shp-3',
    trackingNumber: 'RE-309412',
    senderName: 'دار المعرفة للنشر',
    senderPhone: '01122334455',
    recipientName: 'د. محمد فتحي السيد',
    recipientPhone: '01554321987',
    fromGovId: 'alexandria',
    toGovId: 'asyut',
    address: 'أسيوط، شارع الجمهورية، برج الأطباء',
    packageDescription: 'مجموعة كتب طبية (12 كجم)',
    weightKg: 12,
    serviceType: 'standard',
    codAmount: 980,
    shippingFee: 195,
    agentCost: 130,
    isExternalAgent: true,
    settlementStatus: 'settled',
    status: 'delivered',
    pickupDate: '2026-12-18',
    expectedDeliveryDate: '2026-12-20',
    pickupSlot: 'صباحي (9 ص - 1 م)',
    courierName: 'وكيل المحافظات (الصعيد)',
    courierPhone: '01273645512',
    createdAt: '2026-12-18 10:00',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - الإبراهيمية', timestamp: '2026-12-18 10:00' },
      { status: 'picked_up', title: 'تم الاستلام من الراسل', location: 'الإسكندرية - الإبراهيمية', timestamp: '2026-12-18 13:00' },
      { status: 'in_hub', title: 'في مركز الفرز الرئيسي', location: 'مركز ريتش إكسبريس الرئيسي - سموحة', timestamp: '2026-12-18 18:30' },
      { status: 'in_transit', title: 'في الطريق لمحافظة أسيوط (عبر الوكيل)', location: 'خط الصعيد السريع', timestamp: '2026-12-19 04:00' },
      { status: 'out_for_delivery', title: 'خرج للتوصيل مع المندوب', location: 'أسيوط - شارع الجمهورية', timestamp: '2026-12-20 10:00' },
      { status: 'delivered', title: 'تم التسليم بنجاح', location: 'أسيوط - شارع الجمهورية', timestamp: '2026-12-20 12:40', note: 'تم تحصيل 980 ج.م وتسوية حساب الراسل' },
    ],
    followUps: [
      { id: 'fu-3', note: 'تم تأكيد استلام الشحنة من الدكتور محمد وتحويل الصافي للتاجر', by: 'الحسابات', timestamp: '2026-12-20 15:00' },
    ],
  },
  {
    id: 'shp-4',
    trackingNumber: 'RE-774105',
    senderName: 'أورجانيك كير لمستحضرات التجميل',
    senderPhone: '01288776655',
    recipientName: 'نورهان علاء الدين',
    recipientPhone: '01009988776',
    fromGovId: 'alexandria',
    toGovId: 'gharbia',
    address: 'طنطا، شارع البحر، بجوار مول العروبة',
    packageDescription: 'منتجات عناية بالبشرة',
    weightKg: 2,
    serviceType: 'standard',
    codAmount: 620,
    shippingFee: 70,
    agentCost: 45,
    isExternalAgent: true,
    settlementStatus: 'pending',
    status: 'in_hub',
    pickupDate: '2026-12-21',
    expectedDeliveryDate: '2026-12-22',
    pickupSlot: 'صباحي (9 ص - 1 م)',
    courierName: 'وكيل المحافظات (الدلتا)',
    courierPhone: '01119283746',
    createdAt: '2026-12-21 08:45',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - سيدي جابر', timestamp: '2026-12-21 08:45' },
      { status: 'picked_up', title: 'تم الاستلام من الراسل', location: 'الإسكندرية - سيدي جابر', timestamp: '2026-12-21 10:30' },
      { status: 'in_hub', title: 'في مركز الفرز الرئيسي', location: 'مركز ريتش إكسبريس الرئيسي - سموحة', timestamp: '2026-12-21 13:15' },
    ],
    followUps: [],
  },
  {
    id: 'shp-5',
    trackingNumber: 'RE-612048',
    senderName: 'شركة النيل لقطع الغيار',
    senderPhone: '01055443322',
    recipientName: 'مركز صيانة الأمل',
    recipientPhone: '01234569870',
    fromGovId: 'alexandria',
    toGovId: 'alexandria',
    address: 'الإسكندرية، العجمي، الهانوفيل الرئيسي',
    packageDescription: 'قطع غيار سيارات (8 كجم)',
    weightKg: 8,
    serviceType: 'b2b',
    codAmount: 3200,
    shippingFee: 90,
    agentCost: 0,
    isExternalAgent: false,
    settlementStatus: 'settled',
    status: 'delivered',
    pickupDate: '2026-12-19',
    expectedDeliveryDate: '2026-12-20',
    pickupSlot: 'مسائي (2 م - 7 م)',
    courierName: 'كابتن محمود عادل (مندوب مباشر)',
    courierPhone: '01082736451',
    createdAt: '2026-12-19 11:00',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - الحضرة', timestamp: '2026-12-19 11:00' },
      { status: 'picked_up', title: 'تم الاستلام من الراسل', location: 'الإسكندرية - الحضرة', timestamp: '2026-12-19 14:30' },
      { status: 'delivered', title: 'تم التسليم بنجاح', location: 'الإسكندرية - العجمي', timestamp: '2026-12-20 13:15' },
    ],
    followUps: [
      { id: 'fu-5', note: 'تم تسليم البضاعة وتحصيل 3200 ج.م كاش', by: 'كابتن محمود', timestamp: '2026-12-20 13:20' },
    ],
  },
  {
    id: 'shp-6',
    trackingNumber: 'RE-903117',
    senderName: 'متجر إيليت للأزياء',
    senderPhone: '01098452310',
    recipientName: 'يوسف خالد الشناوي',
    recipientPhone: '01199887766',
    fromGovId: 'alexandria',
    toGovId: 'luxor',
    address: 'الأقصر، شارع التلفزيون، عمارة النخيل',
    packageDescription: 'طرد ملابس شتوية',
    weightKg: 2.5,
    serviceType: 'standard',
    codAmount: 1100,
    shippingFee: 116,
    agentCost: 75,
    isExternalAgent: true,
    settlementStatus: 'pending',
    status: 'created',
    pickupDate: '2026-12-22',
    expectedDeliveryDate: '2026-12-25',
    pickupSlot: 'صباحي (9 ص - 1 م)',
    courierName: 'وكيل المحافظات (الصعيد)',
    courierPhone: '19885',
    createdAt: '2026-12-21 01:20',
    history: [
      { status: 'created', title: 'تم تسجيل الطلب', location: 'الإسكندرية - سموحة', timestamp: '2026-12-21 01:20', note: 'مجدول للاستلام غداً في الفترة الصباحية' },
    ],
    followUps: [],
  },
]
