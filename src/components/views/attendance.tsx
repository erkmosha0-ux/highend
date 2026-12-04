'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatDateTime } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Fingerprint, Activity, Send, Cpu } from 'lucide-react'

export function AttendanceView() {
  const lang = useLang((s) => s.lang)
  const [records, setRecords] = React.useState<any[]>([])
  const [employees, setEmployees] = React.useState<any[]>([])
  const [devices, setDevices] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [empId, setEmpId] = React.useState('')
  const [payload, setPayload] = React.useState(JSON.stringify({
    data: { userPin: '1', deviceSN: 'ZK-001', recordTime: new Date().toISOString() },
  }, null, 2))

  const load = React.useCallback(async () => {
    try {
      const [aRes, eRes, dRes] = await Promise.all([
        fetch('/api/attendance'),
        fetch('/api/employees'),
        fetch('/api/biometric'),
      ])
      const [a, e, d] = await Promise.all([aRes.json(), eRes.json(), dRes.json()])
      setRecords(a)
      setEmployees(e)
      setDevices(d)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const checkIn = async () => {
    if (!empId) {
      toast.error(t(lang, 'ui.validation.required'))
      return
    }
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: empId, source: 'MANUAL' }),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.created'))
        load()
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  const simulate = async () => {
    try {
      const res = await fetch('/api/biometric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      })
      const data = await res.json()
      if (data.ok) {
        toast.success(`${data.action} · ${data.brand} · ${data.deviceSn || ''}`)
        load()
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'att.title')} subtitle={t(lang, 'att.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/biometric` : '/api/biometric'

  return (
    <div>
      <PageHeader title={t(lang, 'att.title')} subtitle={t(lang, 'att.subtitle')} />

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">{t(lang, 'att.today')}</TabsTrigger>
          <TabsTrigger value="devices">{t(lang, 'att.devices')}</TabsTrigger>
          <TabsTrigger value="webhook">{t(lang, 'att.webhookSetup')}</TabsTrigger>
          <TabsTrigger value="simulator">{t(lang, 'att.simulator')}</TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <SectionCard title={t(lang, 'att.today')} className="lg:col-span-1">
              <Field label={t(lang, 'att.employee')}>
                <Select value={empId} onValueChange={setEmpId}>
                  <SelectTrigger><SelectValue placeholder={t(lang, 'att.employee')} /></SelectTrigger>
                  <SelectContent>
                    {employees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Button className="w-full mt-3" onClick={checkIn}>
                <Fingerprint className="size-4" /> {t(lang, 'att.checkIn')}
              </Button>
            </SectionCard>

            <SectionCard title={`${t(lang, 'att.today')} (${records.length})`} className="lg:col-span-2">
              {records.length === 0 ? (
                <EmptyState icon={<Activity className="size-10" />} title={t(lang, 'common.noData')} />
              ) : (
                <div className="max-h-96 overflow-y-auto custom-scroll">
                  <table className="w-full text-sm">
                    <thead className="text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="p-2 text-start">{t(lang, 'att.employee')}</th>
                        <th className="p-2 text-start">{t(lang, 'att.checkIn')}</th>
                        <th className="p-2 text-start">{t(lang, 'att.checkOut')}</th>
                        <th className="p-2 text-start">{t(lang, 'att.source')}</th>
                        <th className="p-2 text-start">{t(lang, 'att.status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {records.map((r) => (
                        <tr key={r.id}>
                          <td className="p-2 font-medium">{r.employee?.fullName}</td>
                          <td className="p-2 text-xs">{formatDateTime(r.checkIn, lang)}</td>
                          <td className="p-2 text-xs">{r.checkOut ? formatDateTime(r.checkOut, lang) : '—'}</td>
                          <td className="p-2"><Badge variant="secondary">{r.source}</Badge></td>
                          <td className="p-2">
                            <span className={`status-badge status-${r.status}`}>{t(lang, `att.${r.status.toLowerCase()}`)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="devices">
          <SectionCard title={t(lang, 'att.devices')}>
            {devices.length === 0 ? (
              <EmptyState icon={<Cpu className="size-10" />} title={t(lang, 'common.noData')} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {devices.map((d) => (
                  <Card key={d.id} className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-bold">{d.name}</div>
                      <Badge variant={d.active ? 'default' : 'secondary'}>{d.brand}</Badge>
                    </div>
                    <div className="text-xs space-y-1">
                      <div><span className="text-muted-foreground">{t(lang, 'att.serial')}:</span> {d.serial}</div>
                      <div><span className="text-muted-foreground">{t(lang, 'att.pushMode')}:</span> {d.pushMode}</div>
                      <div><span className="text-muted-foreground">{t(lang, 'att.lastSync')}:</span> {d.lastSyncAt ? formatDateTime(d.lastSyncAt, lang) : '—'}</div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="webhook">
          <SectionCard title={t(lang, 'att.webhookUrl')} description={t(lang, 'att.webhookHint')}>
            <div className="p-3 rounded bg-muted/40 font-mono text-sm break-all">{webhookUrl}</div>
            <div className="mt-3 text-xs text-muted-foreground space-y-2">
              <div className="font-semibold">{t(lang, 'common.details')}:</div>
              <div>ZKTeco ADMS: <code>{'{ "data": { "userPin": "1", "deviceSN": "ZK-001", "recordTime": "..." } }'}</code></div>
              <div>Hikvision: <code>{'{ "employeeNoString": "1", "deviceSerial": "...", "eventTime": "..." }'}</code></div>
              <div>Generic: <code>{'{ "userPin": "1", "deviceSn": "ZK-001", "time": "..." }'}</code></div>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="simulator">
          <SectionCard title={t(lang, 'att.simulator')} description={t(lang, 'att.webhookHint')}>
            <Field label={t(lang, 'att.payload')}>
              <Textarea rows={8} value={payload} onChange={(e) => setPayload(e.target.value)} className="font-mono text-xs" />
            </Field>
            <Button className="mt-3" onClick={simulate}>
              <Send className="size-4" /> {t(lang, 'att.send')}
            </Button>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  )
}
