'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { BookOpen, Plus, Trash2, RefreshCw, Banknote, Receipt } from 'lucide-react'

// ============================================================
// HIGHEND CAR PROTECTION — Accounting View
// 3 tabs:
//   1. Job Cost      — تكلفة سيارة كاملة (دخلت بكم، بقت عليه كم، دفع كم)
//   2. Customer Ledger — كشف حساب عميل كامل
//   3. Financial Summary — ملخص مالي لكل السيارات والعملاء
// ============================================================

const PAYMENT_METHODS = ['CASH', 'WALLET', 'INSTAPAY', 'CARD'] as const
const CARD_TYPES = ['BEEMOB', 'FAWRY', 'AWWAL'] as const
const EXPENSE_CATS = ['SUBCONTRACTOR', 'TRANSPORT', 'CONSUMABLE', 'OTHER'] as const

export function AccountingView() {
  const lang = useLang((s) => s.lang)
  const [tab, setTab] = React.useState<'jobCost' | 'customerLedger' | 'summary'>('jobCost')

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<BookOpen className="w-5 h-5" />}
        title={t(lang, 'acc.title')}
        subtitle={t(lang, 'acc.subtitle')}
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="jobCost">{t(lang, 'acc.tab.jobCost')}</TabsTrigger>
          <TabsTrigger value="customerLedger">{t(lang, 'acc.tab.customerLedger')}</TabsTrigger>
          <TabsTrigger value="summary">{t(lang, 'acc.tab.summary')}</TabsTrigger>
        </TabsList>
        <TabsContent value="jobCost" className="mt-4">
          <JobCostTab lang={lang} />
        </TabsContent>
        <TabsContent value="customerLedger" className="mt-4">
          <CustomerLedgerTab lang={lang} />
        </TabsContent>
        <TabsContent value="summary" className="mt-4">
          <SummaryTab lang={lang} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ============================================================
