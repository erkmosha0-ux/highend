import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const services = await db.service.findMany({
    include: { boms: { include: { inventoryItem: true } } },
    orderBy: { code: 'asc' },
  })
  return NextResponse.json(services)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const s = await db.service.create({
      data: {
        code: body.code,
        name: body.name,
        category: body.category || 'OTHER',
        defaultPrice: Number(body.defaultPrice || 0),
        estDurationMin: Number(body.estDurationMin || 60),
        warrantyMonths: Number(body.warrantyMonths || 0),
        boms: body.boms?.length
          ? {
              create: body.boms.map((b: any) => ({
                inventoryItemId: b.inventoryItemId,
                quantity: Number(b.quantity),
                unit: b.unit || null,
              })),
            }
          : undefined,
      },
      include: { boms: true },
    })
    return NextResponse.json(s)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...data } = body
    const s = await db.service.update({
      where: { id },
      data: {
        code: data.code,
        name: data.name,
        category: data.category,
        defaultPrice: Number(data.defaultPrice),
        estDurationMin: Number(data.estDurationMin),
        warrantyMonths: Number(data.warrantyMonths),
        active: data.active,
      },
    })
    return NextResponse.json(s)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
