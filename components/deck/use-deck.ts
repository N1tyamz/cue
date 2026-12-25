'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSpotify } from '@/components/deck/use-spotify'
import { DeckAudio } from '@/lib/deck-audio'
import {
  DEFAULT_SYNC_STATE,
  SCENE_PRESETS,
  SCENES,
  STEMS,
  nextLampStep,
  sanitizeSyncState,
  type SceneId,
  type Stem,
  type SyncState,
} from '@/lib/deck-state'
import {
  describeDevice,
  normalizeRoomCode,
  type DeckDevice,
  type DeckRole,
} from '@/lib/deck-room'

const STORAGE_KEY = 'cue.deck.v1'
const ROOM_KEY = 'cue.deck.room'
const DEVICE_KEY = 'cue.deck.device'
const SOURCE_KEY = 'cue.deck.source'

export type MusicSource = 'synth' | 'spotify'
export type SyncInfo = { online: boolean; devices: DeckDevice[] }
export type EngineInfo = { state: string; sampleRate: number } | null
export type DeckSession = { room: string; role: DeckRole }
export type JoinError = 'invalid' | 'missing' | 'offline'

type SyncMessage = {
  state: unknown
  version?: number
  from?: string | null
  devices?: DeckDevice[]
}

type PresenceMessage = { devices?: DeckDevice[] }

function randomId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 18)
    : `cue-${Math.random().toString(36).slice(2, 12)}`
}

// One stable id per browser, shared by its tabs, so presence lists a device once.
function getDeviceId() {
  try {
    const existing = window.localStorage.getItem(DEVICE_KEY)
    if (existing) return existing
    const created = randomId()
    window.localStorage.setItem(DEVICE_KEY, created)
    return created
  } catch {
    return randomId()
  }
}

function getHostedRoom() {
  try {
    return normalizeRoomCode(window.localStorage.getItem(ROOM_KEY))
  } catch {
    return null
  }
}

function setHostedRoom(code: string) {
  try {
    window.localStorage.setItem(ROOM_KEY, code)
  } catch {
    // Storage can be unavailable in private windows; the session still works.
  }
}

function getDeviceName() {
  if (typeof navigator === 'undefined') return 'Device'
  return describeDevice(navigator.userAgent ?? '', navigator.maxTouchPoints ?? 0)
}

