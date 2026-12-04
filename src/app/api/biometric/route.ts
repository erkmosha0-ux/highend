import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET — list biometric devices + recent attendances from webhook source
export async function GET() {
  const devices = await db.biometricDevice.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(devices)
}

// POST — webhook endpoint auto-detecting ZKTeco / Hikvision / generic ADMS payloads
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const contentType = req.headers.get('content-type') || ''

    // Detect device brand from payload shape
    let brand = 'GENERIC'
    let deviceSn: string | null = null
    let userPin: string | null = null
    let timestamp: Date = new Date()

    // ZKTeco ADMS: { "data": { "userPin": "1", "deviceSN": "ABC", "recordTime": ... } }
    if (body?.data?.userPin || body?.data?.deviceSN) {
      brand = 'ZKTECO'
      userPin = body.data.userPin || body.data.UserID || body.data.userId
      deviceSn = body.data.deviceSN || body.data.SerialNumber
      if (body.data.recordTime) timestamp = new Date(body.data.recordTime)
    }
    // Hikvision: { "employeeNoString": "1", "deviceSerial": "...", "eventTime": "..." }
    else if (body?.employeeNoString || body?.employeeNo || body?.deviceSerial) {
      brand = 'HIKVISION'
      userPin = body.employeeNoString || body.employeeNo
      deviceSn = body.deviceSerial || body.deviceSerialNo
      if (body.eventTime) timestamp = new Date(body.eventTime)
    }
    // Generic fallback
    else {
      userPin = body.userPin || body.userId || body.pin || body.employeeId
      deviceSn = body.deviceSn || body.serial || body.sn
      if (body.time || body.timestamp) timestamp = new Date(body.time || body.timestamp)
    }

    if (!userPin) {
      return NextResponse.json({ ok: false, error: 'no user pin' }, { status: 400 })
    }

    // Lookup employee by biometricUid
    const emp = await db.employee.findFirst({
      where: { biometricUid: Number(userPin) },
    })
    if (!emp) {
      return NextResponse.json({ ok: false, error: `employee not found for pin ${userPin}` }, { status: 404 })
    }

    // Same-day check: open or check out
    const startOfDay = new Date(timestamp.getFullYear(), timestamp.getMonth(), timestamp.getDate())
    const endOfDay = new Date(startOfDay.getTime() + 24 * 3600 * 1000)
    const existing = await db.attendance.findFirst({
      where: {
        employeeId: emp.id,
        checkIn: { gte: startOfDay, lt: endOfDay },
        checkOut: null,
      },
    })

    if (existing) {
      // Check-out
      const shiftMinutes = Math.round((timestamp.getTime() - existing.checkIn.getTime()) / 60000)
      const updated = await db.attendance.update({
        where: { id: existing.id },
        data: {
          checkOut: timestamp,
          source: 'BIOMETRIC',
          deviceSn,
          shiftMinutes,
        },
      })
      return NextResponse.json({ ok: true, action: 'CHECK_OUT', record: updated, brand })
    }

    // Check-in
    let lateMinutes = 0
    let status = 'PRESENT'
    if (emp.shiftStart) {
      const [h, m] = emp.shiftStart.split(':').map(Number)
      const expected = new Date(timestamp)
      expected.setHours(h, m, 0, 0)
      const diff = Math.max(0, (timestamp.getTime() - expected.getTime()) / 60000)
      lateMinutes = Math.round(diff)
      if (lateMinutes > 15) status = 'LATE'
    }
    const att = await db.attendance.create({
      data: {
        employeeId: emp.id,
        userId: emp.userId,
        checkIn: timestamp,
        source: 'BIOMETRIC',
        deviceSn,
        lateMinutes,
        overtimeMinutes: 0,
        shiftMinutes: 0,
        status,
      },
    })
    return NextResponse.json({ ok: true, action: 'CHECK_IN', record: att, brand, deviceSn })
  } catch (e: any) {
    console.error('biometric webhook error', e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
