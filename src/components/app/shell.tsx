'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { LangSync } from './lang-sync'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import type { ViewId } from './sidebar'
import { Dashboard } from '@/components/views/dashboard'
import { CrmView } from '@/components/views/crm'
import { IntakeView } from '@/components/views/intake'
import { PosView } from '@/components/views/pos'
import { AiScanView } from '@/components/views/ai-scan'
import { JobsView } from '@/components/views/jobs'
import { WarrantiesView } from '@/components/views/warranties'
import { InventoryView } from '@/components/views/inventory'
import { MovementsView } from '@/components/views/movements'
import { PurchasesView } from '@/components/views/purchases'
import { HrView } from '@/components/views/hr'
import { AttendanceView } from '@/components/views/attendance'
import { PayrollView } from '@/components/views/payroll'
import { FollowupsView } from '@/components/views/followups'
import { FeedbackView } from '@/components/views/feedback'
import { NotificationsView } from '@/components/views/notifications'
import { ReportsView } from '@/components/views/reports'
import { SettingsView } from '@/components/views/settings'
import { AccountingView } from '@/components/views/accounting'
import { TreasuryView } from '@/components/views/treasury'

export function AppShell({ initialView = 'dashboard' }: { initialView?: ViewId }) {
  const lang = useLang((s) => s.lang)
  const [view, setView] = React.useState<ViewId>(initialView)

  React.useEffect(() => {
    if (initialView) setView(initialView)
  }, [initialView])

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground relative">
      <LangSync />

      {/* Desktop sidebar */}
      <div className="hidden md:block h-full">
        <Sidebar current={view} onNavigate={setView} />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <Topbar current={view} onNavigate={setView} />
        <main
          className="flex-1 overflow-y-auto custom-scroll p-4 md:p-6"
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          key={view}
        >
          {renderView(view)}
        </main>
      </div>
    </div>
  )
}

function renderView(view: ViewId) {
  switch (view) {
    case 'dashboard': return <Dashboard />
    case 'crm': return <CrmView />
    case 'intake': return <IntakeView />
    case 'pos': return <PosView />
    case 'ai-scan': return <AiScanView />
    case 'jobs': return <JobsView />
    case 'warranties': return <WarrantiesView />
    case 'inventory': return <InventoryView />
    case 'movements': return <MovementsView />
    case 'purchases': return <PurchasesView />
    case 'hr': return <HrView />
    case 'attendance': return <AttendanceView />
    case 'payroll': return <PayrollView />
    case 'followups': return <FollowupsView />
    case 'feedback': return <FeedbackView />
    case 'notifications': return <NotificationsView />
    case 'reports': return <ReportsView />
    case 'settings': return <SettingsView />
    case 'accounting': return <AccountingView />
    case 'treasury': return <TreasuryView />
    default: return <Dashboard />
  }
}
