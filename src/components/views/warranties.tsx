'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/constants'
import { PageHeader, EmptyState, LoadingSkeleton, StatusBadge } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, Printer } from 'lucide-react'

export function WarrantiesView() {
  const lang = useLang((s) => s.lang)
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch('/api/warranties').then((r) => r.json()).then((d) => {
      setItems(d)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'war.title')} subtitle={t(lang, 'war.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const now = new Date()

  return (
    <div>
      <PageHeader title={t(lang, 'war.title')} subtitle={t(lang, 'war.subtitle')} />

      {items.length === 0 ? (
        <EmptyState icon={<ShieldCheck className="size-12" />} title={t(lang, 'war.noWarranties')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((w) => {
            const expires = new Date(w.expiresAt)
            const daysLeft = Math.ceil((expires.getTime() - now.getTime()) / (24 * 3600 * 1000))
            const expired = daysLeft < 0
            const soon = daysLeft >= 0 && daysLeft <= 30
            return (
              <Card key={w.id} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="size-10 rounded-lg bg-primary/10 grid place-items-center">
                    <ShieldCheck className="size-5 text-primary" />
                  </div>
                  {expired ? (
                    <Badge variant="destructive">{t(lang, 'war.expired')}</Badge>
                  ) : soon ? (
                    <Badge className="bg-orange-500 text-white">{t(lang, 'war.expiringSoon')}</Badge>
                  ) : (
                    <Badge className="bg-emerald-500 text-white">{t(lang, 'war.active')}</Badge>
                  )}
                </div>
                <div className="font-mono font-bold text-sm">{w.serialNumber}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {w.jobOrder?.customer?.name} · {w.jobOrder?.vehicle?.make} {w.jobOrder?.vehicle?.model}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div>
                    <div className="text-muted-foreground">{t(lang, 'war.serviceType')}</div>
                    <div className="font-medium">{w.serviceType}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">{t(lang, 'war.issuedAt')}</div>
                    <div className="font-medium">{formatDate(w.issuedAt, lang)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">{t(lang, 'war.expiresAt')}</div>
                    <div className="font-medium">{formatDate(w.expiresAt, lang)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">{t(lang, 'war.daysLeft')}</div>
                    <div className={`font-bold ${expired ? 'text-red-600' : soon ? 'text-orange-600' : 'text-emerald-600'}`}>
                      {expired ? 0 : daysLeft}
                    </div>
                  </div>
                </div>
                {w.terms && <div className="text-xs text-muted-foreground mt-2">{w.terms}</div>}
                <Button size="sm" variant="ghost" className="w-full mt-2 no-print" onClick={() => window.print()}>
                  <Printer className="size-4" /> {t(lang, 'war.print')}
                </Button>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
