'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowLeft, Maximize2, Minimize2, QrCode } from 'lucide-react'
import { ConnectSheet } from '@/components/deck/connect-sheet'
import { HomeView } from '@/components/deck/home-view'
import { JoinErrorOverlay } from '@/components/deck/join-error-overlay'
import { MixerView } from '@/components/deck/mixer-view'
import { PadsView } from '@/components/deck/pads-view'
import { WakeOverlay } from '@/components/deck/wake-overlay'
import { WidgetsView } from '@/components/deck/widgets-view'
import { DECK_VIEWS, type DeckView } from '@/components/deck/nav'
import { useDeck } from '@/components/deck/use-deck'
import { useDeckWidgets } from '@/components/deck/use-widgets'
import { LogoMark } from '@/components/logo'
import { cn } from '@/lib/utils'

type DeckAppProps = {
  embed: boolean
  initialView: DeckView
  initialRoom?: string
}

export function DeckApp({ embed, initialView, initialRoom }: DeckAppProps) {
  const deck = useDeck({ embed, initialRoom })
  const widgets = useDeckWidgets({ embed })
  const [view, setView] = useState<DeckView>(initialView)
  const [fullscreen, setFullscreen] = useState(false)
  const [connectOpen, setConnectOpen] = useState(false)

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    if (embed || process.env.NODE_ENV !== 'production') return
    if (!('serviceWorker' in navigator)) return
    const register = () => {
      navigator.serviceWorker.register('/deck-sw.js').catch(() => {
        // Offline shell is optional; the live deck works without it.
      })
    }
    if (document.readyState === 'complete') {
      register()
      return
    }
    window.addEventListener('load', register)
    return () => window.removeEventListener('load', register)
  }, [embed])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Fullscreen can be blocked by the embedding frame or the browser.
    }
  }

  const current = DECK_VIEWS.find((entry) => entry.id === view) ?? DECK_VIEWS[0]
  const lampOpacity = 0.12 + deck.sync.lamps * 0.5
  const devices = deck.syncInfo.devices
  const online = deck.syncInfo.online
  const session = deck.session
  const isRemote = session?.role === 'remote'
  const host = devices.find((entry) => entry.role === 'host')
  const waitingForHost = Boolean(isRemote && online && devices.length > 0 && !host)

  return (
    <div className="relative isolate flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700"
        style={{
          opacity: embed ? 0.12 : lampOpacity,
          background: 'radial-gradient(90% 55% at 50% -12%, rgba(244,193,112,0.85), transparent 72%)',
        }}
      />

      <aside className="hidden w-[78px] shrink-0 flex-col items-center border-r border-line bg-surface/60 py-5 lg:flex">
        <Link
          href="/"
          aria-label="Back to the Cue site"
          className="rounded-[18px] p-1 transition hover:opacity-80"
        >
          <LogoMark className="size-7" />
        </Link>

        <nav aria-label="Deck sections" className="mt-7 flex flex-col items-center gap-2">
          {DECK_VIEWS.map(({ id, label, icon: Icon }) => {
            const active = view === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex w-[60px] flex-col items-center gap-1.5 rounded-2xl py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition',
                  active
                    ? 'bg-brand text-cream'
                    : 'text-cream/45 hover:bg-cream/[0.06] hover:text-cream',
                )}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </nav>

        {!embed && (
          <div className="mt-auto flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="grid size-10 place-items-center rounded-full border border-line text-cream/60 transition hover:border-cream/25 hover:text-cream"
            >
              {fullscreen ? (
                <Minimize2 className="size-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
          {embed ? (
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cream/50">
              {current.title}
            </p>
          ) : (
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[15px] font-bold tracking-tight lg:hidden"
            >
              <LogoMark className="size-5" />
              Cue
            </Link>
          )}

          <p className="hidden text-xs font-semibold uppercase tracking-[0.22em] text-cream/50 lg:block">
            {current.title}
          </p>

          <div className="flex items-center gap-2">
            {!embed && (deck.started || session) && (
              <button
                type="button"
                onClick={() => setConnectOpen(true)}
                aria-haspopup="dialog"
                aria-label="Connect devices with a QR code or pairing code"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-cream/[0.04] px-3 py-1.5 text-[11px] font-medium leading-none text-cream/65 transition hover:border-cream/25 hover:text-cream"
              >
                {!session ? (
                  <>
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-cream/30" />
                    This device only
                  </>
                ) : isRemote ? (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-1.5 rounded-full',
                        waitingForHost ? 'bg-lamp' : online ? 'bg-mint' : 'bg-cream/30',
                      )}
                    />
                    <span className="max-w-36 truncate">
                      {waitingForHost
                        ? 'Waiting for main screen'
                        : host
                          ? `Remote · ${host.name}`
                          : 'Remote'}
                    </span>
                  </>
                ) : devices.length > 1 ? (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn('size-1.5 rounded-full', online ? 'bg-mint' : 'bg-cream/30')}
                    />
                    {`${devices.length} devices linked`}
                  </>
                ) : (
                  <>
                    <QrCode className="size-3.5" aria-hidden="true" />
                    Pair a device
                  </>
                )}
              </button>
            )}

            {!embed && (
              <>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium leading-none text-cream/65 transition hover:border-cream/25 hover:text-cream"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Site</span>
                  <span className="sr-only sm:hidden">Back to the site</span>
                </Link>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="grid size-9 place-items-center rounded-full border border-line text-cream/65 transition hover:border-cream/25 hover:text-cream lg:hidden"
                >
                  {fullscreen ? (
                    <Minimize2 className="size-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="size-4" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </header>

        <main
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 sm:px-6',
            embed ? 'pb-4' : 'pb-28 lg:pb-6',
          )}
        >
          <div key={view} className="animate-rise h-full">
            {view === 'deck' && (
              <HomeView deck={deck} widgets={widgets} embed={embed} onNavigate={setView} />
            )}
            {view === 'mixer' && <MixerView deck={deck} />}
            {view === 'pads' && <PadsView deck={deck} />}
            {view === 'widgets' && <WidgetsView deck={deck} widgets={widgets} embed={embed} />}
          </div>
        </main>

        {!embed && (
        <nav
          aria-label="Deck sections"
          className="absolute inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 backdrop-blur-xl lg:hidden"
          style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
        >
          {DECK_VIEWS.map(({ id, label, icon: Icon }) => {
            const active = view === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-1 px-1 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.12em]"
              >
                <span
                  className={cn(
                    'grid h-7 w-12 place-items-center rounded-full transition',
                    active ? 'bg-brand text-cream' : 'text-cream/45',
                  )}
                >
                  <Icon className="size-[17px]" aria-hidden="true" />
                </span>
                <span className={active ? 'text-cream' : 'text-cream/45'}>{label}</span>
              </button>
            )
          })}
        </nav>
        )}
      </div>

      {!embed && deck.joinError && (
        <JoinErrorOverlay
          error={deck.joinError}
          onRetry={() => window.location.reload()}
          onUseAsMain={deck.leaveSession}
        />
      )}
      {!embed && !deck.joinError && !deck.started && (
        <WakeOverlay onWake={() => void deck.wake()} />
      )}
      {!embed && (
        <ConnectSheet open={connectOpen} onClose={() => setConnectOpen(false)} deck={deck} />
      )}
    </div>
  )
}