// TAB 1: Job Cost — تكلفة سيارة كاملة
// ============================================================
function JobCostTab({ lang }: { lang: 'ar' | 'en' }) {
  const [jobs, setJobs] = React.useState<any[]>([])
  const [selectedJobId, setSelectedJobId] = React.useState<string>('')
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)
  const [payOpen, setPayOpen] = React.useState(false)
  const [expOpen, setExpOpen] = React.useState(false)

  const [payForm, setPayForm] = React.useState({
    method: 'CASH' as typeof PAYMENT_METHODS[number],
    cardType: 'BEEMOB' as typeof CARD_TYPES[number],
    amount: 0, reference: '', paidAt: '',
  })
  const [expForm, setExpForm] = React.useState({
    description: '', amount: 0, category: 'OTHER' as typeof EXPENSE_CATS[number],
  })

  const loadJobs = React.useCallback(async () => {
    try {
      const res = await fetch('/api/jobs')
      const data = await res.json()
      setJobs(data)
      if (data.length && !selectedJobId) setSelectedJobId(data[0].id)
    } catch (e) { console.error(e) }
  }, [selectedJobId])

  const loadJob = React.useCallback(async () => {
    if (!selectedJobId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/jobs/${selectedJobId}/cost`)
      const d = await res.json()
      setData(d)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [selectedJobId])

  React.useEffect(() => { loadJobs() }, [loadJobs])
  React.useEffect(() => { if (selectedJobId) loadJob() }, [selectedJobId, loadJob])

  const savePayment = async () => {
    if (payForm.amount <= 0) { toast.error('المبلغ لازم يكون أكبر من صفر'); return }
    try {
      const res = await fetch(`/api/jobs/${selectedJobId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: payForm.method,
          cardType: payForm.method === 'CARD' ? payForm.cardType : null,
          amount: payForm.amount,
          reference: payForm.reference || null,
          paidAt: payForm.paidAt ? new Date(payForm.paidAt).toISOString() : undefined,
        }),
      })
      const r = await res.json()
      if (res.ok) {
        toast.success('تم تسجيل الدفعة')
        setPayOpen(false)
        setPayForm({ method: 'CASH', cardType: 'BEEMOB', amount: 0, reference: '', paidAt: '' })
        loadJob()
      } else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل الاتصال') }
  }

  const deletePayment = async (paymentId: string) => {
    if (!confirm(t(lang, 'acc.confirmDelete'))) return
    try {
      await fetch(`/api/jobs/${selectedJobId}/payments?paymentId=${paymentId}`, { method: 'DELETE' })
      toast.success('تم الحذف')
      loadJob()
    } catch (e) { toast.error('فشل الحذف') }
  }

  const saveExpense = async () => {
    if (!expForm.description || expForm.amount <= 0) { toast.error('الوصف والمبلغ مطلوبان'); return }
    try {
      const res = await fetch(`/api/jobs/${selectedJobId}/cost`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expForm),
      })
      const r = await res.json()
      if (res.ok) {
        toast.success('تمت إضافة المصروف')
        setExpOpen(false)
        setExpForm({ description: '', amount: 0, category: 'OTHER' })
        loadJob()
      } else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل') }
  }

  const updateCostField = async (field: string, value: number) => {
    try {
      await fetch(`/api/jobs/${selectedJobId}/cost`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      })
      loadJob()
    } catch (e) { toast.error('فشل التحديث') }
  }

  return (
    <div className="space-y-4">
      <SectionCard>
        <div className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="flex-1">
            <Field label={t(lang, 'acc.jobPicker')}>
              <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                <SelectTrigger><SelectValue placeholder={t(lang, 'acc.jobPickerPlaceholder')} /></SelectTrigger>
                <SelectContent>
                  {jobs.map(j => (
                    <SelectItem key={j.id} value={j.id}>
                      {j.jobNo} — {j.customer?.name} — {j.vehicle?.make} {j.vehicle?.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Button variant="outline" onClick={loadJob} disabled={!selectedJobId}>
            <RefreshCw className="w-4 h-4 ms-2" /> {t(lang, 'common.refresh')}
          </Button>
        </div>
      </SectionCard>

      {!selectedJobId ? (
        <EmptyState icon={<BookOpen className="w-8 h-8" />} title={t(lang, 'acc.selectJobFirst')} />
      ) : loading || !data ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* === ملخص السعر والمدفوع === */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <KpiCard label={t(lang, 'acc.revenue')} value={formatCurrency(data.pricing.totalRevenue, lang)} />
            <KpiCard label={t(lang, 'acc.paid')} value={formatCurrency(data.pricing.totalPaid, lang)} highlight />
            <KpiCard label={t(lang, 'acc.remaining')} value={formatCurrency(data.pricing.remaining, lang)} danger={data.pricing.remaining > 0.01} />
            <KpiCard label={t(lang, 'acc.netProfit')} value={formatCurrency(data.profit.netProfit, lang)} sub={`${data.profit.profitMargin.toFixed(1)}% ${t(lang, 'acc.profitMargin')}`} />
          </div>

          {/* === تفصيل التكلفة === */}
          <SectionCard title={t(lang, 'acc.cost.total')}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CostRow label={t(lang, 'acc.cost.materials')} value={data.cost.materialsCost} lang={lang} editable onSave={(v) => updateCostField('materialsCost', v)} />
              <CostRow label={t(lang, 'acc.cost.dealer')} value={data.cost.dealershipCommission} lang={lang} editable onSave={(v) => updateCostField('dealershipCommission', v)} />
              <CostRow label={t(lang, 'acc.cost.tech')} value={data.cost.technicianCommission} lang={lang} />
              <CostRow label={t(lang, 'acc.cost.sales')} value={data.cost.salesCommission} lang={lang} />
            </div>

            {/* المصاريف الإضافية */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-sm">{t(lang, 'acc.cost.extra')}</h4>
                <Button size="sm" variant="outline" onClick={() => setExpOpen(true)}>
                  <Plus className="w-4 h-4 ms-1" /> {t(lang, 'acc.cost.addExpense')}
                </Button>
              </div>
              {data.cost.expenses?.length ? (
                <div className="border rounded-lg divide-y">
                  {data.cost.expenses.map((e: any) => (
                    <div key={e.id} className="flex justify-between items-center p-2 text-sm">
                      <span>{e.description} <Badge variant="outline" className="ms-2 text-xs">{t(lang, `acc.expense.cat.${e.category}`)}</Badge></span>
                      <span className="font-mono">{formatCurrency(e.amount, lang)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">—</p>
              )}
              <div className="flex justify-between mt-2 pt-2 border-t font-bold text-sm">
                <span>{t(lang, 'acc.cost.total')}</span>
                <span className="font-mono">{formatCurrency(data.cost.totalCost, lang)}</span>
              </div>
            </div>
          </SectionCard>

          {/* === المدفوعات بالتفصيل === */}
          <SectionCard
            title={t(lang, 'acc.payments.title')}
            actions={
              <Button size="sm" onClick={() => setPayOpen(true)}>
                <Plus className="w-4 h-4 ms-1" /> {t(lang, 'acc.payments.add')}
              </Button>
            }
          >
            {/* توزيع حسب الطريقة */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {PAYMENT_METHODS.map(m => {
                const sum = data.payments.filter((p: any) => p.method === m)
                const total = sum.reduce((s: number, p: any) => s + p.amount, 0)
                return (
                  <div key={m} className="border rounded-lg p-3">
                    <div className="text-xs text-muted-foreground">{t(lang, `acc.method.${m}`)}</div>
                    <div className="font-bold font-mono">{formatCurrency(total, lang)}</div>
                    <div className="text-[10px] text-muted-foreground">{sum.length} {t(lang, 'acc.methodSummary.count')}</div>
                  </div>
                )
              })}
            </div>

            {/* جدول المدفوعات */}
            {data.payments.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="p-2 text-start">{t(lang, 'acc.payments.date')}</th>
                      <th className="p-2 text-start">{t(lang, 'acc.payments.method')}</th>
                      <th className="p-2 text-start">{t(lang, 'acc.payments.reference')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.payments.amount')}</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.payments.map((p: any) => (
                      <tr key={p.id}>
                        <td className="p-2">{new Date(p.paidAt).toLocaleDateString('en-GB')}</td>
                        <td className="p-2">
                          <Badge variant="secondary">{t(lang, `acc.method.${p.method}`)}</Badge>
                          {p.method === 'CARD' && p.cardType && (
                            <Badge variant="outline" className="ms-1">{t(lang, `acc.card.${p.cardType}`)}</Badge>
                          )}
                        </td>
                        <td className="p-2 text-muted-foreground">{p.reference || '—'}</td>
                        <td className="p-2 text-end font-mono font-bold">{formatCurrency(p.amount, lang)}</td>
                        <td className="p-2 text-end">
                          <Button size="sm" variant="ghost" onClick={() => deletePayment(p.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={<Banknote className="w-8 h-8" />} title={t(lang, 'acc.payments.empty')} />
            )}
          </SectionCard>
        </>
      )}

      {/* === Dialog: تسجيل دفعة === */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t(lang, 'acc.payments.add')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Field label={t(lang, 'acc.payments.method')}>
              <Select value={payForm.method} onValueChange={(v) => setPayForm({ ...payForm, method: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{t(lang, `acc.method.${m}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            {payForm.method === 'CARD' && (
              <Field label={t(lang, 'acc.payments.cardType')}>
                <Select value={payForm.cardType} onValueChange={(v) => setPayForm({ ...payForm, cardType: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CARD_TYPES.map(c => <SelectItem key={c} value={c}>{t(lang, `acc.card.${c}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field label={t(lang, 'acc.payments.amount')}>
              <Input type="number" value={payForm.amount || ''} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
            </Field>
            <Field label={t(lang, 'acc.payments.reference')}>
              <Input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="رقم العملية" />
            </Field>
            <Field label={t(lang, 'acc.payments.date')}>
              <Input type="date" value={payForm.paidAt} onChange={(e) => setPayForm({ ...payForm, paidAt: e.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>{t(lang, 'acc.cancel')}</Button>
            <Button onClick={savePayment}>{t(lang, 'acc.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* === Dialog: إضافة مصروف === */}
      <Dialog open={expOpen} onOpenChange={setExpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t(lang, 'acc.cost.addExpense')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Field label={t(lang, 'acc.expense.desc')}>
              <Input value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
            </Field>
            <Field label={t(lang, 'acc.expense.amount')}>
              <Input type="number" value={expForm.amount || ''} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} />
            </Field>
            <Field label={t(lang, 'acc.expense.category')}>
              <Select value={expForm.category} onValueChange={(v) => setExpForm({ ...expForm, category: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATS.map(c => <SelectItem key={c} value={c}>{t(lang, `acc.expense.cat.${c}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpOpen(false)}>{t(lang, 'acc.cancel')}</Button>
            <Button onClick={saveExpense}>{t(lang, 'acc.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============================================================
// TAB 2: Customer Ledger — كشف حساب عميل
// ============================================================
function CustomerLedgerTab({ lang }: { lang: 'ar' | 'en' }) {
  const [customers, setCustomers] = React.useState<any[]>([])
  const [selectedId, setSelectedId] = React.useState('')
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)

  const loadCustomers = React.useCallback(async () => {
    try {
      const res = await fetch('/api/customers')
      const d = await res.json()
      setCustomers(d)
      if (d.length && !selectedId) setSelectedId(d[0].id)
    } catch (e) { console.error(e) }
  }, [selectedId])

  const loadLedger = React.useCallback(async () => {
    if (!selectedId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/customers/${selectedId}/ledger`)
      const d = await res.json()
      setData(d)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [selectedId])

  React.useEffect(() => { loadCustomers() }, [loadCustomers])
  React.useEffect(() => { if (selectedId) loadLedger() }, [selectedId, loadLedger])

  const rebuild = async () => {
    try {
      const res = await fetch(`/api/customers/${selectedId}/ledger`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REBUILD' }),
      })
      const r = await res.json()
      if (res.ok) { toast.success('تمت إعادة بناء الكشف'); loadLedger() }
      else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل') }
  }

  return (
    <div className="space-y-4">
      <SectionCard>
        <div className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="flex-1">
            <Field label={t(lang, 'acc.ledger.customer')}>
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger><SelectValue placeholder={t(lang, 'acc.ledger.customerPlaceholder')} /></SelectTrigger>
                <SelectContent>
                  {customers.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name} — {c.phone}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Button variant="outline" onClick={rebuild} disabled={!selectedId}>
            <RefreshCw className="w-4 h-4 ms-2" /> {t(lang, 'acc.ledger.rebuild')}
          </Button>
        </div>
      </SectionCard>

      {!selectedId ? (
        <EmptyState icon={<Receipt className="w-8 h-8" />} title={t(lang, 'acc.selectCustomerFirst')} />
      ) : loading || !data ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* ملخص الحساب */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KpiCard label={t(lang, 'acc.summary.totalSales')} value={formatCurrency(data.summary.totalSales, lang)} />
            <KpiCard label={t(lang, 'acc.summary.totalPaid')} value={formatCurrency(data.summary.totalPaid, lang)} highlight />
            <KpiCard label={t(lang, 'acc.summary.balance')} value={formatCurrency(data.summary.balance, lang)} danger={data.summary.balance > 0.01} />
            <KpiCard label={t(lang, 'acc.summary.creditLimit')} value={formatCurrency(data.account?.creditLimit || 0, lang)} />
          </div>

          {/* أوامر عمل العميل */}
          {data.customer?.jobOrders?.length > 0 && (
            <SectionCard title={`${t(lang, 'acc.summary.jobs')} (${data.customer.jobOrders.length})`}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="p-2 text-start">#</th>
                      <th className="p-2 text-start">{t(lang, 'common.date')}</th>
                      <th className="p-2 text-start">{t(lang, 'common.status')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.revenue')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.paid')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.remaining')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.customer.jobOrders.map((j: any) => (
                      <tr key={j.id}>
                        <td className="p-2 font-mono">{j.jobNo}</td>
                        <td className="p-2">{new Date(j.createdAt).toLocaleDateString('en-GB')}</td>
                        <td className="p-2"><Badge variant="outline">{j.status}</Badge></td>
                        <td className="p-2 text-end font-mono">{formatCurrency(j.total, lang)}</td>
                        <td className="p-2 text-end font-mono">{formatCurrency(j.paidAmount, lang)}</td>
                        <td className="p-2 text-end font-mono font-bold">{formatCurrency(j.total - j.paidAmount, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          {/* كشف الحساب */}
          <SectionCard title={t(lang, 'acc.ledger.title')}>
            {data.entries?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="p-2 text-start">{t(lang, 'acc.ledger.date')}</th>
                      <th className="p-2 text-start">{t(lang, 'acc.ledger.type')}</th>
                      <th className="p-2 text-start">{t(lang, 'acc.ledger.desc')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.ledger.debit')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.ledger.credit')}</th>
                      <th className="p-2 text-end">{t(lang, 'acc.ledger.balance')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.entries.map((e: any) => (
                      <tr key={e.id}>
                        <td className="p-2 whitespace-nowrap">{new Date(e.createdAt).toLocaleDateString('en-GB')}</td>
                        <td className="p-2"><Badge variant="secondary">{t(lang, `acc.ledger.type.${e.type}`)}</Badge></td>
                        <td className="p-2 text-muted-foreground">{e.description || '—'}</td>
                        <td className="p-2 text-end font-mono">{e.debit ? formatCurrency(e.debit, lang) : '—'}</td>
                        <td className="p-2 text-end font-mono">{e.credit ? formatCurrency(e.credit, lang) : '—'}</td>
                        <td className="p-2 text-end font-mono font-bold">{formatCurrency(e.balance, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={<Receipt className="w-8 h-8" />} title={t(lang, 'acc.ledger.empty')} />
            )}
          </SectionCard>
        </>
      )}
    </div>
  )
}

// ============================================================
// TAB 3: Financial Summary — ملخص مالي
// ============================================================
function SummaryTab({ lang }: { lang: 'ar' | 'en' }) {
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    (async () => {
      try {
        // نستخدم dashboard API للحصول على الإحصائيات العامة
        const res = await fetch('/api/dashboard')
        const d = await res.json()
        setData(d)
      } finally { setLoading(false) }
    })()
  }, [])

  if (loading || !data) return <LoadingSkeleton />

  const kpi = data.kpi || {}

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={t(lang, 'acc.summary.jobsCount')} value={String(kpi.jobs || 0)} />
        <KpiCard label={t(lang, 'acc.summary.revenue')} value={formatCurrency(kpi.revenueMonth || 0, lang)} />
        <KpiCard label={t(lang, 'acc.summary.collected')} value={formatCurrency(kpi.collectedMonth || 0, lang)} highlight />
        <KpiCard label={t(lang, 'acc.summary.outstanding')} value={formatCurrency(kpi.outstandingMonth || 0, lang)} danger={(kpi.outstandingMonth || 0) > 0} />
      </div>
      <SectionCard title={t(lang, 'acc.payments.byMethod')}>
        <p className="text-sm text-muted-foreground">
          راجع تبويب «تكلفة سيارة» لتفصيل مدفوعات كل أمر عمل حسب الطريقة (نقدي / محفظة / إنستا باي / فيزا — بي موب أو فوري أو أو).
        </p>
      </SectionCard>
    </div>
  )
}

// ============================================================
// Helpers
// ============================================================
function KpiCard({ label, value, sub, highlight, danger }: { label: string; value: string; sub?: string; highlight?: boolean; danger?: boolean }) {
  return (
    <Card className="p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-xl font-bold ${danger ? 'text-red-600' : highlight ? 'text-emerald-600' : 'text-primary'}`}>{value}</div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
    </Card>
  )
}

function CostRow({ label, value, lang, editable, onSave }: { label: string; value: number; lang: 'ar' | 'en'; editable?: boolean; onSave?: (v: number) => void }) {
  const [editing, setEditing] = React.useState(false)
  const [val, setVal] = React.useState(value)
  React.useEffect(() => setVal(value), [value])
  return (
    <div className="flex justify-between items-center p-3 border rounded-lg">
      <span className="text-sm">{label}</span>
      {editing && onSave ? (
        <div className="flex items-center gap-2">
          <Input type="number" value={val || ''} onChange={(e) => setVal(Number(e.target.value))} className="w-32" />
          <Button size="sm" onClick={() => { onSave(val); setEditing(false) }}>✓</Button>
          <Button size="sm" variant="ghost" onClick={() => { setVal(value); setEditing(false) }}>✕</Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold">{formatCurrency(value, lang)}</span>
          {editable && <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>✎</Button>}
        </div>
      )}
    </div>
  )
}
