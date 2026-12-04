'use client'

import { Suspense } from 'react'
import { useSearchParams, usePathname } from 'next/navigation'
import { AppShell } from '@/components/app/shell'
import type { ViewId } from '@/components/app/sidebar'

const VALID_VIEWS: ViewId[] = [
  'dashboard', 'crm', 'intake', 'pos', 'ai-scan', 'jobs', 'warranties',
  'inventory', 'movements', 'purchases', 'hr', 'attendance', 'payroll',
  'followups', 'feedback', 'notifications', 'reports', 'settings', 'accounting', 'treasury',
]

function HomeInner() {
  const sp = useSearchParams()
  const pathname = usePathname()
  // /cash → الخزنة (rewrite بيحافظ على المسار في المتصفح)
  const v = (pathname === '/cash' ? 'treasury' : sp.get('v')) as ViewId | null
  const view: ViewId = v && VALID_VIEWS.includes(v) ? v : 'dashboard'
  return <AppShell initialView={view} />
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-pulse-soft text-muted-foreground">Loading…</div>
        </div>
      }
    >
      <HomeInner />
    </Suspense>
  )
}
