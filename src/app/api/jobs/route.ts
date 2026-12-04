import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { genJobNo, genWarrantySerial } from '@/lib/constants'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const jobs = await db.jobOrder.findMany({
      where: status && status !== 'ALL' ? { status } : undefined,
      include: {
        customer: true,
        vehicle: true,
        lines: { include: { service: true } },
        warranty: true,
        followUps: true,
      },
      orderBy: { createdAt: 'desc' },
    })
    // Hydrate technician/salesRep manually (avoid stale Prisma client cache)
    const techIds = [...new Set(jobs.map((j) => j.technicianId).filter(Boolean))] as string[]
    const salesIds = [...new Set(jobs.map((j) => j.salesRepId).filter(Boolean))] as string[]
    const allUserIds = [...new Set([...techIds, ...salesIds])]
    const users = allUserIds.length
      ? await db.user.findMany({ where: { id: { in: allUserIds } } })
      : []
    const userMap = new Map(users.map((u) => [u.id, u]))
    const out = jobs.map((j) => ({
      ...j,
      technician: j.technicianId ? userMap.get(j.technicianId) : null,
      salesRep: j.salesRepId ? userMap.get(j.salesRepId) : null,
    }))
    return NextResponse.json(out)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const jobNo = genJobNo()
    const subtotal = (body.lines || []).reduce(
      (s: number, l: any) => s + (l.qty * l.unitPrice - (l.discount || 0)),
      0
    )
    const discount = Number(body.discount || 0)
    const tax = Number(body.tax || 0)
    const total = subtotal - discount + tax

    const job = await db.jobOrder.create({
      data: {
        jobNo,
        customerId: body.customerId,
        vehicleId: body.vehicleId,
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
        preServiceScan: Array.isArray(body.preServiceScan)
          ? body.preServiceScan.join(',')
          : body.preServiceScan || null,
        lines: {
          create: (body.lines || []).map((l: any) => ({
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

    // If completed, post BOM deduction + warranty + commissions + follow-ups
    if (job.status === 'COMPLETED' || job.status === 'DELIVERED') {
      await postCompletion(job)
    }

    return NextResponse.json(job)
  } catch (e: any) {
    console.error('job create error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...data } = body
    const prev = await db.jobOrder.findUnique({ where: { id }, include: { lines: true } })
    if (!prev) return NextResponse.json({ error: 'not found' }, { status: 404 })

    const update: any = {}
    for (const k of ['status', 'paymentMethod', 'paymentStatus', 'note', 'technicianId', 'salesRepId', 'reviewNotes', 'reviewDoneBy']) {
      if (data[k] !== undefined) update[k] = data[k]
    }
    if (data.paidAmount !== undefined) update.paidAmount = Number(data.paidAmount)
    if (data.discount !== undefined) {
      update.discount = Number(data.discount)
      update.subtotal = prev.subtotal
      update.tax = prev.tax
      update.total = prev.subtotal - Number(data.discount) + prev.tax
    }
    // Review date
    if (data.reviewDate !== undefined) {
      update.reviewDate = data.reviewDate ? new Date(data.reviewDate) : null
    }
    // Mark review as done
    if (data.reviewDone === true) {
      update.reviewDone = true
      update.reviewDoneAt = new Date()
    } else if (data.reviewDone === false) {
      update.reviewDone = false
      update.reviewDoneAt = null
    }

    const job = await db.jobOrder.update({
      where: { id },
      data: update,
      include: { lines: { include: { service: { include: { boms: true } } } }, customer: true, vehicle: true },
    })

    // If transitioned to COMPLETED/DELIVERED, run side-effects once
    const wasCompleted = prev.status === 'COMPLETED' || prev.status === 'DELIVERED'
    const isCompleted = job.status === 'COMPLETED' || job.status === 'DELIVERED'
    if (!wasCompleted && isCompleted) {
      await postCompletion(job)
    }

    return NextResponse.json(job)
  } catch (e: any) {
    console.error('job update error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

async function postCompletion(job: any) {
  // 1. BOM deduction
  for (const ln of job.lines) {
    if (ln.service?.boms?.length) {
      for (const bom of ln.service.boms) {
        const qtyNeeded = bom.quantity * ln.qty
        const item = await db.inventoryItem.update({
          where: { id: bom.inventoryItemId },
          data: { stockQty: { decrement: qtyNeeded } },
        })
        await db.stockMovement.create({
          data: {
            itemId: bom.inventoryItemId,
            type: 'OUT',
            qty: qtyNeeded,
            refType: 'JOB',
            refId: job.id,
            unitCost: item.unitCost,
            note: `BOM deduction for ${job.jobNo}`,
          },
        })
      }
    }
  }

  // 2. Warranty creation (if any line's service has warrantyMonths > 0)
  for (const ln of job.lines) {
    if (ln.service?.warrantyMonths && ln.service.warrantyMonths > 0) {
      const existing = await db.warranty.findUnique({ where: { jobOrderId: job.id } })
      if (!existing) {
        const issuedAt = new Date()
        const expiresAt = new Date(issuedAt)
        expiresAt.setMonth(expiresAt.getMonth() + ln.service.warrantyMonths)
        await db.warranty.create({
          data: {
            serialNumber: genWarrantySerial(),
            jobOrderId: job.id,
            vehicleId: job.vehicleId,
            serviceType: ln.service.name,
            issuedAt,
            expiresAt,
            terms: `Warranty valid for ${ln.service.warrantyMonths} months from issue date.`,
          },
        })
      }
      break
    }
  }

  // 3. Commissions
  for (const ln of job.lines) {
    if (ln.technicianCommission > 0 && job.technicianId) {
      const emp = await db.employee.findFirst({ where: { userId: job.technicianId } })
      if (emp) {
        await db.commission.create({
          data: {
            employeeId: emp.id,
            jobOrderId: job.id,
            amount: ln.technicianCommission,
            type: 'TECHNICIAN',
          },
        })
      }
    }
    if (ln.salesCommission > 0 && job.salesRepId) {
      const emp = await db.employee.findFirst({ where: { userId: job.salesRepId } })
      if (emp) {
        await db.commission.create({
          data: {
            employeeId: emp.id,
            jobOrderId: job.id,
            amount: ln.salesCommission,
            type: 'SALES',
          },
        })
      }
    }
  }

  // 4. Follow-up tasks (1, 2, 3 months)
  const triggers = [
    { months: 1, type: 'MAINTENANCE' },
    { months: 2, type: 'FEEDBACK' },
    { months: 3, type: 'WARRANTY_CHECK' },
  ]
  for (const t of triggers) {
    const due = new Date()
    due.setMonth(due.getMonth() + t.months)
    await db.followUpTask.create({
      data: {
        customerId: job.customerId,
        vehicleId: job.vehicleId,
        jobOrderId: job.id,
        type: t.type as any,
        dueDate: due,
        triggerMonths: t.months,
        priority: 'MEDIUM',
        status: 'PENDING',
      },
    })
  }
}
