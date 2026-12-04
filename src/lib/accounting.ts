// ============================================================
// HIGHEND CAR PROTECTION — Accounting helpers
// ============================================================
// Core financial logic:
//   1. recomputeJobCost(jobOrderId)  — التكلفة الكلية لأمر العمل
//   2. recordPayment(...)             — تسجيل دفعة بطريقة دفع + تحديث الحساب
//   3. postSalesToLedger(...)        — ترحيل قيمة أمر العمل لحساب العميل
//   4. recomputeCustomerAccount(...) — إعادة حساب رصيد العميل وملخصه
// ============================================================

import { db } from '@/lib/db'

// طرق الدفع المدعومة
export const PAYMENT_METHODS = ['CASH', 'WALLET', 'INSTAPAY', 'CARD'] as const
export type PaymentMethod = typeof PAYMENT_METHODS[number]

// أنواع الفيزا (للـ CARD فقط)
export const CARD_TYPES = ['BEEMOB', 'FAWRY', 'AWWAL'] as const
export type CardType = typeof CARD_TYPES[number]

export const PAYMENT_METHOD_LABELS_AR: Record<string, string> = {
  CASH: 'نقدي',
  WALLET: 'محفظة',
  INSTAPAY: 'إنستا باي',
  CARD: 'فيزا',
}

export const PAYMENT_METHOD_LABELS_EN: Record<string, string> = {
  CASH: 'Cash',
  WALLET: 'Wallet',
  INSTAPAY: 'InstaPay',
  CARD: 'Card',
}

export const CARD_TYPE_LABELS_AR: Record<string, string> = {
  BEEMOB: 'بي موب',
  FAWRY: 'فوري',
  AWWAL: 'أو',
}

export const CARD_TYPE_LABELS_EN: Record<string, string> = {
  BEEMOB: 'Bee Mob',
  FAWRY: 'Fawry',
  AWWAL: 'Awwal',
}

// ============================================================
// 1. إعادة حساب تكلفة أمر العمل
// ============================================================
// التكلفة = تكلفة المواد المستهلكة + عمولة الفني + عمولة المبيعات
//          + عمولة الوكالة + مصاريف إضافية
// صافي الربح = إجمالي البيع - التكلفة
// هامش الربح % = (صافي الربح / إجمالي البيع) × 100
// ============================================================
export async function recomputeJobCost(jobOrderId: string) {
  const job = await db.jobOrder.findUnique({
    where: { id: jobOrderId },
    include: {
      lines: true,
      jobCost: { include: { expenses: true } },
    },
  })
  if (!job) throw new Error('Job not found')

  // تكلفة المواد — من الـ JobOrderLine (لكل خدمة تكلفة تقديرية) أو من JobCost السابق
  let materialsCost = job.jobCost?.materialsCost ?? 0
  // عمولات من الـ lines
  const technicianCommission = job.lines.reduce((s, l) => s + (l.technicianCommission || 0), 0)
  const salesCommission = job.lines.reduce((s, l) => s + (l.salesCommission || 0), 0)
  // عمولة الوكالة (محفوظة على مستوى الـ JobCost)
  const dealershipCommission = job.jobCost?.dealershipCommission ?? 0
  // المصاريف الإضافية
  const extraExpenses = job.jobCost?.expenses.reduce((s, e) => s + e.amount, 0) ?? 0

  const totalCost =
    materialsCost +
    technicianCommission +
    salesCommission +
    dealershipCommission +
    extraExpenses

  const totalRevenue = job.total
  const netProfit = totalRevenue - totalCost
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0

  const data = {
    materialsCost,
    technicianCommission,
    salesCommission,
    dealershipCommission,
    extraExpenses,
    totalCost,
    totalRevenue,
    netProfit,
    profitMargin,
    notes: job.jobCost?.notes ?? null,
  }

  if (job.jobCost) {
    return db.jobCost.update({
      where: { jobOrderId },
      data,
      include: { expenses: true },
    })
  }
  return db.jobCost.create({
    data: { jobOrderId, ...data },
    include: { expenses: true },
  })
}

