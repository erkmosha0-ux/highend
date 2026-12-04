'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate, ROLES } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { UserCog, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react'

export function HrView() {
  const lang = useLang((s) => s.lang)
  const [emps, setEmps] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [open, setOpen] = React.useState(false)
  const [form, setForm] = React.useState({
    employeeCode: '', fullName: '', role: 'STAFF', phone: '', email: '',
    nationalId: '', nationalIdExpiry: '', workPermitExpiry: '', contractExpiry: '',
    baseSalary: 0, hourlyRate: 0, overtimeRate: 0, hireDate: '',
    shiftStart: '09:00', shiftEnd: '18:00', biometricUid: '',
  })

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/employees')
      const data = await res.json()
      setEmps(data)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const create = async () => {
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.created'))
        setOpen(false)
        setForm({ employeeCode: '', fullName: '', role: 'STAFF', phone: '', email: '', nationalId: '', nationalIdExpiry: '', workPermitExpiry: '', contractExpiry: '', baseSalary: 0, hourlyRate: 0, overtimeRate: 0, hireDate: '', shiftStart: '09:00', shiftEnd: '18:00', biometricUid: '' })
        load()
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  const complianceFor = (e: any) => {
    const now = new Date()
    const in30 = new Date(now.getTime() + 30 * 24 * 3600 * 1000)
    const items: { label: string; date: string | null; state: 'ok' | 'soon' | 'expired' | 'n/a' }[] = [
      { label: 'nationalIdExpiry', date: e.nationalIdExpiry, state: 'n/a' },
      { label: 'workPermitExpiry', date: e.workPermitExpiry, state: 'n/a' },
      { label: 'contractExpiry', date: e.contractExpiry, state: 'n/a' },
    ]
    return items.map((it) => {
      if (!it.date) return { ...it, state: 'n/a' }
      const d = new Date(it.date)
      if (d < now) return { ...it, state: 'expired' }
      if (d <= in30) return { ...it, state: 'soon' }
      return { ...it, state: 'ok' }
    })
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'hr.title')} subtitle={t(lang, 'hr.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t(lang, 'hr.title')}
        subtitle={t(lang, 'hr.subtitle')}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> {t(lang, 'hr.newEmployee')}
          </Button>
        }
      />

      {emps.length === 0 ? (
        <EmptyState icon={<UserCog className="size-12" />} title={t(lang, 'common.noData')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {emps.map((e) => {
            const comp = complianceFor(e)
            return (
              <Card key={e.id} className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="size-11 rounded-full bg-primary/15 text-primary grid place-items-center font-bold">
                      {e.fullName?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold">{e.fullName}</div>
                      <div className="text-xs text-muted-foreground">{e.employeeCode} · {t(lang, `role.${e.role}`)}</div>
                    </div>
                  </div>
                  <Badge variant={e.active ? 'default' : 'secondary'}>
                    {e.active ? t(lang, 'hr.active') : t(lang, 'hr.inactive')}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                  <div><div className="text-muted-foreground">{t(lang, 'hr.phone')}</div><div className="font-medium">{e.phone || '—'}</div></div>
                  <div><div className="text-muted-foreground">{t(lang, 'hr.baseSalary')}</div><div className="font-bold">{formatCurrency(e.baseSalary, lang)}</div></div>
                  <div><div className="text-muted-foreground">{t(lang, 'hr.shift')}</div><div className="font-medium">{e.shiftStart} - {e.shiftEnd}</div></div>
                  <div><div className="text-muted-foreground">{t(lang, 'hr.hireDate')}</div><div className="font-medium">{formatDate(e.hireDate, lang)}</div></div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {comp.map((c, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className={
                        c.state === 'expired' ? 'bg-red-100 text-red-700' :
                        c.state === 'soon' ? 'bg-orange-100 text-orange-700' :
                        c.state === 'ok' ? 'bg-emerald-100 text-emerald-700' :
                        ''
                      }
                    >
                      {c.state === 'expired' && <AlertTriangle className="size-3 me-1" />}
                      {c.state === 'ok' && <CheckCircle2 className="size-3 me-1" />}
                      {t(lang, `hr.${c.label}`)}
                    </Badge>
                  ))}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scroll">
          <DialogHeader>
            <DialogTitle>{t(lang, 'hr.newEmployee')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t(lang, 'hr.code')} required><Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.fullName')} required><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.role')}>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>{t(lang, `role.${r}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t(lang, 'hr.phone')}><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.email')}><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.nationalId')}><Input value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.nationalIdExpiry')}><Input type="date" value={form.nationalIdExpiry} onChange={(e) => setForm({ ...form, nationalIdExpiry: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.workPermitExpiry')}><Input type="date" value={form.workPermitExpiry} onChange={(e) => setForm({ ...form, workPermitExpiry: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.contractExpiry')}><Input type="date" value={form.contractExpiry} onChange={(e) => setForm({ ...form, contractExpiry: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.hireDate')}><Input type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.baseSalary')}><Input type="number" value={form.baseSalary} onChange={(e) => setForm({ ...form, baseSalary: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'hr.hourlyRate')}><Input type="number" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'hr.overtimeRate')}><Input type="number" value={form.overtimeRate} onChange={(e) => setForm({ ...form, overtimeRate: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'hr.biometricUid')}><Input type="number" value={form.biometricUid} onChange={(e) => setForm({ ...form, biometricUid: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.shift') + ' (بداية)'}><Input type="time" value={form.shiftStart} onChange={(e) => setForm({ ...form, shiftStart: e.target.value })} /></Field>
            <Field label={t(lang, 'hr.shift') + ' (نهاية)'}><Input type="time" value={form.shiftEnd} onChange={(e) => setForm({ ...form, shiftEnd: e.target.value })} /></Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t(lang, 'common.cancel')}</Button>
            <Button onClick={create}>{t(lang, 'common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
