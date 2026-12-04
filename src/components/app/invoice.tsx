'use client'

import * as React from 'react'
import Image from 'next/image'
import { useLang } from '@/stores/lang'
import { t } from '@/lib/i18n'
import { formatCurrency, formatDate, COMPANY } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Logo } from './logo'

export interface InvoiceData {
  jobNo: string
  createdAt: string
  customer: { name: string; phone: string; email?: string | null; address?: string | null }
  vehicle: { make: string; model: string; year?: number | null; color?: string | null; licensePlate?: string | null; vin?: string | null }
  lines: Array<{
    description: string
    qty: number
    unitPrice: number
    discount: number
    total: number
  }>
  subtotal: number
  discount: number
  tax: number
  total: number
  paymentStatus: string
  paidAmount: number
  warranty?: {
    serialNumber: string
    serviceType: string
    issuedAt: string
    expiresAt: string
    terms?: string | null
  } | null
}

export function Invoice({ data }: { data: InvoiceData }) {
  const lang = useLang((s) => s.lang)
  const balance = data.total - data.paidAmount
  return (
    <div className="print-area bg-white text-black p-8 max-w-[820px] mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-orange-500 pb-4">
        <div className="flex items-center gap-3">
          <Logo size={64} />
          <div>
            <div className="text-xl font-bold tracking-wide">{COMPANY.name}</div>
            <div className="text-xs text-gray-600">{lang === 'ar' ? COMPANY.addressAr : COMPANY.address}</div>
            <div className="text-xs text-gray-600">{COMPANY.phone}</div>
          </div>
        </div>
        <div className="text-end">
          <div className="text-2xl font-bold text-orange-600">
            {t(lang, 'inv.doc.title')}
          </div>
          <div className="text-sm mt-1">
            <span className="text-gray-600">{t(lang, 'inv.doc.invoiceNo')}:</span>{' '}
            <span className="font-bold">{data.jobNo}</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-600">{t(lang, 'inv.doc.date')}:</span>{' '}
            <span>{formatDate(data.createdAt, lang)}</span>
          </div>
        </div>
      </div>

      {/* Bill-to + Vehicle */}
      <div className="grid grid-cols-2 gap-4 my-5">
        <div className="border rounded-lg p-3 bg-gray-50">
          <div className="text-xs font-bold text-orange-600 mb-1">
            {t(lang, 'inv.doc.billTo')}
          </div>
          <div className="font-bold">{data.customer.name}</div>
          <div className="text-sm text-gray-700">{data.customer.phone}</div>
          {data.customer.email && (
            <div className="text-sm text-gray-700">{data.customer.email}</div>
          )}
        </div>
        <div className="border rounded-lg p-3 bg-gray-50">
          <div className="text-xs font-bold text-orange-600 mb-1">
            {t(lang, 'inv.doc.vehicle')}
          </div>
          <div className="font-bold">
            {data.vehicle.make} {data.vehicle.model} {data.vehicle.year ? `· ${data.vehicle.year}` : ''}
          </div>
          {data.vehicle.licensePlate && (
            <div className="text-sm text-gray-700">
              {t(lang, 'crm.plate')}: {data.vehicle.licensePlate}
            </div>
          )}
          {data.vehicle.color && (
            <div className="text-sm text-gray-700">
              {t(lang, 'crm.color')}: {data.vehicle.color}
            </div>
          )}
        </div>
      </div>

      {/* Line items */}
      <table className="w-full text-sm border-collapse mb-5">
        <thead>
          <tr className="bg-gray-100 text-left">
            <th className="border p-2 text-start">#</th>
            <th className="border p-2 text-start">{t(lang, 'inv.doc.item')}</th>
            <th className="border p-2 text-center">{t(lang, 'inv.doc.qty')}</th>
            <th className="border p-2 text-end">{t(lang, 'inv.doc.price')}</th>
            <th className="border p-2 text-end">{t(lang, 'inv.doc.discount')}</th>
            <th className="border p-2 text-end">{t(lang, 'inv.doc.total')}</th>
          </tr>
        </thead>
        <tbody>
          {data.lines.map((ln, i) => (
            <tr key={i} className="border-b">
              <td className="border p-2 text-center text-gray-500">{i + 1}</td>
              <td className="border p-2">{ln.description}</td>
              <td className="border p-2 text-center">{ln.qty}</td>
              <td className="border p-2 text-end">{formatCurrency(ln.unitPrice, lang)}</td>
              <td className="border p-2 text-end">{formatCurrency(ln.discount, lang)}</td>
              <td className="border p-2 text-end font-medium">{formatCurrency(ln.total, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-5">
        <div className="w-72 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">{t(lang, 'inv.doc.subtotal')}:</span>
            <span>{formatCurrency(data.subtotal, lang)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">{t(lang, 'inv.doc.discount')}:</span>
            <span>− {formatCurrency(data.discount, lang)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">{t(lang, 'inv.doc.tax')}:</span>
            <span>{formatCurrency(data.tax, lang)}</span>
          </div>
          <div className="flex justify-between border-t pt-1 font-bold text-base">
            <span>{t(lang, 'inv.doc.grandTotal')}:</span>
            <span className="text-orange-600">{formatCurrency(data.total, lang)}</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>{t(lang, 'inv.doc.paidAmount')}:</span>
            <span>{formatCurrency(data.paidAmount, lang)}</span>
          </div>
          <div className="flex justify-between text-xs text-red-600">
            <span>{t(lang, 'inv.doc.balance')}:</span>
            <span>{formatCurrency(balance, lang)}</span>
          </div>
          <div className="flex justify-between pt-1">
            <span className="text-gray-600">{t(lang, 'inv.doc.paymentStatus')}:</span>
            <span className={`status-badge status-${data.paymentStatus}`}>
              {t(lang, `status.${data.paymentStatus.toLowerCase()}`)}
            </span>
          </div>
        </div>
      </div>

      {/* Warranty */}
      {data.warranty && (
        <div className="border-2 border-orange-500 rounded-lg p-4 mb-5">
          <div className="font-bold text-orange-600 mb-2">
            🛡 {t(lang, 'inv.doc.warranty')}
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">{t(lang, 'inv.doc.warrantySerial')}:</span>{' '}
              <span className="font-bold">{data.warranty.serialNumber}</span>
            </div>
            <div>
              <span className="text-gray-600">{t(lang, 'inv.doc.warrantyService')}:</span>{' '}
              {data.warranty.serviceType}
            </div>
            <div>
              <span className="text-gray-600">{t(lang, 'inv.doc.warrantyIssued')}:</span>{' '}
              {formatDate(data.warranty.issuedAt, lang)}
            </div>
            <div>
              <span className="text-gray-600">{t(lang, 'inv.doc.warrantyExpires')}:</span>{' '}
              {formatDate(data.warranty.expiresAt, lang)}
            </div>
            {data.warranty.terms && (
              <div className="col-span-2 text-xs text-gray-700 mt-1">
                {t(lang, 'inv.doc.warrantyTerms')}: {data.warranty.terms}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t pt-3 text-center text-xs text-gray-600">
        <p>{t(lang, 'inv.doc.footer')}</p>
        <p className="mt-1">{t(lang, 'inv.doc.contact')}</p>
      </div>
    </div>
  )
}

export function PrintInvoiceButton({ data }: { data: InvoiceData }) {
  const [show, setShow] = React.useState(false)
  const lang = useLang((s) => s.lang)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setShow(true)}>
        🖨 {t(lang, 'jobs.printInvoice')}
      </Button>
      {show && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 overflow-auto no-print">
          <div className="bg-white my-4 rounded-lg shadow-2xl max-w-4xl w-full">
            <div className="flex justify-between items-center p-3 border-b no-print">
              <div className="font-bold">Preview</div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => window.print()}>
                  {t(lang, 'common.print')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShow(false)}>
                  {t(lang, 'common.close')}
                </Button>
              </div>
            </div>
            <Invoice data={data} />
          </div>
        </div>
      )}
    </>
  )
}
