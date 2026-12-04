'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, JOB_STATUS } from '@/lib/constants'
import { PageHeader, SectionCard, Field, EmptyState, StatusBadge } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { ShoppingCart, Plus, X } from 'lucide-react'

export function PosView() {
  const lang = useLang((s) => s.lang)
  const [customers, setCustomers] = React.useState<any[]>([])
  const [vehicles, setVehicles] = React.useState<any[]>([])
  const [services, setServices] = React.useState<any[]>([])
  const [customerId, setCustomerId] = React.useState('')
  const [vehicleId, setVehicleId] = React.useState('')
  const [lines, setLines] = React.useState<any[]>([])
  const [discount, setDiscount] = React.useState(0)
  const [paymentMethod, setPaymentMethod] = React.useState('CASH')
  const [note, setNote] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  React.useEffect(() => {
    Promise.all([fetch('/api/customers'), fetch('/api/vehicles'), fetch('/api/services')])
      .then((rs) => Promise.all(rs.map((r) => r.json())))
      .then(([c, v, s]) => {
        setCustomers(c)
        setVehicles(v)
        setServices(s)
      })
  }, [])

  const customerVehicles = vehicles.filter((v) => !customerId || v.customerId === customerId)
  const subtotal = lines.reduce((s, l) => s + l.total, 0)
  const total = subtotal - discount

  const addLine = (svc: any) => {
    setLines((prev) => [
      ...prev,
      {
        serviceId: svc.id,
        description: svc.name,
        qty: 1,
        unitPrice: svc.defaultPrice,
        discount: 0,
        total: svc.defaultPrice,
        technicianCommission: Math.round(svc.defaultPrice * 0.06),
        salesCommission: Math.round(svc.defaultPrice * 0.03),
      },
    ])
  }

  const updateLine = (idx: number, patch: any) => {
    setLines((prev) => prev.map((l, i) => {
      if (i !== idx) return l
      const next = { ...l, ...patch }
      next.total = next.qty * next.unitPrice - (next.discount || 0)
      return next
    }))
  }

  const submit = async () => {
    if (!customerId || !vehicleId) {
      toast.error(t(lang, 'ui.validation.required'))
      return
    }
    if (lines.length === 0) {
      toast.error(t(lang, 'pos.empty'))
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId,
          vehicleId,
          lines,
          discount,
          tax: 0,
          paymentMethod,
          paymentStatus: 'PAID',
          paidAmount: total,
          note,
          status: 'PENDING',
        }),
      })
      const data = await res.json()
      if (data.jobNo) {
        toast.success(t(lang, 'common.success') + ' · ' + data.jobNo)
        setCustomerId('')
        setVehicleId('')
        setLines([])
        setDiscount(0)
        setNote('')
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader title={t(lang, 'pos.title')} subtitle={t(lang, 'pos.subtitle')} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <SectionCard title={t(lang, 'pos.selectCustomer')}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t(lang, 'pos.selectCustomer')}>
                <Select value={customerId} onValueChange={(v) => { setCustomerId(v); setVehicleId('') }}>
                  <SelectTrigger><SelectValue placeholder={t(lang, 'pos.selectCustomer')} /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name} · {c.phone}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={t(lang, 'pos.selectVehicle')}>
                <Select value={vehicleId} onValueChange={setVehicleId} disabled={!customerId}>
                  <SelectTrigger><SelectValue placeholder={t(lang, 'pos.selectVehicle')} /></SelectTrigger>
                  <SelectContent>
                    {customerVehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.make} {v.model} · {v.licensePlate}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </SectionCard>

          <SectionCard title={t(lang, 'pos.addService')}>
            <div className="flex flex-wrap gap-2 mb-3">
              {services.filter((s) => s.active !== false).map((s) => (
                <Button key={s.id} variant="outline" size="sm" onClick={() => addLine(s)}>
                  <Plus className="size-3" /> {s.name}
                </Button>
              ))}
            </div>
            {lines.length === 0 ? (
              <EmptyState icon={<ShoppingCart className="size-10" />} title={t(lang, 'pos.empty')} />
            ) : (
              <div className="space-y-2">
                {lines.map((l, i) => (
                  <Card key={i} className="p-3 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-12 md:col-span-5 text-sm font-medium">{l.description}</div>
                    <div className="col-span-3 md:col-span-2">
                      <Input type="number" value={l.qty} onChange={(e) => updateLine(i, { qty: Number(e.target.value) })} className="h-8" />
                    </div>
                    <div className="col-span-4 md:col-span-2">
                      <Input type="number" value={l.unitPrice} onChange={(e) => updateLine(i, { unitPrice: Number(e.target.value) })} className="h-8" />
                    </div>
                    <div className="col-span-4 md:col-span-2 text-end font-bold">{formatCurrency(l.total, lang)}</div>
                    <div className="col-span-1 text-end">
                      <Button size="icon" variant="ghost" onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}>
                        <X className="size-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </SectionCard>

          <Field label={t(lang, 'common.notes')}>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </Field>
        </div>

        {/* Cart */}
        <div>
          <SectionCard title={t(lang, 'pos.totals')}>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">{t(lang, 'common.subtotal')}</span><span>{formatCurrency(subtotal, lang)}</span></div>
              <Field label={t(lang, 'pos.discount')}>
                <Input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="h-8" />
              </Field>
              <Field label={t(lang, 'pos.paymentMethod')}>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">{t(lang, 'intake.payment.cash')}</SelectItem>
                    <SelectItem value="CARD">{t(lang, 'intake.payment.card')}</SelectItem>
                    <SelectItem value="TRANSFER">{t(lang, 'intake.payment.transfer')}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex justify-between border-t pt-2 text-lg font-bold">
                <span>{t(lang, 'common.total')}</span>
                <span className="text-primary">{formatCurrency(total, lang)}</span>
              </div>
              <Button className="w-full" size="lg" onClick={submit} disabled={submitting}>
                {submitting ? t(lang, 'common.loading') : t(lang, 'pos.processPayment')}
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
