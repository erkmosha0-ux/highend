'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'
import { EmptyState, Field, LoadingSkeleton } from '@/components/app/atoms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Banknote, Wallet, Smartphone, Landmark, CreditCard,
  RefreshCw, ArrowDownCircle, ArrowDownToLine, ArrowUpFromLine,
  Trash2, BookOpen, History, Settings2,
} from 'lucide-react'

// ============================================================
// HIGHEND CAR PROTECTION — Treasury / Cash
// تصميم مطابق لمرجع erp.sundspeak.com/cash:
//   - خلفية فاتحة #f1f4fb وخط Cairo
//   - كروت بيضاء بحواف مدورة: أيقونة + الاسم + رقم الموبايل
//   - الرصيد الكبير كحلي #2b3674 على الجهة المقابلة للاسم
//   - صف افتتاحى | داخل (#007a55) | خارج (#c70036) بدون فواصل
//   - "محدث من تاريخ" بالأسفل
//   - شريط "صافى رصيد الخزنة" بخلفية #eaedf7
//   - سجل الحركات بشريط علوي كريمي #fffbeb
// ============================================================

// ألوان المرجع
const NAVY = '#2b3674'
const DARK = '#172136'
const GRAY = '#5c6f8a'
const IN_GREEN = '#007a55'
const OUT_RED = '#c70036'

// أيقونة مناسبة لكل نوع خزنة
function treasuryIcon(method: string, cardType: string | null) {
  if (method === 'CASH') return <Banknote className="w-[22px] h-[22px]" />
  if (method === 'WALLET') return <Wallet className="w-[22px] h-[22px]" />
  if (method === 'INSTAPAY') return <Smartphone className="w-[22px] h-[22px]" />
  if (method === 'BANK_TRANSFER') return <Landmark className="w-[22px] h-[22px]" />
  if (method === 'CARD') return <CreditCard className="w-[22px] h-[22px]" />
  return <BookOpen className="w-[22px] h-[22px]" />
}

const OUT_TYPES = ['EXPENSE', 'WITHDRAW', 'REFUND', 'OTHER'] as const

// تنسيق رقم مطابق للمرجع: 243198.00 بدون فواصل ولا رمز عملة
const fmt = (n: number) => (Number(n) || 0).toFixed(2)

