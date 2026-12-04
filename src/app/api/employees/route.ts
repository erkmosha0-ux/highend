import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const employees = await db.employee.findMany({
    include: { user: true, _count: { select: { attendances: true, commissions: true, advances: true } } },
    orderBy: { fullName: 'asc' },
  })
  return NextResponse.json(employees)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const emp = await db.employee.create({
      data: {
        userId: body.userId || null,
        employeeCode: body.employeeCode,
        fullName: body.fullName,
        role: body.role || 'STAFF',
        phone: body.phone || null,
        email: body.email || null,
        nationalId: body.nationalId || null,
        nationalIdExpiry: body.nationalIdExpiry ? new Date(body.nationalIdExpiry) : null,
        workPermitExpiry: body.workPermitExpiry ? new Date(body.workPermitExpiry) : null,
        contractExpiry: body.contractExpiry ? new Date(body.contractExpiry) : null,
        baseSalary: Number(body.baseSalary || 0),
        hourlyRate: Number(body.hourlyRate || 0),
        overtimeRate: Number(body.overtimeRate || 0),
        hireDate: body.hireDate ? new Date(body.hireDate) : new Date(),
        biometricUid: body.biometricUid ? Number(body.biometricUid) : null,
        shiftStart: body.shiftStart || null,
        shiftEnd: body.shiftEnd || null,
        active: body.active !== false,
      },
    })
    return NextResponse.json(emp)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...data } = body
    const emp = await db.employee.update({
      where: { id },
      data: {
        ...data,
        nationalIdExpiry: data.nationalIdExpiry ? new Date(data.nationalIdExpiry) : undefined,
        workPermitExpiry: data.workPermitExpiry ? new Date(data.workPermitExpiry) : undefined,
        contractExpiry: data.contractExpiry ? new Date(data.contractExpiry) : undefined,
        baseSalary: data.baseSalary !== undefined ? Number(data.baseSalary) : undefined,
        hourlyRate: data.hourlyRate !== undefined ? Number(data.hourlyRate) : undefined,
        overtimeRate: data.overtimeRate !== undefined ? Number(data.overtimeRate) : undefined,
        biometricUid: data.biometricUid !== undefined ? Number(data.biometricUid) : undefined,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      },
    })
    return NextResponse.json(emp)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
