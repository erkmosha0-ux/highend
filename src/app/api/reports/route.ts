import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET — comprehensive financial report
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where: any = {}
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) where.createdAt.lte = new Date(to)
    }

    const jobs = await db.jobOrder.findMany({
      where,
      include: { lines: { include: { service: true } }, customer: true },
    })

    const completed = jobs.filter((j) => j.status === 'COMPLETED' || j.status === 'DELIVERED')
    const revenue = completed.reduce((s, j) => s + j.total, 0)
    const cost = completed.reduce(
      (s, j) =>
        s +
        j.lines.reduce((ls, l) => ls + l.technicianCommission + l.salesCommission, 0) +
        j.total * 0.4, // crude material + overhead cost
      0
    )
    const profit = revenue - cost
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0

    // By category
    const byCat: Record<string, { revenue: number; count: number }> = {}
    for (const j of completed) {
      for (const ln of j.lines) {
        const cat = ln.service?.category || 'OTHER'
        byCat[cat] = byCat[cat] || { revenue: 0, count: 0 }
        byCat[cat].revenue += ln.total
        byCat[cat].count += 1
      }
    }
    const byCategory = Object.entries(byCat).map(([cat, v]) => ({ category: cat, ...v }))

    // Top customers
    const custMap: Record<string, { name: string; total: number; visits: number }> = {}
    for (const j of completed) {
      const id = j.customerId
      custMap[id] = custMap[id] || { name: j.customer.name, total: 0, visits: 0 }
      custMap[id].total += j.total
      custMap[id].visits += 1
    }
    const topCustomers = Object.values(custMap).sort((a, b) => b.total - a.total).slice(0, 10)

    // Top services
    const svcMap: Record<string, { name: string; total: number; count: number }> = {}
    for (const j of completed) {
      for (const ln of j.lines) {
        const name = ln.service?.name || ln.description
        svcMap[name] = svcMap[name] || { name, total: 0, count: 0 }
        svcMap[name].total += ln.total
        svcMap[name].count += 1
      }
    }
    const topServices = Object.values(svcMap).sort((a, b) => b.total - a.total).slice(0, 10)

    // Payroll summary
    const payslips = await db.payslip.findMany({ include: { employee: true } })
    const payrollSummary = {
      count: payslips.length,
      totalNet: payslips.reduce((s, p) => s + p.netPay, 0),
      totalBase: payslips.reduce((s, p) => s + p.baseSalary, 0),
      totalCommissions: payslips.reduce((s, p) => s + p.commissions, 0),
      totalAdvances: payslips.reduce((s, p) => s + p.advances, 0),
    }

    // Inventory valuation
    const items = await db.inventoryItem.findMany()
    const inventoryValuation = {
      totalValue: items.reduce((s, i) => s + i.stockQty * i.unitCost, 0),
      totalRetail: items.reduce((s, i) => s + i.stockQty * i.salePrice, 0),
      itemCount: items.length,
      lowStockCount: items.filter((i) => i.stockQty <= i.reorderLevel).length,
    }

    return NextResponse.json({
      period: { from: from || null, to: to || null },
      summary: {
        revenue: Math.round(revenue),
        cost: Math.round(cost),
        profit: Math.round(profit),
        margin,
        jobCount: completed.length,
        avgJobValue: completed.length ? Math.round(revenue / completed.length) : 0,
      },
      byCategory,
      topCustomers,
      topServices,
      payrollSummary,
      inventoryValuation,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
