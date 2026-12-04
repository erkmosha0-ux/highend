import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const tasks = await db.followUpTask.findMany({
    include: { customer: true, vehicle: true, jobOrder: true, assignee: true, feedbacks: true },
    orderBy: { dueDate: 'asc' },
  })
  return NextResponse.json(tasks)
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, status, assigneeId, note, feedback } = body
    const update: any = {}
    if (status !== undefined) update.status = status
    if (assigneeId !== undefined) update.assigneeId = assigneeId || null
    if (note !== undefined) update.note = note

    const task = await db.followUpTask.update({ where: { id }, data: update, include: { customer: true } })

    // Add feedback if provided
    if (feedback) {
      await db.followUpFeedback.create({
        data: {
          taskId: id,
          customerId: task.customerId,
          recordedById: feedback.recordedById || null,
          score: Number(feedback.score || 5),
          note: feedback.note || null,
          outcome: feedback.outcome || 'SATISFIED',
          nextAction: feedback.nextAction || null,
        },
      })
      if (!status) {
        await db.followUpTask.update({ where: { id }, data: { status: 'CONTACTED' } })
      }
    }

    return NextResponse.json(task)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
