'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// ---------- PageHeader ----------
export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="size-11 rounded-xl bg-primary/10 text-primary grid place-items-center">
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

// ---------- StatCard (KPI) ----------
export function StatCard({
  label,
  value,
  icon,
  trend,
  accent = 'orange',
}: {
  label: string
  value: React.ReactNode
  icon?: React.ReactNode
  trend?: { value: string; up: boolean }
  accent?: 'orange' | 'olive' | 'red' | 'blue' | 'gray'
}) {
  const accentBg: Record<string, string> = {
    orange: 'bg-[#eaedf7] text-[#2b3674] dark:bg-[#232b52] dark:text-[#c3ccf1]',
    olive: 'bg-[#e6f4ef] text-[#007a55] dark:bg-[#0a2e22] dark:text-[#7fd4b0]',
    red: 'bg-[#fbe6ec] text-[#c70036] dark:bg-[#3a0a17] dark:text-[#f2a0b6]',
    blue: 'bg-[#e8f0fb] text-[#3b5bdb] dark:bg-[#101d3a] dark:text-[#9db9f5]',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  }
  return (
    <Card className="kpi-card p-4 gap-3">
      <div className="flex items-start justify-between">
        <div className="text-sm text-muted-foreground">{label}</div>
        {icon && (
          <div className={cn('size-9 rounded-lg grid place-items-center', accentBg[accent])}>
            {icon}
          </div>
        )}
      </div>
      <div className="text-2xl font-bold tracking-tight">{value}</div>
      {trend && (
        <div
          className={cn(
            'text-xs font-medium',
            trend.up ? 'text-[#007a55]' : 'text-[#c70036]'
          )}
        >
          {trend.up ? '▲' : '▼'} {trend.value}
        </div>
      )}
    </Card>
  )
}

// ---------- EmptyState ----------
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {icon && <div className="text-muted-foreground/40 mb-3">{icon}</div>}
      <p className="text-base font-medium">{title}</p>
      {description && (
        <p className="text-sm text-muted-foreground mt-1 max-w-md">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ---------- SectionCard ----------
export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <Card className={cn('p-0 gap-0', className)}>
      {(title || actions) && (
        <CardHeader className="flex-row items-center justify-between border-b py-3 px-4 space-y-0">
          <div>
            {title && <CardTitle className="text-base">{title}</CardTitle>}
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            )}
          </div>
          {actions}
        </CardHeader>
      )}
      <CardContent className={cn('p-4', bodyClassName)}>{children}</CardContent>
    </Card>
  )
}

// ---------- StatusBadge ----------
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status-badge status-${status}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

// ---------- LoadingSkeleton ----------
export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}

// ---------- Field ----------
export function Field({
  label,
  children,
  required,
  hint,
}: {
  label: string
  children: React.ReactNode
  required?: boolean
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">
        {label}
        {required && <span className="text-red-500 ms-1">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}
