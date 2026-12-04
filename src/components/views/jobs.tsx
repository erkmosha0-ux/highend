'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate, JOB_STATUS } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, StatusBadge, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { PrintInvoiceButton, type InvoiceData } from '@/components/app/invoice'
import { Wrench, Printer, CheckCircle2, Truck, XCircle } from 'lucide-react'

export function JobsView() {
  const lang = useLang((s) => s.lang)
  const [jobs, setJobs] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [statusFilter, setStatusFilter] = React.useState('ALL')
  const [selected, setSelected] = React.useState<any | null>(null)

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs?status=${statusFilter}`, { cache: 'no-store' })
      const data = await res.json()
      setJobs(data)
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  React.useEffect(() => { load() }, [load])

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch('/api/jobs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(t(lang, 'common.updated'))
        load()
        if (selected?.id === id) setSelected(data)
      }
    } catch {
      toast.error(t(lang, 'common.error'))
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'jobs.title')} subtitle={t(lang, 'jobs.subtitle')} />
        <LoadingSkeleton rows={6} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t(lang, 'jobs.title')}
        subtitle={t(lang, 'jobs.subtitle')}
        actions={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t(lang, 'common.all')}</SelectItem>
              {JOB_STATUS.map((s) => (
                <SelectItem key={s} value={s}>{t(lang, `status.${s.toLowerCase()}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {jobs.length === 0 ? (
        <EmptyState icon={<Wrench className="size-12" />} title={t(lang, 'common.noData')} />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase">
                <tr>
                  <th className="p-3 text-start">{t(lang, 'jobs.jobNo')}</th>
                  <th className="p-3 text-start">{t(lang, 'jobs.customer')}</th>
                  <th className="p-3 text-start">{t(lang, 'jobs.vehicle')}</th>
                  <th className="p-3 text-start">{t(lang, 'jobs.status')}</th>
                  <th className="p-3 text-start">{t(lang, 'jobs.paymentStatus')}</th>
                  <th className="p-3 text-end">{t(lang, 'jobs.total')}</th>
                  <th className="p-3 text-start">{t(lang, 'jobs.createdAt')}</th>
                  <th className="p-3 text-start">{t(lang, 'common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold">{j.jobNo}</td>
                    <td className="p-3">{j.customer?.name}</td>
                    <td className="p-3 text-xs">{j.vehicle?.make} {j.vehicle?.model} · {j.vehicle?.licensePlate}</td>
                    <td className="p-3"><StatusBadge status={j.status} /></td>
                    <td className="p-3"><StatusBadge status={j.paymentStatus} /></td>
                    <td className="p-3 text-end font-bold">{formatCurrency(j.total, lang)}</td>
                    <td className="p-3 text-xs">{formatDate(j.createdAt, lang)}</td>
                    <td className="p-3">
                      <Button size="sm" variant="outline" onClick={() => setSelected(j)}>
                        {t(lang, 'jobs.viewDetail')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Job detail dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto custom-scroll">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.jobNo}</DialogTitle>
                <DialogDescription>{formatDate(selected.createdAt, lang)}</DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4 text-sm">
                <div><div className="text-xs text-muted-foreground">{t(lang, 'jobs.customer')}</div><div className="font-medium">{selected.customer?.name}</div></div>
                <div><div className="text-xs text-muted-foreground">{t(lang, 'jobs.vehicle')}</div><div className="font-medium">{selected.vehicle?.make} {selected.vehicle?.model}</div></div>
                <div><div className="text-xs text-muted-foreground">{t(lang, 'crm.plate')}</div><div className="font-medium">{selected.vehicle?.licensePlate}</div></div>
                <div><div className="text-xs text-muted-foreground">{t(lang, 'jobs.technician')}</div><div className="font-medium">{selected.technician?.name || '—'}</div></div>
                <div><div className="text-xs text-muted-foreground">{t(lang, 'jobs.salesRep')}</div><div className="font-medium">{selected.salesRep?.name || '—'}</div></div>
                <div><div className="text-xs text-muted-foreground">{t(lang, 'common.total')}</div><div className="font-bold text-primary">{formatCurrency(selected.total, lang)}</div></div>
              </div>

              <div className="mb-4">
                <div className="text-sm font-semibold mb-2">{t(lang, 'jobs.lines')}</div>
                <Card className="p-0 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs">
                      <tr>
                        <th className="p-2 text-start">{t(lang, 'inv.doc.item')}</th>
                        <th className="p-2 text-center">{t(lang, 'common.qty')}</th>
                        <th className="p-2 text-end">{t(lang, 'common.price')}</th>
                        <th className="p-2 text-end">{t(lang, 'common.total')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selected.lines?.map((l: any, i: number) => (
                        <tr key={i}>
                          <td className="p-2">{l.description}</td>
                          <td className="p-2 text-center">{l.qty}</td>
                          <td className="p-2 text-end">{formatCurrency(l.unitPrice, lang)}</td>
                          <td className="p-2 text-end font-medium">{formatCurrency(l.total, lang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </div>

              {selected.warranty && (
                <div className="mb-4 p-3 rounded border-2 border-primary/40 bg-primary/5">
                  <div className="font-bold text-primary mb-1">🛡 {t(lang, 'jobs.warranty')}</div>
                  <div className="text-sm">{selected.warranty.serialNumber} · {formatDate(selected.warranty.issuedAt, lang)} → {formatDate(selected.warranty.expiresAt, lang)}</div>
                </div>
              )}

              {/* Review section */}
              <div className="mb-4">
                <div className="text-sm font-semibold mb-2">{t(lang, 'intake.review.title')}</div>
                <Card className="p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">{t(lang, 'intake.review.date')}</div>
                      <div className="font-medium">{selected.reviewDate ? formatDate(selected.reviewDate, lang) : '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">{t(lang, 'intake.review.done')}</div>
                      {selected.reviewDone ? (
                        <span className="text-emerald-600 font-medium text-xs">✓ {t(lang, 'intake.review.doneAt')}: {selected.reviewDoneAt ? formatDate(selected.reviewDoneAt, lang) : '—'}</span>
                      ) : selected.reviewDate ? (
                        <span className="text-amber-600 font-medium text-xs">⏳ {t(lang, 'intake.review.pending')}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </div>
                  </div>
                  {selected.reviewNotes && (
                    <div className="mt-2 p-2 rounded bg-muted/40 text-sm" dir="auto">
                      <span className="text-xs text-muted-foreground">{t(lang, 'intake.review.notes')}:</span>
                      <div className="mt-1 whitespace-pre-wrap">{selected.reviewNotes}</div>
                    </div>
                  )}

                  {/* Inline edit form */}
                  {!selected.reviewDone && (
                    <div className="mt-2 pt-2 border-t border-border space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="date"
                          defaultValue={selected.reviewDate ? selected.reviewDate.slice(0, 10) : ''}
                          id={`review-date-${selected.id}`}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const inp = document.getElementById(`review-date-${selected.id}`) as HTMLInputElement
                            const ta = document.getElementById(`review-notes-${selected.id}`) as HTMLTextAreaElement
                            await fetch('/api/jobs', {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                id: selected.id,
                                reviewDate: inp?.value || null,
                                reviewNotes: ta?.value || null,
                              }),
                            })
                            toast.success(t(lang, 'intake.review.saved'))
                            loadJobs()
                          }}
                        >
                          {t(lang, 'intake.review.save')}
                        </Button>
                      </div>
                      <textarea
                        id={`review-notes-${selected.id}`}
                        className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                        defaultValue={selected.reviewNotes || ''}
                        placeholder={t(lang, 'intake.review.notesPh')}
                        dir="auto"
                      />
                      {selected.reviewDate && (
                        <Button
                          size="sm"
                          className="bg-emerald-600 text-white"
                          onClick={async () => {
                            if (!confirm(t(lang, 'intake.review.markDoneConfirm'))) return
                            await fetch('/api/jobs', {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                id: selected.id,
                                reviewDone: true,
                                reviewDoneBy: 'المدير',
                              }),
                            })
                            toast.success(t(lang, 'intake.review.done'))
                            loadJobs()
                          }}
                        >
                          <CheckCircle2 className="size-4" /> {t(lang, 'intake.review.markDone')}
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              </div>

              <div className="flex flex-wrap gap-2 no-print">
                <PrintInvoiceButton data={buildInvoiceData(selected)} />
                {(selected.status === 'PENDING' || selected.status === 'IN_PROGRESS') && (
                  <Button size="sm" variant="default" onClick={() => updateStatus(selected.id, 'COMPLETED')}>
                    <CheckCircle2 className="size-4" /> {t(lang, 'jobs.markCompleted')}
                  </Button>
                )}
                {selected.status === 'COMPLETED' && (
                  <Button size="sm" variant="default" onClick={() => updateStatus(selected.id, 'DELIVERED')}>
                    <Truck className="size-4" /> {t(lang, 'jobs.markDelivered')}
                  </Button>
                )}
                {selected.status !== 'CANCELLED' && (
                  <Button size="sm" variant="ghost" onClick={() => updateStatus(selected.id, 'CANCELLED')}>
                    <XCircle className="size-4" /> {t(lang, 'jobs.cancel')}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function buildInvoiceData(job: any): InvoiceData {
  return {
    jobNo: job.jobNo,
    createdAt: job.createdAt,
    customer: {
      name: job.customer?.name || '',
      phone: job.customer?.phone || '',
      email: job.customer?.email,
      address: job.customer?.address,
    },
    vehicle: {
      make: job.vehicle?.make || '',
      model: job.vehicle?.model || '',
      year: job.vehicle?.year,
      color: job.vehicle?.color,
      licensePlate: job.vehicle?.licensePlate,
      vin: job.vehicle?.vin,
    },
    lines: (job.lines || []).map((l: any) => ({
      description: l.description,
      qty: l.qty,
      unitPrice: l.unitPrice,
      discount: l.discount,
      total: l.total,
    })),
    subtotal: job.subtotal,
    discount: job.discount,
    tax: job.tax,
    total: job.total,
    paymentStatus: job.paymentStatus,
    paidAmount: job.paidAmount,
    warranty: job.warranty ? {
      serialNumber: job.warranty.serialNumber,
      serviceType: job.warranty.serviceType,
      issuedAt: job.warranty.issuedAt,
      expiresAt: job.warranty.expiresAt,
      terms: job.warranty.terms,
    } : null,
  }
}
