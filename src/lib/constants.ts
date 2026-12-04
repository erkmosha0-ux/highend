// =====================================================
// HIGHEND CAR PROTECTION — constants & helpers
// =====================================================

export const CURRENCY = 'EGP'

// ---------- Currency formatters ----------
// All numbers use English digits (123,456) even in Arabic mode.
// Only the currency label changes: "ج.م" in Arabic, "EGP" in English.
export function formatCurrencyAr(value: number): string {
  try {
    const n = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(Math.round(value || 0))
    return `${n} ج.م`
  } catch {
    return `${Math.round(value || 0)} ج.م`
  }
}

export function formatCurrencyEn(value: number): string {
  try {
    const n = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(Math.round(value || 0))
    return `EGP ${n}`
  } catch {
    return `EGP ${Math.round(value || 0)}`
  }
}

// Auto-detect language from document.documentElement.lang at runtime (client)
export function formatCurrency(value: number, lang?: 'ar' | 'en'): string {
  const l =
    lang ||
    (typeof document !== 'undefined'
      ? (document.documentElement.lang as 'ar' | 'en') || 'ar'
      : 'ar')
  return l === 'en' ? formatCurrencyEn(value) : formatCurrencyAr(value)
}

// ---------- Date formatters ----------
// Dates also use English digits + Latin month names in both languages.
export function formatDate(value: Date | string | number | null | undefined, lang?: 'ar' | 'en'): string {
  if (!value) return '—'
  const d = new Date(value)
  if (isNaN(d.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

export function formatDateTime(value: Date | string | number | null | undefined, lang?: 'ar' | 'en'): string {
  if (!value) return '—'
  const d = new Date(value)
  if (isNaN(d.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  } catch {
    return d.toLocaleString()
  }
}

// ---------- Enums ----------
export const SERVICE_CATEGORIES = ['WASH', 'PROTECTION', 'TINTING', 'POLISH', 'CHEMICAL'] as const
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number]

export const SERVICE_CATEGORY_LABELS_AR: Record<string, string> = {
  WASH: 'الغسيل والتفصيل',
  PROTECTION: 'الحماية والتغليف',
  TINTING: 'العزل والتظليل',
  POLISH: 'التلميع',
  CHEMICAL: 'التنظيف بالكيماوي',
}
export const SERVICE_CATEGORY_LABELS_EN: Record<string, string> = {
  WASH: 'Wash & Detailing',
  PROTECTION: 'Protection & Wrapping',
  TINTING: 'Heat Insulation & Tinting',
  POLISH: 'Polishing',
  CHEMICAL: 'Chemical Cleaning',
}

export const INVENTORY_CATEGORIES = ['DIRECT_MATERIAL', 'CONSUMABLE', 'RETAIL'] as const
export type InventoryCategory = (typeof INVENTORY_CATEGORIES)[number]

export const JOB_STATUS = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELIVERED', 'CANCELLED'] as const
export type JobStatus = (typeof JOB_STATUS)[number]

export const TASK_STATUS = ['PENDING', 'CONTACTED', 'CLOSED', 'SKIPPED'] as const
export type TaskStatus = (typeof TASK_STATUS)[number]

export const ROLES = ['ADMIN', 'GM', 'SALES', 'CASHIER', 'TECHNICIAN', 'STAFF'] as const
export type Role = (typeof ROLES)[number]

export const FUEL_LEVELS = ['EMPTY', 'QUARTER', 'HALF', 'THREE_QUARTER', 'FULL'] as const
export type FuelLevel = (typeof FUEL_LEVELS)[number]

export const PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER', 'WALLET'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_STATUS = ['UNPAID', 'PARTIAL', 'PAID'] as const
export type PaymentStatus = (typeof PAYMENT_STATUS)[number]

// ---------- Generators ----------
let jobCounter = 0
export function genJobNo(): string {
  const d = new Date()
  const y = d.getFullYear()
  const stamp = `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const time = `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`
  const rnd = Math.random().toString(36).slice(2, 5).toUpperCase()
  return `HE-${y}${stamp}-${time}-${rnd}`
}

let warrantyCounter = 0
export function genWarrantySerial(): string {
  const d = new Date()
  const y = d.getFullYear()
  const stamp = `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `W-${y}${stamp}-${rnd}`
}

let statementCounter = 0
export function genStatementNo(): string {
  const d = new Date()
  const y = d.getFullYear()
  const stamp = `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `ST-${y}${stamp}-${rnd}`
}

// ---------- Fuel gauge helper ----------
export const FUEL_LABELS_AR: Record<string, string> = {
  EMPTY: 'فارغ',
  QUARTER: 'ربع',
  HALF: 'نصف',
  THREE_QUARTER: 'ثلاثة أرباع',
  FULL: 'ممتلئ',
}

export const FUEL_LABELS_EN: Record<string, string> = {
  EMPTY: 'Empty',
  QUARTER: '1/4',
  HALF: '1/2',
  THREE_QUARTER: '3/4',
  FULL: 'Full',
}

export const FUEL_PERCENT: Record<string, number> = {
  EMPTY: 0,
  QUARTER: 25,
  HALF: 50,
  THREE_QUARTER: 75,
  FULL: 100,
}

// ---------- Misc ----------
export const COMPANY = {
  name: 'HIGHEND CAR PROTECTION',
  nameAr: 'هاي إند كار بروتيكشن',
  address: 'Cairo, Egypt',
  addressAr: 'القاهرة، جمهورية مصر العربية',
  phone: '+20 100 000 0000',
  email: 'info@he-protection.com',
}
