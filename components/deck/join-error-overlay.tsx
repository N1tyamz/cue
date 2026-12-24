'use client'

import { RefreshCw, WifiOff } from 'lucide-react'
import { LogoMark } from '@/components/logo'
import type { JoinError } from '@/components/deck/use-deck'

const COPY: Record<JoinError, { title: string; body: string }> = {
  invalid: {
    title: 'That code looks off.',
    body: 'Cue codes are six letters and numbers, like 7KQ2MF. Scan the QR again, or make this device the main deck.',
  },
  missing: {
    title: 'This session has ended.',
    body: 'The main screen is not hosting this code anymore. It may have created a new code, or gone offline.',
  },
  offline: {
    title: 'Could not reach the sync service.',
    body: 'This device could not check the session. Check the connection and try again.',
  },
}

export function JoinErrorOverlay({
  error,
  onRetry,
  onUseAsMain,
}: {
  error: JoinError
  onRetry: () => void
  onUseAsMain: () => void
}) {
  const copy = COPY[error]

  return (
    <div className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-background/95 p-6 backdrop-blur-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_0%,rgba(211,38,27,0.5),transparent_72%)]"
      />
      <div aria-hidden="true" className="poster-grain absolute inset-0" />

      <div className="relative flex max-w-md flex-col items-center text-center">
        <LogoMark className="size-12" />
        <p className="mt-7 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-cream/50">
          <WifiOff className="size-3.5" aria-hidden="true" />
          Deck link
        </p>
        <h1 className="mt-3 text-balance font-display text-[clamp(2.4rem,9vw,3.6rem)] leading-[0.95]">
          {copy.title}
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-cream/65">{copy.body}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 text-[15px] font-semibold text-cream transition hover:brightness-110 active:scale-[0.98]"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </button>
          <button
            type="button"
            onClick={onUseAsMain}
            className="rounded-full border border-line px-6 py-3.5 text-[15px] font-semibold text-cream/80 transition hover:border-cream/25 hover:text-cream"
          >
            Use this device as main
          </button>
        </div>
      </div>
    </div>
  )
}
