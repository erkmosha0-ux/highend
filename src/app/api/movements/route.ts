import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const movements = await db.stockMovement.findMany({
    include: { inventoryItem: true },
    orderBy: { createdAt: 'desc' },
    take: 500,
  })
  return NextResponse.json(movements)
}
