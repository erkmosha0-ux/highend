'use client'

import * as React from 'react'
import Image from 'next/image'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate, FUEL_LABELS_AR, FUEL_LABELS_EN, FUEL_PERCENT } from '@/lib/constants'
import { PageHeader, SectionCard, EmptyState, StatusBadge, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Search, Phone, Car, Plus, X, ChevronLeft, ChevronRight } from 'lucide-react'

export function CrmView() {
  const lang = useLang((s) => s.lang)
  const [customers, setCustomers] = React.useState<any[]>([])
  const [vehicles, setVehicles] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState('')
  const [selectedCustomer, setSelectedCustomer] = React.useState<any | null>(null)
  const [vehicleDetail, setVehicleDetail] = React.useState<any | null>(null)

  const load = React.useCallback(async () => {
    try {
      const [cRes, vRes] = await Promise.all([fetch('/api/customers'), fetch('/api/vehicles')])
      const c = await cRes.json()
      const v = await vRes.json()
      setCustomers(c)
      setVehicles(v)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const filtered = customers.filter((c) =>
    !search ||
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search)
  )

  const vehicleDetailPhotos = React.useMemo(() => {
    if (!vehicleDetail) return []
    return vehicleDetail.allPhotos || []
  }, [vehicleDetail])

  if (loading) {
    return (
      <div>
        <PageHeader title={t(lang, 'crm.title')} subtitle={t(lang, 'crm.subtitle')} />
        <LoadingSkeleton rows={6} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title={t(lang, 'crm.title')} subtitle={t(lang, 'crm.subtitle')} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalCustomers')}</div><div className="text-2xl font-bold">{customers.length}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalVehicles')}</div><div className="text-2xl font-bold">{vehicles.length}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalVisits')}</div><div className="text-2xl font-bold">{customers.reduce((s, c) => s + (c.totalVisits || 0), 0)}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalSpent')}</div><div className="text-2xl font-bold">{formatCurrency(customers.reduce((s, c) => s + (c.totalSpent || 0), 0), lang)}</div></Card>
      </div>

      <div className="relative mb-4 max-w-md">
        <Search className="absolute top-1/2 -translate-y-1/2 size-4 text-muted-foreground start-3" />
        <Input
          placeholder={t(lang, 'crm.searchCustomer')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ps-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Car className="size-12" />} title={t(lang, 'common.noData')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((c) => (
            <Card
              key={c.id}
              className="p-4 cursor-pointer hover:shadow-md transition"
              onClick={() => setSelectedCustomer(c)}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <Phone className="size-3" /> {c.phone}
                  </div>
                </div>
                <Badge variant="secondary">{c.source || 'WALK_IN'}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">{t(lang, 'crm.totalOrders')}</div>
                  <div className="font-bold">{c._count?.jobOrders || 0}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">{t(lang, 'crm.vehicles')}</div>
                  <div className="font-bold">{c.vehicles?.length || 0}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-muted-foreground">{t(lang, 'crm.totalSpent')}</div>
                  <div className="font-bold text-primary">{formatCurrency(c.totalSpent || 0, lang)}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Customer detail dialog */}
      <Dialog open={!!selectedCustomer} onOpenChange={(o) => !o && setSelectedCustomer(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto custom-scroll">
          <DialogHeader>
            <DialogTitle>{selectedCustomer?.name}</DialogTitle>
            <DialogDescription>
              {selectedCustomer?.phone} · {selectedCustomer?.email || '—'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><div className="text-xs text-muted-foreground">{t(lang, 'crm.nationality')}</div><div className="font-medium">{selectedCustomer?.nationality || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">{t(lang, 'crm.source')}</div><div className="font-medium">{selectedCustomer?.source || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalVisits')}</div><div className="font-medium">{selectedCustomer?.totalVisits}</div></div>
              <div><div className="text-xs text-muted-foreground">{t(lang, 'crm.totalSpent')}</div><div className="font-medium text-primary">{formatCurrency(selectedCustomer?.totalSpent || 0, lang)}</div></div>
            </div>

            <div>
              <div className="text-sm font-semibold mb-2">{t(lang, 'crm.vehiclesList')}</div>
              {selectedCustomer?.vehicles?.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {selectedCustomer.vehicles.map((v: any) => (
                    <Card
                      key={v.id}
                      className="p-3 cursor-pointer hover:bg-accent transition"
                      onClick={async () => {
                        const res = await fetch(`/api/vehicles/${v.id}`)
                        const detail = await res.json()
                        setSelectedCustomer(null)
                        setVehicleDetail(detail)
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div className="size-10 rounded bg-primary/10 grid place-items-center">
                          <Car className="size-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{v.make} {v.model}</div>
                          <div className="text-xs text-muted-foreground">{v.licensePlate || '—'} · {v.year || '—'}</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyState title={t(lang, 'crm.noVehicles')} />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Vehicle detail modal */}
      <VehicleDetailModal
        vehicle={vehicleDetail}
        photos={vehicleDetailPhotos}
        onClose={() => setVehicleDetail(null)}
      />
    </div>
  )
}

function VehicleDetailModal({ vehicle, photos, onClose }: { vehicle: any | null; photos: string[]; onClose: () => void }) {
  const lang = useLang((s) => s.lang)
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null)

  if (!vehicle) return null

  return (
    <Dialog open={!!vehicle} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto custom-scroll">
        <DialogHeader>
          <DialogTitle>{vehicle.make} {vehicle.model} {vehicle.year ? `· ${vehicle.year}` : ''}</DialogTitle>
          <DialogDescription>
            {t(lang, 'crm.plate')}: {vehicle.licensePlate || '—'} · {t(lang, 'crm.color')}: {vehicle.color || '—'}
          </DialogDescription>
        </DialogHeader>

        {/* Photo gallery */}
        <div>
          <div className="text-sm font-semibold mb-2">{t(lang, 'crm.photoGallery')}</div>
          {photos.length === 0 ? (
            <EmptyState title={t(lang, 'crm.noPhotos')} />
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
              {photos.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setLightboxIdx(i)}
                  className="relative aspect-square rounded-md overflow-hidden ring-1 ring-border hover:ring-primary transition"
                >
                  <Image src={p} alt={`photo-${i}`} fill className="object-cover" unoptimized sizes="200px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Basic info */}
        <div>
          <div className="text-sm font-semibold mb-2">{t(lang, 'crm.basicInfo')}</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            <Field label={t(lang, 'crm.make')}>{vehicle.make}</Field>
            <Field label={t(lang, 'crm.model')}>{vehicle.model}</Field>
            <Field label={t(lang, 'crm.year')}>{vehicle.year || '—'}</Field>
            <Field label={t(lang, 'crm.color')}>{vehicle.color || '—'}</Field>
            <Field label={t(lang, 'crm.plate')}>{vehicle.licensePlate || '—'}</Field>
            <Field label={t(lang, 'crm.vin')}>{vehicle.vin || '—'}</Field>
            <Field label={t(lang, 'crm.mileage')}>{vehicle.mileage ? `${vehicle.mileage} km` : '—'}</Field>
            <Field label={t(lang, 'common.customer')}>{vehicle.customer?.name}</Field>
          </div>
        </div>

        {/* Service history with intake forms */}
        <div>
          <div className="text-sm font-semibold mb-2">{t(lang, 'crm.serviceHistory')}</div>
          {vehicle.jobOrders?.length ? (
            <div className="space-y-2">
              {vehicle.jobOrders.map((j: any) => {
                const intake = vehicle.intakes?.find((i: any) => i.jobOrderId === j.id)
                return (
                  <Card key={j.id} className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <div className="font-bold text-sm">{j.jobNo}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(j.createdAt, lang)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={j.status} />
                        <StatusBadge status={j.paymentStatus} />
                        <div className="font-bold text-primary">{formatCurrency(j.total, lang)}</div>
                      </div>
                    </div>
                    <div className="text-xs space-y-1">
                      {j.lines?.map((l: any, i: number) => (
                        <div key={i} className="flex justify-between">
                          <span>{l.description} × {l.qty}</span>
                          <span>{formatCurrency(l.total, lang)}</span>
                        </div>
                      ))}
                    </div>
                    {intake && (
                      <div className="mt-3 p-2 rounded bg-muted/40 text-xs">
                        <div className="font-semibold mb-1">{t(lang, 'crm.intakeForms')} · {intake.statementNo}</div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.fuelLevel')}:</span> {(lang === 'ar' ? FUEL_LABELS_AR : FUEL_LABELS_EN)[intake.fuelLevel]}</div>
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.odometer')}:</span> {intake.odometerKm || '—'}</div>
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.spareTire')}:</span> {intake.hasSpareTire ? '✓' : '✗'}</div>
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.jack')}:</span> {intake.hasJack ? '✓' : '✗'}</div>
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.documents')}:</span> {intake.hasDocuments ? '✓' : '✗'}</div>
                          <div><span className="text-muted-foreground">{t(lang, 'intake.receipt.fireExtinguisher')}:</span> {intake.hasFireExtinguisher ? '✓' : '✗'}</div>
                        </div>
                        {intake.damagesNotes && (
                          <div className="mt-1"><span className="text-muted-foreground">{t(lang, 'intake.receipt.damages')}:</span> {intake.damagesNotes}</div>
                        )}
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          ) : (
            <EmptyState title={t(lang, 'crm.noServiceHistory')} />
          )}
        </div>
      </DialogContent>

      {/* Lightbox */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div className="lightbox-overlay" onClick={() => setLightboxIdx(null)}>
          <button className="absolute top-4 end-4 text-white" onClick={() => setLightboxIdx(null)}>
            <X className="size-8" />
          </button>
          <button
            className="absolute start-4 text-white"
            onClick={(e) => {
              e.stopPropagation()
              setLightboxIdx((i) => (i! - 1 + photos.length) % photos.length)
            }}
          >
            <ChevronLeft className="size-10 flip-rtl" />
          </button>
          <div className="relative w-[80vw] h-[80vh]" onClick={(e) => e.stopPropagation()}>
            <Image src={photos[lightboxIdx]} alt="full" fill className="object-contain" unoptimized sizes="80vw" />
          </div>
          <button
            className="absolute end-4 text-white"
            onClick={(e) => {
              e.stopPropagation()
              setLightboxIdx((i) => (i! + 1) % photos.length)
            }}
          >
            <ChevronRight className="size-10 flip-rtl" />
          </button>
        </div>
      )}
    </Dialog>
  )
}
