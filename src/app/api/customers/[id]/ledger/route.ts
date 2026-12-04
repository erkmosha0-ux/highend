import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { recomputeCustomerAccount, postSalesToLedger } from '@/lib/accounting'

// GET /api/customers/[id]/ledger — كشف حساب العميل الكامل
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        account: true,
        vehicles: { select: { id: true, make: true, model: true, year: true, licensePlate: true } },
        jobOrders: {
          select: {
            id: true, jobNo: true, status: true, total: true, paidAmount: true,
            paymentStatus: true, createdAt: true, vehicle: { select: { make: true, model: true, licensePlate: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 })

    const entries = await db.customerLedgerEntry.findMany({
      where: { customerId: id },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({
      customer,
      entries,
      account: customer.account,
      summary: {
        totalSales: customer.account?.totalSales ?? 0,
        totalPaid: customer.account?.totalPaid ?? 0,
        totalRefund: customer.account?.totalRefund ?? 0,
        balance: customer.account?.balance ?? 0,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/customers/[id]/ledger — إضافة حركة يدوية (OPENING / ADJUSTMENT / REFUND)
// أو إعادة ترحيل كل مبيعات العميل
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { action } = body

    if (action === 'REBUILD') {
      // أعد بناء كل كشف الحساب من الأوامر + المدفوعات
      // 1) امسح كل الحركات
      await db.customerLedgerEntry.deleteMany({ where: { customerId: id } })
      // 2) رحّل كل أمر عمل كـ SALES
      const jobs = await db.jobOrder.findMany({
        where: { customerId: id },
        orderBy: { createdAt: 'asc' },
        select: { id: true, jobNo: true, total: true, createdAt: true },
      })
      for (const j of jobs) {
        await postSalesToLedger(j.id)
      }
      // 3) أعد بناء المدفوعات من الـ JobPayment
      const payments = await db.jobPayment.findMany({
        where: { jobOrder: { customerId: id } },
        orderBy: { paidAt: 'asc' },
        include: { jobOrder: { select: { customerId: true } } },
      })
      // امسح حركات PAYMENT القديمة (اللي postSalesToLedger ما بتعملهاش)
      await db.customerLedgerEntry.deleteMany({
        where: { customerId: id, type: 'PAYMENT' },
      })
      const { postLedgerEntry } = await import('@/lib/accounting')
      for (const p of payments) {
        await postLedgerEntry({
          customerId: id,
          type: 'PAYMENT',
          credit: p.amount,
          reference: p.jobOrderId,
          description: `دفعة — أمر عمل`,
          paymentMethod: p.method,
          paymentId: p.id,
        })
      }
      await recomputeCustomerAccount(id)
      const account = await db.customerAccount.findUnique({ where: { customerId: id } })
      return NextResponse.json({ ok: true, account, rebuilt: { jobs: jobs.length, payments: payments.length } })
    }

    // حركة يدوية
    const { type, debit, credit, reference, description } = body
    if (!type) return NextResponse.json({ error: 'type مطلوب' }, { status: 400 })
    const { postLedgerEntry } = await import('@/lib/accounting')
    const entry = await postLedgerEntry({
      customerId: id,
      type,
      debit: Number(debit) || 0,
      credit: Number(credit) || 0,
      reference: reference ?? null,
      description: description ?? null,
    })
    await recomputeCustomerAccount(id)
    return NextResponse.json({ ok: true, entry })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
