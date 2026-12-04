import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const purchases = await db.purchase.findMany({
    include: { items: { include: { item: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(purchases)
}

// POST — create purchase + recalc moving-average unit cost
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const items: any[] = body.items || []
    const totalAmount = items.reduce((s, it) => s + it.qty * it.unitCost, 0)

    const purchase = await db.purchase.create({
      data: {
        refNo: body.refNo,
        supplier: body.supplier,
        totalAmount,
        note: body.note || null,
        items: {
          create: items.map((it) => ({
            itemId: it.itemId,
            qty: Number(it.qty),
            unitCost: Number(it.unitCost),
          })),
        },
      },
      include: { items: { include: { item: true } } },
    })

    // For each item: bump stock + moving-average cost + IN movement
    for (const it of purchase.items) {
      const item = await db.inventoryItem.findUnique({ where: { id: it.itemId } })
      if (!item) continue
      const newQty = item.stockQty + it.qty
      const newCost =
        newQty > 0
          ? (item.stockQty * item.unitCost + it.qty * it.unitCost) / newQty
          : it.unitCost
      await db.inventoryItem.update({
        where: { id: it.itemId },
        data: { stockQty: newQty, unitCost: Math.round(newCost * 100) / 100 },
      })
      await db.stockMovement.create({
        data: {
          itemId: it.itemId,
          type: 'IN',
          qty: it.qty,
          refType: 'PURCHASE',
          refId: purchase.id,
          unitCost: it.unitCost,
          note: `Purchase ${purchase.refNo}`,
        },
      })
    }

    return NextResponse.json(purchase)
  } catch (e: any) {
    console.error('purchase error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
