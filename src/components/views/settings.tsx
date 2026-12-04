'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { ROLES } from '@/lib/constants'
import { PERMISSIONS, type Permission } from '@/lib/session'
import { PageHeader, SectionCard, Field } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import { Building2, Cog, Bell, Fingerprint, Wallet, Shield, AlertTriangle } from 'lucide-react'

const ALL_PERMS: Permission[] = [
  'dashboard.view', 'crm.view', 'intake.create', 'pos.use', 'ai.scan',
  'jobs.view', 'warranties.view', 'inventory.view', 'inventory.adjust',
  'purchases.view', 'purchases.create', 'hr.view', 'attendance.view',
  'payroll.view', 'payroll.run', 'followups.view', 'feedback.view',
  'notifications.view', 'reports.view', 'settings.manage', 'seed.run',
]

export function SettingsView() {
  const lang = useLang((s) => s.lang)
  const [settings, setSettings] = React.useState<Record<string, string>>({})
  const [resetOpen, setResetOpen] = React.useState(false)
  const [resetting, setResetting] = React.useState(false)

  const load = React.useCallback(async () => {
    const res = await fetch('/api/settings')
    const data = await res.json()
    setSettings(data)
  }, [])

  React.useEffect(() => { load() }, [load])

  const save = async () => {
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      toast.success(t(lang, 'set.saved'))
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  const setVal = (k: string, v: string) => setSettings({ ...settings, [k]: v })

  const reset = async () => {
    setResetting(true)
    try {
      const res = await fetch('/api/seed?mode=reset', { method: 'POST' })
      const data = await res.json()
      if (data.ok) {
        toast.success(t(lang, 'common.success'))
        setResetOpen(false)
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } finally {
      setResetting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title={t(lang, 'set.title')}
        subtitle={t(lang, 'set.subtitle')}
        actions={<Button onClick={save}>{t(lang, 'set.save')}</Button>}
      />

      <Tabs defaultValue="company">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="company"><Building2 className="size-3.5 me-1" /> {t(lang, 'set.company')}</TabsTrigger>
          <TabsTrigger value="automation"><Bell className="size-3.5 me-1" /> {t(lang, 'set.automation')}</TabsTrigger>
          <TabsTrigger value="biometric"><Fingerprint className="size-3.5 me-1" /> {t(lang, 'set.biometric')}</TabsTrigger>
          <TabsTrigger value="payroll"><Wallet className="size-3.5 me-1" /> {t(lang, 'set.payrollHr')}</TabsTrigger>
          <TabsTrigger value="rbac"><Shield className="size-3.5 me-1" /> {t(lang, 'set.rbac')}</TabsTrigger>
          <TabsTrigger value="danger"><AlertTriangle className="size-3.5 me-1" /> {t(lang, 'set.dangerZone')}</TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <SectionCard title={t(lang, 'set.company')}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t(lang, 'set.companyName')}><Input value={settings['company.name'] || ''} onChange={(e) => setVal('company.name', e.target.value)} /></Field>
              <Field label={t(lang, 'set.address')}><Input value={settings['company.address'] || ''} onChange={(e) => setVal('company.address', e.target.value)} /></Field>
              <Field label={t(lang, 'set.phone')}><Input value={settings['company.phone'] || ''} onChange={(e) => setVal('company.phone', e.target.value)} /></Field>
              <Field label={t(lang, 'set.email')}><Input value={settings['company.email'] || ''} onChange={(e) => setVal('company.email', e.target.value)} /></Field>
              <Field label={t(lang, 'set.currency')}><Input value={settings['company.currency'] || ''} onChange={(e) => setVal('company.currency', e.target.value)} /></Field>
              <Field label={t(lang, 'set.taxRate')}><Input type="number" value={settings['company.taxRate'] || ''} onChange={(e) => setVal('company.taxRate', e.target.value)} /></Field>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="automation">
          <SectionCard title={t(lang, 'set.automation')} description={t(lang, 'set.automationDesc')}>
            <div className="space-y-2">
              {['1', '2', '3'].map((n) => (
                <label key={n} className="flex items-center gap-2 p-2 rounded border cursor-pointer">
                  <Checkbox
                    checked={settings[`automation.followUp${n}`] === 'true'}
                    onCheckedChange={(v) => setVal(`automation.followUp${n}`, v ? 'true' : 'false')}
                  />
                  <span>{t(lang, `set.followUp${n}`)}</span>
                </label>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="biometric">
          <SectionCard title={t(lang, 'set.biometric')} description={t(lang, 'set.biometricDesc')}>
            <Field label={t(lang, 'att.webhookUrl')}>
              <Input value={settings['biometric.webhookUrl'] || '/api/biometric'} onChange={(e) => setVal('biometric.webhookUrl', e.target.value)} />
            </Field>
          </SectionCard>
        </TabsContent>

        <TabsContent value="payroll">
          <SectionCard title={t(lang, 'set.payrollHr')} description={t(lang, 'set.payrollDesc')}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t(lang, 'set.lateThreshold')}><Input type="number" value={settings['payroll.lateThreshold'] || ''} onChange={(e) => setVal('payroll.lateThreshold', e.target.value)} /></Field>
              <Field label={t(lang, 'set.overtimeThreshold')}><Input type="number" value={settings['payroll.overtimeThreshold'] || ''} onChange={(e) => setVal('payroll.overtimeThreshold', e.target.value)} /></Field>
              <Field label={t(lang, 'set.absencePenalty')}><Input type="number" value={settings['payroll.absencePenalty'] || ''} onChange={(e) => setVal('payroll.absencePenalty', e.target.value)} /></Field>
              <Field label={t(lang, 'set.tardinessPenalty')}><Input type="number" value={settings['payroll.tardinessPenalty'] || ''} onChange={(e) => setVal('payroll.tardinessPenalty', e.target.value)} /></Field>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="rbac">
          <SectionCard title={t(lang, 'set.rbac')} description={t(lang, 'set.rbacDesc')}>
            <Card className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 uppercase">
                  <tr>
                    <th className="p-2 text-start">{t(lang, 'common.role')}</th>
                    {ALL_PERMS.map((p) => (
                      <th key={p} className="p-2 text-center" title={p}>
                        <div className="rotate-[-45deg] origin-bottom-left whitespace-nowrap inline-block translate-y-2">
                          {p.replace(/\./g, '·')}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ROLES.map((r) => (
                    <tr key={r}>
                      <td className="p-2 font-medium">{t(lang, `role.${r}`)}</td>
                      {ALL_PERMS.map((p) => {
                        const has = PERMISSIONS[r].includes(p)
                        return (
                          <td key={p} className="p-2 text-center">
                            {has ? <span className="text-emerald-600 font-bold">✓</span> : <span className="text-muted-foreground">—</span>}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </SectionCard>
        </TabsContent>

        <TabsContent value="danger">
          <SectionCard title={t(lang, 'set.dangerZone')} description={t(lang, 'set.dangerZoneDesc')}>
            <div className="p-4 rounded border-2 border-red-300 bg-red-50 dark:bg-red-950/30">
              <div className="font-bold text-red-700 dark:text-red-400 mb-1">{t(lang, 'set.resetDb')}</div>
              <div className="text-sm text-red-600 dark:text-red-300 mb-3">{t(lang, 'set.resetDbDesc')}</div>
              <Button variant="destructive" onClick={() => setResetOpen(true)}>
                <AlertTriangle className="size-4" /> {t(lang, 'set.resetDb')}
              </Button>
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(lang, 'set.resetDb')}</DialogTitle>
            <DialogDescription>{t(lang, 'set.resetConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResetOpen(false)} disabled={resetting}>{t(lang, 'common.cancel')}</Button>
            <Button variant="destructive" onClick={reset} disabled={resetting}>
              {resetting ? t(lang, 'common.loading') : t(lang, 'set.resetDb')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
