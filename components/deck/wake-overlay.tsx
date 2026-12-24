'use client'

import { Power } from 'lucide-react'
import { LogoMark } from '@/components/logo'

export function WakeOverlay({ onWake }: { onWake: () => void }) {
  return (
    <div className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-background/95 p-6 backdrop-blur-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_0%,rgba(211,38,27,0.5),transparent_72%)]"
      />
      <div aria-hidden="true" className="poster-grain absolute inset-0" />

      <div className="relative flex max-w-md flex-col items-center text-center">
        <LogoMark className="size-12" />
        <p className="mt-7 text-xs font-semibold uppercase tracking-[0.24em] text-cream/50">
          Cue · live deck
        </p>
        <h1 className="mt-3 text-balance font-display text-[clamp(2.8rem,11vw,4.5rem)] leading-[0.92]">
          Wake the deck.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-cream/65">
          Four faders, macro pads and widgets, wired to a real audio engine that runs in this
          tab. Sound has to wait for a tap — browsers insist.
        </p>
        <button
          type="button"
          onClick={onWake}
          className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-brand px-7 py-4 text-base font-semibold text-cream transition hover:brightness-110 active:scale-[0.98]"
        >
          <Power className="size-5" aria-hidden="true" />
          Power on
        </button>
        <p className="mt-5 text-xs leading-relaxed text-cream/40">
          No account. No cloud. The mix is synthesized in your browser and saved on this device.
        </p>
      </div>
    </div>
  )
}
