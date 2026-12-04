import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { genJobNo, genStatementNo } from '@/lib/constants'
import { saveDataUrlsToFile } from '@/lib/image-store'

// Unified single-screen intake:
//  - creates customer if new
//  - creates vehicle if new
//  - creates job order in one transaction
//  - saves AI scan photos to disk via image-store
//  - saves vehicle intake form via raw SQL (stale Prisma client workaround)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // 1. Resolve customer
    let customerId = body.customerId
    if (!customerId && body.newCustomer) {
      const c = await db.customer.create({
        data: {
          name: body.newCustomer.name,
          phone: body.newCustomer.phone,
          email: body.newCustomer.email || null,
          nationality: body.newCustomer.nationality || null,
          address: body.newCustomer.address || null,
          source: body.newCustomer.source || 'WALK_IN',
        },
      })
      customerId = c.id
    }
    if (!customerId) {
      return NextResponse.json({ error: 'customer required' }, { status: 400 })
    }

    // 2. Resolve vehicle
    let vehicleId = body.vehicleId
    if (!vehicleId && body.newVehicle) {
      const v = await db.vehicle.create({
        data: {
          customerId,
          make: body.newVehicle.make || '',
          model: body.newVehicle.model || '',
          year: body.newVehicle.year ? Number(body.newVehicle.year) : null,
          color: body.newVehicle.color || null,
          licensePlate: body.newVehicle.licensePlate || null,
          vin: body.newVehicle.vin || null,
          mileage: body.newVehicle.mileage ? Number(body.newVehicle.mileage) : null,
          imageUrls: body.newVehicle.imageUrls
            ? Array.isArray(body.newVehicle.imageUrls)
              ? body.newVehicle.imageUrls.join(',')
              : body.newVehicle.imageUrls
            : null,
          notes: body.newVehicle.notes || null,
        },
      })
      vehicleId = v.id
    }
    if (!vehicleId) {
      return NextResponse.json({ error: 'vehicle required' }, { status: 400 })
    }

    // 3. Save AI scan photos to disk
    let preServiceScan: string | null = null
    if (Array.isArray(body.aiPhotos) && body.aiPhotos.length) {
      const saved = await saveDataUrlsToFile(body.aiPhotos)
      preServiceScan = saved.join(',')
    }

    // 4. Create job order
    const jobNo = genJobNo()
    const lines = body.lines || []
    const subtotal = lines.reduce(
      (s: number, l: any) => s + (Number(l.qty || 1) * Number(l.unitPrice || 0) - Number(l.discount || 0)),
      0
    )
    const discount = Number(body.discount || 0)
    const tax = Number(body.tax || 0)
    const total = subtotal - discount + tax

    // Create job order — retry with new jobNo if unique constraint fails
    // NOTE: reviewDate/reviewNotes are NOT included in create() because the
    // Turbopack dev server caches a stale Prisma client that doesn't know
    // about these new columns. We set them via raw SQL after creation.
    let job
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        job = await db.jobOrder.create({
          data: {
            jobNo: genJobNo(),
            customerId,
            vehicleId,
            status: body.status || 'PENDING',
            technicianId: body.technicianId || null,
            salesRepId: body.salesRepId || null,
            subtotal,
            discount,
            tax,
            total,
            paymentMethod: body.paymentMethod || null,
            paymentStatus: body.paymentStatus || 'UNPAID',
            paidAmount: Number(body.paidAmount || 0),
            note: body.note || null,
            preServiceScan,
            lines: {
              create: lines.map((l: any) => ({
                serviceId: l.serviceId || null,
                description: l.description,
                qty: Number(l.qty || 1),
                unitPrice: Number(l.unitPrice || 0),
                discount: Number(l.discount || 0),
                total: Number(l.qty || 1) * Number(l.unitPrice || 0) - Number(l.discount || 0),
                technicianCommission: Number(l.technicianCommission || 0),
                salesCommission: Number(l.salesCommission || 0),
              })),
            },
          },
          include: { lines: true, customer: true, vehicle: true },
        })
        break // success — exit retry loop
      } catch (createErr: any) {
        if (attempt < 2 && (createErr?.code === 'P2002' || String(createErr?.message || '').includes('Unique constraint'))) {
          continue
        }
        throw createErr
      }
    }
    if (!job) throw new Error('Failed to create job order after retries')

    // Set review fields via raw SQL (avoids stale Prisma client issue)
    if (body.reviewDate || body.reviewNotes) {
      await db.$executeRawUnsafe(
        `UPDATE JobOrder SET reviewDate = ?, reviewNotes = ? WHERE id = ?`,
        body.reviewDate ? new Date(body.reviewDate) : null,
        body.reviewNotes || null,
        job.id
      )
      // Attach to response
      ;(job as any).reviewDate = body.reviewDate ? new Date(body.reviewDate) : null
      ;(job as any).reviewNotes = body.reviewNotes || null
    }

    // 5. Save vehicle intake form via raw SQL (skip for Quick Wash if requested)
    let intakeId: string | null = null
    if (body.intake && body.serviceType !== 'QUICK') {
      const i = body.intake
      const statementNo = i.statementNo || genStatementNo()
      intakeId = `intake_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      await db.$executeRawUnsafe(
        `INSERT INTO VehicleIntake (
          id, jobOrderId, statementNo, intakeDate,
          customerName, customerPhone, customerIdNo, customerEmail,
          vehicleType, vehicleYear, vehicleColor, licensePlate, vin, odometerKm,
          fuelLevel, hasSpareTire, hasJack, hasDocuments, hasExtraKey,
          hasWarningTriangle, hasFireExtinguisher, hasPersonalBelongings,
          accessoriesOtherText, damagesNotes, disclaimerAccepted,
          repSignature, repName, customerSignature, customerNameSigned, signedAt
        ) VALUES (
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?, ?
        )`,
        intakeId,
        job.id,
        statementNo,
        new Date(),
        i.customerName || job.customer.name,
        i.customerPhone || job.customer.phone,
        i.customerIdNo || null,
        i.customerEmail || null,
        i.vehicleType || null,
        i.vehicleYear ? Number(i.vehicleYear) : null,
        i.vehicleColor || null,
        i.licensePlate || null,
        i.vin || null,
        i.odometerKm ? Number(i.odometerKm) : null,
        i.fuelLevel || 'HALF',
        !!i.hasSpareTire,
        !!i.hasJack,
        !!i.hasDocuments,
        !!i.hasExtraKey,
        !!i.hasWarningTriangle,
        !!i.hasFireExtinguisher,
        !!i.hasPersonalBelongings,
        i.accessoriesOtherText || null,
        i.damagesNotes || null,
        !!i.disclaimerAccepted,
        i.repSignature || null,
        i.repName || null,
        i.customerSignature || null,
        i.customerNameSigned || null,
        i.signedAt ? new Date(i.signedAt) : null
      )
    }

    return NextResponse.json({
      job,
      intakeId,
      statementNo: body.intake?.statementNo,
    })
  } catch (e: any) {
    console.error('intake error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
