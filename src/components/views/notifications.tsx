'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatDateTime } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Bell, BellOff, CheckCheck } from 'lucide-react'

const SEVERITY_COLORS: Record<string, string> = {
  INFO: 'bg-sky-500 text-white',
  WARNING: 'bg-orange-500 text-white',
  CRITICAL: 'bg-red-600 text-white',
  HIGH: 'bg-orange-700 text-white',
}

export function NotificationsView() {
  const lang = useLang((s) => s.lang)
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/notifications')
      const data = await res.json()
      setItems(data)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      toast.success(t(lang, 'not.markedAllRead'))
      load()
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'not.title')} subtitle={t(lang, 'not.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const unreadCount = items.filter((i) => !i.read).length

  return (
    <div>
      <PageHeader
        title={t(lang, 'not.title')}
        subtitle={t(lang, 'not.subtitle')}
        actions={
          <Button variant="outline" onClick={markAllRead} disabled={unreadCount === 0}>
            <CheckCheck className="size-4" /> {t(lang, 'not.markAllRead')}
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={<BellOff className="size-12" />} title={t(lang, 'not.noNotifications')} />
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-3 flex items-start gap-3 ${!n.read ? 'bg-primary/5 border-primary/30' : ''}`}
            >
              <div className={`size-9 rounded-lg grid place-items-center shrink-0 ${SEVERITY_COLORS[n.severity] || 'bg-gray-500 text-white'}`}>
                <Bell className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="font-medium text-sm">{n.title}</div>
                  <Badge variant="secondary" className="text-xs">{t(lang, `not.${n.category.toLowerCase().replace(/_/g, '')}`)}</Badge>
                  {!n.read && <span className="size-2 rounded-full bg-primary" />}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                <div className="text-xs text-muted-foreground/70 mt-1">{formatDateTime(n.createdAt, lang)}</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
