'use client'

import Image from 'next/image'

export function Logo({
  size = 40,
  className = '',
  withText = false,
}: {
  size?: number
  className?: string
  withText?: boolean
}) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className="relative shrink-0 rounded-md overflow-hidden ring-1 ring-white/10"
        style={{ width: size, height: size }}
      >
        <Image
          src="/he-logo.jpeg"
          alt="HIGHEND CAR PROTECTION"
          fill
          className="object-cover"
          sizes={`${size}px`}
          priority
        />
      </div>
      {withText && (
        <div className="leading-tight">
          <div className="font-bold text-sm tracking-wide">HIGHEND</div>
          <div className="text-[10px] opacity-80 -mt-0.5">CAR PROTECTION</div>
        </div>
      )}
    </div>
  )
}
