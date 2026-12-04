import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const customerId = searchParams.get('customerId')
    const vehicles = await db.vehicle.findMany({
      where: customerId ? { customerId } : undefined,
      include: { customer: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(vehicles)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const v = await db.vehicle.create({
      data: {
        customerId: body.customerId,
        make: body.make || '',
        model: body.model || '',
        year: body.year ? Number(body.year) : null,
        color: body.color || null,
        licensePlate: body.licensePlate || null,
        vin: body.vin || null,
        mileage: body.mileage ? Number(body.mileage) : null,
        imageUrls: Array.isArray(body.imageUrls) ? body.imageUrls.join(',') : body.imageUrls || null,
        notes: body.notes || null,
      },
    })
    return NextResponse.json(v)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