// ============================================================
// 2. تسجيل دفعة على أمر عمل
// ============================================================
// - تنشئ JobPayment
// - تحدّث paidAmount و paymentStatus على الـ JobOrder
// - تنشئ CustomerLedgerEntry (credit = المبلغ المدفوع)
// - تحدّث CustomerAccount (totalPaid, balance)
// ============================================================
export async function recordPayment(params: {
  jobOrderId: string
  method: PaymentMethod
  amount: number
  cardType?: CardType | null
  reference?: string | null
  paidAt?: Date
  receivedById?: string | null
  notes?: string | null
}) {
  const { jobOrderId, method, amount } = params
  if (amount <= 0) throw new Error('Amount must be positive')
  if (method === 'CARD' && !params.cardType) {
    throw new Error('Card type required for CARD payments')
  }

  const job = await db.jobOrder.findUnique({
    where: { id: jobOrderId },
    select: { id: true, customerId: true, total: true, paidAmount: true },
  })
  if (!job) throw new Error('Job not found')

  const paidAt = params.paidAt ?? new Date()

  // 1) سجّل الدفعة
  const payment = await db.jobPayment.create({
    data: {
      jobOrderId,
      method,
      cardType: method === 'CARD' ? params.cardType : null,
      amount,
      reference: params.reference ?? null,
      paidAt,
      receivedById: params.receivedById ?? null,
      notes: params.notes ?? null,
    },
  })

  // 2) حدّث المدفوع على أمر العمل
  const newPaidAmount = job.paidAmount + amount
  const remaining = job.total - newPaidAmount
  const paymentStatus = remaining <= 0.01 ? 'PAID' : newPaidAmount > 0 ? 'PARTIAL' : 'UNPAID'

  await db.jobOrder.update({
    where: { id: jobOrderId },
    data: {
      paidAmount: newPaidAmount,
      paymentStatus,
      paymentMethod: method, // آخر طريقة دفع (للتوافق مع الحقول القديمة)
    },
  })

  // 3) حركة حساب العميل — دفعة (credit = نقص المديونية)
  await postLedgerEntry({
    customerId: job.customerId,
    type: 'PAYMENT',
    credit: amount,
    reference: jobOrderId,
    description: `دفعة ${paymentMethodLabel(method, params.cardType ?? null)} — أمر عمل`,
    paymentMethod: method,
    paymentId: payment.id,
  })

  // 4) أعد حساب ملخص حساب العميل
  await recomputeCustomerAccount(job.customerId)

  // 5) سجّل الدفعة كـ "داخل" (IN) في الخزنة المناسبة
  await postTreasuryIn({
    method,
    cardType: params.cardType ?? null,
    amount,
    reference: payment.id,
    description: `دفعة ${paymentMethodLabel(method, params.cardType ?? null)}`,
    entryDate: paidAt,
  })

  return { payment, paymentStatus, paidAmount: newPaidAmount, remaining }
}

// ============================================================
// 3. ترحيل قيمة أمر العمل (مبيعات) لحساب العميل
// ============================================================
// تنشئ CustomerLedgerEntry (debit = قيمة أمر العمل).
// بتُستدعى لما أمر العمل يتعمل أو يتعدّل إجماليه.
// ============================================================
export async function postSalesToLedger(jobOrderId: string) {
  const job = await db.jobOrder.findUnique({
    where: { id: jobOrderId },
    select: { id: true, customerId: true, jobNo: true, total: true },
  })
  if (!job) throw new Error('Job not found')

  // لو فيه حركة سابقة لنفس أمر العمل (مرجع)، امسحها الأول عشان نتجنب التكرار
  await db.customerLedgerEntry.deleteMany({
    where: {
      customerId: job.customerId,
      type: 'SALES',
      reference: jobOrderId,
    },
  })

  if (job.total > 0) {
    await postLedgerEntry({
      customerId: job.customerId,
      type: 'SALES',
      debit: job.total,
      reference: jobOrderId,
      description: `مبيعات — أمر عمل ${job.jobNo}`,
    })
    await recomputeCustomerAccount(job.customerId)
  }
}

