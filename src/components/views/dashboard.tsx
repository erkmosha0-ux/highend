'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate } from '@/lib/constants'
import { PageHeader, StatCard, SectionCard, EmptyState, StatusBadge, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts'
import {
  TrendingUp, Wrench, Users, Car, AlertTriangle, ShieldCheck, Bell, Fingerprint,
  DollarSign, Activity,
} from 'lucide-react'

interface DashData {
  kpi: {
    revenueToday: number; revenueMonth: number; revenueTotal: number
    jobs: number; customers: number; vehicles: number; pendingJobs: number
    lowStockCount: number; activeWarranties: number; followUpsToday: number
    presentToday: number; totalEmployees: number; avgJobValue: number
    completionRate: number
  }
  charts: { revenueCost: any[]; serviceMix: any[] }
  recentJobs: any[]
  lowStock: any[]
  compliance: any[]
  followUpsToday: any[]
}

const PIE_COLORS = ['#2b3674', '#007a55', '#c70036', '#5c6f8a', '#8fa3c8']

export function Dashboard() {
  const lang = useLang((s) => s.lang)
  const [data, setData] = React.useState<DashData | null>(null)
  const [loading, setLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' })
      const d = await res.json()
      setData(d)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  if (loading || !data) {
    return (
      <div>
        <PageHeader title={t(lang, 'dash.title')} subtitle={t(lang, 'dash.subtitle')} />
        <LoadingSkeleton rows={6} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title={t(lang, 'dash.title')} subtitle={t(lang, 'dash.subtitle')} />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
        <StatCard label={t(lang, 'dash.kpi.revenueMonth')} value={formatCurrency(data.kpi.revenueMonth, lang)} icon={<DollarSign className="size-5" />} accent="orange" />
        <StatCard label={t(lang, 'dash.kpi.jobs')} value={data.kpi.jobs} icon={<Wrench className="size-5" />} accent="olive" />
        <StatCard label={t(lang, 'dash.kpi.customers')} value={data.kpi.customers} icon={<Users className="size-5" />} accent="blue" />
        <StatCard label={t(lang, 'dash.kpi.vehicles')} value={data.kpi.vehicles} icon={<Car className="size-5" />} accent="gray" />
        <StatCard label={t(lang, 'dash.kpi.pendingJobs')} value={data.kpi.pendingJobs} icon={<Activity className="size-5" />} accent="orange" />
        <StatCard label={t(lang, 'dash.kpi.lowStock')} value={data.kpi.lowStockCount} icon={<AlertTriangle className="size-5" />} accent="red" />
        <StatCard label={t(lang, 'dash.kpi.warranties')} value={data.kpi.activeWarranties} icon={<ShieldCheck className="size-5" />} accent="olive" />
        <StatCard label={t(lang, 'dash.kpi.attendance')} value={`${data.kpi.presentToday} / ${data.kpi.totalEmployees}`} icon={<Fingerprint className="size-5" />} accent="blue" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <SectionCard title={t(lang, 'dash.charts.revenue')} className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.charts.revenueCost}>
              <defs>
                <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2b3674" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2b3674" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gCost" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c70036" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#c70036" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: any) => formatCurrency(v, lang)} />
              <Area type="monotone" dataKey="revenue" stroke="#2b3674" strokeWidth={2} fill="url(#gRev)" name={t(lang, 'dash.charts.revenue')} />
              <Area type="monotone" dataKey="cost" stroke="#c70036" strokeWidth={2} fill="url(#gCost)" name={t(lang, 'dash.charts.cost')} />
            </AreaChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title={t(lang, 'dash.charts.serviceMix')}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data.charts.serviceMix}
                dataKey="value"
                nameKey="name"
                outerRadius={90}
                label={(e: any) => t(lang, `cat.${e.name}`)}
              >
                {data.charts.serviceMix.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: any) => formatCurrency(v, lang)} />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      {/* Recent + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title={t(lang, 'dash.recentJobs')} className="lg:col-span-2" bodyClassName="p-0">
          <div className="divide-y">
            {data.recentJobs.length === 0 ? (
              <EmptyState title={t(lang, 'dash.noJobs')} />
            ) : (
              data.recentJobs.map((j) => (
                <div key={j.id} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <div className="font-medium">{j.jobNo}</div>
                    <div className="text-xs text-muted-foreground">
                      {j.customer} · {j.vehicle}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={j.status} />
                    <div className="font-bold text-primary">{formatCurrency(j.total, lang)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard title={t(lang, 'dash.lowStock')}>
          <div className="space-y-2">
            {data.lowStock.length === 0 ? (
              <EmptyState title={t(lang, 'dash.noAlerts')} />
            ) : (
              data.lowStock.slice(0, 6).map((i) => (
                <div key={i.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-xs text-muted-foreground">{i.sku}</div>
                  </div>
                  <div className="text-red-600 font-bold">
                    {i.stockQty} / {i.reorderLevel} {i.unit}
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      {/* Compliance + Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <SectionCard title={t(lang, 'dash.compliance')}>
          {data.compliance.length === 0 ? (
            <EmptyState title={t(lang, 'dash.noAlerts')} />
          ) : (
            <div className="space-y-2">
              {data.compliance.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-sm p-2 rounded bg-muted/40">
                  <div>
                    <div className="font-medium">{c.employee}</div>
                    <div className="text-xs text-muted-foreground">{t(lang, `hr.${c.field}`)}</div>
                  </div>
                  <div className={c.expired ? 'text-red-600' : 'text-orange-600'}>
                    {formatDate(c.date, lang)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t(lang, 'dash.followUpsToday')}>
          {data.followUpsToday.length === 0 ? (
            <EmptyState title={t(lang, 'dash.noAlerts')} />
          ) : (
            <div className="space-y-2">
              {data.followUpsToday.map((f) => (
                <div key={f.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/40">
                  <div>
                    <div className="font-medium">{f.customer}</div>
                    <div className="text-xs text-muted-foreground">{t(lang, `fu.${f.type.toLowerCase()}`)}</div>
                  </div>
                  <StatusBadge status={f.priority} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
