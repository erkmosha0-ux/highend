'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { formatCurrency, FUEL_LEVELS, FUEL_PERCENT, SERVICE_CATEGORY_LABELS_AR, SERVICE_CATEGORY_LABELS_EN } from '@/lib/constants'
import { PageHeader, SectionCard, Field, EmptyState } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ScanLine, Camera, Upload, X, Search, Plus, CheckCircle2, Loader2,
  Fuel, PenLine, FileText,
} from 'lucide-react'

type ServiceType = 'QUICK' | 'PROTECTION'

const SERVICE_TYPE_CONFIG: Record<ServiceType, {
  categories: string[]
  showInspection: boolean
}> = {
  QUICK: {
    categories: ['WASH', 'CHEMICAL'],
    showInspection: false,
  },
  PROTECTION: {
    categories: ['PROTECTION', 'TINTING', 'POLISH'],
    showInspection: true,
  },
}

export function IntakeView() {
  const lang = useLang((s) => s.lang)
  const [serviceType, setServiceType] = React.useState<ServiceType>('PROTECTION')
  const [customers, setCustomers] = React.useState<any[]>([])
  const [vehicles, setVehicles] = React.useState<any[]>([])
  const [services, setServices] = React.useState<any[]>([])

  const [customerTab, setCustomerTab] = React.useState<'existing' | 'new'>('existing')
  const [customerSearch, setCustomerSearch] = React.useState('')
  const [selectedCustomer, setSelectedCustomer] = React.useState<any | null>(null)
  const [newCustomer, setNewCustomer] = React.useState({ name: '', phone: '', email: '', nationality: '' })

  const [vehicleTab, setVehicleTab] = React.useState<'existing' | 'new'>('new')
  const [vehicleSearch, setVehicleSearch] = React.useState('')
  const [selectedVehicle, setSelectedVehicle] = React.useState<any | null>(null)
  const [newVehicle, setNewVehicle] = React.useState({ make: '', model: '', year: '', color: '', licensePlate: '', vin: '', mileage: '' })

  const [aiPhotos, setAiPhotos] = React.useState<string[]>([])
  const [scanResult, setScanResult] = React.useState<any | null>(null)
  const [scanning, setScanning] = React.useState(false)

  const [selectedServices, setSelectedServices] = React.useState<any[]>([])
  const [showCustomService, setShowCustomService] = React.useState(false)
  const [customService, setCustomService] = React.useState({ name: '', price: 0, qty: 1, category: 'WASH' })
  const [discount, setDiscount] = React.useState(0)
  const [tax, setTax] = React.useState(0)
  const [paymentMethod, setPaymentMethod] = React.useState('CASH')
  const [paymentStatus, setPaymentStatus] = React.useState('UNPAID')
  const [paidAmount, setPaidAmount] = React.useState(0)
  const [note, setNote] = React.useState('')

  // Review / handover
  const [reviewDate, setReviewDate] = React.useState('')
  const [reviewNotes, setReviewNotes] = React.useState('')

  const [intake, setIntake] = React.useState({
    statementNo: '',
    customerName: '',
    customerPhone: '',
    customerIdNo: '',
    customerEmail: '',
    vehicleType: '',
    vehicleYear: '',
    vehicleColor: '',
    licensePlate: '',
    vin: '',
    odometerKm: '',
    fuelLevel: 'HALF',
    hasSpareTire: false,
    hasJack: false,
    hasDocuments: false,
    hasExtraKey: false,
    hasWarningTriangle: false,
    hasFireExtinguisher: false,
    hasPersonalBelongings: false,
    accessoriesOtherText: '',
    damagesNotes: '',
    disclaimerAccepted: false,
    repName: '',
    customerNameSigned: '',
  })

  const [submitting, setSubmitting] = React.useState(false)

  // Load lists
  React.useEffect(() => {
    Promise.all([fetch('/api/customers'), fetch('/api/vehicles'), fetch('/api/services')])
      .then((rs) => Promise.all(rs.map((r) => r.json())))
      .then(([c, v, s]) => {
        setCustomers(c)
        setVehicles(v)
        setServices(s)
      })
  }, [])

  // File handling
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const onFiles = (files: FileList | null) => {
    if (!files) return
    const remaining = 8 - aiPhotos.length
    Array.from(files).slice(0, remaining).forEach((f) => {
      const reader = new FileReader()
      reader.onload = () => {
        setAiPhotos((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(f)
    })
  }

  const runScan = async () => {
    if (aiPhotos.length === 0) {
      toast.error(t(lang, 'aiScan.noImage'))
      return
    }
    setScanning(true)
    setScanResult(null)
    try {
      const res = await fetch('/api/ai-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: aiPhotos }),
      })
      const data = await res.json()
      if (data.ok) {
        setScanResult(data)
        // Auto-fill new vehicle fields
        setNewVehicle((v) => ({
          ...v,
          make: data.make || v.make,
          model: data.model || v.model,
          year: data.year ? String(data.year) : v.year,
          color: data.color || v.color,
          licensePlate: data.plate || v.licensePlate,
          mileage: data.odometerKm ? String(data.odometerKm) : v.mileage,
        }))
        if (data.damages) setIntake((i) => ({ ...i, damagesNotes: data.damages }))
        if (data.warning) {
          toast.warning(t(lang, 'intake.aiScan.warning'))
        } else {
          toast.success(t(lang, 'intake.aiScan.success'))
        }
      } else {
        toast.error(data.messageAr || data.messageEn || t(lang, 'intake.aiScan.error'))
      }
    } catch (e: any) {
      toast.error(t(lang, 'intake.aiScan.error'))
    } finally {
      setScanning(false)
    }
  }

  const addService = (svc: any) => {
    if (!svc) return
    if (svc.id && selectedServices.find((s) => s.id === svc.id)) return
    setSelectedServices((prev) => [
      ...prev,
      {
        id: svc.id || `custom_${Date.now()}`,
        serviceId: svc.id || null,
        description: svc.name,
        qty: svc.qty || 1,
        unitPrice: svc.defaultPrice ?? svc.price ?? 0,
        discount: 0,
        total: (svc.defaultPrice ?? svc.price ?? 0) * (svc.qty || 1),
        technicianCommission: Math.round((svc.defaultPrice ?? svc.price ?? 0) * 0.06),
        salesCommission: Math.round((svc.defaultPrice ?? svc.price ?? 0) * 0.03),
      },
    ])
  }

  const addCustomService = () => {
    if (!customService.name.trim() || customService.price <= 0) {
      toast.error(t(lang, 'intake.services.customName') + ' / ' + t(lang, 'intake.services.customPrice'))
      return
    }
    addService({
      id: null,
      name: customService.name.trim(),
      defaultPrice: customService.price,
      qty: customService.qty,
    })
    setCustomService({ name: '', price: 0, qty: 1, category: 'WASH' })
    setShowCustomService(false)
    toast.success(t(lang, 'intake.services.add'))
  }

  const updateLine = (idx: number, patch: any) => {
    setSelectedServices((prev) => prev.map((l, i) => {
      if (i !== idx) return l
      const next = { ...l, ...patch }
      next.total = next.qty * next.unitPrice - (next.discount || 0)
      return next
    }))
  }

  const subtotal = selectedServices.reduce((s, l) => s + l.total, 0)
  const total = subtotal - discount + tax

  const submit = async () => {
    if (!selectedCustomer && !newCustomer.name) {
      toast.error(t(lang, 'ui.validation.required') + ' — ' + t(lang, 'intake.customer.title'))
      return
    }
    if (!selectedVehicle && !newVehicle.make) {
      toast.error(t(lang, 'ui.validation.required') + ' — ' + t(lang, 'intake.vehicle.title'))
      return
    }
    if (selectedServices.length === 0) {
      toast.error(t(lang, 'intake.services.empty'))
      return
    }
    if (serviceType === 'PROTECTION' && !intake.disclaimerAccepted) {
      toast.error(t(lang, 'intake.receipt.acceptDisclaimer'))
      return
    }

    setSubmitting(true)
    try {
      const payload: any = {
        serviceType,
        customerId: selectedCustomer?.id || null,
        newCustomer: !selectedCustomer ? newCustomer : null,
        vehicleId: selectedVehicle?.id || null,
        newVehicle: !selectedVehicle ? newVehicle : null,
        aiPhotos,
        lines: selectedServices,
        discount: Number(discount),
        tax: Number(tax),
        paymentMethod,
        paymentStatus,
        paidAmount: Number(paidAmount),
        note,
        status: 'PENDING',
        reviewDate: reviewDate || null,
        reviewNotes: reviewNotes || null,
        intake: serviceType === 'PROTECTION' ? {
          ...intake,
          customerName: intake.customerName || (selectedCustomer?.name || newCustomer.name),
          customerPhone: intake.customerPhone || (selectedCustomer?.phone || newCustomer.phone),
          customerEmail: intake.customerEmail || (selectedCustomer?.email || newCustomer.email),
          vehicleType: intake.vehicleType || (selectedVehicle?.make || newVehicle.make) + ' ' + (selectedVehicle?.model || newVehicle.model),
          vehicleYear: intake.vehicleYear || (selectedVehicle?.year || newVehicle.year),
          vehicleColor: intake.vehicleColor || (selectedVehicle?.color || newVehicle.color),
          licensePlate: intake.licensePlate || (selectedVehicle?.licensePlate || newVehicle.licensePlate),
          vin: intake.vin || (selectedVehicle?.vin || newVehicle.vin),
          odometerKm: intake.odometerKm || (selectedVehicle?.mileage || newVehicle.mileage),
        } : null,
      }
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.job) {
        toast.success(t(lang, 'intake.success'))
        // Reset
        setSelectedCustomer(null)
        setSelectedVehicle(null)
        setNewCustomer({ name: '', phone: '', email: '', nationality: '' })
        setNewVehicle({ make: '', model: '', year: '', color: '', licensePlate: '', vin: '', mileage: '' })
        setAiPhotos([])
        setScanResult(null)
        setSelectedServices([])
        setDiscount(0)
        setTax(0)
        setPaidAmount(0)
        setNote('')
      } else {
        toast.error(data.error || t(lang, 'intake.error'))
      }
    } catch (e: any) {
      toast.error(t(lang, 'intake.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const filteredCustomers = customers.filter((c) =>
    !customerSearch ||
    c.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.phone?.includes(customerSearch)
  )
  const filteredVehicles = vehicles.filter((v) =>
    !vehicleSearch ||
    v.licensePlate?.toLowerCase().includes(vehicleSearch.toLowerCase()) ||
    v.make?.toLowerCase().includes(vehicleSearch.toLowerCase()) ||
    v.model?.toLowerCase().includes(vehicleSearch.toLowerCase())
  )

  return (
    <div>
      <PageHeader title={t(lang, 'intake.title')} subtitle={t(lang, 'intake.subtitle')} />

      {/* AI Scan */}
      <SectionCard title={t(lang, 'intake.aiScan.title')} description={t(lang, 'intake.aiScan.subtitle')} className="mb-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => onFiles(e.target.files)}
            />
            <div className="flex flex-wrap gap-2 mb-3">
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="size-4" /> {t(lang, 'intake.aiScan.upload')}
              </Button>
              <Button size="sm" onClick={runScan} disabled={scanning || aiPhotos.length === 0}>
                {scanning ? <Loader2 className="size-4 animate-spin" /> : <ScanLine className="size-4" />}
                {scanning ? t(lang, 'intake.aiScan.scanning') : t(lang, 'intake.aiScan.scan')}
              </Button>
              <Badge variant="secondary">{aiPhotos.length}/8</Badge>
            </div>
            {aiPhotos.length === 0 ? (
              <EmptyState icon={<Camera className="size-10" />} title={t(lang, 'intake.aiScan.noPhotos')} description={t(lang, 'intake.aiScan.maxPhotos')} />
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {aiPhotos.map((p, i) => (
                  <div key={i} className="relative aspect-square rounded-md overflow-hidden ring-1 ring-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt={`preview-${i}`} className="w-full h-full object-cover" />
                    <button
                      onClick={() => setAiPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 end-1 size-5 rounded-full bg-black/70 text-white grid place-items-center"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {scanResult && (
            <Card className="p-3 bg-muted/30">
              <div className="text-sm font-semibold mb-2 flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-600" /> {t(lang, 'intake.aiScan.result')}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <Field label={t(lang, 'aiScan.make')}>{scanResult.make || '—'}</Field>
                <Field label={t(lang, 'aiScan.model')}>{scanResult.model || '—'}</Field>
                <Field label={t(lang, 'aiScan.year')}>{scanResult.year || '—'}</Field>
                <Field label={t(lang, 'aiScan.color')}>{scanResult.color || '—'}</Field>
                <Field label={t(lang, 'aiScan.plate')}>{scanResult.plate || '—'}</Field>
                <Field label={t(lang, 'aiScan.odometer')}>{scanResult.odometerKm || '—'}</Field>
                <div className="col-span-2">
                  <Field label={t(lang, 'aiScan.damages')}>{scanResult.damages || '—'}</Field>
                </div>
              </div>
            </Card>
          )}
        </div>
      </SectionCard>

      {/* Service type selector */}
      <SectionCard title={t(lang, 'intake.serviceType.title')} className="mb-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setServiceType('QUICK')}
            className={`p-4 rounded-lg border-2 text-start transition ${serviceType === 'QUICK' ? 'border-primary bg-primary/5' : 'border-border'}`}
          >
            <div className="font-bold">{t(lang, 'intake.serviceType.quick')}</div>
            <div className="text-xs text-muted-foreground mt-1">{t(lang, 'intake.serviceType.quickDesc')}</div>
          </button>
          <button
            onClick={() => setServiceType('PROTECTION')}
            className={`p-4 rounded-lg border-2 text-start transition ${serviceType === 'PROTECTION' ? 'border-primary bg-primary/5' : 'border-border'}`}
          >
            <div className="font-bold">{t(lang, 'intake.serviceType.protection')}</div>
            <div className="text-xs text-muted-foreground mt-1">{t(lang, 'intake.serviceType.protectionDesc')}</div>
          </button>
        </div>
      </SectionCard>

      {/* Customer + Vehicle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <SectionCard title={t(lang, 'intake.customer.title')}>
          <Tabs value={customerTab} onValueChange={(v) => setCustomerTab(v as any)}>
            <TabsList className="w-full mb-3">
              <TabsTrigger value="existing" className="flex-1">{t(lang, 'intake.customer.existing')}</TabsTrigger>
              <TabsTrigger value="new" className="flex-1">{t(lang, 'intake.customer.new')}</TabsTrigger>
            </TabsList>
            <TabsContent value="existing">
              {selectedCustomer ? (
                <Card className="p-3 bg-primary/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold">{selectedCustomer.name}</div>
                      <div className="text-xs text-muted-foreground">{selectedCustomer.phone}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedCustomer(null)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </Card>
              ) : (
                <>
                  <div className="relative mb-2">
                    <Search className="absolute top-1/2 -translate-y-1/2 size-4 text-muted-foreground start-3" />
                    <Input
                      placeholder={t(lang, 'intake.customer.search')}
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="ps-9"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto custom-scroll space-y-1">
                    {filteredCustomers.slice(0, 20).map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCustomer(c)}
                        className="w-full p-2 rounded text-start hover:bg-accent transition"
                      >
                        <div className="text-sm font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{c.phone}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </TabsContent>
            <TabsContent value="new" className="space-y-2">
              <Field label={t(lang, 'intake.customer.name')} required>
                <Input value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
              </Field>
              <Field label={t(lang, 'intake.customer.phone')} required>
                <Input value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
              </Field>
              <Field label={t(lang, 'common.email')}>
                <Input value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.nationality')}>
                <Input value={newCustomer.nationality} onChange={(e) => setNewCustomer({ ...newCustomer, nationality: e.target.value })} />
              </Field>
            </TabsContent>
          </Tabs>
        </SectionCard>

        <SectionCard title={t(lang, 'intake.vehicle.title')}>
          <Tabs value={vehicleTab} onValueChange={(v) => setVehicleTab(v as any)}>
            <TabsList className="w-full mb-3">
              <TabsTrigger value="existing" className="flex-1">{t(lang, 'intake.vehicle.existing')}</TabsTrigger>
              <TabsTrigger value="new" className="flex-1">{t(lang, 'intake.vehicle.new')}</TabsTrigger>
            </TabsList>
            <TabsContent value="existing">
              {selectedVehicle ? (
                <Card className="p-3 bg-primary/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold">{selectedVehicle.make} {selectedVehicle.model}</div>
                      <div className="text-xs text-muted-foreground">{selectedVehicle.licensePlate} · {selectedVehicle.year}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedVehicle(null)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </Card>
              ) : (
                <>
                  <div className="relative mb-2">
                    <Search className="absolute top-1/2 -translate-y-1/2 size-4 text-muted-foreground start-3" />
                    <Input
                      placeholder={t(lang, 'intake.vehicle.search')}
                      value={vehicleSearch}
                      onChange={(e) => setVehicleSearch(e.target.value)}
                      className="ps-9"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto custom-scroll space-y-1">
                    {filteredVehicles.slice(0, 20).map((v) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVehicle(v)}
                        className="w-full p-2 rounded text-start hover:bg-accent transition"
                      >
                        <div className="text-sm font-medium">{v.make} {v.model} · {v.year}</div>
                        <div className="text-xs text-muted-foreground">{v.licensePlate} · {v.customer?.name}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </TabsContent>
            <TabsContent value="new" className="grid grid-cols-2 gap-2">
              <Field label={t(lang, 'crm.make')} required>
                <Input value={newVehicle.make} onChange={(e) => setNewVehicle({ ...newVehicle, make: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.model')} required>
                <Input value={newVehicle.model} onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.year')}>
                <Input value={newVehicle.year} onChange={(e) => setNewVehicle({ ...newVehicle, year: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.color')}>
                <Input value={newVehicle.color} onChange={(e) => setNewVehicle({ ...newVehicle, color: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.plate')}>
                <Input value={newVehicle.licensePlate} onChange={(e) => setNewVehicle({ ...newVehicle, licensePlate: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.vin')}>
                <Input value={newVehicle.vin} onChange={(e) => setNewVehicle({ ...newVehicle, vin: e.target.value })} />
              </Field>
              <Field label={t(lang, 'crm.mileage')}>
                <Input value={newVehicle.mileage} onChange={(e) => setNewVehicle({ ...newVehicle, mileage: e.target.value })} />
              </Field>
            </TabsContent>
          </Tabs>
        </SectionCard>
      </div>

      {/* Inspection form (only for PROTECTION) */}
      {serviceType === 'PROTECTION' && (
        <SectionCard title={t(lang, 'intake.receipt.title')} description={t(lang, 'intake.receipt.subtitle')} className="mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            <Field label={t(lang, 'intake.receipt.statementNo')}>
              <Input value={intake.statementNo} onChange={(e) => setIntake({ ...intake, statementNo: e.target.value })} placeholder="AUTO" />
            </Field>
            <Field label={t(lang, 'intake.receipt.customerIdNo')}>
              <Input value={intake.customerIdNo} onChange={(e) => setIntake({ ...intake, customerIdNo: e.target.value })} />
            </Field>
            <Field label={t(lang, 'intake.receipt.odometer')}>
              <Input value={intake.odometerKm} onChange={(e) => setIntake({ ...intake, odometerKm: e.target.value })} />
            </Field>
          </div>

          {/* Fuel gauge */}
          <div className="mb-4">
            <Label className="mb-2 block flex items-center gap-1">
              <Fuel className="size-4" /> {t(lang, 'intake.receipt.fuelLevel')}
            </Label>
            <div className="grid grid-cols-5 gap-2">
              {FUEL_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setIntake({ ...intake, fuelLevel: lvl })}
                  className={`p-3 rounded-lg border-2 text-center transition ${intake.fuelLevel === lvl ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  <div className="fuel-bar mb-1" style={{ '--fuel-percent': `${FUEL_PERCENT[lvl]}%` } as any} />
                  <div className="text-xs">{t(lang, `ui.fuel.${lvl.toLowerCase().replace('_', '') === 'threequarter' ? 'threeQuarter' : lvl.toLowerCase().replace('_', '')}`)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Accessories */}
          <div className="mb-4">
            <Label className="mb-2 block">{t(lang, 'intake.receipt.accessories')}</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { key: 'hasSpareTire', label: 'intake.receipt.spareTire' },
                { key: 'hasJack', label: 'intake.receipt.jack' },
                { key: 'hasDocuments', label: 'intake.receipt.documents' },
                { key: 'hasExtraKey', label: 'intake.receipt.extraKey' },
                { key: 'hasWarningTriangle', label: 'intake.receipt.warningTriangle' },
                { key: 'hasFireExtinguisher', label: 'intake.receipt.fireExtinguisher' },
                { key: 'hasPersonalBelongings', label: 'intake.receipt.personalBelongings' },
              ].map((a) => (
                <label key={a.key} className="flex items-center gap-2 p-2 rounded border cursor-pointer">
                  <Checkbox
                    checked={intake[a.key as keyof typeof intake] as boolean}
                    onCheckedChange={(v) => setIntake({ ...intake, [a.key]: v })}
                  />
                  <span className="text-xs">{t(lang, a.label)}</span>
                </label>
              ))}
            </div>
            <div className="mt-2">
              <Field label={t(lang, 'intake.receipt.accessoriesOther')}>
                <Input value={intake.accessoriesOtherText} onChange={(e) => setIntake({ ...intake, accessoriesOtherText: e.target.value })} />
              </Field>
            </div>
          </div>

          {/* Damages */}
          <div className="mb-4">
            <Field label={t(lang, 'intake.receipt.damages')}>
              <Textarea
                rows={3}
                value={intake.damagesNotes}
                onChange={(e) => setIntake({ ...intake, damagesNotes: e.target.value })}
              />
            </Field>
          </div>

          {/* Disclaimer + signatures */}
          <div className="mb-3 p-3 rounded bg-muted/40 text-xs">
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox
                checked={intake.disclaimerAccepted}
                onCheckedChange={(v) => setIntake({ ...intake, disclaimerAccepted: v })}
              />
              <span>{t(lang, 'intake.receipt.disclaimer')}</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t(lang, 'intake.receipt.repName')}>
              <Input value={intake.repName} onChange={(e) => setIntake({ ...intake, repName: e.target.value })} />
            </Field>
            <Field label={t(lang, 'intake.receipt.customerSignedName')}>
              <Input value={intake.customerNameSigned} onChange={(e) => setIntake({ ...intake, customerNameSigned: e.target.value })} />
            </Field>
          </div>
        </SectionCard>
      )}

      {serviceType === 'QUICK' && (
        <div className="mb-4 p-3 rounded bg-muted/40 text-xs text-muted-foreground text-center">
          {t(lang, 'intake.skipForQuick')}
        </div>
      )}

      {/* Services — grouped by category */}
      <SectionCard title={t(lang, 'intake.services.title')} className="mb-4">
        {(() => {
          const config = SERVICE_TYPE_CONFIG[serviceType]
          const cats = config.categories
          const labels = lang === 'ar' ? SERVICE_CATEGORY_LABELS_AR : SERVICE_CATEGORY_LABELS_EN
          return cats.map(cat => {
            const catServices = services.filter(s => s.active !== false && s.category === cat)
            if (catServices.length === 0) return null
            return (
              <div key={cat} className="mb-4">
                <div className="text-sm font-bold mb-2 text-brand-olive border-b border-border pb-1">
                  {labels[cat] || cat}
                </div>
                <div className="flex flex-wrap gap-2">
                  {catServices.map(s => (
                    <Button key={s.id} variant="outline" size="sm" onClick={() => addService(s)}>
                      <Plus className="size-3" /> {s.name} · {formatCurrency(s.defaultPrice, lang)}
                    </Button>
                  ))}
                </div>
              </div>
            )
          })
        })()}

        {/* Add custom service toggle + form */}
        <div className="mt-3 mb-3">
          {!showCustomService ? (
            <Button variant="outline" size="sm" onClick={() => setShowCustomService(true)}>
              <Plus className="size-3" /> {t(lang, 'intake.services.customAdd')}
            </Button>
          ) : (
            <Card className="p-3 bg-muted/30 border-dashed">
              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-12 md:col-span-5">
                  <Field label={t(lang, 'intake.services.customName')}>
                    <Input
                      value={customService.name}
                      onChange={(e) => setCustomService({ ...customService, name: e.target.value })}
                      placeholder={t(lang, 'intake.services.customNamePh')}
                      className="h-9"
                      dir="auto"
                    />
                  </Field>
                </div>
                <div className="col-span-4 md:col-span-2">
                  <Field label={t(lang, 'intake.services.customPrice')}>
                    <Input
                      type="number"
                      value={customService.price || ''}
                      onChange={(e) => setCustomService({ ...customService, price: Number(e.target.value) })}
                      placeholder="0"
                      className="h-9"
                    />
                  </Field>
                </div>
                <div className="col-span-4 md:col-span-2">
                  <Field label={t(lang, 'intake.services.customQty')}>
                    <Input
                      type="number"
                      value={customService.qty}
                      onChange={(e) => setCustomService({ ...customService, qty: Number(e.target.value) })}
                      className="h-9"
                    />
                  </Field>
                </div>
                <div className="col-span-4 md:col-span-3 flex gap-2">
                  <Button size="sm" onClick={addCustomService} className="bg-brand-olive text-white flex-1">
                    {t(lang, 'intake.services.save')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowCustomService(false)}>
                    <X className="size-4" />
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {selectedServices.length === 0 ? (
          <EmptyState title={t(lang, 'intake.services.empty')} />
        ) : (
          <div className="space-y-2">
            {selectedServices.map((l, i) => (
              <Card key={i} className="p-3">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-12 md:col-span-4 font-medium text-sm">{l.description}</div>
                  <div className="col-span-4 md:col-span-2">
                    <Input type="number" value={l.qty} onChange={(e) => updateLine(i, { qty: Number(e.target.value) })} className="h-8" />
                  </div>
                  <div className="col-span-4 md:col-span-2">
                    <Input type="number" value={l.unitPrice} onChange={(e) => updateLine(i, { unitPrice: Number(e.target.value) })} className="h-8" />
                  </div>
                  <div className="col-span-3 md:col-span-2 text-end font-bold">{formatCurrency(l.total, lang)}</div>
                  <div className="col-span-1 text-end">
                    <Button size="icon" variant="ghost" onClick={() => setSelectedServices((prev) => prev.filter((_, idx) => idx !== i))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Review & Handover */}
      <SectionCard title={t(lang, 'intake.review.section')} className="mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <Field label={t(lang, 'intake.review.date')}>
            <Input
              type="date"
              value={reviewDate}
              onChange={(e) => setReviewDate(e.target.value)}
            />
          </Field>
        </div>
        <Field label={t(lang, 'intake.review.notes')}>
          <textarea
            className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder={t(lang, 'intake.review.notesPh')}
            dir="auto"
          />
        </Field>
      </SectionCard>

      {/* Payment */}
      <SectionCard title={t(lang, 'intake.payment.title')} className="mb-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <Field label={t(lang, 'common.discount')}>
            <Input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
          </Field>
          <Field label={t(lang, 'common.tax')}>
            <Input type="number" value={tax} onChange={(e) => setTax(Number(e.target.value))} />
          </Field>
          <Field label={t(lang, 'intake.payment.method')}>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">{t(lang, 'intake.payment.cash')}</SelectItem>
                <SelectItem value="CARD">{t(lang, 'intake.payment.card')}</SelectItem>
                <SelectItem value="TRANSFER">{t(lang, 'intake.payment.transfer')}</SelectItem>
                <SelectItem value="WALLET">{t(lang, 'intake.payment.wallet')}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label={t(lang, 'intake.payment.status')}>
            <Select value={paymentStatus} onValueChange={setPaymentStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="UNPAID">{t(lang, 'intake.payment.unpaid')}</SelectItem>
                <SelectItem value="PARTIAL">{t(lang, 'intake.payment.partial')}</SelectItem>
                <SelectItem value="PAID">{t(lang, 'intake.payment.paidFull')}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label={t(lang, 'intake.payment.paid')}>
          <Input type="number" value={paidAmount} onChange={(e) => setPaidAmount(Number(e.target.value))} className="max-w-xs" />
        </Field>
        <div className="mt-3 flex items-center justify-between p-3 rounded bg-muted/40">
          <span className="text-sm">{t(lang, 'common.total')}</span>
          <span className="text-2xl font-bold text-primary">{formatCurrency(total, lang)}</span>
        </div>
      </SectionCard>

      <div className="flex justify-end gap-2">
        <Button size="lg" onClick={submit} disabled={submitting}>
          {submitting ? <Loader2 className="size-4 animate-spin" /> : <PenLine className="size-4" />}
          {submitting ? t(lang, 'intake.submitting') : t(lang, 'intake.submit')}
        </Button>
      </div>
    </div>
  )
}
