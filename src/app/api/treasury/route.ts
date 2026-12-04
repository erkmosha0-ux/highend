import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import {
  getAllTreasuriesSummary,
  getTreasurySummary,
  getRecentTreasuryEntries,
  recordTreasuryOut,
  setTreasuryOpening,
  rebuildTreasuryFromPayments,
  ensureDefaultTreasuries,
} from '@/lib/accounting'

// GET /api/treasury — كل الخزن + الإجمالي + آخر الحركات
// GET /api/treasury?treasuryId=xxx — سجل خزنة واحدة كامل
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const treasuryId = searchParams.get('treasuryId')
    const recent = searchParams.get('recent')

    // سجل خزنة واحدة كامل (للـ dialog)
    if (treasuryId) {
      const treasury = await db.treasury.findUnique({
        where: { id: treasuryId },
        include: { entries: { orderBy: { entryDate: 'desc' } } },
      })
      if (!treasury) return NextResponse.json({ error: 'الخزنة غير موجودة' }, { status: 404 })
      return NextResponse.json({ treasury })
    }

    // آخر الحركات فقط (للتحديث الجزئي للسجل)
    if (recent === '1') {
      const entries = await getRecentTreasuryEntries(20)
      return NextResponse.json({ entries })
    }

    // الافتراضي: ملخص كامل + آخر الحركات
    const [summary, recentEntries] = await Promise.all([
      getAllTreasuriesSummary(),
      getRecentTreasuryEntries(20),
    ])
    return NextResponse.json({ ...summary, recentEntries })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST /api/treasury — عمليات متعددة
// body.action:
//   - 'OUT'              : تسجيل "خارج" (مصروف/سحب) من خزنة
//   - 'OPENING'          : ضبط الرصيد الافتتاحي وتاريخ بداية المدة
//   - 'REBUILD'          : إعادة بناء حركات IN من المدفوعات الموجودة
//   - 'ENSURE_DEFAULT'   : التأكد من وجود الخزن الافتراضية
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action } = body

    if (action === 'REBUILD') {
      const result = await rebuildTreasuryFromPayments()
      const summary = await getAllTreasuriesSummary()
      return NextResponse.json({ ok: true, ...result, summary })
    }

    if (action === 'ENSURE_DEFAULT') {
      await ensureDefaultTreasuries()
      const summary = await getAllTreasuriesSummary()
      return NextResponse.json({ ok: true, summary })
    }

    if (action === 'OUT') {
      const { treasuryId, amount, description, reference, entryDate } = body
      if (!treasuryId || typeof amount !== 'number' || amount <= 0) {
        return NextResponse.json(
          { error: 'treasuryId و amount مطلوبان (amount > 0)' },
          { status: 400 }
        )
      }
      const entry = await recordTreasuryOut({
        treasuryId,
        amount: Number(amount),
        description: description ?? null,
        reference: reference ?? null,
        entryDate: entryDate ? new Date(entryDate) : undefined,
      })
      const summary = await getTreasurySummary(treasuryId)
      const all = await getAllTreasuriesSummary()
      return NextResponse.json({ ok: true, entry, treasury: summary, all })
    }

    if (action === 'OPENING') {
      const { treasuryId, openingBalance, sinceDate } = body
      if (!treasuryId || typeof openingBalance !== 'number') {
        return NextResponse.json(
          { error: 'treasuryId و openingBalance مطلوبان' },
          { status: 400 }
        )
      }
      const treasury = await setTreasuryOpening(
        treasuryId,
        Number(openingBalance),
        sinceDate ? new Date(sinceDate) : undefined
      )
      const all = await getAllTreasuriesSummary()
      return NextResponse.json({ ok: true, treasury, all })
    }

    return NextResponse.json({ error: 'action غير معروف' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE /api/treasury?entryId=xxx — حذف حركة (IN/OUT) من خزنة
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const entryId = searchParams.get('entryId')
    if (!entryId) return NextResponse.json({ error: 'entryId مطلوب' }, { status: 400 })
    const entry = await db.treasuryEntry.findUnique({ where: { id: entryId } })
    if (!entry) return NextResponse.json({ error: 'الحركة غير موجودة' }, { status: 404 })
    await db.treasuryEntry.delete({ where: { id: entryId } })
    const all = await getAllTreasuriesSummary()
    return NextResponse.json({ ok: true, all })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
