import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [jobs, customers, vehicles, inventory, warranties, followUps, attendance, employees] = await Promise.all([
      db.jobOrder.findMany({
        include: { customer: true, vehicle: true, lines: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      db.customer.count(),
      db.vehicle.count(),
      db.inventoryItem.findMany(),
      db.warranty.findMany({ include: { jobOrder: { include: { customer: true, vehicle: true } } } }),
      db.followUpTask.findMany({ include: { customer: true, vehicle: true } }),
      db.attendance.findMany({ where: { checkIn: { gte: startOfDay } } }),
      db.employee.count(),
    ])

    // KPIs
    const completedJobs = jobs.filter((j) => j.status === 'COMPLETED' || j.status === 'DELIVERED')
    const revenueToday = completedJobs
      .filter((j) => j.createdAt >= startOfDay)
      .reduce((s, j) => s + j.total, 0)
    const revenueMonth = completedJobs
      .filter((j) => j.createdAt >= startOfMonth)
      .reduce((s, j) => s + j.total, 0)
    const pendingJobs = jobs.filter((j) => j.status === 'PENDING' || j.status === 'IN_PROGRESS').length
    const lowStock = inventory.filter((i) => i.stockQty <= i.reorderLevel)
    const activeWarranties = warranties.filter((w) => new Date(w.expiresAt) >= now)
    const followUpsToday = followUps.filter((f) => {
      const d = new Date(f.dueDate)
      return d >= startOfDay && d < new Date(startOfDay.getTime() + 24 * 3600 * 1000) && f.status === 'PENDING'
    })
    const presentToday = new Set(attendance.map((a) => a.employeeId)).size

    // Revenue/Cost by month (last 6)
    const months: { label: string; revenue: number; cost: number; profit: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
      const mJobs = jobs.filter((j) => {
        const c = new Date(j.createdAt)
        return c >= d && c < end && (j.status === 'COMPLETED' || j.status === 'DELIVERED')
      })
      const rev = mJobs.reduce((s, j) => s + j.total, 0)
      const cost = mJobs.reduce(
        (s, j) => s + j.lines.reduce((ls, l) => ls + l.technicianCommission + l.salesCommission, 0),
        0
      ) * 0.45
      months.push({
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        revenue: Math.round(rev),
        cost: Math.round(cost),
        profit: Math.round(rev - cost),
      })
    }

    // Service mix
    const serviceMix: Record<string, number> = {}
    for (const j of completedJobs) {
      for (const ln of j.lines) {
        if (ln.serviceId) {
          const svc = await db.service.findUnique({ where: { id: ln.serviceId } })
          const cat = svc?.category || 'OTHER'
          serviceMix[cat] = (serviceMix[cat] || 0) + ln.total
        }
      }
    }
    const serviceMixArr = Object.entries(serviceMix).map(([name, value]) => ({ name, value: Math.round(value) }))

    // Compliance alerts (doc expiry within 30 days)
    const complianceAlerts: any[] = []
    const allEmployees = await db.employee.findMany()
    const in30 = new Date(now.getTime() + 30 * 24 * 3600 * 1000)
    for (const e of allEmployees) {
      if (e.nationalIdExpiry && new Date(e.nationalIdExpiry) <= in30) {
        complianceAlerts.push({
          employee: e.fullName,
          field: 'nationalIdExpiry',
          date: e.nationalIdExpiry,
          expired: new Date(e.nationalIdExpiry) < now,
        })
      }
      if (e.workPermitExpiry && new Date(e.workPermitExpiry) <= in30) {
        complianceAlerts.push({
          employee: e.fullName,
          field: 'workPermitExpiry',
          date: e.workPermitExpiry,
          expired: new Date(e.workPermitExpiry) < now,
        })
      }
      if (e.contractExpiry && new Date(e.contractExpiry) <= in30) {
        complianceAlerts.push({
          employee: e.fullName,
          field: 'contractExpiry',
          date: e.contractExpiry,
          expired: new Date(e.contractExpiry) < now,
        })
      }
    }

    return NextResponse.json({
      kpi: {
        revenueToday,
        revenueMonth,
        revenueTotal: completedJobs.reduce((s, j) => s + j.total, 0),
        jobs: jobs.length,
        customers,
        vehicles,
        pendingJobs,
        lowStockCount: lowStock.length,
        activeWarranties: activeWarranties.length,
        followUpsToday: followUpsToday.length,
        presentToday,
        totalEmployees: employees,
        avgJobValue: completedJobs.length ? Math.round(completedJobs.reduce((s, j) => s + j.total, 0) / completedJobs.length) : 0,
        completionRate: jobs.length ? Math.round((completedJobs.length / jobs.length) * 100) : 0,
      },
      charts: {
        revenueCost: months,
        serviceMix: serviceMixArr,
      },
      recentJobs: jobs.slice(0, 6).map((j) => ({
        id: j.id,
        jobNo: j.jobNo,
        customer: j.customer.name,
        vehicle: `${j.vehicle.make} ${j.vehicle.model}`,
        status: j.status,
        total: j.total,
        paymentStatus: j.paymentStatus,
        createdAt: j.createdAt,
      })),
      lowStock: lowStock.map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        stockQty: i.stockQty,
        reorderLevel: i.reorderLevel,
        unit: i.unit,
      })),
      compliance: complianceAlerts,
      followUpsToday: followUpsToday.map((f) => ({
        id: f.id,
        type: f.type,
        dueDate: f.dueDate,
        customer: f.customer?.name,
        vehicle: f.vehicle ? `${f.vehicle.make} ${f.vehicle.model}` : null,
        priority: f.priority,
      })),
    })
  } catch (err: any) {
    console.error('dashboard error', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
