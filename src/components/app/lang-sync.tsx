'use client'

import { useEffect } from 'react'
import { useLang } from '@/stores/lang'

// Syncs <html lang/dir> with the language store.
export function LangSync() {
  const lang = useLang((s) => s.lang)
  useEffect(() => {
    if (typeof document === 'undefined') return
    const html = document.documentElement
    html.lang = lang
    html.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])
  return null
}
