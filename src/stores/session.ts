'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Role } from '@/lib/constants'

interface SessionState {
  role: Role
  userName: string
  setRole: (r: Role) => void
  setUserName: (n: string) => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      role: 'ADMIN',
      userName: 'مدير النظام',
      setRole: (role) => set({ role }),
      setUserName: (userName) => set({ userName }),
    }),
    { name: 'he-session' }
  )
)
