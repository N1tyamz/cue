'use client'

import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { LogoMark } from '@/components/logo'
import { SpotifyMark } from '@/components/spotify-mark'
import {
  announceSpotifyAuth,
  completeSpotifyAuth,
  configureSpotify,
  loadSpotifyClientId,
  normalizeSpotifyClientId,
} from '@/lib/spotify'

type CallbackResult = { ok: boolean; message: string; returnTo: string }

type CallbackState =
  | { phase: 'working' }
  | { phase: 'done'; message: string }
  | { phase: 'error'; message: string; returnTo: string }

// The effect can run twice under React strict mode; only one token exchange may happen.
let completion: Promise<CallbackResult> | null = null

function completeOnce(code: string, state: string, error: string): Promise<CallbackResult> {
  if (completion) return completion
  completion = (async (): Promise<CallbackResult> => {
    // Mirror the deck: a Client ID pasted on this browser is used when the
    // deployment has none, and it lives in localStorage so the callback sees it too.
    let serverId = ''
    try {
      const res = await fetch('/api/spotify/config', { cache: 'no-store' })
      const data = res.ok ? ((await res.json()) as { clientId?: unknown }) : null
      serverId = normalizeSpotifyClientId(typeof data?.clientId === 'string' ? data.clientId : '') ?? ''
    } catch {
      serverId = ''
    }
    configureSpotify(serverId || loadSpotifyClientId())
    const result = await completeSpotifyAuth({ code, state, error })
    if (result.ok) {
      return { ok: true, message: 'Spotify is connected.', returnTo: result.returnTo }
    }
    return { ok: false, message: result.message, returnTo: '/deck' }
  })().catch(() => ({
    ok: false,
    message: 'Could not reach Spotify. Go back to the deck and try again.',
    returnTo: '/deck',
  }))
  return completion
}

export function SpotifyCallback({ code, state, error }: { code: string; state: string; error: string }) {
  const [status, setStatus] = useState<CallbackState>({ phase: 'working' })
  const [isPopup, setIsPopup] = useState(false)

  useEffect(() => {
    let cancelled = false
    let closeTimer: ReturnType<typeof setTimeout> | undefined
    const popup = Boolean(window.opener) && !window.opener.closed
    setIsPopup(popup)

    void completeOnce(code, state, error).then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setStatus({ phase: 'error', message: result.message, returnTo: result.returnTo })
        return
      }
      announceSpotifyAuth()
      if (popup) {
        setStatus({ phase: 'done', message: result.message })
        closeTimer = setTimeout(() => {
          window.close()
        }, 900)
        return
      }
      window.location.replace(result.returnTo)
    })

    return () => {
      cancelled = true
      if (closeTimer) clearTimeout(closeTimer)
    }
  }, [code, state, error])

  return (
    <main className="relative grid min-h-dvh place-items-center bg-background px-5 py-10 text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          background: 'radial-gradient(80% 50% at 50% -10%, rgba(46,207,120,0.28), transparent 70%)',
        }}
      />
      <section className="w-full max-w-sm rounded-[28px] border border-line bg-surface p-6 text-center shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-center gap-2 text-cream/45">
          <LogoMark className="size-5" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.24em]">Cue · Spotify</span>
        </div>

        <div className="mt-7 grid place-items-center">
          {status.phase === 'working' && (
            <span className="relative grid size-16 place-items-center rounded-full border border-line bg-card">
              <SpotifyMark className="size-8 text-mint" />
              <span className="absolute -inset-1 animate-ping rounded-full border border-mint/30" aria-hidden="true" />
            </span>
          )}
          {status.phase === 'done' && (
            <span className="grid size-16 place-items-center rounded-full border border-mint/30 bg-mint/15 text-mint">
              <Check className="size-7" aria-hidden="true" />
            </span>
          )}
          {status.phase === 'error' && (
            <span className="grid size-16 place-items-center rounded-full border border-lamp/30 bg-lamp/10 text-lamp">
              <X className="size-7" aria-hidden="true" />
            </span>
          )}
        </div>

        <h1 className="mt-5 text-balance text-xl font-semibold tracking-[-0.02em]">
          {status.phase === 'working' && 'Connecting to Spotify…'}
          {status.phase === 'done' && 'Spotify is connected'}
          {status.phase === 'error' && 'Spotify did not connect'}
        </h1>

        <p role="status" className="mt-2 text-sm leading-relaxed text-cream/55">
          {status.phase === 'working' && 'Finishing sign-in. This only takes a moment.'}
          {status.phase === 'done' && 'You can close this window — Cue will pick up from here.'}
          {status.phase === 'error' && status.message}
        </p>

        {status.phase === 'error' && (
          <a
            href={isPopup ? '/deck' : status.returnTo}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-cream px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:brightness-95"
          >
            Back to the deck
          </a>
        )}
      </section>
    </main>
  )
}