// ============================================================
// 4. حركة عامة في دفتر العميل (مع تحديث الرصيد الجاري)
// ============================================================
export async function postLedgerEntry(params: {
  customerId: string
  type: string // SALES | PAYMENT | REFUND | ADJUSTMENT | OPENING
  debit?: number
  credit?: number
  reference?: string | null
  description?: string | null
  paymentMethod?: string | null
  paymentId?: string | null
}) {
  const last = await db.customerLedgerEntry.findFirst({
    where: { customerId: params.customerId },
    orderBy: { createdAt: 'desc' },
    select: { balance: true },
  })
  const prevBalance = last?.balance ?? 0
  // الرصيد: debit يزوّد المديونية (العميل يدفع كمان)، credit ينقصها
  const newBalance = prevBalance + (params.debit ?? 0) - (params.credit ?? 0)

  return db.customerLedgerEntry.create({
    data: {
      customerId: params.customerId,
      type: params.type,
      debit: params.debit ?? 0,
      credit: params.credit ?? 0,
      balance: newBalance,
      reference: params.reference ?? null,
      description: params.description ?? null,
      paymentMethod: params.paymentMethod ?? null,
      paymentId: params.paymentId ?? null,
    },
  })
}

// ============================================================
// 5. إعادة حساب ملخص حساب العميل
// ============================================================
// balance = آخر رصيد من الـ ledger
// totalSales = مجموع debit للحركات SALES
// totalPaid   = مجموع credit للحركات PAYMENT
// totalRefund = مجموع credit للحركات REFUND
// ============================================================
export async function recomputeCustomerAccount(customerId: string) {
  const entries = await db.customerLedgerEntry.findMany({
    where: { customerId },
    orderBy: { createdAt: 'asc' },
    select: { type: true, debit: true, credit: true, balance: true },
  })

  const totalSales = entries
    .filter(e => e.type === 'SALES')
    .reduce((s, e) => s + e.debit, 0)
  const totalPaid = entries
    .filter(e => e.type === 'PAYMENT')
    .reduce((s, e) => s + e.credit, 0)
  const totalRefund = entries
    .filter(e => e.type === 'REFUND')
    .reduce((s, e) => s + e.credit, 0)
  // الرصيد الحالي = آخر حركة
  const balance = entries.length ? entries[entries.length - 1].balance : 0

  const existing = await db.customerAccount.findUnique({
    where: { customerId },
  })
  const data = { balance, totalSales, totalPaid, totalRefund }
  if (existing) {
    return db.customerAccount.update({ where: { customerId }, data })
  }
  return db.customerAccount.create({ data: { customerId, ...data } })
}

// ============================================================
// Helpers
// ============================================================
export function paymentMethodLabel(
  method: string,
  cardType: string | null,
  lang: 'ar' | 'en' = 'ar'
): string {
  const methodLabel =
    lang === 'en'
      ? PAYMENT_METHOD_LABELS_EN[method] ?? method
      : PAYMENT_METHOD_LABELS_AR[method] ?? method
  if (method === 'CARD' && cardType) {
    const ct =
      lang === 'en'
        ? CARD_TYPE_LABELS_EN[cardType] ?? cardType
        : CARD_TYPE_LABELS_AR[cardType] ?? cardType
    return `${methodLabel} (${ct})`
  }
  return methodLabel
}

// تلخيص المدفوعات حسب الطريقة لأمر عمل واحد
export async function getJobPaymentsSummary(jobOrderId: string) {
  const payments = await db.jobPayment.findMany({
    where: { jobOrderId },
    orderBy: { paidAt: 'asc' },
  })
  const byMethod: Record<string, { count: number; total: number; byCard?: Record<string, number> }> = {}
  for (const p of payments) {
    const key = p.method
    if (!byMethod[key]) byMethod[key] = { count: 0, total: 0, byCard: {} }
    byMethod[key].count++
    byMethod[key].total += p.amount
    if (p.method === 'CARD' && p.cardType) {
      byMethod[key].byCard![p.cardType] = (byMethod[key].byCard![p.cardType] ?? 0) + p.amount
    }
  }
  return {
    payments,
    byMethod,
    totalPaid: payments.reduce((s, p) => s + p.amount, 0),
    count: payments.length,
  }
}