// تاريخ محلي yyyy-mm-dd
function ymd(d: Date | string) {
  const x = new Date(d)
  if (isNaN(x.getTime())) return '—'
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export function TreasuryView() {
  const lang = useLang((s) => s.lang)
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [outOpen, setOutOpen] = React.useState(false)
  const [openOpen, setOpenOpen] = React.useState(false)
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [history, setHistory] = React.useState<any | null>(null)
  const [historyLoading, setHistoryLoading] = React.useState(false)
  const [selectedTreasury, setSelectedTreasury] = React.useState<any | null>(null)
  const [now, setNow] = React.useState(new Date())

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/treasury')
      const d = await res.json()
      setData(d)
    } catch (e) { console.error(e) }
    finally { setLoading(false); setNow(new Date()) }
  }, [])

  React.useEffect(() => { load() }, [load])

  const [outForm, setOutForm] = React.useState({
    treasuryId: '', amount: 0, description: '', outType: 'EXPENSE' as typeof OUT_TYPES[number], entryDate: '',
  })
  const [openForm, setOpenForm] = React.useState({
    treasuryId: '', openingBalance: 0, sinceDate: '',
  })

  const openOutDialog = (treasury: any) => {
    setOutForm({ ...outForm, treasuryId: treasury.id, entryDate: new Date().toISOString().slice(0, 10) })
    setSelectedTreasury(treasury)
    setOutOpen(true)
  }
  const openHistoryDialog = async (treasury: any) => {
    setSelectedTreasury(treasury)
    setHistoryOpen(true)
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/treasury?treasuryId=${treasury.id}`)
      const d = await res.json()
      setHistory(d.treasury)
    } catch (e) { toast.error('فشل تحميل السجل') }
    finally { setHistoryLoading(false) }
  }
  const deleteEntry = async (entryId: string) => {
    if (!confirm(t(lang, 'treasury.confirmDelete'))) return
    try {
      const res = await fetch(`/api/treasury?entryId=${entryId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('تم حذف الحركة')
        // حدّث السجل لو مفتوح
        if (selectedTreasury && historyOpen) {
          const r2 = await fetch(`/api/treasury?treasuryId=${selectedTreasury.id}`)
          setHistory((await r2.json()).treasury)
        }
        load()
      } else { const r = await res.json(); toast.error(r.error || 'خطأ') }
    } catch (e) { toast.error('فشل') }
  }
  const openOpeningDialog = (treasury: any) => {
    setOpenForm({
      treasuryId: treasury.id,
      openingBalance: treasury.opening || 0,
      sinceDate: new Date(treasury.sinceDate).toISOString().slice(0, 10),
    })
    setSelectedTreasury(treasury)
    setOpenOpen(true)
  }

  const saveOut = async () => {
    if (outForm.amount <= 0) { toast.error('المبلغ لازم يكون أكبر من صفر'); return }
    try {
      const res = await fetch('/api/treasury', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'OUT',
          treasuryId: outForm.treasuryId,
          amount: outForm.amount,
          description: `${t(lang, `treasury.outType.${outForm.outType}`)} — ${outForm.description || ''}`.trim(),
          entryDate: outForm.entryDate,
        }),
      })
      const r = await res.json()
      if (res.ok) {
        toast.success('تم تسجيل المصروف')
        setOutOpen(false)
        setOutForm({ treasuryId: '', amount: 0, description: '', outType: 'EXPENSE', entryDate: '' })
        load()
      } else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل الاتصال') }
  }

  const saveOpening = async () => {
    try {
      const res = await fetch('/api/treasury', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'OPENING',
          treasuryId: openForm.treasuryId,
          openingBalance: Number(openForm.openingBalance),
          sinceDate: openForm.sinceDate,
        }),
      })
      const r = await res.json()
      if (res.ok) {
        toast.success('تم ضبط الرصيد الافتتاحي')
        setOpenOpen(false)
        load()
      } else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل') }
  }

  const rebuild = async () => {
    try {
      const res = await fetch('/api/treasury', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REBUILD' }),
      })
      const r = await res.json()
      if (res.ok) {
        toast.success(`تمت إعادة البناء (${r.processed} دفعة)`)
        setData(r.summary)
      } else toast.error(r.error || 'خطأ')
    } catch (e) { toast.error('فشل') }
  }

  if (loading || !data) return <LoadingSkeleton />

  // تاريخ أعلى الصفحة: 2026-11-20 23:25
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  return (
    <div
      className="-m-4 md:-m-6 p-4 md:p-7 min-h-full bg-[#f1f4fb] space-y-6"
    >
      {/* رأس الصفحة: العنوان يمين + التاريخ شمال (في RTL) */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-[22px] font-bold" style={{ color: NAVY }}>
          {t(lang, 'treasury.title')}
        </h1>
        <div className="flex items-center gap-1.5">
          <span className="text-[15px]" style={{ color: GRAY }} dir="ltr">{dateStr}</span>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 hover:bg-white/70"
            style={{ color: GRAY }}
            onClick={rebuild}
            title={t(lang, 'treasury.rebuild')}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* كروت الخزن — شبكة 3 أعمدة */}
      {data.treasuries.length === 0 ? (
        <div className="rounded-2xl bg-white p-8">
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title={t(lang, 'treasury.entries.empty')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.treasuries.map((tr: any) => (
            <TreasuryCard
              key={tr.id}
              treasury={tr}
              lang={lang}
              onOut={() => openOutDialog(tr)}
              onOpening={() => openOpeningDialog(tr)}
              onOpenHistory={() => openHistoryDialog(tr)}
            />
          ))}
        </div>
      )}

      {/* شريط صافى رصيد الخزنة */}
      <div
        className="rounded-3xl px-7 py-6 flex items-center justify-between flex-wrap gap-3"
        style={{ backgroundColor: '#eaedf7' }}
      >
        <div className="text-xl font-bold" style={{ color: NAVY }}>
          {t(lang, 'treasury.totalBalance')}
        </div>
        <div className="text-[30px] leading-none font-extrabold tracking-tight" style={{ color: NAVY }} dir="ltr">
          {fmt(data.totalBalance)}
        </div>
      </div>

      {/* سجل آخر الحركات عبر كل الخزن */}
      <MovementsLog
        entries={data.recentEntries ?? []}
        lang={lang}
        onDelete={deleteEntry}
      />

      {/* === Dialog: تسجيل مصروف/سحب === */}
      <Dialog open={outOpen} onOpenChange={setOutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t(lang, 'treasury.addOut')}
              {selectedTreasury && ` — ${selectedTreasury.label}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label={t(lang, 'treasury.outType')}>
              <div className="grid grid-cols-2 gap-2">
                {OUT_TYPES.map(ot => (
                  <Button
                    key={ot}
                    type="button"
                    variant={outForm.outType === ot ? 'default' : 'outline'}
                    onClick={() => setOutForm({ ...outForm, outType: ot })}
                  >
                    {t(lang, `treasury.outType.${ot}`)}
                  </Button>
                ))}
              </div>
            </Field>
            <Field label={t(lang, 'treasury.amount')}>
              <Input
                type="number"
                value={outForm.amount || ''}
                onChange={(e) => setOutForm({ ...outForm, amount: Number(e.target.value) })}
              />
            </Field>
            <Field label={t(lang, 'treasury.desc')}>
              <Input
                value={outForm.description}
                onChange={(e) => setOutForm({ ...outForm, description: e.target.value })}
                placeholder={t(lang, 'treasury.desc')}
              />
            </Field>
            <Field label={t(lang, 'treasury.date')}>
              <Input
                type="date"
                value={outForm.entryDate}
                onChange={(e) => setOutForm({ ...outForm, entryDate: e.target.value })}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOutOpen(false)}>{t(lang, 'acc.cancel')}</Button>
            <Button onClick={saveOut}>{t(lang, 'acc.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* === Dialog: ضبط الرصيد الافتتاحي === */}
      <Dialog open={openOpen} onOpenChange={setOpenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t(lang, 'treasury.setOpening')}
              {selectedTreasury && ` — ${selectedTreasury.label}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label={t(lang, 'treasury.opening')}>
              <Input
                type="number"
                value={openForm.openingBalance || ''}
                onChange={(e) => setOpenForm({ ...openForm, openingBalance: Number(e.target.value) })}
              />
            </Field>
            <Field label={t(lang, 'treasury.fromDate')}>
              <Input
                type="date"
                value={openForm.sinceDate}
                onChange={(e) => setOpenForm({ ...openForm, sinceDate: e.target.value })}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenOpen(false)}>{t(lang, 'acc.cancel')}</Button>
            <Button onClick={saveOpening}>{t(lang, 'acc.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* === Dialog: سجل حركات خزنة كامل === */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              {t(lang, 'treasury.entries')}
              {selectedTreasury && (
                <span style={{ color: GRAY }} className="font-normal">
                  — {selectedTreasury.label}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto custom-scroll -mx-2 px-2">
            {historyLoading ? (
              <LoadingSkeleton rows={4} />
            ) : !history || history.entries.length === 0 ? (
              <EmptyState
                icon={<History className="w-8 h-8" />}
                title={t(lang, 'treasury.entries.empty')}
              />
            ) : (
              <table className="w-full text-sm">
                <thead className="text-xs border-b" style={{ color: GRAY }}>
                  <tr>
                    <th className="text-start font-medium py-2 px-2">{t(lang, 'treasury.date')}</th>
                    <th className="text-start font-medium py-2 px-2">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                    <th className="text-start font-medium py-2 px-2">{t(lang, 'treasury.desc')}</th>
                    <th className="text-end font-medium py-2 px-2">{t(lang, 'treasury.amount')}</th>
                    <th className="text-center font-medium py-2 px-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {history.entries.map((e: any) => (
                    <tr key={e.id} className="border-b last:border-0 hover:bg-[#f1f4fb]">
                      <td className="py-2 px-2 font-mono text-xs whitespace-nowrap" style={{ color: GRAY }}>
                        {new Date(e.entryDate).toLocaleString('en-GB', {
                          year: '2-digit', month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </td>
                      <td className="py-2 px-2">
                        <EntryTypeBadge type={e.type} lang={lang} />
                      </td>
                      <td className="py-2 px-2" style={{ color: GRAY }}>{e.description || '—'}</td>
                      <td className="py-2 px-2 text-end font-mono font-semibold whitespace-nowrap" dir="ltr"
                        style={{ color: e.type === 'OUT' ? OUT_RED : e.type === 'IN' ? IN_GREEN : GRAY }}>
                        {e.type === 'OUT' ? '−' : e.type === 'IN' ? '+' : ''}{fmt(e.amount)}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 hover:text-red-600"
                          style={{ color: GRAY }}
                          onClick={() => deleteEntry(e.id)}
                          title={t(lang, 'treasury.deleteEntry')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============================================================
// كارت خزنة واحدة — مطابق للمرجع:
// أيقونة + اسم (+ رقم موبايل) أعلى اليمين، الرصيد الكبير كحلي أعلى الشمال،
// صف افتتاحى/داخل/خارج (الليبل ناحية اليمين والقيمة ناحية الشمال)،
// و"محدث من التاريخ" تحت.
// ============================================================
function TreasuryCard({
  treasury, lang, onOut, onOpening, onOpenHistory,
}: {
  treasury: any
  lang: 'ar' | 'en'
  onOut: () => void
  onOpening: () => void
  onOpenHistory: () => void
}) {
  return (
    <div
      className="group relative rounded-2xl bg-white p-6 cursor-pointer transition-shadow"
      style={{ boxShadow: '0 2px 12px rgba(43, 54, 116, 0.06)' }}
      onClick={onOpenHistory}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(43, 54, 116, 0.12)' }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(43, 54, 116, 0.06)' }}
    >
      {/* Header: الأيقونة + الاسم + رقم الموبايل */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0" style={{ color: DARK }}>
            {treasuryIcon(treasury.method, treasury.cardType)}
          </span>
          <div className="min-w-0">
            <div className="text-[17px] font-bold leading-tight truncate" style={{ color: DARK }}>
              {treasury.label}
            </div>
            {treasury.phone && (
              <div className="text-[15px] mt-0.5" style={{ color: GRAY }} dir="ltr">
                {treasury.phone}
              </div>
            )}
          </div>
        </div>
        {/* أزرار الإجراءات — تظهر عند المرور بالماوس عشان الكارت يفضل نضيف زي المرجع */}
        <div className="flex gap-1 shrink-0 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          <Button
            size="icon"
            variant="ghost"
            className="size-7 hover:bg-[#f1f4fb]"
            style={{ color: GRAY }}
            onClick={(e) => { e.stopPropagation(); onOpening() }}
            title={lang === 'ar' ? 'رصيد افتتاحي' : 'Opening'}
          >
            <Settings2 className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-7 hover:bg-[#f1f4fb]"
            style={{ color: GRAY }}
            onClick={(e) => { e.stopPropagation(); onOut() }}
            title={lang === 'ar' ? 'مصروف' : 'Expense'}
          >
            <ArrowDownCircle className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* الرصيد الرئيسي — كحلي كبير على الجهة المقابلة للاسم */}
      <div className="mt-4 text-end">
        <span className="text-[32px] leading-none font-extrabold tracking-tight" style={{ color: NAVY }} dir="ltr">
          {fmt(treasury.balance)}
        </span>
      </div>

      {/* صف الأرصدة الثلاثة: افتتاحى | داخل | خارج — بدون فواصل */}
      <div className="mt-6 ps-6 grid grid-cols-3 gap-3">
        <StatCol label={t(lang, 'treasury.opening')} value={fmt(treasury.opening)} valueColor={DARK} />
        <StatCol label={t(lang, 'treasury.in')} value={fmt(treasury.inward)} valueColor={IN_GREEN} />
        <StatCol label={t(lang, 'treasury.out')} value={fmt(treasury.outward)} valueColor={OUT_RED} />
      </div>

      {/* محدث من */}
      <div className="mt-5 ps-6 text-[15px]" style={{ color: GRAY }}>
        {t(lang, 'treasury.since')} <span dir="ltr">{ymd(treasury.sinceDate)}</span>
      </div>
    </div>
  )
}

// عمود إحصائية: الليبل ناحية نهاية السطر والقيمة ناحية البداية (نفس تأثير المرجع)
function StatCol({ label, value, valueColor }: { label: string; value: string; valueColor: string }) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <span className="text-end text-[15px] whitespace-nowrap" style={{ color: GRAY }}>{label}</span>
      <span className="text-start text-[17px] font-bold whitespace-nowrap" style={{ color: valueColor }} dir="ltr">
        {value}
      </span>
    </div>
  )
}

// ============================================================
// شارة نوع الحركة (OPENING / IN / OUT)
// ============================================================
function EntryTypeBadge({ type, lang }: { type: string; lang: 'ar' | 'en' }) {
  const styles: Record<string, React.CSSProperties> = {
    OPENING: { backgroundColor: '#eaedf7', color: NAVY },
    IN: { backgroundColor: 'rgba(0, 122, 85, 0.10)', color: IN_GREEN },
    OUT: { backgroundColor: 'rgba(199, 0, 54, 0.10)', color: OUT_RED },
  }
  const icons: Record<string, React.ReactNode> = {
    OPENING: <Settings2 className="w-3 h-3" />,
    IN: <ArrowDownToLine className="w-3 h-3" />,
    OUT: <ArrowUpFromLine className="w-3 h-3" />,
  }
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold"
      style={styles[type] ?? styles.OPENING}
    >
      {icons[type]}
      {t(lang, `treasury.type.${type}` as any)}
    </span>
  )
}

// ============================================================
// سجل آخر الحركات عبر كل الخزن (أسفل شريط الإجمالي)
// شريط علوي كريمي #fffbeb زي بداية القسم السفلية في المرجع
// ============================================================
function MovementsLog({
  entries, lang, onDelete,
}: {
  entries: any[]
  lang: 'ar' | 'en'
  onDelete: (entryId: string) => void
}) {
  return (
    <div
      className="rounded-2xl bg-white overflow-hidden"
      style={{ boxShadow: '0 2px 12px rgba(43, 54, 116, 0.06)' }}
    >
      <div className="flex items-center gap-2 px-6 py-4" style={{ backgroundColor: '#fffbeb' }}>
        <History className="w-4 h-4" style={{ color: NAVY }} />
        <h2 className="text-[15px] font-bold" style={{ color: NAVY }}>{t(lang, 'treasury.movements')}</h2>
        <span className="text-xs" style={{ color: GRAY }}>({entries.length})</span>
      </div>

      {entries.length === 0 ? (
        <div className="p-8">
          <EmptyState
            icon={<History className="w-8 h-8" />}
            title={t(lang, 'treasury.movements.empty')}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="text-xs" style={{ color: GRAY }}>
              <tr className="border-b" style={{ borderColor: '#eef1f8' }}>
                <th className="text-start font-medium py-2.5 px-6">{t(lang, 'treasury.date')}</th>
                <th className="text-start font-medium py-2.5 px-2">{lang === 'ar' ? 'الخزنة' : 'Treasury'}</th>
                <th className="text-start font-medium py-2.5 px-2">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="text-start font-medium py-2.5 px-2">{t(lang, 'treasury.desc')}</th>
                <th className="text-end font-medium py-2.5 px-6">{t(lang, 'treasury.amount')}</th>
                <th className="text-center font-medium py-2.5 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e: any) => (
                <tr key={e.id} className="border-b last:border-0 hover:bg-[#f1f4fb]" style={{ borderColor: '#eef1f8' }}>
                  <td className="py-2.5 px-6 font-mono text-xs whitespace-nowrap" style={{ color: GRAY }}>
                    {new Date(e.entryDate).toLocaleString('en-GB', {
                      year: '2-digit', month: '2-digit', day: '2-digit',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-1.5">
                      <span style={{ color: DARK }}>
                        {treasuryIcon(e.treasury?.method, e.treasury?.cardType ?? null)}
                      </span>
                      <span className="font-semibold text-[13px]" style={{ color: DARK }}>
                        {e.treasury?.label ?? '—'}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2">
                    <EntryTypeBadge type={e.type} lang={lang} />
                  </td>
                  <td className="py-2.5 px-2 max-w-[280px] truncate" style={{ color: GRAY }}>
                    {e.description || '—'}
                  </td>
                  <td className="py-2.5 px-6 text-end font-mono font-semibold whitespace-nowrap" dir="ltr"
                    style={{ color: e.type === 'OUT' ? OUT_RED : e.type === 'IN' ? IN_GREEN : GRAY }}>
                    {e.type === 'OUT' ? '−' : e.type === 'IN' ? '+' : ''}{fmt(e.amount)}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7 hover:text-red-600"
                      style={{ color: GRAY }}
                      onClick={() => onDelete(e.id)}
                      title={t(lang, 'treasury.deleteEntry')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
