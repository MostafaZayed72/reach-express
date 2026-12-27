import type { UserRole } from './auth'
import { INITIAL_SHIPMENTS, type Shipment } from '~/data/shipping'

export interface UserAccount {
  id: string
  email: string
  password: string
  fullName: string
  phone: string
  role: UserRole
  companyName: string
  governorateId: string
  balance: number
  isActive: boolean
  permissions: string[]
  createdAt: string
}

export interface PackagingMaterial {
  id: string
  name: string
  unitPrice: number
  stockQty: number
  isActive: boolean
  createdAt: string
}

export interface PackagingDeduction {
  id: string
  merchantId: string
  merchantName: string
  materialId: string
  materialName: string
  quantity: number
  unitPrice: number
  totalCost: number
  note: string
  createdBy: string
  createdAt: string
}

export interface ScanLog {
  id: string
  shipmentId: string
  trackingNumber: string
  recipientName: string
  senderName: string
  scannedBy: string
  isDuplicate: boolean
  scanDate: string
  timestamp: string
}

export interface ServerShipment extends Shipment {
  merchantId: string
  statusNote?: string
  externalWaybill?: string
  returnFee?: number
  returnPaidByRecipient?: boolean
  isPacked: boolean
  packedAt?: string
  packedBy?: string
  scanCount: number
}

interface MemoryDb {
  users: UserAccount[]
  materials: PackagingMaterial[]
  deductions: PackagingDeduction[]
  shipments: ServerShipment[]
  scans: ScanLog[]
}

const globalStore = globalThis as unknown as { __reachExpressDb?: MemoryDb }

function createSeedDb(): MemoryDb {
  const users: UserAccount[] = [
    {
      id: 'usr-admin',
      email: 'admin@reachexpress.eg',
      password: 'admin123',
      fullName: 'مصطفى زايد (المدير العام)',
      phone: '01024885500',
      role: 'super_admin',
      companyName: 'Reach Express HQ',
      governorateId: 'alexandria',
      balance: 0,
      isActive: true,
      permissions: ['all'],
      createdAt: '2026-12-01',
    },
    {
      id: 'usr-staff-1',
      email: 'staff@reachexpress.eg',
      password: 'staff123',
      fullName: 'أحمد سامي (موظف تشغيل)',
      phone: '01145829103',
      role: 'staff',
      companyName: 'Reach Express Operations',
      governorateId: 'alexandria',
      balance: 0,
      isActive: true,
      permissions: ['shipments.view', 'shipments.update_status', 'shipments.assign_courier', 'scanner.use'],
      createdAt: '2026-12-05',
    },
    {
      id: 'usr-merch-1',
      email: 'elite@merchant.eg',
      password: 'merchant123',
      fullName: 'أحمد الشريف',
      phone: '01098452310',
      role: 'merchant',
      companyName: 'متجر إيليت للأزياء',
      governorateId: 'alexandria',
      balance: 0,
      isActive: true,
      permissions: ['merchant.portal'],
      createdAt: '2026-12-10',
    },
    {
      id: 'usr-merch-2',
      email: 'techno@merchant.eg',
      password: 'merchant123',
      fullName: 'كريم مصطفى',
      phone: '01011223344',
      role: 'merchant',
      companyName: 'تكنو ستور الإسكندرية',
      governorateId: 'alexandria',
      balance: 0,
      isActive: true,
      permissions: ['merchant.portal'],
      createdAt: '2026-12-12',
    },
  ]

  const materials: PackagingMaterial[] = [
    { id: 'mat-1', name: 'كرتونة شحن وسط مقواة', unitPrice: 12, stockQty: 450, isActive: true, createdAt: '2026-12-01' },
    { id: 'mat-2', name: 'بابلز تغليف (للمنتجات الحساسة)', unitPrice: 18, stockQty: 220, isActive: true, createdAt: '2026-12-01' },
    { id: 'mat-3', name: 'فلاير / كيس شحن لاصق (10 قطع)', unitPrice: 25, stockQty: 600, isActive: true, createdAt: '2026-12-01' },
    { id: 'mat-4', name: 'استرتش وبكرة سولوتيب', unitPrice: 15, stockQty: 180, isActive: true, createdAt: '2026-12-01' },
  ]

  const deductions: PackagingDeduction[] = [
    {
      id: 'ded-1',
      merchantId: 'usr-merch-1',
      merchantName: 'متجر إيليت للأزياء',
      materialId: 'mat-3',
      materialName: 'فلاير / كيس شحن لاصق (10 قطع)',
      quantity: 4,
      unitPrice: 25,
      totalCost: 100,
      note: 'تسليم 40 كيس شحن لطلبات الأسبوع',
      createdBy: 'مصطفى زايد (المدير العام)',
      createdAt: '2026-12-20 11:30',
    },
    {
      id: 'ded-2',
      merchantId: 'usr-merch-2',
      merchantName: 'تكنو ستور الإسكندرية',
      materialId: 'mat-2',
      materialName: 'بابلز تغليف (للمنتجات الحساسة)',
      quantity: 3,
      unitPrice: 18,
      totalCost: 54,
      note: 'تغليف شحنات اللابتوب',
      createdBy: 'أحمد سامي (موظف تشغيل)',
      createdAt: '2026-12-21 15:10',
    },
  ]

  const shipments: ServerShipment[] = INITIAL_SHIPMENTS.map((s, idx) => ({
    ...s,
    merchantId: idx === 1 ? 'usr-merch-2' : 'usr-merch-1',
    statusNote: s.history[s.history.length - 1]?.note || '',
    externalWaybill: s.isExternalAgent ? `SPD-${880100 + idx}` : undefined,
    isPacked: s.status !== 'created',
    packedAt: s.status !== 'created' ? s.createdAt : undefined,
    packedBy: s.status !== 'created' ? 'محطة التكويد' : undefined,
    scanCount: s.status !== 'created' ? 1 : 0,
  }))

  const scans: ScanLog[] = [
    {
      id: 'scn-1',
      shipmentId: 'shp-4',
      trackingNumber: 'RE-774105',
      recipientName: 'نورهان علاء الدين',
      senderName: 'أورجانيك كير لمستحضرات التجميل',
      scannedBy: 'أحمد سامي (موظف تشغيل)',
      isDuplicate: false,
      scanDate: '2026-12-26',
      timestamp: '2026-12-26 11:20',
    },
  ]

  return { users, materials, deductions, shipments, scans }
}

export function getMemoryDb(): MemoryDb {
  if (!globalStore.__reachExpressDb) {
    globalStore.__reachExpressDb = createSeedDb()
  }
  return globalStore.__reachExpressDb
}