// ============================================================
// ===== TREASURY (الخزائن) =====
// ============================================================
// لكل طريقة دفع خزنة فيها: افتتاحي + داخل − خارج
// الدفعات (IN) بتتسجل تلقائياً من recordPayment.
// المصاريف/السحب (OUT) بتتسجل يدوياً عبر recordTreasuryOut.
// ============================================================

// الخزن الافتراضية اللي بتتعمل عند الـ seed
export const DEFAULT_TREASURIES = [
  { method: 'CASH', label: 'نقدي', cardType: null, phone: null, sortOrder: 1 },
  { method: 'WALLET', label: 'محفظة 1', cardType: null, phone: '01093544510', sortOrder: 2 },
  { method: 'WALLET', label: 'محفظة 2', cardType: null, phone: '01024661083', sortOrder: 3 },
  { method: 'INSTAPAY', label: 'إنستا باي', cardType: null, phone: null, sortOrder: 4 },
  { method: 'BANK_TRANSFER', label: 'تحويل بنكي', cardType: null, phone: null, sortOrder: 5 },
  { method: 'CARD', label: 'فيزا بي موب', cardType: 'BEEMOB', phone: null, sortOrder: 6 },
  { method: 'CARD', label: 'فيزا فوري', cardType: 'FAWRY', phone: null, sortOrder: 7 },
  { method: 'CARD', label: 'فيزا أو', cardType: 'AWWAL', phone: null, sortOrder: 8 },
] as const

// ضمان وجود الخزن الافتراضية (seed)
export async function ensureDefaultTreasuries() {
  const count = await db.treasury.count()
  if (count > 0) return
  const since = new Date('2026-11-11T00:00:00Z')
  for (const t of DEFAULT_TREASURIES) {
    await db.treasury.create({
      data: {
        method: t.method,
        label: t.label,
        cardType: t.cardType,
        phone: t.phone,
        sortOrder: t.sortOrder,
        sinceDate: since,
      },
    })
  }
}

// إيجاد الخزنة المناسبة لطريقة دفع (مع تطابق cardType للفيزا)
export async function findTreasuryForPayment(method: string, cardType: string | null) {
  await ensureDefaultTreasuries()
  return db.treasury.findFirst({
    where: {
      method,
      ...(method === 'CARD' && cardType ? { cardType } : {}),
      active: true,
    },
    orderBy: { sortOrder: 'asc' },
  })
}

// تسجيل دفعة كـ "داخل" (IN) في الخزنة المناسبة
export async function postTreasuryIn(params: {
  method: string
  cardType?: string | null
  amount: number
  reference?: string | null
  description?: string | null
  entryDate?: Date
}) {
  const treasury = await findTreasuryForPayment(params.method, params.cardType ?? null)
  if (!treasury) return null // مفيش خزنة مطابقة — نتجاهل بهدوء
  return db.treasuryEntry.create({
    data: {
      treasuryId: treasury.id,
      type: 'IN',
      amount: params.amount,
      reference: params.reference ?? null,
      description: params.description ?? null,
      entryDate: params.entryDate ?? new Date(),
    },
  })
}

// تسجيل "خارج" (OUT) — مصروف مدفوع / سحب / مرتجع من خزنة
export async function recordTreasuryOut(params: {
  treasuryId: string
  amount: number
  description?: string | null
  reference?: string | null
  entryDate?: Date
}) {
  if (params.amount <= 0) throw new Error('Amount must be positive')
  return db.treasuryEntry.create({
    data: {
      treasuryId: params.treasuryId,
      type: 'OUT',
      amount: params.amount,
      description: params.description ?? null,
      reference: params.reference ?? null,
      entryDate: params.entryDate ?? new Date(),
    },
  })
}

// ضبط الرصيد الافتتاحي لخزنة (OPENING)
export async function setTreasuryOpening(treasuryId: string, openingBalance: number, sinceDate?: Date) {
  const treasury = await db.treasury.findUnique({ where: { id: treasuryId } })
  if (!treasury) throw new Error('Treasury not found')
  // امسح OPENING entry القديم
  await db.treasuryEntry.deleteMany({ where: { treasuryId, type: 'OPENING' } })
  if (openingBalance > 0) {
    await db.treasuryEntry.create({
      data: {
        treasuryId,
        type: 'OPENING',
        amount: openingBalance,
        description: 'رصيد افتتاحي',
        entryDate: sinceDate ?? treasury.sinceDate,
      },
    })
  }
  await db.treasury.update({
    where: { id: treasuryId },
    data: {
      openingBalance,
      sinceDate: sinceDate ?? treasury.sinceDate,
    },
  })
  return getTreasurySummary(treasuryId)
}

