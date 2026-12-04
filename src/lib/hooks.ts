'use client'

import { useEffect, useState } from 'react'

// 60-second polling for notification count (lightweight, OOM-safe)
export function useNotificationCount() {
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    let timer: ReturnType<typeof setTimeout> | null = null

    async function fetchCount() {
      try {
        const res = await fetch('/api/notifications?count=1', { cache: 'no-store' })
        if (!res.ok) return
        const data = await res.json()
        if (mounted) {
          setCount(data.count || 0)
          setLoading(false)
        }
      } catch {
        // silent fail
      } finally {
        if (mounted) {
          timer = setTimeout(fetchCount, 60000) // 60s
        }
      }
    }

    fetchCount()
    return () => {
      mounted = false
      if (timer) clearTimeout(timer)
    }
  }, [])

  return { count, loading }
}
