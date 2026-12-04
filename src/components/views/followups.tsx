'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Bell, Phone, MessageCircle, UserCog, Star } from 'lucide-react'

const OUTCOME_COLORS: Record<string, string> = {
  SATISFIED: 'bg-emerald-500 text-white',
  REBOOKED: 'bg-sky-500 text-white',
  COMPLAINT: 'bg-red-500 text-white',
  NO_RESPONSE: 'bg-gray-500 text-white',
  LOST: 'bg-orange-700 text-white',
}

export function FollowupsView() {
  const lang = useLang((s) => s.lang)
  const [tasks, setTasks] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [feedbackTask, setFeedbackTask] = React.useState<any | null>(null)
  const [assignTask, setAssignTask] = React.useState<any | null>(null)
  const [feedback, setFeedback] = React.useState({ score: 5, outcome: 'SATISFIED', note: '', nextAction: '' })

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/followups')
      const data = await res.json()
      setTasks(data)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const updateStatus = async (id: string, status: string) => {
    try {
      await fetch('/api/followups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      toast.success(t(lang, 'common.updated'))
      load()
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  const submitFeedback = async () => {
    if (!feedbackTask) return
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: feedbackTask.id,
          customerId: feedbackTask.customerId,
          closeTask: true,
          ...feedback,
        }),
      })
      toast.success(t(lang, 'common.saved'))
      setFeedbackTask(null)
      setFeedback({ score: 5, outcome: 'SATISFIED', note: '', nextAction: '' })
      load()
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'fu.title')} subtitle={t(lang, 'fu.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const now = new Date()

  return (
    <div>
      <PageHeader title={t(lang, 'fu.title')} subtitle={t(lang, 'fu.subtitle')} />

      {tasks.length === 0 ? (
        <EmptyState icon={<Bell className="size-12" />} title={t(lang, 'fu.noTasks')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {tasks.map((task) => {
            const overdue = new Date(task.dueDate) < now && task.status === 'PENDING'
            return (
              <Card key={task.id} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="secondary" className={overdue ? 'bg-red-100 text-red-700' : ''}>
                    {t(lang, `fu.${task.type.toLowerCase()}`)}
                  </Badge>
                  <span className={`status-badge status-${task.status}`}>
                    {t(lang, `fu.${task.status.toLowerCase()}`)}
                  </span>
                </div>
                <div className="font-bold">{task.customer?.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {task.vehicle ? `${task.vehicle.make} ${task.vehicle.model} · ` : ''}
                  {t(lang, 'fu.dueDate')}: {formatDate(task.dueDate, lang)}
                </div>
                {task.note && <div className="text-xs mt-2">{task.note}</div>}

                {task.status === 'PENDING' && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    <a
                      href={`https://wa.me/${task.customer?.phone?.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-emerald-500 text-white"
                    >
                      <MessageCircle className="size-3" /> {t(lang, 'fu.whatsapp')}
                    </a>
                    <a
                      href={`tel:${task.customer?.phone}`}
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-sky-500 text-white"
                    >
                      <Phone className="size-3" /> {t(lang, 'fu.call')}
                    </a>
                    <Button size="sm" variant="outline" onClick={() => setFeedbackTask(task)}>
                      <Star className="size-3" /> {t(lang, 'fu.addFeedback')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => updateStatus(task.id, 'CLOSED')}>
                      {t(lang, 'common.close')}
                    </Button>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* Feedback dialog */}
      <Dialog open={!!feedbackTask} onOpenChange={(o) => !o && setFeedbackTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(lang, 'fu.addFeedback')} — {feedbackTask?.customer?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label={t(lang, 'fu.score')}>
              <Select value={String(feedback.score)} onValueChange={(v) => setFeedback({ ...feedback, score: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <SelectItem key={n} value={String(n)}>{'★'.repeat(n)} ({n})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t(lang, 'fu.outcome')}>
              <Select value={feedback.outcome} onValueChange={(v) => setFeedback({ ...feedback, outcome: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['SATISFIED', 'REBOOKED', 'COMPLAINT', 'NO_RESPONSE', 'LOST'].map((o) => (
                    <SelectItem key={o} value={o}>{t(lang, `fu.${o.toLowerCase()}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t(lang, 'common.notes')}>
              <Textarea rows={3} value={feedback.note} onChange={(e) => setFeedback({ ...feedback, note: e.target.value })} />
            </Field>
            <Field label={t(lang, 'fu.nextAction')}>
              <Input value={feedback.nextAction} onChange={(e) => setFeedback({ ...feedback, nextAction: e.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFeedbackTask(null)}>{t(lang, 'common.cancel')}</Button>
            <Button onClick={submitFeedback}>{t(lang, 'common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
