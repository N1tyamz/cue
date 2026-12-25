// Loads Spotify's Web Playback SDK once and exposes minimal typings for it.
// The SDK turns this browser tab into a Spotify Connect device (Premium only).

export type SpotifySdkTrack = {
  uri?: string
  name?: string
  duration_ms?: number
  artists?: Array<{ name?: string }>
  album?: { name?: string; images?: Array<{ url?: string }> }
}

export type SpotifySdkState = {
  paused: boolean
  position: number
  duration: number
  track_window?: { current_track?: SpotifySdkTrack }
}

export type SpotifySdkEvents = {
  ready: { device_id: string }
  not_ready: { device_id: string }
  player_state_changed: SpotifySdkState | null
  initialization_error: { message: string }
  authentication_error: { message: string }
  account_error: { message: string }
  playback_error: { message: string }
}

export type SpotifySdkPlayer = {
  connect(): Promise<boolean>
  disconnect(): void
  activateElement(): Promise<void>
  setVolume(volume: number): Promise<void>
  getCurrentState(): Promise<SpotifySdkState | null>
  addListener<K extends keyof SpotifySdkEvents>(
    event: K,
    listener: (payload: SpotifySdkEvents[K]) => void,
  ): boolean
}

export type SpotifySdkPlayerOptions = {
  name: string
  getOAuthToken: (callback: (token: string) => void) => void
  volume?: number
}

export type SpotifySdkPlayerCtor = new (options: SpotifySdkPlayerOptions) => SpotifySdkPlayer

const SDK_SRC = 'https://sdk.scdn.co/spotify-player.js'

let playerCtorPromise: Promise<SpotifySdkPlayerCtor> | null = null

export function loadSpotifySdk(): Promise<SpotifySdkPlayerCtor> {
  if (playerCtorPromise) return playerCtorPromise

  playerCtorPromise = new Promise<SpotifySdkPlayerCtor>((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('no-window'))
      return
    }
    const scope = window as Window & {
      Spotify?: { Player?: SpotifySdkPlayerCtor }
      onSpotifyWebPlaybackSDKReady?: () => void
    }

    const settle = () => {
      const ctor = scope.Spotify?.Player
      if (ctor) {
        resolve(ctor)
      } else {
        playerCtorPromise = null
        reject(new Error('sdk-unavailable'))
      }
    }

    if (scope.Spotify?.Player) {
      settle()
      return
    }

    const previous = scope.onSpotifyWebPlaybackSDKReady
    scope.onSpotifyWebPlaybackSDKReady = () => {
      previous?.()
      settle()
    }

    if (document.querySelector('script[data-cue-spotify-sdk]')) return

    const script = document.createElement('script')
    script.src = SDK_SRC
    script.async = true
    script.dataset.cueSpotifySdk = 'true'
    script.onerror = () => {
      playerCtorPromise = null
      reject(new Error('sdk-load-failed'))
    }
    document.head.appendChild(script)
  })

  return playerCtorPromise
}
