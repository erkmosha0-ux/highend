import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const warranties = await db.warranty.findMany({
    include: { jobOrder: { include: { customer: true, vehicle: true } } },
    orderBy: { issuedAt: 'desc' },
  })
  return NextResponse.json(warranties)
}
