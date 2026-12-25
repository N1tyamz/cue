'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearSpotifyTokens,
  configureSpotify,
  getSpotifyAccessToken,
  loadSpotifyClientId,
  loadSpotifyTokens,
  mapSpotifyPlayback,
  mapSpotifyTrack,
  normalizeSpotifyClientId,
  saveSpotifyClientId,
  spotifyApi,
  startSpotifyAuth,
  subscribeSpotifyAuth,
  type SpotifyPlaylist,
  type SpotifyRawPlaylist,
  type SpotifyRawTrack,
  type SpotifyTrack,
} from '@/lib/spotify'
import {
  loadSpotifySdk,
  type SpotifySdkPlayer,
  type SpotifySdkState,
} from '@/lib/spotify-sdk'

export type SpotifyProfile = { id: string; name: string; image: string | null; premium: boolean }

export type SpotifyPlaybackState = {
  isPlaying: boolean
  track: SpotifyTrack | null
  positionMs: number
  durationMs: number
  updatedAt: number
  deviceId: string | null
  deviceName: string | null
}

export type SpotifyProblemKind = 'setup' | 'premium' | 'device' | 'sdk' | 'auth' | 'generic'
export type SpotifyProblem = { kind: SpotifyProblemKind; message: string } | null
export type SpotifySdkStatus = 'idle' | 'loading' | 'ready' | 'failed'

const EMPTY_PLAYBACK: SpotifyPlaybackState = {
  isPlaying: false,
  track: null,
  positionMs: 0,
  durationMs: 0,
  updatedAt: 0,
  deviceId: null,
  deviceName: null,
}

const SDK_DEVICE_NAME = 'Cue Live Deck'
const POLL_INTERVAL_MS = 5000
const RECENT_LIMIT = 12
const PLAYLIST_LIMIT = 12
const SEARCH_LIMIT = 10

type SpotifyErrorBody = { error?: { message?: string; reason?: string } }

function failureFrom(status: number, body?: SpotifyErrorBody): NonNullable<SpotifyProblem> {
  const detail = `${body?.error?.reason ?? ''} ${body?.error?.message ?? ''}`.toLowerCase()
  if (status === 401) return { kind: 'auth', message: 'Spotify sign-in expired. Reconnect Spotify.' }
  if (detail.includes('premium')) {
    return { kind: 'premium', message: 'Spotify Premium is required to play inside Cue.' }
  }
  if (status === 404) return { kind: 'device', message: 'Spotify has no active device right now.' }
  if (status === 429) return { kind: 'generic', message: 'Spotify is busy. Try again in a moment.' }
  return { kind: 'generic', message: 'Spotify could not complete that action.' }
}

async function readFailure(res: Response): Promise<NonNullable<SpotifyProblem>> {
  let body: SpotifyErrorBody | undefined
  try {
    body = (await res.json()) as SpotifyErrorBody
  } catch {
    body = undefined
  }
  return failureFrom(res.status, body)
}

/** Clears transient failures while keeping setup and account-level ones visible. */
function keepPersistent(prev: SpotifyProblem): SpotifyProblem {
  if (prev && (prev.kind === 'premium' || prev.kind === 'auth' || prev.kind === 'sdk' || prev.kind === 'setup')) {
    return prev
  }
  return null
}

