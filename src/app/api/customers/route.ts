import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const customers = await db.customer.findMany({
      include: { vehicles: true, _count: { select: { jobOrders: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(customers)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const c = await db.customer.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email || null,
        nationality: body.nationality || null,
        address: body.address || null,
        tags: Array.isArray(body.tags) ? body.tags.join(',') : body.tags || null,
        source: body.source || 'WALK_IN',
      },
    })
    return NextResponse.json(c)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...data } = body
    const c = await db.customer.update({
      where: { id },
      data: {
        ...data,
        tags: Array.isArray(data.tags) ? data.tags.join(',') : data.tags,
      },
    })
    return NextResponse.json(c)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
