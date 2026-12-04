'use client'

import * as React from 'react'
import { useTheme } from 'next-themes'
import { useLang } from '@/stores/lang'
import { useSession } from '@/stores/session'
import { t } from '@/lib/i18n'
import { ROLES } from '@/lib/constants'
import { useNotificationCount } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Sidebar } from './sidebar'
import type { ViewId } from './sidebar'
import { Logo } from './logo'
import {
  Bell, Search, Sun, Moon, Menu, Globe, User, LogOut,
  Languages, ChevronDown,
} from 'lucide-react'

export function Topbar({
  current,
  onNavigate,
}: {
  current: ViewId
  onNavigate: (v: ViewId) => void
}) {
  const lang = useLang((s) => s.lang)
  const setLang = useLang((s) => s.setLang)
  const role = useSession((s) => s.role)
  const setRole = useSession((s) => s.setRole)
  const userName = useSession((s) => s.userName)
  const { theme, setTheme } = useTheme()
  const { count } = useNotificationCount()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
      <div className="flex items-center gap-3 px-4 h-14">
        {/* Mobile menu */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side={lang === 'ar' ? 'right' : 'left'} className="p-0 w-64">
            <Sidebar current={current} onNavigate={onNavigate} onMobileClose={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute top-1/2 -translate-y-1/2 size-4 text-muted-foreground start-3" />
          <Input
            placeholder={t(lang, 'top.searchPlaceholder')}
            className="ps-9 h-9 bg-muted/40 border-0"
          />
        </div>

        <div className="flex-1" />

        {/* Language */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <Globe className="size-4" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'عربي' : 'EN'}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t(lang, 'top.language')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={lang === 'ar'}
              onCheckedChange={() => setLang('ar')}
            >
              العربية
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={lang === 'en'}
              onCheckedChange={() => setLang('en')}
            >
              English
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          title={t(lang, 'top.theme')}
        >
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>

        {/* Notifications */}
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          onClick={() => onNavigate('notifications')}
        >
          <Bell className="size-4" />
          {count > 0 && (
            <span className="absolute top-1 end-1 size-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold grid place-items-center">
              {count > 9 ? '9+' : count}
            </span>
          )}
        </Button>

        {/* Role switcher (demo) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <div className="size-6 rounded-full bg-primary/15 text-primary grid place-items-center text-xs font-bold">
                {userName?.charAt(0) || 'U'}
              </div>
              <span className="hidden md:inline text-xs">{t(lang, `role.${role}`)}</span>
              <ChevronDown className="size-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span>{userName}</span>
                <span className="text-xs text-muted-foreground">{t(lang, 'top.role')}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {ROLES.map((r) => (
              <DropdownMenuCheckboxItem
                key={r}
                checked={role === r}
                onCheckedChange={() => setRole(r)}
              >
                {t(lang, `role.${r}`)}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="size-4 me-2" /> {t(lang, 'top.profile')}
            </DropdownMenuItem>
            <DropdownMenuItem>
              <LogOut className="size-4 me-2" /> {t(lang, 'top.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
