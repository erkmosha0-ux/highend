import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { recomputeJobCost } from '@/lib/accounting'

// GET /api/jobs/[id]/cost — تفصيل التكلفة والربح لأمر عمل
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const job = await db.jobOrder.findUnique({
      where: { id },
      include: {
        lines: { include: { service: true } },
        jobCost: { include: { expenses: true } },
        payments: true,
        customer: { include: { account: true } },
        vehicle: true,
      },
    })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    // أعد حساب التكلفة عشان يفضل متزامن
    const jobCost = await recomputeJobCost(id)
    const totalPaid = job.payments.reduce((s, p) => s + p.amount, 0)

    return NextResponse.json({
      job: {
        id: job.id,
        jobNo: job.jobNo,
        status: job.status,
        customer: job.customer,
        vehicle: job.vehicle,
      },
      pricing: {
        subtotal: job.subtotal,
        discount: job.discount,
        tax: job.tax,
        totalRevenue: job.total, // العربة دخلت بكام (إجمالي البيع)
        totalPaid,
        remaining: job.total - totalPaid, // بقى عليها كام
      },
      cost: jobCost, // التكلفة الكلية بالتفصيل
      payments: job.payments,
      profit: {
        netProfit: jobCost.netProfit,
        profitMargin: jobCost.profitMargin,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// PATCH /api/jobs/[id]/cost — تحديث بنود التكلفة (مواد، عمولة وكالة)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { materialsCost, dealershipCommission, notes } = body

    const job = await db.jobOrder.findUnique({
      where: { id },
      select: { id: true, jobCost: true },
    })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    if (job.jobCost) {
      await db.jobCost.update({
        where: { jobOrderId: id },
        data: {
          ...(typeof materialsCost === 'number' ? { materialsCost } : {}),
          ...(typeof dealershipCommission === 'number' ? { dealershipCommission } : {}),
          ...(notes !== undefined ? { notes } : {}),
        },
      })
    } else {
      await db.jobCost.create({
        data: {
          jobOrderId: id,
          materialsCost: typeof materialsCost === 'number' ? materialsCost : 0,
          dealershipCommission: typeof dealershipCommission === 'number' ? dealershipCommission : 0,
          notes: notes ?? null,
        },
      })
    }
    const jobCost = await recomputeJobCost(id)
    return NextResponse.json({ ok: true, jobCost })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/jobs/[id]/cost — إضافة بند مصروف إضافي
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { description, amount, category } = body
    if (!description || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'description و amount مطلوبان (amount > 0)' },
        { status: 400 }
      )
    }
    // تأكد إن الـ JobCost موجود
    await recomputeJobCost(id)
    const jobCost = await db.jobCost.findUnique({ where: { jobOrderId: id } })
    if (!jobCost) return NextResponse.json({ error: 'JobCost not found' }, { status: 500 })

    const expense = await db.jobExpense.create({
      data: {
        jobCostId: jobCost.id,
        description,
        amount,
        category: category ?? 'OTHER',
      },
    })
    const updated = await recomputeJobCost(id)
    return NextResponse.json({ ok: true, expense, jobCost: updated })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
