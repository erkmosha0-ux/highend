'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { PageHeader, SectionCard, Field, EmptyState } from '@/components/app/atoms'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, ScanLine, Upload, Camera, X, CheckCircle2 } from 'lucide-react'

export function AiScanView() {
  const lang = useLang((s) => s.lang)
  const [photos, setPhotos] = React.useState<string[]>([])
  const [scanning, setScanning] = React.useState(false)
  const [result, setResult] = React.useState<any | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const onFiles = (files: FileList | null) => {
    if (!files) return
    const remaining = 8 - photos.length
    Array.from(files).slice(0, remaining).forEach((f) => {
      const reader = new FileReader()
      reader.onload = () => setPhotos((p) => [...p, reader.result as string])
      reader.readAsDataURL(f)
    })
  }

  const scan = async () => {
    if (photos.length === 0) {
      toast.error(t(lang, 'aiScan.noImage'))
      return
    }
    setScanning(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: photos }),
      })
      const data = await res.json()
      if (data.ok) {
        setResult(data)
        toast.success(t(lang, 'intake.aiScan.success'))
      } else {
        toast.error(data.messageAr || data.messageEn || t(lang, 'aiScan.emptyResponse'))
      }
    } catch (e: any) {
      toast.error(t(lang, 'aiScan.networkError'))
    } finally {
      setScanning(false)
    }
  }

  return (
    <div>
      <PageHeader title={t(lang, 'aiScan.title')} subtitle={t(lang, 'aiScan.subtitle')} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard title={t(lang, 'aiScan.title')}>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <div className="flex flex-wrap gap-2 mb-4">
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" /> {t(lang, 'aiScan.upload')}
            </Button>
            <Button size="sm" onClick={scan} disabled={scanning || photos.length === 0}>
              {scanning ? <Loader2 className="size-4 animate-spin" /> : <ScanLine className="size-4" />}
              {scanning ? t(lang, 'aiScan.scanning') : t(lang, 'aiScan.start')}
            </Button>
          </div>

          {photos.length === 0 ? (
            <EmptyState icon={<Camera className="size-12" />} title={t(lang, 'intake.aiScan.noPhotos')} description={t(lang, 'intake.aiScan.maxPhotos')} />
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <div key={i} className="relative aspect-square rounded-md overflow-hidden ring-1 ring-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt={`preview-${i}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 end-1 size-5 rounded-full bg-black/70 text-white grid place-items-center"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t(lang, 'aiScan.result')}>
          {!result ? (
            <EmptyState icon={<ScanLine className="size-12" />} title={t(lang, 'common.noData')} description={t(lang, 'aiScan.emptyResponse')} />
          ) : (
            <Card className="p-4">
              <div className="flex items-center gap-2 text-emerald-600 font-bold mb-3">
                <CheckCircle2 className="size-5" /> {t(lang, 'aiScan.detectedFields')}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Field label={t(lang, 'aiScan.make')}>{result.make || '—'}</Field>
                <Field label={t(lang, 'aiScan.model')}>{result.model || '—'}</Field>
                <Field label={t(lang, 'aiScan.year')}>{result.year || '—'}</Field>
                <Field label={t(lang, 'aiScan.color')}>{result.color || '—'}</Field>
                <Field label={t(lang, 'aiScan.plate')}>{result.plate || '—'}</Field>
                <Field label={t(lang, 'aiScan.odometer')}>{result.odometerKm || '—'}</Field>
                <div className="col-span-2">
                  <Field label={t(lang, 'aiScan.damages')}>{result.damages || '—'}</Field>
                </div>
              </div>
            </Card>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