export function useDeck({ embed, initialRoom }: { embed: boolean; initialRoom?: string }) {
  const [sync, setSync] = useState<SyncState>(DEFAULT_SYNC_STATE)
  const [hydrated, setHydrated] = useState(embed)
  const [started, setStarted] = useState(embed)
  const [ducking, setDucking] = useState(false)
  const [session, setSession] = useState<DeckSession | null>(null)
  const [joinError, setJoinError] = useState<JoinError | null>(null)
  const [syncInfo, setSyncInfo] = useState<SyncInfo>({ online: false, devices: [] })
  const [engine, setEngine] = useState<EngineInfo>(null)
  const [deviceId, setDeviceId] = useState('')

  // The main device can play Spotify as its music source; remotes and the
  // embedded landing demo stay on the synthesized loop.
  const spotify = useSpotify({
    enabled: !embed && initialRoom === undefined && session?.role !== 'remote',
  })
  const spotifyRef = useRef(spotify)
  spotifyRef.current = spotify

  const [sourcePref, setSourcePref] = useState<MusicSource | null>(null)
  const source: MusicSource =
    spotify.enabled && spotify.connected && sourcePref !== 'synth' ? 'spotify' : 'synth'
  const sourceRef = useRef<MusicSource>(source)
  sourceRef.current = source

  const audioRef = useRef<DeckAudio | null>(null)
  const deviceRef = useRef('')
  const syncRef = useRef(sync)
  syncRef.current = sync

  const skipPublishRef = useRef(false)
  const remoteReadyRef = useRef(false)
  const draggingRef = useRef(0)
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)
  const sessionRef = useRef<DeckSession | null>(null)
  sessionRef.current = session

  // Resolve which pairing session this screen belongs to: a `?room=` link
  // joins a main device as a remote, everything else hosts this device's own room.
  useEffect(() => {
    if (embed) return
    const device = getDeviceId()
    deviceRef.current = device
    setDeviceId(device)
    let cancelled = false

    const resolve = async () => {
      if (initialRoom !== undefined) {
        const requested = normalizeRoomCode(initialRoom)
        if (!requested) {
          setJoinError('invalid')
          return
        }
        try {
          const res = await fetch(`/api/deck/rooms?code=${encodeURIComponent(requested)}`, {
            cache: 'no-store',
          })
          if (cancelled) return
          if (res.status === 404) {
            setJoinError('missing')
            return
          }
          if (!res.ok) {
            setJoinError('offline')
            return
          }
        } catch {
          if (!cancelled) setJoinError('offline')
          return
        }
        if (cancelled) return
        // Remotes never load or publish their own mix; the room is the source of truth.
        skipPublishRef.current = true
        setStarted(true)
        setSession({ room: requested, role: 'remote' })
        setHydrated(true)
        return
      }

      // Hosting: load this device's saved mix, then claim or create a room.
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        if (stored && !cancelled) setSync(sanitizeSyncState(JSON.parse(stored)))
      } catch {
        // Corrupt or unavailable storage falls back to the default Studio mix.
      }
      if (cancelled) return
      setHydrated(true)

      try {
        const storedRoom = getHostedRoom()
        const res = await fetch('/api/deck/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(storedRoom ? { code: storedRoom } : {}),
        })
        if (cancelled || !res.ok) return
        const data = (await res.json()) as { code?: unknown }
        const code = normalizeRoomCode(data.code)
        if (!code) return
        setHostedRoom(code)
        setSession({ room: code, role: 'host' })
      } catch {
        // Sync is optional: the deck keeps running on this device alone.
      }
    }

    void resolve()
    return () => {
      cancelled = true
    }
  }, [embed, initialRoom])

  // Persist the mix locally on the main device (remotes take the room's mix).
  useEffect(() => {
    if (!hydrated || embed || session?.role === 'remote') return
    const id = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sync))
      } catch {
        // Ignore storage failures; the deck keeps working in memory.
      }
    }, 150)
    return () => clearTimeout(id)
  }, [sync, hydrated, embed, session])

  // Publish changes to the session room (the main device and its remotes both write).
  useEffect(() => {
    if (!hydrated || embed || !session) return
    if (session.role === 'remote' && !remoteReadyRef.current) return
    if (skipPublishRef.current) {
      skipPublishRef.current = false
      return
    }
    const id = setTimeout(() => {
      const device = deviceRef.current
      if (!device) return
      fetch('/api/deck/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: session.room,
          role: session.role,
          device,
          state: syncRef.current,
        }),
        keepalive: true,
      })
        .then(async (res) => {
          if (res.status === 404 && session.role === 'remote') {
            setJoinError('missing')
            setSession(null)
            return null
          }
          return res.ok ? ((await res.json()) as { devices?: DeckDevice[] }) : null
        })
        .then((data) => {
          if (!data) return
          setSyncInfo((info) => ({
            online: true,
            devices: data.devices ?? info.devices,
          }))
        })
        .catch(() => setSyncInfo((info) => ({ ...info, online: false })))
    }, 45)
    return () => clearTimeout(id)
  }, [sync, hydrated, embed, session])

  // Subscribe to the room for changes and device presence.
  useEffect(() => {
    if (!hydrated || embed || !session || typeof EventSource === 'undefined') return
    const device = deviceRef.current
    if (!device) return

    const query = new URLSearchParams({
      room: session.room,
      device,
      name: getDeviceName(),
      role: session.role,
    })
    const source = new EventSource(`/api/deck/sync?${query.toString()}`)
    let errors = 0

    const handleState = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as SyncMessage
        setSyncInfo((info) => ({
          online: true,
          devices: payload.devices ?? info.devices,
        }))
        if (session.role === 'remote') remoteReadyRef.current = true
        if (payload.from === device || draggingRef.current > 0) return
        // The room is authoritative for a remote. For the main device only a
        // room that has already been written to wins over the locally saved mix.
        const authoritative =
          session.role === 'remote' || (typeof payload.version === 'number' && payload.version > 0)
        if (!authoritative) return
        const next = sanitizeSyncState(payload.state, syncRef.current)
        skipPublishRef.current = true
        setSync(next)
      } catch {
        // Ignore malformed events.
      }
    }

    const handlePresence = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as PresenceMessage
        setSyncInfo((info) => ({
          online: true,
          devices: payload.devices ?? info.devices,
        }))
      } catch {
        // Ignore malformed events.
      }
    }

    const handleClosed = () => {
      if (session.role !== 'remote') return
      setJoinError('missing')
      setSession(null)
    }

    source.addEventListener('state', handleState as EventListener)
    source.addEventListener('presence', handlePresence as EventListener)
    source.addEventListener('closed', handleClosed as EventListener)
    source.onopen = () => {
      errors = 0
      setSyncInfo((info) => ({ ...info, online: true }))
    }
    source.onerror = () => {
      setSyncInfo((info) => ({ ...info, online: false }))
      errors += 1
      if (errors !== 2 || session.role !== 'remote') return
      // A remote whose room vanished (the main device rotated its code) should
      // stop retrying and say so instead of hanging silently.
      void fetch(`/api/deck/rooms?code=${encodeURIComponent(session.room)}`, { cache: 'no-store' })
        .then((res) => {
          if (res.status !== 404) return
          setJoinError('missing')
          setSession(null)
        })
        .catch(() => {})
    }

    return () => {
      source.removeEventListener('state', handleState as EventListener)
      source.removeEventListener('presence', handlePresence as EventListener)
      source.removeEventListener('closed', handleClosed as EventListener)
      source.close()
    }
  }, [hydrated, embed, session])

  // Remember the chosen music source on the main device.
  useEffect(() => {
    if (embed) return
    try {
      const stored = window.localStorage.getItem(SOURCE_KEY)
      if (stored === 'synth' || stored === 'spotify') setSourcePref(stored)
    } catch {
      // Storage can be unavailable in private windows; the source follows the connection.
    }
  }, [embed])

  // Mirror state into the audio engine (the main device owns the speakers).
  // The synth is silenced while Spotify is the music source.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !started) return
    for (const stem of STEMS) audio.setLevel(stem, sync.levels[stem])
    audio.setMaster(sync.master)
    audio.setMuted(sync.muted)
    audio.setDucked(ducking)
    audio.setPlaying(sync.playing && source === 'synth')
  }, [sync, ducking, started, source])

  // While Spotify is the source, sync.playing is the deck's play/pause intent.
  const previousSourceRef = useRef<MusicSource>('synth')
  useEffect(() => {
    if (!started || source !== 'spotify' || !spotify.connected) return
    if (previousSourceRef.current !== 'spotify') return
    const desired = sync.playing
    if (desired === spotify.playing) return
    let cancelled = false
    void spotify.setPlaying(desired).then((ok) => {
      if (cancelled || ok) return
      // The command failed (for example, nothing queued yet): follow Spotify's real state.
      const actual = spotifyRef.current.playing
      setSync((prev) => (prev.playing === actual ? prev : { ...prev, playing: actual }))
    })
    return () => {
      cancelled = true
    }
  }, [sync.playing, source, started, spotify.connected, spotify.playing, spotify.setPlaying])

  // Reflect Spotify's real state on the deck — entering the source, skipping from
  // the Spotify app, or pausing on another device all land in sync.playing.
  useEffect(() => {
    if (source !== 'spotify') {
      previousSourceRef.current = source
      return
    }
    const entering = previousSourceRef.current !== 'spotify'
    previousSourceRef.current = 'spotify'
    if (!spotify.connected) return
    if (!entering && spotify.pendingCommands > 0) return
    const actual = spotify.playing
    setSync((prev) => (prev.playing === actual ? prev : { ...prev, playing: actual }))
  }, [source, spotify.connected, spotify.playing, spotify.pendingCommands])

  // Deck volume, mute and Talk ducking follow the source to Spotify.
  useEffect(() => {
    if (!started || source !== 'spotify' || !spotify.connected) return
    const volume = sync.muted ? 0 : sync.master * (ducking ? 0.22 : 1)
    const id = setTimeout(() => spotify.setVolume(volume), 70)
    return () => clearTimeout(id)
  }, [
    started,
    source,
    spotify.connected,
    spotify.deviceId,
    spotify.setVolume,
    sync.muted,
    sync.master,
    ducking,
  ])

  // Reflect the engine state in the widgets panel.
  useEffect(() => {
    if (!started || session?.role === 'remote') return
    const read = () => {
      const audio = audioRef.current
      if (!audio) return
      setEngine((current) => {
        const next = { state: audio.state, sampleRate: audio.sampleRate }
        return current && current.state === next.state && current.sampleRate === next.sampleRate
          ? current
          : next
      })
    }
    read()
    const id = setInterval(read, 1500)
    return () => clearInterval(id)
  }, [started, session])

  // Keep the screen awake once the deck is powered on (and after tab switches).
  useEffect(() => {
    if (!started || embed) return

    let cancelled = false
    const acquire = async () => {
      try {
        if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return
        if (wakeLockRef.current && !wakeLockRef.current.released) return
        const sentinel = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void sentinel.release().catch(() => {})
          return
        }
        wakeLockRef.current = sentinel
      } catch {
        // Wake lock is best-effort (unsupported browsers, low battery, etc.).
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [started, embed])

  useEffect(() => {
    return () => {
      const audio = audioRef.current
      audioRef.current = null
      audio?.dispose()
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        void wakeLockRef.current.release().catch(() => {})
      }
    }
  }, [])

  const wake = useCallback(async () => {
    if (embed || session?.role === 'remote') {
      setStarted(true)
      return
    }
    let audio = audioRef.current
    if (!audio) {
      audio = new DeckAudio()
      audioRef.current = audio
    }
    try {
      await audio.wake()
    } catch (error) {
      console.log('[v0] audio wake failed:', error)
    }
    const current = syncRef.current
    for (const stem of STEMS) audio.setLevel(stem, current.levels[stem])
    audio.setMaster(current.master)
    audio.setMuted(current.muted)
    audio.setDucked(ducking)
    audio.setPlaying(current.playing && sourceRef.current === 'synth')
    spotifyRef.current.activate()
    setStarted(true)
    setEngine({ state: audio.state, sampleRate: audio.sampleRate })
  }, [ducking, embed, session])

  const startFreshCode = useCallback(async () => {
    try {
      const res = await fetch('/api/deck/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (!res.ok) return false
      const data = (await res.json()) as { code?: unknown }
      const code = normalizeRoomCode(data.code)
      if (!code) return false

      const previous = sessionRef.current
      if (previous?.role === 'host' && previous.room !== code) {
        // Tell remotes still on the old code that this session ended.
        void fetch(`/api/deck/rooms?code=${encodeURIComponent(previous.room)}`, {
          method: 'DELETE',
          keepalive: true,
        }).catch(() => {})
      }

      setHostedRoom(code)
      setSyncInfo({ online: false, devices: [] })
      setSession({ room: code, role: 'host' })
      return true
    } catch {
      return false
    }
  }, [])

  const joinRoom = useCallback((raw: string) => {
    const code = normalizeRoomCode(raw)
    if (!code) return false
    window.location.assign(`/deck?room=${code}`)
    return true
  }, [])

  const leaveSession = useCallback(() => {
    window.location.assign('/deck')
  }, [])

  const commit = useCallback((updater: (prev: SyncState) => SyncState) => {
    setSync(updater)
  }, [])

  const applyScene = useCallback(
    (id: SceneId) => {
      const preset = SCENE_PRESETS[id]
      commit((prev) => ({
        ...prev,
        scene: id,
        levels: { ...preset.levels },
        master: preset.master,
        lamps: preset.lamps,
      }))
    },
    [commit],
  )

  const setScene = applyScene

  const cycleScene = useCallback(
    (direction: 1 | -1) => {
      commit((prev) => {
        const index = prev.scene ? SCENES.indexOf(prev.scene) : -1
        const nextIndex = (index + direction + SCENES.length) % SCENES.length
        const id = SCENES[nextIndex]
        const preset = SCENE_PRESETS[id]
        return {
          ...prev,
          scene: id,
          levels: { ...preset.levels },
          master: preset.master,
          lamps: preset.lamps,
        }
      })
    },
    [commit],
  )

  const setLevel = useCallback(
    (stem: Stem, value: number) => {
      commit((prev) => ({
        ...prev,
        scene: null,
        levels: { ...prev.levels, [stem]: value },
      }))
    },
    [commit],
  )

  const setMaster = useCallback(
    (value: number) => {
      commit((prev) => ({ ...prev, scene: null, master: value }))
    },
    [commit],
  )

  const setLamps = useCallback(
    (value: number) => {
      commit((prev) => ({ ...prev, lamps: Math.min(1, Math.max(0, value)) }))
    },
    [commit],
  )

  const cycleLamps = useCallback(() => {
    commit((prev) => ({ ...prev, lamps: nextLampStep(prev.lamps) }))
  }, [commit])

  const togglePlay = useCallback(() => {
    commit((prev) => ({ ...prev, playing: !prev.playing }))
  }, [commit])

  const setMusicSource = useCallback((next: MusicSource) => {
    try {
      window.localStorage.setItem(SOURCE_KEY, next)
    } catch {
      // Storage can be unavailable in private windows; the choice still holds for this session.
    }
    setSourcePref(next)
    const current = spotifyRef.current
    if (next === 'spotify') {
      if (!current.connected) return
      // Adopt what Spotify is actually doing instead of forcing playback.
      setSync((prev) =>
        prev.playing === current.playing ? prev : { ...prev, playing: current.playing },
      )
      return
    }
    // Leaving Spotify for the synth: stop Spotify so the two never play together.
    if (current.connected && current.playing) void current.setPlaying(false)
    setSync((prev) => (prev.playing ? prev : { ...prev, playing: true }))
  }, [])

  const toggleMute = useCallback(() => {
    commit((prev) => ({ ...prev, muted: !prev.muted }))
  }, [commit])

  const resetMix = useCallback(() => {
    applyScene('studio')
  }, [applyScene])

  const interactStart = useCallback(() => {
    draggingRef.current += 1
  }, [])

  const interactEnd = useCallback(() => {
    draggingRef.current = Math.max(0, draggingRef.current - 1)
  }, [])

  const getMeter = useCallback(
    (stem: Stem | 'master') => {
      const audio = audioRef.current
      if (!audio || !started) return 0
      return audio.getMeter(stem)
    },
    [started],
  )

  return {
    sync,
    hydrated,
    started,
    ducking,
    setDucking,
    syncInfo,
    engine,
    session,
    joinError,
    deviceId,
    source,
    setMusicSource,
    spotify,
    startFreshCode,
    joinRoom,
    leaveSession,
    wake,
    setScene,
    cycleScene,
    setLevel,
    setMaster,
    setLamps,
    cycleLamps,
    togglePlay,
    toggleMute,
    resetMix,
    interactStart,
    interactEnd,
    getMeter,
  }
}

export type DeckController = ReturnType<typeof useDeck>
