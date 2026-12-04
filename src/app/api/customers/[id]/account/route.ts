import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { recomputeCustomerAccount } from '@/lib/accounting'

// GET /api/customers/[id]/account — ملخص حساب العميل (للعرض السريع)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await recomputeCustomerAccount(id)
    const account = await db.customerAccount.findUnique({
      where: { customerId: id },
    })
    return NextResponse.json({ account })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// PATCH /api/customers/[id]/account — تحديث حد الائتمان
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { creditLimit } = body
    await recomputeCustomerAccount(id)
    const account = await db.customerAccount.upsert({
      where: { customerId: id },
      update: { creditLimit: Number(creditLimit) || 0 },
      create: { customerId: id, creditLimit: Number(creditLimit) || 0 },
    })
    return NextResponse.json({ ok: true, account })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
