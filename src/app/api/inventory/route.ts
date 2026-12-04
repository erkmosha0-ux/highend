import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const items = await db.inventoryItem.findMany({
    include: { _count: { select: { movements: true } } },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const item = await db.inventoryItem.create({
      data: {
        sku: body.sku,
        name: body.name,
        category: body.category || 'CONSUMABLE',
        unit: body.unit || 'unit',
        stockQty: Number(body.stockQty || 0),
        reorderLevel: Number(body.reorderLevel || 0),
        unitCost: Number(body.unitCost || 0),
        salePrice: Number(body.salePrice || 0),
        supplier: body.supplier || null,
        location: body.location || null,
      },
    })
    return NextResponse.json(item)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, adjustQty, adjustNote, ...rest } = body
    if (adjustQty !== undefined) {
      const item = await db.inventoryItem.update({
        where: { id },
        data: { stockQty: { increment: Number(adjustQty) } },
      })
      await db.stockMovement.create({
        data: {
          itemId: id,
          type: 'ADJUST',
          qty: Number(adjustQty),
          refType: 'ADJUSTMENT',
          unitCost: item.unitCost,
          note: adjustNote || 'Manual adjustment',
        },
      })
      return NextResponse.json(item)
    }
    const item = await db.inventoryItem.update({ where: { id }, data: rest })
    return NextResponse.json(item)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
