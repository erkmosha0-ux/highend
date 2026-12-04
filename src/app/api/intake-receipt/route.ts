import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { genStatementNo } from '@/lib/constants'

// GET — list all intake forms (raw SQL)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const jobId = searchParams.get('jobId')
    let rows: any[]
    if (jobId) {
      rows = await db.$queryRawUnsafe(
        `SELECT * FROM VehicleIntake WHERE jobOrderId = ? ORDER BY intakeDate DESC`,
        jobId
      )
    } else {
      rows = await db.$queryRawUnsafe(
        `SELECT * FROM VehicleIntake ORDER BY intakeDate DESC LIMIT 200`
      )
    }
    return NextResponse.json(rows)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — create intake form (raw SQL to bypass stale Prisma client)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const statementNo = body.statementNo || genStatementNo()
    const id = `intake_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    await db.$executeRawUnsafe(
      `INSERT INTO VehicleIntake (
        id, jobOrderId, statementNo, intakeDate,
        customerName, customerPhone, customerIdNo, customerEmail,
        vehicleType, vehicleYear, vehicleColor, licensePlate, vin, odometerKm,
        fuelLevel, hasSpareTire, hasJack, hasDocuments, hasExtraKey,
        hasWarningTriangle, hasFireExtinguisher, hasPersonalBelongings,
        accessoriesOtherText, damagesNotes, disclaimerAccepted,
        repSignature, repName, customerSignature, customerNameSigned, signedAt
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id,
      body.jobOrderId,
      statementNo,
      new Date(),
      body.customerName,
      body.customerPhone,
      body.customerIdNo || null,
      body.customerEmail || null,
      body.vehicleType || null,
      body.vehicleYear ? Number(body.vehicleYear) : null,
      body.vehicleColor || null,
      body.licensePlate || null,
      body.vin || null,
      body.odometerKm ? Number(body.odometerKm) : null,
      body.fuelLevel || 'HALF',
      !!body.hasSpareTire,
      !!body.hasJack,
      !!body.hasDocuments,
      !!body.hasExtraKey,
      !!body.hasWarningTriangle,
      !!body.hasFireExtinguisher,
      !!body.hasPersonalBelongings,
      body.accessoriesOtherText || null,
      body.damagesNotes || null,
      !!body.disclaimerAccepted,
      body.repSignature || null,
      body.repName || null,
      body.customerSignature || null,
      body.customerNameSigned || null,
      body.signedAt ? new Date(body.signedAt) : null
    )
    return NextResponse.json({ id, statementNo })
  } catch (e: any) {
    console.error('intake-receipt POST error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
