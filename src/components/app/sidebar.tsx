'use client'

import * as React from 'react'
import { useLang } from '@/stores/lang'
import { useSession } from '@/stores/session'
import { t } from '@/lib/i18n'
import { can, type Permission } from '@/lib/session'
import { Logo } from './logo'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, ClipboardPlus, ScanLine, ShoppingCart,
  Wrench, ShieldCheck, Boxes, ArrowLeftRight, Truck, UserCog,
  Fingerprint, Wallet, Bell, MessageSquare, BarChart3, Settings,
  BookOpen, PiggyBank,
  type LucideIcon,
} from 'lucide-react'

export type ViewId =
  | 'dashboard' | 'crm' | 'intake' | 'pos' | 'ai-scan'
  | 'jobs' | 'warranties' | 'inventory' | 'movements' | 'purchases'
  | 'hr' | 'attendance' | 'payroll' | 'followups' | 'feedback'
  | 'notifications' | 'reports' | 'settings' | 'accounting' | 'treasury'

interface NavItem {
  id: ViewId
  icon: LucideIcon
  perm: Permission
}

const GROUPS: { labelKey: string; items: NavItem[] }[] = [
  {
    labelKey: 'nav.group.operations',
    items: [
      { id: 'dashboard', icon: LayoutDashboard, perm: 'dashboard.view' },
      { id: 'crm', icon: Users, perm: 'crm.view' },
      { id: 'intake', icon: ClipboardPlus, perm: 'intake.create' },
      { id: 'pos', icon: ShoppingCart, perm: 'pos.use' },
      { id: 'ai-scan', icon: ScanLine, perm: 'ai.scan' },
      { id: 'jobs', icon: Wrench, perm: 'jobs.view' },
      { id: 'warranties', icon: ShieldCheck, perm: 'warranties.view' },
    ],
  },
  {
    labelKey: 'nav.group.inventory',
    items: [
      { id: 'inventory', icon: Boxes, perm: 'inventory.view' },
      { id: 'movements', icon: ArrowLeftRight, perm: 'inventory.view' },
      { id: 'purchases', icon: Truck, perm: 'purchases.view' },
    ],
  },
  {
    labelKey: 'nav.group.hr',
    items: [
      { id: 'hr', icon: UserCog, perm: 'hr.view' },
      { id: 'attendance', icon: Fingerprint, perm: 'attendance.view' },
      { id: 'payroll', icon: Wallet, perm: 'payroll.view' },
    ],
  },
  {
    labelKey: 'nav.group.finance',
    items: [
      { id: 'accounting', icon: BookOpen, perm: 'accounting.view' },
      { id: 'treasury', icon: PiggyBank, perm: 'accounting.view' },
    ],
  },
  {
    labelKey: 'nav.group.engagement',
    items: [
      { id: 'followups', icon: Bell, perm: 'followups.view' },
      { id: 'feedback', icon: MessageSquare, perm: 'feedback.view' },
      { id: 'notifications', icon: Bell, perm: 'notifications.view' },
    ],
  },
  {
    labelKey: 'nav.group.system',
    items: [
      { id: 'reports', icon: BarChart3, perm: 'reports.view' },
      { id: 'settings', icon: Settings, perm: 'settings.manage' },
    ],
  },
]

export function Sidebar({
  current,
  onNavigate,
  onMobileClose,
}: {
  current: ViewId
  onNavigate: (v: ViewId) => void
  onMobileClose?: () => void
}) {
  const lang = useLang((s) => s.lang)
  const role = useSession((s) => s.role)

  return (
    <aside
      className="flex flex-col h-full w-64 shrink-0 text-sidebar-foreground"
      style={{ background: 'var(--sidebar)' }}
    >
      {/* Brand */}
      <div className="px-4 py-4 border-b border-sidebar-border flex items-center gap-3">
        <Logo size={40} />
        <div className="leading-tight">
          <div className="font-bold text-sm tracking-wide text-sidebar-foreground">HIGHEND</div>
          <div className="text-[10px] text-muted-foreground -mt-0.5">CAR PROTECTION</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto custom-scroll px-2 py-2 space-y-0.5">
        {GROUPS.map((g) => {
          const visible = g.items.filter((it) => can(role, it.perm))
          if (visible.length === 0) return null
          return (
            <div key={g.labelKey}>
              <div className="nav-group-label">{t(lang, g.labelKey)}</div>
              {visible.map((it) => {
                const Icon = it.icon
                const active = current === it.id
                return (
                  <button
                    key={it.id}
                    onClick={() => {
                      onNavigate(it.id)
                      onMobileClose?.()
                    }}
                    className={cn('nav-link w-full text-start', active && 'active')}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{t(lang, `nav.${it.id}`)}</span>
                  </button>
                )
              })}
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-sidebar-border text-[10px] text-sidebar-foreground/60">
        © 2026 HIGHEND CAR PROTECTION
      </div>
    </aside>
  )
}
