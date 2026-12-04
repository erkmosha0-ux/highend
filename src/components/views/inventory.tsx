'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, INVENTORY_CATEGORIES } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Boxes, AlertTriangle, Plus, Settings2 } from 'lucide-react'

export function InventoryView() {
  const lang = useLang((s) => s.lang)
  const [items, setItems] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [filter, setFilter] = React.useState('ALL')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [adjustOpen, setAdjustOpen] = React.useState(false)
  const [adjustItem, setAdjustItem] = React.useState<any | null>(null)

  const [form, setForm] = React.useState({
    sku: '', name: '', category: 'CONSUMABLE', unit: 'unit',
    stockQty: 0, reorderLevel: 0, unitCost: 0, salePrice: 0, supplier: '', location: '',
  })
  const [adjustQty, setAdjustQty] = React.useState(0)
  const [adjustNote, setAdjustNote] = React.useState('')

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/inventory')
      const data = await res.json()
      setItems(data)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const filtered = items.filter((i) => filter === 'ALL' || i.category === filter)
  const totalValue = items.reduce((s, i) => s + i.stockQty * i.unitCost, 0)
  const lowStockCount = items.filter((i) => i.stockQty <= i.reorderLevel).length

  const create = async () => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.created'))
        setCreateOpen(false)
        setForm({ sku: '', name: '', category: 'CONSUMABLE', unit: 'unit', stockQty: 0, reorderLevel: 0, unitCost: 0, salePrice: 0, supplier: '', location: '' })
        load()
      } else {
        toast.error(data.error || t(lang, 'common.error'))
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  const adjust = async () => {
    if (!adjustItem) return
    try {
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: adjustItem.id,
          adjustQty: Number(adjustQty),
          adjustNote,
        }),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.updated'))
        setAdjustOpen(false)
        setAdjustItem(null)
        setAdjustQty(0)
        setAdjustNote('')
        load()
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'inv.title')} subtitle={t(lang, 'inv.subtitle')} />
        <LoadingSkeleton rows={4} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t(lang, 'inv.title')}
        subtitle={t(lang, 'inv.subtitle')}
        actions={
          <div className="flex gap-2">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t(lang, 'common.all')}</SelectItem>
                {INVENTORY_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>{t(lang, `inv.${c.toLowerCase().replace('_', '')}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" /> {t(lang, 'inv.newItem')}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-3 mb-4">
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'inv.totalValue')}</div><div className="text-xl font-bold">{formatCurrency(totalValue, lang)}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'common.total')}</div><div className="text-xl font-bold">{items.length}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'inv.lowStock')}</div><div className="text-xl font-bold text-orange-600">{lowStockCount}</div></Card>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Boxes className="size-12" />} title={t(lang, 'common.noData')} />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase">
                <tr>
                  <th className="p-3 text-start">{t(lang, 'inv.sku')}</th>
                  <th className="p-3 text-start">{t(lang, 'inv.name')}</th>
                  <th className="p-3 text-start">{t(lang, 'inv.category')}</th>
                  <th className="p-3 text-end">{t(lang, 'inv.stock')}</th>
                  <th className="p-3 text-end">{t(lang, 'inv.unitCost')}</th>
                  <th className="p-3 text-end">{t(lang, 'inv.value')}</th>
                  <th className="p-3 text-start">{t(lang, 'inv.supplier')}</th>
                  <th className="p-3 text-start">{t(lang, 'common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((i) => {
                  const low = i.stockQty <= i.reorderLevel
                  return (
                    <tr key={i.id} className="hover:bg-muted/30">
                      <td className="p-3 font-mono">{i.sku}</td>
                      <td className="p-3 font-medium">{i.name}</td>
                      <td className="p-3"><Badge variant="secondary">{t(lang, `inv.${i.category.toLowerCase().replace('_', '')}`)}</Badge></td>
                      <td className={`p-3 text-end font-bold ${low ? 'text-orange-600' : ''}`}>
                        {low && <AlertTriangle className="size-3 inline me-1" />}
                        {i.stockQty} {i.unit}
                      </td>
                      <td className="p-3 text-end">{formatCurrency(i.unitCost, lang)}</td>
                      <td className="p-3 text-end font-medium">{formatCurrency(i.stockQty * i.unitCost, lang)}</td>
                      <td className="p-3 text-xs">{i.supplier || '—'}</td>
                      <td className="p-3">
                        <Button size="sm" variant="ghost" onClick={() => { setAdjustItem(i); setAdjustOpen(true) }}>
                          <Settings2 className="size-4" /> {t(lang, 'inv.adjust')}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(lang, 'inv.newItem')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t(lang, 'inv.sku')} required><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></Field>
            <Field label={t(lang, 'inv.name')} required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label={t(lang, 'inv.category')}>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INVENTORY_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{t(lang, `inv.${c.toLowerCase().replace('_', '')}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t(lang, 'inv.unit')}><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field>
            <Field label={t(lang, 'inv.stock')}><Input type="number" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'inv.reorderLevel')}><Input type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'inv.unitCost')}><Input type="number" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'inv.salePrice')}><Input type="number" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })} /></Field>
            <Field label={t(lang, 'inv.supplier')}><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
            <Field label={t(lang, 'inv.location')}><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>{t(lang, 'common.cancel')}</Button>
            <Button onClick={create}>{t(lang, 'common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(lang, 'inv.adjust')} — {adjustItem?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm">Current: <span className="font-bold">{adjustItem?.stockQty} {adjustItem?.unit}</span></div>
            <Field label={t(lang, 'inv.adjust.qty')} hint="+/- quantity">
              <Input type="number" value={adjustQty} onChange={(e) => setAdjustQty(Number(e.target.value))} />
            </Field>
            <Field label={t(lang, 'inv.adjust.note')}>
              <Input value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAdjustOpen(false)}>{t(lang, 'common.cancel')}</Button>
            <Button onClick={adjust}>{t(lang, 'common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
