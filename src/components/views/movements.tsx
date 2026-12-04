'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatDateTime, formatCurrency } from '@/lib/constants'
import { PageHeader, EmptyState, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeftRight } from 'lucide-react'

const TYPE_COLORS: Record<string, string> = {
  IN: 'bg-emerald-500 text-white',
  OUT: 'bg-red-500 text-white',
  ADJUST: 'bg-orange-500 text-white',
  RETURN: 'bg-sky-500 text-white',
}

export function MovementsView() {
  const lang = useLang((s) => s.lang)
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch('/api/movements').then((r) => r.json()).then((d) => {
      setItems(d)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'mov.title')} subtitle={t(lang, 'mov.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title={t(lang, 'mov.title')} subtitle={t(lang, 'mov.subtitle')} />

      {items.length === 0 ? (
        <EmptyState icon={<ArrowLeftRight className="size-12" />} title={t(lang, 'mov.noMovements')} />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase">
                <tr>
                  <th className="p-3 text-start">{t(lang, 'mov.date')}</th>
                  <th className="p-3 text-start">{t(lang, 'mov.item')}</th>
                  <th className="p-3 text-start">{t(lang, 'mov.type')}</th>
                  <th className="p-3 text-end">{t(lang, 'mov.qty')}</th>
                  <th className="p-3 text-end">{t(lang, 'mov.unitCost')}</th>
                  <th className="p-3 text-start">{t(lang, 'mov.refType')}</th>
                  <th className="p-3 text-start">{t(lang, 'mov.note')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30">
                    <td className="p-3 text-xs">{formatDateTime(m.createdAt, lang)}</td>
                    <td className="p-3 font-medium">{m.inventoryItem?.name} <span className="text-xs text-muted-foreground font-mono">{m.inventoryItem?.sku}</span></td>
                    <td className="p-3">
                      <Badge className={TYPE_COLORS[m.type]}>{t(lang, `mov.${m.type.toLowerCase()}`)}</Badge>
                    </td>
                    <td className="p-3 text-end font-bold">{m.qty}</td>
                    <td className="p-3 text-end">{formatCurrency(m.unitCost, lang)}</td>
                    <td className="p-3 text-xs">{m.refType || '—'}</td>
                    <td className="p-3 text-xs text-muted-foreground">{m.note || '—'}</td>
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
