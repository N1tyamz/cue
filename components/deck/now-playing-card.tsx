'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Image from 'next/image'
import {
  Check,
  Copy,
  ExternalLink,
  ListMusic,
  Loader2,
  LogOut,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Speaker,
} from 'lucide-react'
import { LiveMeter } from '@/components/deck/live-meter'
import { SpotifySheet } from '@/components/deck/spotify-sheet'
import { useNow } from '@/components/deck/use-now'
import type { DeckController } from '@/components/deck/use-deck'
import { SpotifyMark } from '@/components/spotify-mark'
import { STEMS, STEM_META } from '@/lib/deck-state'
import {
  SPOTIFY_CALLBACK_PATH,
  formatSpotifyTime,
  normalizeSpotifyClientId,
} from '@/lib/spotify'
import { cn } from '@/lib/utils'

type NowPlayingCardProps = {
  deck: DeckController
  embed: boolean
}

/**
 * The deck's music place. It plays the synthesized Cue loop or, once connected,
 * the listener's own Spotify account — routed to this deck when Spotify allows it.
 */
export function NowPlayingCard({ deck, embed }: NowPlayingCardProps) {
  const { sync, spotify, source } = deck
  const [sheetOpen, setSheetOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [clientIdInput, setClientIdInput] = useState('')
  const [clientIdError, setClientIdError] = useState<string | null>(null)
  const [origin, setOrigin] = useState('')
  const [embedded, setEmbedded] = useState(false)
  const [deckPath, setDeckPath] = useState('/deck')
  const now = useNow(500)

  useEffect(() => {
    setOrigin(window.location.origin)
    setEmbedded(window.self !== window.top)
    setDeckPath(`${window.location.pathname}${window.location.search}`)
  }, [])

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])

  const spotifyActive = source === 'spotify'
  const track = spotify.playback.track
  const audible = sync.playing && !sync.muted
  const spotifyLive = spotify.playback.isPlaying && !sync.muted

  const durationMs = spotify.playback.durationMs || track?.durationMs || 0
  const positionMs = useMemo(() => {
    if (!track) return 0
    let value = spotify.playback.positionMs
    if (spotify.playback.isPlaying && spotify.playback.updatedAt > 0 && now) {
      value += now.getTime() - spotify.playback.updatedAt
    }
    return Math.min(durationMs || value, Math.max(0, value))
  }, [track, durationMs, spotify.playback.positionMs, spotify.playback.isPlaying, spotify.playback.updatedAt, now])
  const progress = durationMs > 0 ? Math.min(1, positionMs / durationMs) : 0

  const badgeLabel = spotifyActive
    ? !spotify.connected
      ? 'Not connected'
      : sync.muted
        ? 'Muted'
        : spotify.playback.isPlaying
          ? 'Spotify live'
          : 'Spotify paused'
    : audible
      ? 'Synthesized live'
      : sync.muted
        ? 'Muted'
        : 'Paused'
  const badgeLive = spotifyActive ? spotifyLive : audible

  const redirectUri = origin ? `${origin}${SPOTIFY_CALLBACK_PATH}` : SPOTIFY_CALLBACK_PATH
  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri)
      setCopied(true)
    } catch {
      // Clipboard can be blocked; the URI stays visible to copy by hand.
    }
  }

  const chooseSpotify = () => {
    if (spotify.connected) {
      deck.setMusicSource('spotify')
      return
    }
    if (spotify.connecting) return
    deck.setMusicSource('spotify')
    void spotify.connect()
  }

  const submitClientId = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = normalizeSpotifyClientId(clientIdInput)
    if (!id) {
      setClientIdError('Paste the 32-character Client ID from your Spotify app settings.')
      return
    }
    setClientIdError(null)
    deck.setMusicSource('spotify')
    void spotify.connect(id)
  }

  const deviceLine = spotify.onThisDeck
    ? 'Playing on this deck'
    : spotify.playback.isPlaying
      ? spotify.playback.deviceName
        ? `Playing on ${spotify.playback.deviceName}`
        : 'Playing on Spotify'
      : 'Paused'
  const idleLine =
    spotify.sdkStatus === 'ready'
      ? 'Spotify will play on this deck'
      : spotify.sdkStatus === 'loading'
        ? 'Starting the deck player…'
        : 'Plays on your active Spotify device'

  return (
    <>
      <section className="flex flex-col rounded-[26px] border border-line bg-surface/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Now playing
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/[0.04] px-2.5 py-1 text-[11px] font-medium leading-none text-cream/60">
            <span
              aria-hidden="true"
              className={cn('size-1.5 rounded-full', badgeLive ? 'bg-mint' : 'bg-cream/30')}
            />
            {badgeLabel}
          </span>
        </div>

        {!embed && (
          <div
            role="group"
            aria-label="Music source"
            className="mt-4 inline-flex w-fit items-center gap-0.5 rounded-full border border-line bg-cream/[0.04] p-0.5"
          >
            <button
              type="button"
              onClick={() => deck.setMusicSource('synth')}
              aria-pressed={!spotifyActive}
              className={cn(
                'rounded-full px-3 py-1.5 text-[11px] font-semibold leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/60',
                !spotifyActive ? 'bg-cream text-ink' : 'text-cream/55 hover:text-cream',
              )}
            >
              Cue synth
            </button>
            <button
              type="button"
              onClick={chooseSpotify}
              aria-pressed={spotifyActive}
              aria-busy={spotify.connecting}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/60',
                spotifyActive ? 'bg-mint text-ink' : 'text-cream/55 hover:text-cream',
              )}
            >
              <SpotifyMark className="size-3.5" />
              {spotify.connecting && !spotify.connected ? 'Connecting…' : 'Spotify'}
            </button>
          </div>
        )}

        {spotifyActive ? (
          <>
            <div className="mt-5 flex items-center gap-4">
              {track?.image ? (
                // Spotify serves artwork from its own CDN; a plain image keeps config minimal.
                <img
                  src={track.image}
                  alt={`${track.album || track.name} album art`}
                  width={112}
                  height={112}
                  referrerPolicy="no-referrer"
                  className="size-24 shrink-0 rounded-[20px] object-cover sm:size-28"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-24 shrink-0 place-items-center rounded-[20px] border border-line bg-card text-cream/30 sm:size-28"
                >
                  <Music2 className="size-8" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold tracking-[-0.01em] sm:text-xl">
                  {track ? track.name : 'Pick something to play'}
                </p>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {track
                    ? track.artists
                    : spotify.profile
                      ? `Connected as ${spotify.profile.name}`
                      : 'Spotify'}
                </p>
                <p className="mt-2 truncate text-xs leading-none text-cream/40">
                  {track ? deviceLine : idleLine}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div
                role="progressbar"
                aria-label="Track progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(durationMs / 1000)}
                aria-valuenow={Math.round(positionMs / 1000)}
                className="relative h-1.5 overflow-hidden rounded-full bg-cream/10"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 rounded-full bg-mint"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] leading-none tabular-nums text-cream/40">
                <span>{formatSpotifyTime(positionMs)}</span>
                <span>{durationMs > 0 ? formatSpotifyTime(durationMs) : '--:--'}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => void spotify.previous()}
                disabled={!track}
                aria-label="Previous track"
                className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <SkipBack className="size-5 fill-current" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={deck.togglePlay}
                aria-label={sync.playing ? 'Pause music' : 'Play music'}
                aria-pressed={sync.playing}
                className="grid size-16 place-items-center rounded-full bg-cream text-ink shadow-[0_16px_30px_-12px_rgba(0,0,0,0.7)] transition hover:brightness-95 active:scale-95"
              >
                {sync.playing ? (
                  <Pause className="size-6 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="size-6 translate-x-0.5 fill-current" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void spotify.next()}
                disabled={!track}
                aria-label="Next track"
                className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <SkipForward className="size-5 fill-current" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2.5 text-[13px] font-semibold leading-none text-ink transition hover:brightness-95"
              >
                <ListMusic className="size-4" aria-hidden="true" />
                Browse Spotify
              </button>
              {track && !spotify.onThisDeck && spotify.sdkStatus === 'ready' && (
                <button
                  type="button"
                  onClick={() => void spotify.transferToThisDeck()}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-medium leading-none text-cream/80 transition hover:border-cream/25 hover:text-cream"
                >
                  <Speaker className="size-4" aria-hidden="true" />
                  Play on this deck
                </button>
              )}
              {spotify.sdkStatus === 'loading' && (
                <span className="inline-flex items-center gap-2 text-xs text-cream/40">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Starting deck player…
                </span>
              )}
              <button
                type="button"
                onClick={spotify.disconnect}
                aria-label="Disconnect Spotify"
                title="Disconnect Spotify"
                className="ml-auto grid size-9 place-items-center rounded-full border border-line text-cream/50 transition hover:border-cream/25 hover:text-cream"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-5 flex items-center gap-4">
              <Image
                src="/images/album-art.webp"
                alt="Quiet Hours album art"
                width={112}
                height={112}
                preload
                className="size-24 shrink-0 rounded-[20px] object-cover sm:size-28"
              />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold tracking-[-0.01em] sm:text-xl">
                  The Swan and the Moon
                </p>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  Mara Voss · Quiet Hours
                </p>
                <p className="mt-2 text-xs leading-none text-cream/40">
                  4 stems · 92 BPM · A minor
                </p>
              </div>
            </div>

            <div className="relative mt-6 h-1.5 overflow-hidden rounded-full bg-cream/10">
              <LiveMeter
                getLevel={() => deck.getMeter('master')}
                className={cn(
                  'pointer-events-none absolute inset-y-0 left-0 rounded-full bg-brand',
                  !audible && 'opacity-0',
                )}
              />
            </div>

            <div className="mt-4 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => deck.cycleScene(-1)}
                aria-label="Previous scene"
                className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream"
              >
                <SkipBack className="size-5 fill-current" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={deck.togglePlay}
                aria-label={sync.playing ? 'Pause music' : 'Play music'}
                aria-pressed={sync.playing}
                className="grid size-16 place-items-center rounded-full bg-cream text-ink shadow-[0_16px_30px_-12px_rgba(0,0,0,0.7)] transition hover:brightness-95 active:scale-95"
              >
                {sync.playing ? (
                  <Pause className="size-6 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="size-6 translate-x-0.5 fill-current" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => deck.cycleScene(1)}
                aria-label="Next scene"
                className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream"
              >
                <SkipForward className="size-5 fill-current" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-4 gap-3">
              {STEMS.map((stem) => (
                <StemMeter
                  key={stem}
                  label={STEM_META[stem].label}
                  value={sync.levels[stem]}
                  getLevel={() => deck.getMeter(stem)}
                  silent={!audible}
                />
              ))}
            </div>
          </>
        )}

        {!embed && spotify.problem?.kind === 'setup' && (
          <div className="mt-5 rounded-[20px] border border-line bg-cream/[0.03] p-4">
            <p className="text-[13px] font-semibold text-cream/90">Connect Spotify with a Client ID</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-cream/55">
              <li>
                Create a free app in the{' '}
                <a
                  href="https://developer.spotify.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-cream/80 underline underline-offset-2 hover:text-cream"
                >
                  Spotify Developer Dashboard
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>{' '}
                and open its Settings.
              </li>
              <li>Add this redirect URI to the Spotify app:</li>
            </ol>
            <div className="mt-3 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-full border border-line bg-card px-3 py-2 font-mono text-[11px] text-cream/75">
                {redirectUri}
              </code>
              <button
                type="button"
                onClick={() => void copyRedirect()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3 py-2 text-[12px] font-medium leading-none text-cream/80 transition hover:border-cream/25 hover:text-cream"
              >
                {copied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <form onSubmit={submitClientId} noValidate className="mt-4">
              <label
                htmlFor="cue-spotify-client-id"
                className="block text-xs font-medium text-cream/75"
              >
                Paste the app&apos;s Client ID
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="cue-spotify-client-id"
                  value={clientIdInput}
                  onChange={(event) => {
                    setClientIdInput(event.target.value)
                    if (clientIdError) setClientIdError(null)
                  }}
                  placeholder="32 letters and numbers"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={64}
                  aria-invalid={clientIdError ? true : undefined}
                  aria-describedby={clientIdError ? 'cue-spotify-client-id-error' : undefined}
                  className="min-w-0 flex-1 rounded-full border border-line bg-card px-3.5 py-2.5 font-mono text-xs text-cream outline-none placeholder:font-sans placeholder:text-cream/30 focus-visible:border-cream/40"
                />
                <button
                  type="submit"
                  disabled={spotify.connecting || clientIdInput.trim().length === 0}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-cream px-4 py-2.5 text-[13px] font-semibold leading-none text-ink transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {spotify.connecting && (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {spotify.connecting ? 'Connecting…' : 'Save & connect'}
                </button>
              </div>
              {clientIdError && (
                <p
                  id="cue-spotify-client-id-error"
                  role="alert"
                  className="mt-2 text-xs leading-relaxed text-lamp"
                >
                  {clientIdError}
                </p>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-cream/40">
                Kept only in this browser. The Client ID is public and safe to share; Cue never
                sees your Spotify password.
              </p>
            </form>
          </div>
        )}

        {!embed && spotifyActive && spotify.problem && spotify.problem.kind !== 'setup' && (
          <p role="status" className="mt-4 text-xs leading-relaxed text-lamp">
            {spotify.problem.message}
          </p>
        )}

        {!embed && spotifyActive && spotify.problem?.kind === 'sdk' && embedded && (
          <a
            href={deckPath}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-cream/70 underline-offset-4 transition hover:text-cream hover:underline"
          >
            Open the deck in its own tab for in-deck playback
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </section>

      {!embed && (
        <SpotifySheet open={sheetOpen} onClose={() => setSheetOpen(false)} spotify={spotify} />
      )}
    </>
  )
}

function StemMeter({
  label,
  value,
  getLevel,
  silent,
}: {
  label: string
  value: number
  getLevel: () => number
  silent: boolean
}) {
  return (
    <div className="min-w-0">
      <div className="relative h-1.5 overflow-hidden rounded-full bg-cream/10">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-cream/25"
          style={{ width: `${value * 100}%` }}
        />
        <LiveMeter
          getLevel={getLevel}
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 rounded-full bg-cream',
            silent && 'opacity-0',
          )}
        />
      </div>
      <p className="mt-1.5 truncate text-[11px] font-medium leading-none text-cream/45">{label}</p>
    </div>
  )
}
