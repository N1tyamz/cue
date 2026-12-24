import Link from 'next/link'
import { ArrowRight, Check, Play } from 'lucide-react'
import { site } from '@/lib/site'

const proofs = [
  'Four-stem mixer on a real Web Audio engine',
  'Multitouch faders with haptic detents',
  'Scenes, lamps, timer, stopwatch and weather',
  'No account, no install, MIT licensed',
]

export function LiveDeck() {
  return (
    <section id="live-deck" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
          <div>
            <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              <span aria-hidden="true" className="size-2 rounded-[2px] bg-mint" />
              Live on this site
            </p>
            <h2 className="mt-4 text-balance text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
              It isn&apos;t a mockup. Open the deck.
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              Cue now runs right here in your browser. The faders drive a real four-stem audio
              engine, the pads duck and mute it, the lamps warm the room, and every widget is live
              — clock, weather, timer and stopwatch.
            </p>

            <ul className="mt-7 grid gap-2.5 text-sm text-foreground/85">
              {proofs.map((proof) => (
                <li key={proof} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                  {proof}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
              <Link
                href={site.deck}
                className="inline-flex items-center gap-2.5 rounded-full bg-brand px-6 py-3.5 text-[15px] font-semibold text-cream shadow-[0_20px_38px_-20px_rgba(211,38,27,0.95)] transition hover:brightness-110"
              >
                <Play className="size-4 fill-current" aria-hidden="true" />
                Open the live deck
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href={site.deckMixer}
                className="text-sm font-semibold text-cream underline decoration-cream/35 underline-offset-4 transition hover:decoration-cream"
              >
                or jump straight to the mixer
              </Link>
            </div>
          </div>

          <div>
            <div className="rounded-[28px] border border-cream/10 bg-[linear-gradient(180deg,#4a3f3a_0%,#2b2623_36%,#181615_100%)] p-1.5 shadow-[0_44px_90px_-32px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.16)] sm:rounded-[34px] sm:p-2.5">
              <div className="overflow-hidden rounded-[22px] border border-black/60 bg-[#0d0c0b] sm:rounded-[27px]">
                <div className="relative aspect-[4/3] sm:aspect-[5/4]">
                  <iframe
                    src="/deck?embed=1"
                    title="Live preview of the Cue deck"
                    tabIndex={-1}
                    loading="lazy"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full border-0"
                  />
                  <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold uppercase leading-none tracking-[0.14em] text-cream backdrop-blur">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-mint" />
                    Live
                  </span>
                  <Link
                    href={site.deck}
                    aria-label="Open the live Cue deck"
                    className="absolute inset-0 transition duration-200 hover:bg-cream/[0.03]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 px-1">
              <p className="text-sm text-muted-foreground">
                Live preview — the real app, running in this page.
              </p>
              <Link
                href={site.deck}
                className="group inline-flex shrink-0 items-center gap-2.5 text-sm font-semibold text-cream"
              >
                Open the real deck
                <span className="grid size-8 place-items-center rounded-full bg-cream text-ink transition duration-200 group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
