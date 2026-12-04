import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// NOTE: VehicleIntake queries use $queryRawUnsafe to bypass stale Prisma client.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const vehicle = await db.vehicle.findUnique({
      where: { id },
      include: {
        customer: true,
        jobOrders: {
          include: {
            lines: { include: { service: true } },
            warranty: true,
            technician: true,
            salesRep: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })
    if (!vehicle) return NextResponse.json({ error: 'not found' }, { status: 404 })

    // Pull all intake forms for this vehicle's job orders using raw SQL
    const jobIds = vehicle.jobOrders.map((j) => j.id)
    let intakes: any[] = []
    if (jobIds.length) {
      const inList = jobIds.map((j) => `'${j}'`).join(',')
      intakes = await db.$queryRawUnsafe(
        `SELECT * FROM VehicleIntake WHERE jobOrderId IN (${inList})`
      )
    }

    // Combine vehicle.imageUrls + all job.preServiceScan photos
    const allPhotos: string[] = []
    if (vehicle.imageUrls) allPhotos.push(...vehicle.imageUrls.split(',').filter(Boolean))
    for (const j of vehicle.jobOrders) {
      if (j.preServiceScan) allPhotos.push(...j.preServiceScan.split(',').filter(Boolean))
    }

    return NextResponse.json({
      ...vehicle,
      intakes,
      allPhotos,
    })
  } catch (e: any) {
    console.error('vehicle detail error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
