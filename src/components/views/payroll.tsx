'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Wallet, Play, Printer } from 'lucide-react'

export function PayrollView() {
  const lang = useLang((s) => s.lang)
  const [data, setData] = React.useState<{ payslips: any[]; preview: any } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [periodStart, setPeriodStart] = React.useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10)
  })
  const [periodEnd, setPeriodEnd] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [running, setRunning] = React.useState(false)

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/payroll?periodStart=${periodStart}&periodEnd=${periodEnd}`)
      const d = await res.json()
      setData(d)
    } finally {
      setLoading(false)
    }
  }, [periodStart, periodEnd])

  React.useEffect(() => { load() }, [load])

  const run = async () => {
    setRunning(true)
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periodStart, periodEnd }),
      })
      const d = await res.json()
      if (d.payslips) {
        toast.success(t(lang, 'common.success') + ` · ${d.payslips.length}`)
        load()
      } else {
        toast.error(d.error || t(lang, 'common.error'))
      }
    } finally {
      setRunning(false)
    }
  }

  if (loading || !data) {
    return (
      <div>
        <PageHeader title={t(lang, 'pay.title')} subtitle={t(lang, 'pay.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const rows = data.payslips?.length ? data.payslips : data.preview?.rows || []
  const totalNet = rows.reduce((s, r) => s + (r.netPay || r.netPay === 0 ? r.netPay : 0), 0)

  return (
    <div>
      <PageHeader
        title={t(lang, 'pay.title')}
        subtitle={t(lang, 'pay.subtitle')}
        actions={
          <div className="flex gap-2 items-center">
            <Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} className="w-40" />
            <span>—</span>
            <Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} className="w-40" />
            <Button onClick={run} disabled={running}>
              <Play className="size-4" /> {t(lang, 'pay.run')}
            </Button>
          </div>
        }
      />

      <div className="mb-4 p-3 rounded bg-muted/40 text-xs">{t(lang, 'pay.formula')}</div>

      <SectionCard title={t(lang, 'pay.preview')} description={`${t(lang, 'common.total')}: ${formatCurrency(totalNet, lang)}`}>
        {rows.length === 0 ? (
          <EmptyState icon={<Wallet className="size-12" />} title={t(lang, 'common.noData')} />
        ) : (
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 uppercase">
                  <tr>
                    <th className="p-2 text-start">{t(lang, 'pay.employee')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.baseSalary')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.overtime')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.commissions')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.tardiness')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.advances')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.absence')}</th>
                    <th className="p-2 text-end">{t(lang, 'pay.netPay')}</th>
                    <th className="p-2 text-start">{t(lang, 'pay.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="p-2 font-medium">{r.employee?.fullName || '—'}</td>
                      <td className="p-2 text-end">{formatCurrency(r.baseSalary, lang)}</td>
                      <td className="p-2 text-end">{formatCurrency(r.overtimePay, lang)}</td>
                      <td className="p-2 text-end">{formatCurrency(r.commissions, lang)}</td>
                      <td className="p-2 text-end text-red-600">−{formatCurrency(r.tardinessPenalty, lang)}</td>
                      <td className="p-2 text-end text-red-600">−{formatCurrency(r.advances, lang)}</td>
                      <td className="p-2 text-end text-red-600">−{formatCurrency(r.absencePenalty, lang)}</td>
                      <td className="p-2 text-end font-bold text-primary">{formatCurrency(r.netPay, lang)}</td>
                      <td className="p-2">
                        <Badge variant="secondary">{t(lang, `pay.${(r.status || 'draft').toLowerCase()}`)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </SectionCard>
    </div>
  )
}
