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
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Truck, Plus, X } from 'lucide-react'

export function PurchasesView() {
  const lang = useLang((s) => s.lang)
  const [purchases, setPurchases] = React.useState<any[]>([])
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [open, setOpen] = React.useState(false)

  const [form, setForm] = React.useState({
    refNo: '', supplier: '', note: '',
  })
  const [lines, setLines] = React.useState<any[]>([])

  const load = React.useCallback(async () => {
    try {
      const [pRes, iRes] = await Promise.all([fetch('/api/purchases'), fetch('/api/inventory')])
      const [p, i] = await Promise.all([pRes.json(), iRes.json()])
      setPurchases(p)
      setItems(i)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const addLine = () => {
    setLines((prev) => [...prev, { itemId: '', qty: 1, unitCost: 0 }])
  }

  const updateLine = (idx: number, patch: any) => {
    setLines((prev) => prev.map((l, i) => i === idx ? { ...l, ...patch } : l))
  }

  const totalCost = lines.reduce((s, l) => s + l.qty * l.unitCost, 0)

  const submit = async () => {
    if (!form.refNo || !form.supplier || lines.length === 0) {
      toast.error(t(lang, 'ui.validation.required'))
      return
    }
    try {
      const res = await fetch('/api/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: lines }),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.created'))
        setOpen(false)
        setForm({ refNo: '', supplier: '', note: '' })
        setLines([])
        load()
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'pur.title')} subtitle={t(lang, 'pur.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t(lang, 'pur.title')}
        subtitle={t(lang, 'pur.subtitle')}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> {t(lang, 'pur.newPurchase')}
          </Button>
        }
      />

      {purchases.length === 0 ? (
        <EmptyState icon={<Truck className="size-12" />} title={t(lang, 'pur.noPurchases')} />
      ) : (
        <div className="space-y-3">
          {purchases.map((p) => (
            <Card key={p.id} className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-bold font-mono">{p.refNo}</div>
                  <div className="text-sm text-muted-foreground">{p.supplier} · {formatDate(p.createdAt, lang)}</div>
                </div>
                <div className="text-end">
                  <div className="text-xs text-muted-foreground">{t(lang, 'pur.total')}</div>
                  <div className="text-xl font-bold text-primary">{formatCurrency(p.totalAmount, lang)}</div>
                </div>
              </div>
              <div className="space-y-1 text-sm">
                {p.items?.map((it: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span>{it.item?.name} × {it.qty} {it.item?.unit}</span>
                    <span>{formatCurrency(it.unitCost, lang)} / {it.item?.unit}</span>
                  </div>
                ))}
              </div>
              {p.note && <div className="text-xs text-muted-foreground mt-2">{p.note}</div>}
            </Card>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scroll">
          <DialogHeader>
            <DialogTitle>{t(lang, 'pur.newPurchase')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Field label={t(lang, 'pur.refNo')} required><Input value={form.refNo} onChange={(e) => setForm({ ...form, refNo: e.target.value })} /></Field>
            <Field label={t(lang, 'pur.supplier')} required><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
          </div>
          <Field label={t(lang, 'pur.note')}><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>

          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">{t(lang, 'pur.items')}</div>
              <Button size="sm" variant="outline" onClick={addLine}><Plus className="size-4" /> {t(lang, 'pur.addItem')}</Button>
            </div>
            {lines.length === 0 ? (
              <EmptyState title={t(lang, 'common.noData')} />
            ) : (
              <div className="space-y-2">
                {lines.map((l, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-6">
                      <Select value={l.itemId} onValueChange={(v) => {
                        const it = items.find((x) => x.id === v)
                        updateLine(i, { itemId: v, unitCost: it?.unitCost || 0 })
                      }}>
                        <SelectTrigger><SelectValue placeholder={t(lang, 'pur.item')} /></SelectTrigger>
                        <SelectContent>
                          {items.map((it) => (
                            <SelectItem key={it.id} value={it.id}>{it.name} ({it.sku})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <Input type="number" placeholder={t(lang, 'pur.qty')} value={l.qty} onChange={(e) => updateLine(i, { qty: Number(e.target.value) })} />
                    </div>
                    <div className="col-span-3">
                      <Input type="number" placeholder={t(lang, 'pur.unitCost')} value={l.unitCost} onChange={(e) => updateLine(i, { unitCost: Number(e.target.value) })} />
                    </div>
                    <div className="col-span-1 text-end">
                      <Button size="icon" variant="ghost" onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}>
                        <X className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 p-3 rounded bg-muted/40 flex justify-between items-center">
              <span className="font-semibold">{t(lang, 'pur.totalCost')}</span>
              <span className="text-xl font-bold text-primary">{formatCurrency(totalCost, lang)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t(lang, 'common.cancel')}</Button>
            <Button onClick={submit}>{t(lang, 'pur.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
