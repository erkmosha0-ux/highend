'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, Star } from 'lucide-react'

const OUTCOME_COLORS: Record<string, string> = {
  SATISFIED: 'bg-emerald-500 text-white',
  REBOOKED: 'bg-sky-500 text-white',
  COMPLAINT: 'bg-red-500 text-white',
  NO_RESPONSE: 'bg-gray-500 text-white',
  LOST: 'bg-orange-700 text-white',
}

export function FeedbackView() {
  const lang = useLang((s) => s.lang)
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch('/api/feedback').then((r) => r.json()).then((d) => {
      setItems(d)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'fb.title')} subtitle={t(lang, 'fb.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const avgScore = items.length ? (items.reduce((s, f) => s + f.score, 0) / items.length).toFixed(1) : '0.0'

  return (
    <div>
      <PageHeader title={t(lang, 'fb.title')} subtitle={t(lang, 'fb.subtitle')} />

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4 flex items-center gap-3">
          <Star className="size-8 text-yellow-500" />
          <div>
            <div className="text-xs text-muted-foreground">{t(lang, 'fb.avgScore')}</div>
            <div className="text-2xl font-bold">{avgScore} / 5</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <MessageSquare className="size-8 text-primary" />
          <div>
            <div className="text-xs text-muted-foreground">{t(lang, 'fb.totalFeedbacks')}</div>
            <div className="text-2xl font-bold">{items.length}</div>
          </div>
        </Card>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<MessageSquare className="size-12" />} title={t(lang, 'fb.noFeedbacks')} />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase">
                <tr>
                  <th className="p-3 text-start">{t(lang, 'fb.date')}</th>
                  <th className="p-3 text-start">{t(lang, 'fb.customer')}</th>
                  <th className="p-3 text-start">{t(lang, 'fb.score')}</th>
                  <th className="p-3 text-start">{t(lang, 'fb.outcome')}</th>
                  <th className="p-3 text-start">{t(lang, 'fb.note')}</th>
                  <th className="p-3 text-start">{t(lang, 'fb.nextAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((f) => (
                  <tr key={f.id} className="hover:bg-muted/30">
                    <td className="p-3 text-xs">{formatDate(f.createdAt, lang)}</td>
                    <td className="p-3 font-medium">{f.customer?.name}</td>
                    <td className="p-3">
                      <span className="font-bold text-yellow-600">{'★'.repeat(f.score)}{'☆'.repeat(5 - f.score)}</span>
                    </td>
                    <td className="p-3">
                      <Badge className={OUTCOME_COLORS[f.outcome]}>{t(lang, `fu.${f.outcome.toLowerCase()}`)}</Badge>
                    </td>
                    <td className="p-3 text-xs">{f.note || '—'}</td>
                    <td className="p-3 text-xs">{f.nextAction || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
