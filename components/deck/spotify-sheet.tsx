'use client'

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import useSWR from 'swr'
import { ExternalLink, Loader2, Music2, Search, X } from 'lucide-react'
import { SpotifyMark } from '@/components/spotify-mark'
import type { SpotifyController } from '@/components/deck/use-spotify'
import { formatSpotifyTime, type SpotifyPlaylist, type SpotifyTrack } from '@/lib/spotify'
import { cn } from '@/lib/utils'

type SpotifySheetProps = {
  open: boolean
  onClose: () => void
  spotify: SpotifyController
}

const SEARCH_PREFIX = 'spotify:search:'

export function SpotifySheet({ open, onClose, spotify }: SpotifySheetProps) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [busyUri, setBusyUri] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setDebounced('')
    setBusyUri(null)
    setActionError(null)
    const frame = requestAnimationFrame(() => panelRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 320)
    return () => clearTimeout(id)
  }, [query])

  const recent = useSWR<SpotifyTrack[]>(
    open ? 'spotify:recent' : null,
    () => spotify.fetchRecent(),
    { revalidateOnFocus: false },
  )
  const playlists = useSWR<SpotifyPlaylist[]>(
    open ? 'spotify:playlists' : null,
    () => spotify.fetchPlaylists(),
    { revalidateOnFocus: false },
  )
  const search = useSWR<SpotifyTrack[]>(
    open && debounced ? `${SEARCH_PREFIX}${debounced}` : null,
    (key: string) => spotify.searchTracks(key.slice(SEARCH_PREFIX.length)),
    { revalidateOnFocus: false, keepPreviousData: true },
  )

  if (!open) return null

  const play = async (kind: 'track' | 'playlist', uri: string) => {
    setBusyUri(uri)
    setActionError(null)
    const ok = kind === 'playlist' ? await spotify.playContext(uri) : await spotify.playTrack(uri)
    setBusyUri(null)
    if (ok) {
      onClose()
      return
    }
    setActionError('Spotify could not start that. Try again in a moment.')
  }

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled])',
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const searching = debounced.length > 0
  const tracks = searching ? search.data ?? [] : recent.data ?? []
  const listLoading = searching ? search.isLoading : recent.isLoading
  const listError = searching ? search.error : recent.error
  const retry = () => {
    if (searching) void search.mutate()
    else void recent.mutate()
  }

  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center sm:items-center sm:p-6">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cue-spotify-title"
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-[0_-24px_80px_-24px_rgba(0,0,0,0.9)] outline-none sm:rounded-[28px]"
      >
        <div className="shrink-0 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cream/50">
                <SpotifyMark className="size-3.5 text-mint" />
                Spotify
              </p>
              <h2
                id="cue-spotify-title"
                className="mt-2 text-balance text-2xl font-semibold tracking-[-0.02em]"
              >
                Play something from Spotify
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Spotify browser"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-cream/60 transition hover:border-cream/25 hover:text-cream"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cream/45">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 rounded-full',
                  spotify.profile?.premium ? 'bg-mint' : 'bg-lamp',
                )}
              />
              {spotify.profile ? `Connected as ${spotify.profile.name}` : 'Connected to Spotify'}
            </span>
            {spotify.profile && !spotify.profile.premium && (
              <span className="text-lamp">Premium is needed to play inside Cue.</span>
            )}
            {spotify.clientIdSource === 'local' && (
              <span className="text-cream/35">Client ID saved on this browser</span>
            )}
          </p>

          <div className="relative mt-4">
            <label htmlFor="cue-spotify-search" className="sr-only">
              Search Spotify songs and artists
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-cream/35"
              aria-hidden="true"
            />
            <input
              id="cue-spotify-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Songs, artists, albums"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-full border border-line bg-card py-2.5 pl-10 pr-10 text-sm text-cream outline-none placeholder:text-cream/30 focus-visible:border-cream/40"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-cream/45 transition hover:bg-cream/[0.07] hover:text-cream"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {actionError && (
            <p role="status" className="mt-3 text-xs leading-relaxed text-lamp">
              {actionError}
            </p>
          )}
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6 sm:pb-6">
          <section aria-label={searching ? 'Search results' : 'Recently played'}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/50">
              {searching ? `Results for “${debounced}”` : 'Recently played'}
            </h3>
            {listLoading && <TrackSkeletons />}
            {!listLoading && listError && (
              <RetryRow message="Could not load tracks from Spotify." onRetry={retry} />
            )}
            {!listLoading && !listError && tracks.length === 0 && (
              <p className="mt-2.5 rounded-2xl border border-dashed border-line px-3.5 py-3 text-[13px] text-cream/45">
                {searching
                  ? 'No songs match that search. Try another title or artist.'
                  : 'Nothing played recently yet. Search for a song to start.'}
              </p>
            )}
            {!listLoading && !listError && tracks.length > 0 && (
              <ul className="mt-2.5 flex flex-col gap-1.5">
                {tracks.map((track, index) => (
                  <TrackRow
                    key={`${track.uri}-${index}`}
                    track={track}
                    busy={busyUri === track.uri}
                    disabled={busyUri !== null}
                    onPlay={() => void play('track', track.uri)}
                  />
                ))}
              </ul>
            )}
          </section>

          {!searching && (
            <section aria-label="Your playlists" className="mt-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/50">
                Your playlists
              </h3>
              {playlists.isLoading && <PlaylistSkeletons />}
              {!playlists.isLoading && playlists.error && (
                <RetryRow
                  message="Could not load playlists."
                  onRetry={() => void playlists.mutate()}
                />
              )}
              {!playlists.isLoading && !playlists.error && (playlists.data ?? []).length === 0 && (
                <p className="mt-2.5 rounded-2xl border border-dashed border-line px-3.5 py-3 text-[13px] text-cream/45">
                  No playlists on this account yet.
                </p>
              )}
              {!playlists.isLoading && !playlists.error && (playlists.data ?? []).length > 0 && (
                <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                  {(playlists.data ?? []).map((playlist) => (
                    <PlaylistRow
                      key={playlist.uri}
                      playlist={playlist}
                      busy={busyUri === playlist.uri}
                      disabled={busyUri !== null}
                      onPlay={() => void play('playlist', playlist.uri)}
                    />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[11px] text-cream/40 sm:px-6">
          <span>
            Plays on this deck when the Cue player is ready, otherwise on your active Spotify
            device.
          </span>
          <a
            href="https://open.spotify.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-cream/60 transition hover:text-cream"
          >
            Open Spotify
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  )
}

function TrackRow({
  track,
  busy,
  disabled,
  onPlay,
}: {
  track: SpotifyTrack
  busy: boolean
  disabled: boolean
  onPlay: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onPlay}
        disabled={disabled}
        aria-label={`Play ${track.name} by ${track.artists}`}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2.5 text-left transition hover:border-cream/20 hover:bg-[#201d1a] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Cover
          image={track.image}
          label={`${track.album || track.name} cover art`}
          className="size-11 rounded-[12px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-cream">{track.name}</span>
          <span className="mt-0.5 block truncate text-xs text-cream/45">{track.artists}</span>
        </span>
        {busy ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-mint" aria-hidden="true" />
        ) : (
          <span className="shrink-0 text-[11px] tabular-nums text-cream/35">
            {track.durationMs > 0 ? formatSpotifyTime(track.durationMs) : ''}
          </span>
        )}
      </button>
    </li>
  )
}

function PlaylistRow({
  playlist,
  busy,
  disabled,
  onPlay,
}: {
  playlist: SpotifyPlaylist
  busy: boolean
  disabled: boolean
  onPlay: () => void
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onPlay}
        disabled={disabled}
        aria-label={`Play playlist ${playlist.name}`}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2.5 text-left transition hover:border-cream/20 hover:bg-[#201d1a] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Cover
          image={playlist.image}
          label={`${playlist.name} cover art`}
          className="size-11 rounded-[12px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-cream">{playlist.name}</span>
          <span className="mt-0.5 block truncate text-xs text-cream/45">
            {playlist.owner ? `By ${playlist.owner}` : 'Playlist'}
          </span>
        </span>
        {busy && <Loader2 className="size-4 shrink-0 animate-spin text-mint" aria-hidden="true" />}
      </button>
    </li>
  )
}

function Cover({ image, label, className }: { image: string | null; label: string; className?: string }) {
  if (image) {
    return (
      // Spotify serves artwork from its own CDN, so a plain image keeps next/image config simple.
      <img
        src={image}
        alt={label}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={cn('shrink-0 object-cover', className)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center bg-cream/[0.06] text-cream/35',
        className,
      )}
    >
      <Music2 className="size-4" />
    </span>
  )
}

function TrackSkeletons() {
  return (
    <div aria-hidden="true" className="mt-2.5 flex flex-col gap-1.5">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="h-[62px] animate-pulse rounded-2xl border border-line bg-card/60"
        />
      ))}
    </div>
  )
}

function PlaylistSkeletons() {
  return (
    <div aria-hidden="true" className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="h-[62px] animate-pulse rounded-2xl border border-line bg-card/60"
        />
      ))}
    </div>
  )
}

function RetryRow({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-3.5 py-3">
      <p role="status" className="text-[13px] leading-snug text-cream/55">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-cream/80 transition hover:border-cream/25 hover:text-cream"
      >
        Try again
      </button>
    </div>
  )
}
