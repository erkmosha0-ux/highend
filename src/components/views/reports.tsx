'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate, COMPANY } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Logo } from '@/components/app/logo'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { Printer, BarChart3 } from 'lucide-react'

export function ReportsView() {
  const lang = useLang((s) => s.lang)
  const [report, setReport] = React.useState<any | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [from, setFrom] = React.useState('')
  const [to, setTo] = React.useState('')

  const load = React.useCallback(async () => {
    try {
      const qs = new URLSearchParams()
      if (from) qs.set('from', from)
      if (to) qs.set('to', to)
      const res = await fetch(`/api/reports?${qs.toString()}`)
      const data = await res.json()
      setReport(data)
    } finally {
      setLoading(false)
    }
  }, [from, to])

  React.useEffect(() => { load() }, [load])

  if (loading || !report) {
    return (
      <div>
        <PageHeader title={t(lang, 'rep.title')} subtitle={t(lang, 'rep.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const s = report.summary
  const catData = (report.byCategory || []).map((c: any) => ({
    name: t(lang, `cat.${c.category}`),
    revenue: Math.round(c.revenue),
    count: c.count,
  }))

  return (
    <div>
      <PageHeader
        title={t(lang, 'rep.title')}
        subtitle={t(lang, 'rep.subtitle')}
        actions={
          <div className="flex gap-2 items-center no-print">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" /> {t(lang, 'rep.print')}
            </Button>
          </div>
        }
      />

      <div className="print-area space-y-4">
        {/* Header (printable) */}
        <div className="hidden print:block flex items-center gap-3 border-b-2 border-primary pb-3 mb-4">
          <Logo size={56} />
          <div>
            <div className="text-xl font-bold">{COMPANY.name}</div>
            <div className="text-xs text-gray-600">{lang === 'ar' ? COMPANY.addressAr : COMPANY.address}</div>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{t(lang, 'rep.totalRevenue')}</div>
            <div className="text-xl font-bold text-primary">{formatCurrency(s.revenue, lang)}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{t(lang, 'rep.totalCost')}</div>
            <div className="text-xl font-bold text-red-600">{formatCurrency(s.cost, lang)}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{t(lang, 'rep.totalProfit')}</div>
            <div className="text-xl font-bold text-emerald-600">{formatCurrency(s.profit, lang)}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{t(lang, 'rep.grossMargin')}</div>
            <div className="text-xl font-bold">{s.margin}%</div>
          </Card>
        </div>

        {/* By category chart */}
        <SectionCard title={t(lang, 'rep.byCategory')}>
          {catData.length === 0 ? (
            <EmptyState title={t(lang, 'rep.noData')} />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={catData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: any) => formatCurrency(v, lang)} />
                <Bar dataKey="revenue" fill="#2b3674" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        {/* Top customers */}
        <SectionCard title={t(lang, 'rep.topCustomers')}>
          {(report.topCustomers || []).length === 0 ? (
            <EmptyState title={t(lang, 'rep.noData')} />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr><th className="p-2 text-start">#</th><th className="p-2 text-start">{t(lang, 'fb.customer')}</th><th className="p-2 text-end">{t(lang, 'crm.totalVisits')}</th><th className="p-2 text-end">{t(lang, 'crm.totalSpent')}</th></tr>
              </thead>
              <tbody className="divide-y">
                {report.topCustomers.map((c: any, i: number) => (
                  <tr key={i}>
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2 font-medium">{c.name}</td>
                    <td className="p-2 text-end">{c.visits}</td>
                    <td className="p-2 text-end font-bold">{formatCurrency(c.total, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        {/* Top services */}
        <SectionCard title={t(lang, 'rep.topServices')}>
          {(report.topServices || []).length === 0 ? (
            <EmptyState title={t(lang, 'rep.noData')} />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr><th className="p-2 text-start">#</th><th className="p-2 text-start">{t(lang, 'inv.name')}</th><th className="p-2 text-end">{t(lang, 'common.qty')}</th><th className="p-2 text-end">{t(lang, 'common.total')}</th></tr>
              </thead>
              <tbody className="divide-y">
                {report.topServices.map((s: any, i: number) => (
                  <tr key={i}>
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2 font-medium">{s.name}</td>
                    <td className="p-2 text-end">{s.count}</td>
                    <td className="p-2 text-end font-bold">{formatCurrency(s.total, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        {/* Payroll summary + Inventory valuation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title={t(lang, 'rep.payrollSummary')}>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'pay.employee')}s</span><span>{report.payrollSummary.count}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'pay.baseSalary')}</span><span>{formatCurrency(report.payrollSummary.totalBase, lang)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'pay.commissions')}</span><span>{formatCurrency(report.payrollSummary.totalCommissions, lang)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'pay.advances')}</span><span>{formatCurrency(report.payrollSummary.totalAdvances, lang)}</span></div>
              <div className="flex justify-between font-bold border-t pt-1"><span>{t(lang, 'pay.netPay')}</span><span className="text-primary">{formatCurrency(report.payrollSummary.totalNet, lang)}</span></div>
            </div>
          </SectionCard>

          <SectionCard title={t(lang, 'rep.inventoryValuation')}>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'inv.name')}s</span><span>{report.inventoryValuation.itemCount}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'inv.lowStock')}</span><span className="text-orange-600">{report.inventoryValuation.lowStockCount}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'inv.unitCost')} × {t(lang, 'inv.stock')}</span><span>{formatCurrency(report.inventoryValuation.totalValue, lang)}</span></div>
              <div className="flex justify-between font-bold border-t pt-1"><span>{t(lang, 'inv.salePrice')} × {t(lang, 'inv.stock')}</span><span className="text-primary">{formatCurrency(report.inventoryValuation.totalRetail, lang)}</span></div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
