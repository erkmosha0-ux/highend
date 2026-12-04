import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const DEFAULTS: Record<string, string> = {
  'company.name': 'HIGHEND CAR PROTECTION',
  'company.address': 'Cairo, Egypt',
  'company.phone': '+20 100 000 0000',
  'company.email': 'info@he-protection.com',
  'company.currency': 'EGP',
  'company.taxRate': '14',
  'automation.followUp1': 'true',
  'automation.followUp2': 'true',
  'automation.followUp3': 'true',
  'payroll.lateThreshold': '15',
  'payroll.overtimeThreshold': '480',
  'payroll.absencePenalty': '500',
  'payroll.tardinessPenalty': '2',
  'biometric.webhookUrl': '/api/biometric',
}

export async function GET() {
  const rows = await db.setting.findMany()
  const map: Record<string, string> = { ...DEFAULTS }
  for (const r of rows) map[r.key] = r.value
  return NextResponse.json(map)
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, string>
    for (const [key, value] of Object.entries(body)) {
      const existing = await db.setting.findUnique({ where: { key } })
      if (existing) {
        await db.setting.update({ where: { key }, data: { value } })
      } else {
        await db.setting.create({ data: { key, value } })
      }
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
