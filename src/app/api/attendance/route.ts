import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date')
  const where: any = {}
  if (date) {
    const d = new Date(date)
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    const end = new Date(start.getTime() + 24 * 3600 * 1000)
    where.checkIn = { gte: start, lt: end }
  }
  const records = await db.attendance.findMany({
    where,
    include: { employee: true },
    orderBy: { checkIn: 'desc' },
    take: 500,
  })
  return NextResponse.json(records)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const checkIn = body.checkIn ? new Date(body.checkIn) : new Date()
    // Determine late minutes if employee has shiftStart
    const emp = await db.employee.findUnique({ where: { id: body.employeeId } })
    let lateMinutes = 0
    let status = 'PRESENT'
    if (emp?.shiftStart) {
      const [h, m] = emp.shiftStart.split(':').map(Number)
      const expected = new Date(checkIn)
      expected.setHours(h, m, 0, 0)
      const diff = Math.max(0, (checkIn.getTime() - expected.getTime()) / 60000)
      lateMinutes = Math.round(diff)
      if (lateMinutes > 15) status = 'LATE'
    }
    const att = await db.attendance.create({
      data: {
        employeeId: body.employeeId,
        userId: body.userId || emp?.userId || null,
        checkIn,
        checkOut: body.checkOut ? new Date(body.checkOut) : null,
        source: body.source || 'MANUAL',
        deviceSn: body.deviceSn || null,
        lateMinutes,
        overtimeMinutes: 0,
        shiftMinutes: 0,
        status,
      },
      include: { employee: true },
    })
    return NextResponse.json(att)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
