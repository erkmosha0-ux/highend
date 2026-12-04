// RBAC — roles & permissions
import type { Role } from './constants'

export type Permission =
  | 'dashboard.view'
  | 'crm.view'
  | 'intake.create'
  | 'pos.use'
  | 'ai.scan'
  | 'jobs.view'
  | 'warranties.view'
  | 'inventory.view'
  | 'inventory.adjust'
  | 'purchases.view'
  | 'purchases.create'
  | 'hr.view'
  | 'attendance.view'
  | 'payroll.view'
  | 'payroll.run'
  | 'followups.view'
  | 'feedback.view'
  | 'notifications.view'
  | 'reports.view'
  | 'settings.manage'
  | 'seed.run'
  | 'accounting.view'

const ALL: Permission[] = [
  'dashboard.view', 'crm.view', 'intake.create', 'pos.use', 'ai.scan',
  'jobs.view', 'warranties.view', 'inventory.view', 'inventory.adjust',
  'purchases.view', 'purchases.create', 'hr.view', 'attendance.view',
  'payroll.view', 'payroll.run', 'followups.view', 'feedback.view',
  'notifications.view', 'reports.view', 'settings.manage', 'seed.run',
  'accounting.view',
]

export const PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: ALL,
  GM: [
    'dashboard.view', 'crm.view', 'intake.create', 'pos.use', 'ai.scan',
    'jobs.view', 'warranties.view', 'inventory.view', 'inventory.adjust',
    'purchases.view', 'purchases.create', 'hr.view', 'attendance.view',
    'payroll.view', 'payroll.run', 'followups.view', 'feedback.view',
    'notifications.view', 'reports.view', 'accounting.view',
  ],
  SALES: [
    'dashboard.view', 'crm.view', 'intake.create', 'pos.use', 'ai.scan',
    'jobs.view', 'warranties.view', 'followups.view', 'feedback.view',
    'notifications.view',
  ],
  CASHIER: [
    'dashboard.view', 'pos.use', 'jobs.view', 'warranties.view',
    'notifications.view', 'reports.view', 'accounting.view',
  ],
  TECHNICIAN: [
    'dashboard.view', 'jobs.view', 'warranties.view', 'attendance.view',
    'notifications.view',
  ],
  STAFF: ['dashboard.view', 'notifications.view'],
}

export function can(role: Role, perm: Permission): boolean {
  return PERMISSIONS[role]?.includes(perm) ?? false
}
