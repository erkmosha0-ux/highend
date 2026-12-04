import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const feedbacks = await db.followUpFeedback.findMany({
    include: { customer: true, task: true, recordedBy: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(feedbacks)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const fb = await db.followUpFeedback.create({
      data: {
        taskId: body.taskId,
        customerId: body.customerId,
        recordedById: body.recordedById || null,
        score: Number(body.score || 5),
        note: body.note || null,
        outcome: body.outcome || 'SATISFIED',
        nextAction: body.nextAction || null,
      },
      include: { customer: true },
    })
    if (body.taskId) {
      await db.followUpTask.update({
        where: { id: body.taskId },
        data: { status: body.closeTask ? 'CLOSED' : 'CONTACTED' },
      })
    }
    return NextResponse.json(fb)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