// حساب ملخص خزنة واحدة: افتتاحي / داخل / خارج / الرصيد
export async function getTreasurySummary(treasuryId: string) {
  const treasury = await db.treasury.findUnique({
    where: { id: treasuryId },
    include: { entries: { orderBy: { entryDate: 'asc' } } },
  })
  if (!treasury) return null
  const opening = treasury.entries
    .filter(e => e.type === 'OPENING')
    .reduce((s, e) => s + e.amount, 0)
  const inward = treasury.entries
    .filter(e => e.type === 'IN')
    .reduce((s, e) => s + e.amount, 0)
  const outward = treasury.entries
    .filter(e => e.type === 'OUT')
    .reduce((s, e) => s + e.amount, 0)
  const balance = opening + inward - outward
  return {
    ...treasury,
    opening,
    inward,
    outward,
    balance,
  }
}

// ملخص كل الخزن + الإجمالي
export async function getAllTreasuriesSummary() {
  await ensureDefaultTreasuries()
  const treasuries = await db.treasury.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    include: { entries: { orderBy: { entryDate: 'desc' } } },
  })
  const summaries = treasuries.map(t => {
    const opening = t.entries.filter(e => e.type === 'OPENING').reduce((s, e) => s + e.amount, 0)
    const inward = t.entries.filter(e => e.type === 'IN').reduce((s, e) => s + e.amount, 0)
    const outward = t.entries.filter(e => e.type === 'OUT').reduce((s, e) => s + e.amount, 0)
    return {
      ...t,
      opening,
      inward,
      outward,
      balance: opening + inward - outward,
    }
  })
  const totalBalance = summaries.reduce((s, t) => s + t.balance, 0)
  const totalOpening = summaries.reduce((s, t) => s + t.opening, 0)
  const totalIn = summaries.reduce((s, t) => s + t.inward, 0)
  const totalOut = summaries.reduce((s, t) => s + t.outward, 0)
  return {
    treasuries: summaries,
    totalBalance,
    totalOpening,
    totalIn,
    totalOut,
  }
}

// آخر الحركات عبر كل الخزن (للسجل أسفل شريط الإجمالي)
export async function getRecentTreasuryEntries(limit = 20) {
  const entries = await db.treasuryEntry.findMany({
    orderBy: { entryDate: 'desc' },
    take: limit,
    include: {
      treasury: { select: { id: true, label: true, method: true, cardType: true, phone: true } },
    },
  })
  return entries.map(e => ({
    id: e.id,
    treasuryId: e.treasuryId,
    type: e.type,
    amount: e.amount,
    description: e.description,
    reference: e.reference,
    entryDate: e.entryDate,
    treasury: e.treasury,
  }))
}

// عند حذف دفعة — امسح حركة الـ IN المقابلة من الخزنة
export async function removeTreasuryInForPayment(paymentId: string) {
  await db.treasuryEntry.deleteMany({
    where: { reference: paymentId, type: 'IN' },
  })
}

// إعادة بناء حركات IN لكل المدفوعات (للـ seed / المزامنة)
export async function rebuildTreasuryFromPayments() {
  // امسح كل حركات IN (نترك OPENING و OUT كما هي)
  await db.treasuryEntry.deleteMany({ where: { type: 'IN' } })
  await ensureDefaultTreasuries()
  const payments = await db.jobPayment.findMany({ orderBy: { paidAt: 'asc' } })
  for (const p of payments) {
    await postTreasuryIn({
      method: p.method,
      cardType: p.cardType,
      amount: p.amount,
      reference: p.id,
      description: `دفعة — أمر عمل`,
      entryDate: p.paidAt,
    })
  }
  return { processed: payments.length }
}
