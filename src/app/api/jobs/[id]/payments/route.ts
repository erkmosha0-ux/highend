import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import {
  recordPayment,
  getJobPaymentsSummary,
  PAYMENT_METHODS,
  CARD_TYPES,
  type PaymentMethod,
  type CardType,
} from '@/lib/accounting'

// GET /api/jobs/[id]/payments — كل المدفوعات + تلخيصها بالطريقة
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const job = await db.jobOrder.findUnique({
      where: { id },
      select: { id: true, total: true, paidAmount: true, paymentStatus: true },
    })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    const summary = await getJobPaymentsSummary(id)
    return NextResponse.json({
      job,
      ...summary,
      remaining: job.total - summary.totalPaid,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/jobs/[id]/payments — تسجيل دفعة جديدة
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const { method, cardType, amount, reference, paidAt, receivedById, notes } = body

    if (!method || typeof amount !== 'number') {
      return NextResponse.json(
        { error: 'method و amount مطلوبان' },
        { status: 400 }
      )
    }
    if (!PAYMENT_METHODS.includes(method as PaymentMethod)) {
      return NextResponse.json(
        { error: `method لازم يكون واحد من: ${PAYMENT_METHODS.join(', ')}` },
        { status: 400 }
      )
    }
    if (method === 'CARD' && !CARD_TYPES.includes(cardType as CardType)) {
      return NextResponse.json(
        { error: `للـ CARD، cardType لازم يكون واحد من: ${CARD_TYPES.join(', ')} (بي موب / فوري / أو)` },
        { status: 400 }
      )
    }

    const result = await recordPayment({
      jobOrderId: id,
      method: method as PaymentMethod,
      amount: Number(amount),
      cardType: method === 'CARD' ? (cardType as CardType) : null,
      reference: reference ?? null,
      paidAt: paidAt ? new Date(paidAt) : undefined,
      receivedById: receivedById ?? null,
      notes: notes ?? null,
    })

    return NextResponse.json({ ok: true, ...result })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE /api/jobs/[id]/payments?paymentId=xxx — حذف دفعة (وعكس أثرها)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { searchParams } = new URL(req.url)
    const paymentId = searchParams.get('paymentId')
    if (!paymentId) return NextResponse.json({ error: 'paymentId مطلوب' }, { status: 400 })

    const payment = await db.jobPayment.findUnique({ where: { id: paymentId } })
    if (!payment || payment.jobOrderId !== id) {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 })
    }

    const job = await db.jobOrder.findUnique({
      where: { id },
      select: { id: true, customerId: true, paidAmount: true, total: true },
    })
    if (!job) return NextResponse.json({ error: 'أمر العمل غير موجود' }, { status: 404 })

    // امسح الدفعة
    await db.jobPayment.delete({ where: { id: paymentId } })

    // امسح حركة الدفعة من الـ ledger
    await db.customerLedgerEntry.deleteMany({
      where: { paymentId, customerId: job.customerId },
    })

    // امسح حركة الـ IN المقابلة من الخزنة
    const { removeTreasuryInForPayment } = await import('@/lib/accounting')
    await removeTreasuryInForPayment(paymentId)

    // حدّث المدفوع على أمر العمل
    const newPaidAmount = job.paidAmount - payment.amount
    const remaining = job.total - newPaidAmount
    const paymentStatus = remaining <= 0.01 ? 'PAID' : newPaidAmount > 0 ? 'PARTIAL' : 'UNPAID'
    await db.jobOrder.update({
      where: { id },
      data: { paidAmount: Math.max(0, newPaidAmount), paymentStatus },
    })

    // أعد حساب ملخص العميل + الرصيد الجاري
    await recomputeCustomerBalance(job.customerId)

    return NextResponse.json({ ok: true, paidAmount: Math.max(0, newPaidAmount), paymentStatus })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// إعادة حساب الرصيد الجاري من الصفر (بعد حذف دفعة)
async function recomputeCustomerBalance(customerId: string) {
  const { recomputeCustomerAccount } = await import('@/lib/accounting')
  // أعد بناء الرصيد الجاري بشكل تسلسلي
  const entries = await db.customerLedgerEntry.findMany({
    where: { customerId },
    orderBy: { createdAt: 'asc' },
  })
  let running = 0
  for (const e of entries) {
    running = running + e.debit - e.credit
    await db.customerLedgerEntry.update({ where: { id: e.id }, data: { balance: running } })
  }
  await recomputeCustomerAccount(customerId)
}
