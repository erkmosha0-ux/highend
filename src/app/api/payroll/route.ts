import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Payroll formula:
//   Base + OT + Commissions + Bonuses − (Tardiness + Deductions + Advances + Absence)

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const periodStart = searchParams.get('periodStart')
    const periodEnd = searchParams.get('periodEnd')

    let where: any = {}
    if (periodStart && periodEnd) {
      where = {
        AND: [
          { periodStart: { gte: new Date(periodStart) } },
          { periodEnd: { lte: new Date(periodEnd) } },
        ],
      }
    }

    const payslips = await db.payslip.findMany({
      where,
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    })

    // Always return a preview for the latest period even if no payslips exist
    if (payslips.length === 0) {
      const preview = await computePreview(periodStart, periodEnd)
      return NextResponse.json({ payslips: [], preview })
    }

    return NextResponse.json({ payslips, preview: null })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const periodStart = new Date(body.periodStart)
    const periodEnd = new Date(body.periodEnd)

    const employees = await db.employee.findMany({ where: { active: true } })
    const payslips: any[] = []

    for (const emp of employees) {
      const calc = await computeForEmployee(emp.id, periodStart, periodEnd)
      const netPay =
        calc.baseSalary +
        calc.overtimePay +
        calc.commissions +
        calc.bonuses -
        (calc.tardinessPenalty + calc.deductions + calc.advances + calc.absencePenalty)

      const ps = await db.payslip.create({
        data: {
          employeeId: emp.id,
          userId: emp.userId,
          periodStart,
          periodEnd,
          baseSalary: calc.baseSalary,
          overtimePay: calc.overtimePay,
          commissions: calc.commissions,
          bonuses: calc.bonuses,
          tardinessPenalty: calc.tardinessPenalty,
          deductions: calc.deductions,
          advances: calc.advances,
          absencePenalty: calc.absencePenalty,
          netPay,
          status: 'DRAFT',
        },
        include: { employee: true },
      })
      payslips.push(ps)

      // Mark advances as recovered
      await db.advance.updateMany({
        where: { employeeId: emp.id, recovered: false },
        data: { recovered: true },
      })
    }

    return NextResponse.json({ payslips })
  } catch (e: any) {
    console.error('payroll error', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

async function computeForEmployee(employeeId: string, start: Date, end: Date) {
  const [attendances, commissions, advances] = await Promise.all([
    db.attendance.findMany({
      where: {
        employeeId,
        checkIn: { gte: start, lt: end },
      },
    }),
    db.commission.findMany({
      where: { employeeId, date: { gte: start, lt: end } },
    }),
    db.advance.findMany({
      where: { employeeId, date: { gte: start, lt: end }, recovered: false },
    }),
  ])

  const emp = await db.employee.findUnique({ where: { id: employeeId } })
  const baseSalary = emp?.baseSalary || 0
  const overtimeMinutes = attendances.reduce((s, a) => s + (a.overtimeMinutes || 0), 0)
  const overtimePay = Math.round((emp?.overtimeRate || 0) * (overtimeMinutes / 60))
  const commissionsTotal = commissions.reduce((s, c) => s + c.amount, 0)
  const advancesTotal = advances.reduce((s, a) => s + a.amount, 0)
  const lateMinutes = attendances.reduce((s, a) => s + (a.lateMinutes || 0), 0)
  const tardinessPenalty = Math.round(lateMinutes * 2) // 2 EGP per late min
  const absenceDays = attendances.filter((a) => a.status === 'ABSENT').length
  const absencePenalty = Math.round((baseSalary / 30) * absenceDays)

  return {
    baseSalary,
    overtimePay,
    commissions: commissionsTotal,
    bonuses: 0,
    tardinessPenalty,
    deductions: 0,
    advances: advancesTotal,
    absencePenalty,
  }
}

async function computePreview(periodStart?: string | null, periodEnd?: string | null) {
  const end = periodEnd ? new Date(periodEnd) : new Date()
  const start = periodStart ? new Date(periodStart) : new Date(end.getFullYear(), end.getMonth(), 1)
  const employees = await db.employee.findMany({ where: { active: true } })
  const rows: any[] = []
  for (const emp of employees) {
    const calc = await computeForEmployee(emp.id, start, end)
    const netPay =
      calc.baseSalary +
      calc.overtimePay +
      calc.commissions +
      calc.bonuses -
      (calc.tardinessPenalty + calc.deductions + calc.advances + calc.absencePenalty)
    rows.push({ employee: emp, ...calc, netPay })
  }
  return { periodStart: start, periodEnd: end, rows }
}
