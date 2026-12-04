import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const countOnly = searchParams.get('count') === '1'

  if (countOnly) {
    const count = await db.notification.count({ where: { read: false } })
    return NextResponse.json({ count })
  }

  const notifications = await db.notification.findMany({
    include: { user: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  return NextResponse.json(notifications)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (body.markAllRead) {
      await db.notification.updateMany({ where: { read: false }, data: { read: true } })
      return NextResponse.json({ ok: true })
    }
    if (body.markRead) {
      await db.notification.update({ where: { id: body.markRead }, data: { read: true } })
      return NextResponse.json({ ok: true })
    }
    const n = await db.notification.create({
      data: {
        userId: body.userId || null,
        broadcast: !!body.broadcast,
        title: body.title,
        message: body.message,
        category: body.category || 'SYSTEM',
        severity: body.severity || 'INFO',
        link: body.link || null,
      },
    })
    return NextResponse.json(n)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