export function useSpotify({ enabled }: { enabled: boolean }) {
  const [configReady, setConfigReady] = useState(!enabled)
  const [configured, setConfigured] = useState(false)
  const [clientIdSource, setClientIdSource] = useState<'server' | 'local' | null>(null)
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [profile, setProfile] = useState<SpotifyProfile | null>(null)
  const [playback, setPlayback] = useState<SpotifyPlaybackState>(EMPTY_PLAYBACK)
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [sdkStatus, setSdkStatus] = useState<SpotifySdkStatus>('idle')
  const [problem, setProblem] = useState<SpotifyProblem>(null)
  const [pendingCommands, setPendingCommands] = useState(0)

  const playerRef = useRef<SpotifySdkPlayer | null>(null)
  const mountedRef = useRef(true)
  const connectedRef = useRef(false)
  const deviceIdRef = useRef<string | null>(null)
  const playbackRef = useRef(playback)
  const volumeRef = useRef(0.6)
  const hydratePromiseRef = useRef<Promise<void> | null>(null)
  const playInFlightRef = useRef<{ playing: boolean; promise: Promise<boolean> } | null>(null)
  const volumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const authWatchRef = useRef<ReturnType<typeof setInterval> | null>(null)

  connectedRef.current = connected
  deviceIdRef.current = deviceId
  playbackRef.current = playback
  const playing = playback.isPlaying
  const onThisDeck = Boolean(deviceId && playback.deviceId === deviceId)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current)
      if (authWatchRef.current) clearInterval(authWatchRef.current)
    }
  }, [])

  // Read the public Client ID at runtime; it may be added after a deployment is created,
  // and a listener can paste one into the deck, which is kept in this browser.
  useEffect(() => {
    if (!enabled) {
      setConfigReady(true)
      return
    }
    let cancelled = false

    const apply = (serverId: string) => {
      const id = serverId || loadSpotifyClientId()
      configureSpotify(id)
      setClientIdSource(serverId ? 'server' : id ? 'local' : null)
      setConfigured(id.length > 0)
      setConfigReady(true)
    }

    setConfigReady(false)
    fetch('/api/spotify/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { clientId?: unknown } | null) => {
        if (cancelled) return
        apply(normalizeSpotifyClientId(typeof data?.clientId === 'string' ? data.clientId : '') ?? '')
      })
      .catch(() => {
        if (cancelled) return
        apply('')
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  const hydrate = useCallback(() => {
    if (!enabled) return Promise.resolve()
    if (hydratePromiseRef.current) return hydratePromiseRef.current

    const run = (async () => {
      if (!loadSpotifyTokens()) {
        setConnected(false)
        setProfile(null)
        return
      }
      try {
        const res = await spotifyApi('/me')
        if (!res.ok) {
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            clearSpotifyTokens()
            setConnected(false)
            setProfile(null)
            setPlayback(EMPTY_PLAYBACK)
          }
          return
        }
        const me = (await res.json()) as {
          id?: string
          display_name?: string | null
          images?: Array<{ url?: string }>
          product?: string
        }
        if (!me.id || !mountedRef.current) return
        setProfile({
          id: me.id,
          name: me.display_name || me.id,
          image: me.images?.[0]?.url ?? null,
          premium: me.product === 'premium',
        })
        setConnected(true)
      } catch {
        // Offline: keep the stored session and try again on the next trigger.
      }
    })().finally(() => {
      hydratePromiseRef.current = null
    })

    hydratePromiseRef.current = run
    return run
  }, [enabled])

  useEffect(() => {
    if (!enabled || !configReady || !configured) return
    void hydrate()
  }, [enabled, configReady, configured, hydrate])

  // Another tab or the sign-in popup can finish OAuth while the deck stays open.
  useEffect(() => {
    if (!enabled || !configured) return
    return subscribeSpotifyAuth(() => {
      void hydrate()
    })
  }, [enabled, configured, hydrate])

  useEffect(() => {
    if (!connected) return
    setConnecting(false)
    if (authWatchRef.current) {
      clearInterval(authWatchRef.current)
      authWatchRef.current = null
    }
  }, [connected])

  const refreshPlayback = useCallback(async () => {
    if (!connectedRef.current) return
    try {
      const res = await spotifyApi('/me/player')
      if (!res.ok) return
      if (res.status === 204) {
        setPlayback((prev) =>
          prev.isPlaying ? { ...prev, isPlaying: false, updatedAt: Date.now() } : prev,
        )
        return
      }
      const json: unknown = await res.json()
      if (!mountedRef.current) return
      setPlayback(mapSpotifyPlayback(json))
    } catch {
      // Transient network error; the next poll retries.
    }
  }, [])

  const applySdkState = useCallback((state: SpotifySdkState) => {
    const track = mapSpotifyTrack(state.track_window?.current_track)
    const positionMs = typeof state.position === 'number' ? state.position : 0
    const durationMs = state.duration || track?.durationMs || 0
    setPlayback((prev) => ({
      ...prev,
      isPlaying: !state.paused,
      track: track ?? prev.track,
      positionMs,
      durationMs,
      updatedAt: Date.now(),
    }))
  }, [])

  // Turn this browser into a Spotify Connect device while connected.
  useEffect(() => {
    if (!enabled || !connected) {
      setDeviceId(null)
      setSdkStatus('idle')
      return
    }
    let cancelled = false
    let player: SpotifySdkPlayer | null = null
    setSdkStatus('loading')

    const start = async () => {
      try {
        const Player = await loadSpotifySdk()
        if (cancelled) return
        player = new Player({
          name: SDK_DEVICE_NAME,
          getOAuthToken: (callback) => {
            void getSpotifyAccessToken().then((token) => callback(token ?? ''))
          },
          volume: volumeRef.current,
        })
        playerRef.current = player

        player.addListener('ready', ({ device_id }) => {
          if (cancelled) return
          setDeviceId(device_id)
          setSdkStatus('ready')
          setProblem((prev) => (prev?.kind === 'sdk' ? null : prev))
          setTimeout(() => {
            if (!cancelled) void refreshPlayback()
          }, 600)
        })
        player.addListener('not_ready', () => {
          if (!cancelled) setDeviceId(null)
        })
        player.addListener('player_state_changed', (state) => {
          if (cancelled || !state) return
          applySdkState(state)
        })
        player.addListener('initialization_error', () => {
          if (cancelled) return
          setSdkStatus('failed')
          setProblem({ kind: 'sdk', message: 'In-deck playback is not available in this view.' })
        })
        player.addListener('authentication_error', () => {
          if (cancelled) return
          setSdkStatus('failed')
          setProblem({ kind: 'auth', message: 'Spotify sign-in expired. Reconnect Spotify.' })
        })
        player.addListener('account_error', () => {
          if (cancelled) return
          setSdkStatus('failed')
          setProblem({ kind: 'premium', message: 'Spotify Premium is required to play inside Cue.' })
        })
        player.addListener('playback_error', () => {
          if (cancelled) return
          setProblem({ kind: 'generic', message: 'Spotify could not play here. Try again.' })
        })

        const ok = await player.connect()
        if (!ok && !cancelled) {
          setSdkStatus('failed')
          setProblem({ kind: 'sdk', message: 'In-deck playback is not available in this view.' })
        }
      } catch {
        if (cancelled) return
        setSdkStatus('failed')
        setProblem({ kind: 'sdk', message: 'In-deck playback is not available in this view.' })
      }
    }

    void start()

    return () => {
      cancelled = true
      playerRef.current = null
      try {
        player?.disconnect()
      } catch {
        // The player was never fully connected.
      }
      setDeviceId(null)
    }
  }, [enabled, connected, applySdkState, refreshPlayback])

  // Poll the Web API so playback started or paused anywhere shows up on the deck.
  useEffect(() => {
    if (!enabled || !connected) return
    void refreshPlayback()
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      void refreshPlayback()
    }, POLL_INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshPlayback()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, connected, refreshPlayback])

  const connect = useCallback(async (clientIdInput?: string) => {
    if (!enabled) return
    if (clientIdInput !== undefined) {
      const id = normalizeSpotifyClientId(clientIdInput)
      if (!id) {
        setProblem({
          kind: 'setup',
          message: 'A Spotify Client ID is 32 letters and numbers. Paste the one from your Spotify app.',
        })
        return
      }
      // Tokens belong to the app that issued them, so switching apps signs out.
      if (loadSpotifyClientId() !== id) clearSpotifyTokens()
      configureSpotify(id)
      saveSpotifyClientId(id)
      setClientIdSource('local')
      setConfigured(true)
    } else if (!configured) {
      setProblem({ kind: 'setup', message: 'Connect a Spotify Client ID to enable Spotify playback.' })
      return
    }
    setProblem(null)
    setConnecting(true)
    try {
      const result = await startSpotifyAuth()
      if (result.mode === 'redirect') return
      const popup = result.popup
      if (authWatchRef.current) clearInterval(authWatchRef.current)
      let ticks = 0
      authWatchRef.current = setInterval(() => {
        ticks += 1
        const closed = Boolean(popup?.closed)
        if (!closed && ticks < 240) return
        if (authWatchRef.current) clearInterval(authWatchRef.current)
        authWatchRef.current = null
        if (closed) {
          setConnecting(false)
          void hydrate()
        } else {
          setConnecting(false)
          try {
            popup?.close()
          } catch {
            // The popup may already be gone.
          }
        }
      }, 500)
    } catch (error) {
      setConnecting(false)
      const code = error instanceof Error ? error.message : ''
      if (code === 'not-configured') {
        setProblem({ kind: 'setup', message: 'Connect a Spotify Client ID to enable Spotify playback.' })
      } else if (code === 'insecure-context') {
        setProblem({ kind: 'generic', message: 'Spotify sign-in needs an HTTPS connection.' })
      } else if (code === 'popup-blocked') {
        setProblem({ kind: 'generic', message: 'Allow pop-ups for this page so Spotify sign-in can open.' })
      } else {
        setProblem({ kind: 'generic', message: 'Could not open Spotify sign-in. Try again.' })
      }
    }
  }, [configured, enabled, hydrate])

  const disconnect = useCallback(() => {
    if (volumeTimerRef.current) {
      clearTimeout(volumeTimerRef.current)
      volumeTimerRef.current = null
    }
    if (authWatchRef.current) {
      clearInterval(authWatchRef.current)
      authWatchRef.current = null
    }
    try {
      playerRef.current?.disconnect()
    } catch {
      // Ignore an already-closed player.
    }
    playerRef.current = null
    clearSpotifyTokens()
    setConnected(false)
    setConnecting(false)
    setProfile(null)
    setPlayback(EMPTY_PLAYBACK)
    setDeviceId(null)
    setSdkStatus('idle')
    setProblem(null)
  }, [])

  const activate = useCallback(() => {
    try {
      void playerRef.current?.activateElement().catch(() => {})
    } catch {
      // Activation is a best-effort unlock for mobile browsers.
    }
  }, [])

  const setPlaying = useCallback(
    (shouldPlay: boolean): Promise<boolean> => {
      if (!connectedRef.current) return Promise.resolve(false)
      const inFlight = playInFlightRef.current
      if (inFlight && inFlight.playing === shouldPlay) return inFlight.promise

      setPendingCommands((count) => count + 1)
      const record = { playing: shouldPlay, promise: Promise.resolve(false) }
      record.promise = (async () => {
        try {
          const sdkDevice = deviceIdRef.current
          if (shouldPlay && sdkDevice) {
            activate()
            const player = playerRef.current
            if (player) {
              try {
                await player.setVolume(volumeRef.current)
              } catch {
                // Volume is applied again by the deck's volume effect.
              }
            }
          }
          let path = shouldPlay ? '/me/player/play' : '/me/player/pause'
          if (shouldPlay && sdkDevice) path += `?device_id=${encodeURIComponent(sdkDevice)}`
          const res = await spotifyApi(path, { method: 'PUT' })
          if (!res.ok) {
            const failure = await readFailure(res)
            if (shouldPlay && (failure.kind === 'device' || failure.kind === 'generic')) {
              failure.message = 'Nothing is queued on Spotify yet. Pick a playlist or song to play.'
            }
            setProblem(failure)
            return false
          }
          setProblem(keepPersistent)
          setTimeout(() => {
            if (mountedRef.current) void refreshPlayback()
          }, 400)
          return true
        } catch {
          setProblem({ kind: 'generic', message: 'Could not reach Spotify. Check your connection.' })
          return false
        } finally {
          if (playInFlightRef.current === record) playInFlightRef.current = null
          if (mountedRef.current) setPendingCommands((count) => Math.max(0, count - 1))
        }
      })()
      playInFlightRef.current = record
      return record.promise
    },
    [activate, refreshPlayback],
  )

  const togglePlay = useCallback(() => setPlaying(!playbackRef.current.isPlaying), [setPlaying])

  const skip = useCallback(
    async (direction: 1 | -1): Promise<boolean> => {
      if (!connectedRef.current) return false
      setPendingCommands((count) => count + 1)
      try {
        const res = await spotifyApi(direction === 1 ? '/me/player/next' : '/me/player/previous', {
          method: 'POST',
        })
        if (!res.ok) {
          setProblem(await readFailure(res))
          return false
        }
        setProblem(keepPersistent)
        setTimeout(() => {
          if (mountedRef.current) void refreshPlayback()
        }, 500)
        return true
      } catch {
        setProblem({ kind: 'generic', message: 'Could not reach Spotify. Check your connection.' })
        return false
      } finally {
        if (mountedRef.current) setPendingCommands((count) => Math.max(0, count - 1))
      }
    },
    [refreshPlayback],
  )

  const next = useCallback(() => skip(1), [skip])
  const previous = useCallback(() => skip(-1), [skip])

  const playOnDeck = useCallback(
    async (body: { context_uri?: string; uris?: string[] }): Promise<boolean> => {
      if (!connectedRef.current) return false
      setPendingCommands((count) => count + 1)
      try {
        const sdkDevice = deviceIdRef.current
        if (sdkDevice) {
          activate()
          const player = playerRef.current
          if (player) {
            try {
              await player.setVolume(volumeRef.current)
            } catch {
              // Volume is applied again by the deck's volume effect.
            }
          }
        }
        const path = sdkDevice
          ? `/me/player/play?device_id=${encodeURIComponent(sdkDevice)}`
          : '/me/player/play'
        const res = await spotifyApi(path, { method: 'PUT', body })
        if (!res.ok) {
          setProblem(await readFailure(res))
          return false
        }
        setProblem(keepPersistent)
        setPlayback((prev) => ({ ...prev, isPlaying: true, updatedAt: Date.now() }))
        setTimeout(() => {
          if (mountedRef.current) void refreshPlayback()
        }, 600)
        return true
      } catch {
        setProblem({ kind: 'generic', message: 'Could not reach Spotify. Check your connection.' })
        return false
      } finally {
        if (mountedRef.current) setPendingCommands((count) => Math.max(0, count - 1))
      }
    },
    [activate, refreshPlayback],
  )

  const playContext = useCallback((uri: string) => playOnDeck({ context_uri: uri }), [playOnDeck])
  const playTrack = useCallback((uri: string) => playOnDeck({ uris: [uri] }), [playOnDeck])

  const transferToThisDeck = useCallback(async (): Promise<boolean> => {
    const sdkDevice = deviceIdRef.current
    if (!connectedRef.current || !sdkDevice) return false
    setPendingCommands((count) => count + 1)
    try {
      activate()
      const player = playerRef.current
      if (player) {
        try {
          await player.setVolume(volumeRef.current)
        } catch {
          // Volume is applied again by the deck's volume effect.
        }
      }
      const res = await spotifyApi('/me/player', {
        method: 'PUT',
        body: { device_ids: [sdkDevice], play: true },
      })
      if (!res.ok) {
        setProblem(await readFailure(res))
        return false
      }
      setProblem(keepPersistent)
      setTimeout(() => {
        if (mountedRef.current) void refreshPlayback()
      }, 700)
      return true
    } catch {
      setProblem({ kind: 'generic', message: 'Could not reach Spotify. Check your connection.' })
      return false
    } finally {
      if (mountedRef.current) setPendingCommands((count) => Math.max(0, count - 1))
    }
  }, [activate, refreshPlayback])

  const setVolume = useCallback((volume: number) => {
    const clamped = Math.min(1, Math.max(0, volume))
    volumeRef.current = clamped
    const player = playerRef.current
    if (player) {
      try {
        void player.setVolume(clamped).catch(() => {})
      } catch {
        // Ignore volume errors from a player that is not connected.
      }
      return
    }
    // Without the SDK, adjust the active Spotify device over the Web API.
    if (!connectedRef.current || !playbackRef.current.deviceId) return
    if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current)
    volumeTimerRef.current = setTimeout(() => {
      volumeTimerRef.current = null
      if (!connectedRef.current) return
      const percent = Math.round(volumeRef.current * 100)
      void spotifyApi(`/me/player/volume?volume_percent=${percent}`, { method: 'PUT' }).catch(() => {})
    }, 180)
  }, [])

  const fetchRecent = useCallback(async (): Promise<SpotifyTrack[]> => {
    const res = await spotifyApi(`/me/player/recently-played?limit=${RECENT_LIMIT}`)
    if (!res.ok) throw new Error('spotify-recent-failed')
    const data = (await res.json()) as { items?: Array<{ track?: SpotifyRawTrack }> }
    const tracks: SpotifyTrack[] = []
    for (const item of data.items ?? []) {
      const track = mapSpotifyTrack(item?.track)
      if (track) tracks.push(track)
    }
    return tracks
  }, [])

  const fetchPlaylists = useCallback(async (): Promise<SpotifyPlaylist[]> => {
    const res = await spotifyApi(`/me/playlists?limit=${PLAYLIST_LIMIT}`)
    if (!res.ok) throw new Error('spotify-playlists-failed')
    const data = (await res.json()) as { items?: SpotifyRawPlaylist[] }
    const playlists: SpotifyPlaylist[] = []
    for (const item of data.items ?? []) {
      if (!item || typeof item.uri !== 'string' || typeof item.name !== 'string') continue
      playlists.push({
        uri: item.uri,
        name: item.name,
        owner: item.owner?.display_name ?? '',
        image: item.images?.[0]?.url ?? null,
        description: item.description ?? '',
      })
    }
    return playlists
  }, [])

  const searchTracks = useCallback(async (query: string): Promise<SpotifyTrack[]> => {
    const trimmed = query.trim()
    if (!trimmed) return []
    const res = await spotifyApi(
      `/search?q=${encodeURIComponent(trimmed)}&type=track&limit=${SEARCH_LIMIT}`,
    )
    if (!res.ok) throw new Error('spotify-search-failed')
    const data = (await res.json()) as { tracks?: { items?: SpotifyRawTrack[] } }
    const tracks: SpotifyTrack[] = []
    for (const item of data.tracks?.items ?? []) {
      const track = mapSpotifyTrack(item)
      if (track) tracks.push(track)
    }
    return tracks
  }, [])

  return {
    enabled,
    configReady,
    configured,
    clientIdSource,
    connected,
    connecting,
    profile,
    playback,
    playing,
    deviceId,
    sdkStatus,
    onThisDeck,
    problem,
    pendingCommands,
    connect,
    disconnect,
    refresh: refreshPlayback,
    setPlaying,
    togglePlay,
    next,
    previous,
    playContext,
    playTrack,
    transferToThisDeck,
    setVolume,
    activate,
    fetchRecent,
    fetchPlaylists,
    searchTracks,
  }
}

export type SpotifyController = ReturnType<typeof useSpotify>
