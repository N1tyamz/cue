// Browser-side Spotify helpers: PKCE sign-in, token storage and Web API calls.
// The Client ID is public (PKCE has no secret), so it is read at runtime from
// /api/spotify/config rather than inlined at build time.

export const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-read-recently-played',
] as const

export const SPOTIFY_CALLBACK_PATH = '/deck/spotify/callback'

const API_BASE = 'https://api.spotify.com/v1'
const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const TOKENS_KEY = 'cue.spotify.tokens.v1'
const PENDING_KEY = 'cue.spotify.pending.v1'
const CLIENT_ID_KEY = 'cue.spotify.clientid.v1'
const CLIENT_ID_PATTERN = /^[0-9a-f]{32}$/i
const CHANNEL_NAME = 'cue-spotify'
const REFRESH_WINDOW_MS = 60_000

export type SpotifyTokens = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  scope: string
}

export type SpotifyTrack = {
  uri: string
  name: string
  artists: string
  album: string
  image: string | null
  durationMs: number
}

export type SpotifyPlaylist = {
  uri: string
  name: string
  owner: string
  image: string | null
  description: string
}

export type SpotifyRawTrack = {
  uri?: string
  name?: string
  duration_ms?: number
  artists?: Array<{ name?: string }>
  album?: { name?: string; images?: Array<{ url?: string }> }
}

export type SpotifyRawPlaylist = {
  uri?: string
  name?: string
  description?: string
  owner?: { display_name?: string }
  images?: Array<{ url?: string }>
}

export type SpotifyPlaybackSnapshot = {
  isPlaying: boolean
  track: SpotifyTrack | null
  positionMs: number
  durationMs: number
  updatedAt: number
  deviceId: string | null
  deviceName: string | null
}

type TokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  scope?: string
}

type PendingAuth = {
  verifier: string
  state: string
  redirectUri: string
  returnTo: string
}

let clientId = ''
let refreshPromise: Promise<SpotifyTokens | null> | null = null

export function configureSpotify(id: string) {
  clientId = id.trim()
}

/** Spotify Client IDs are public 32-character hex strings; PKCE needs no secret. */
export function normalizeSpotifyClientId(raw: string): string | null {
  const value = raw.trim()
  return CLIENT_ID_PATTERN.test(value) ? value : null
}

/** A Client ID pasted into the deck on this browser, used when the deployment has none. */
export function loadSpotifyClientId(): string {
  try {
    const raw = window.localStorage.getItem(CLIENT_ID_KEY)
    return raw ? normalizeSpotifyClientId(raw) ?? '' : ''
  } catch {
    return ''
  }
}

export function saveSpotifyClientId(id: string) {
  try {
    window.localStorage.setItem(CLIENT_ID_KEY, id)
  } catch {
    // Storage can be unavailable in private windows; the ID still works for this session.
  }
}

export function spotifyRedirectUri() {
  return `${window.location.origin}${SPOTIFY_CALLBACK_PATH}`
}

function parseTokens(raw: unknown): SpotifyTokens | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  if (
    typeof value.accessToken !== 'string' ||
    typeof value.refreshToken !== 'string' ||
    typeof value.expiresAt !== 'number' ||
    !Number.isFinite(value.expiresAt)
  ) {
    return null
  }
  return {
    accessToken: value.accessToken,
    refreshToken: value.refreshToken,
    expiresAt: value.expiresAt,
    scope: typeof value.scope === 'string' ? value.scope : '',
  }
}

export function loadSpotifyTokens(): SpotifyTokens | null {
  try {
    const raw = window.localStorage.getItem(TOKENS_KEY)
    return raw ? parseTokens(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveSpotifyTokens(tokens: SpotifyTokens) {
  try {
    window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  } catch {
    // Storage can be unavailable in private windows; sign-in still works for this session.
  }
}

export function clearSpotifyTokens() {
  try {
    window.localStorage.removeItem(TOKENS_KEY)
  } catch {
    // Ignore storage failures.
  }
}

async function requestToken(body: URLSearchParams): Promise<TokenResponse | null> {
  try {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!res.ok) return null
    return (await res.json()) as TokenResponse
  } catch {
    return null
  }
}

export function refreshSpotifyTokens(): Promise<SpotifyTokens | null> {
  if (!clientId) return Promise.resolve(null)
  const current = loadSpotifyTokens()
  if (!current) return Promise.resolve(null)
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const data = await requestToken(
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: current.refreshToken,
        client_id: clientId,
      }),
    )
    if (!data?.access_token || typeof data.expires_in !== 'number') {
      // An invalid refresh token cannot be recovered without a new sign-in.
      clearSpotifyTokens()
      return null
    }
    const next: SpotifyTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? current.refreshToken,
      expiresAt: Date.now() + data.expires_in * 1000,
      scope: data.scope ?? current.scope,
    }
    saveSpotifyTokens(next)
    return next
  })().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

export async function getSpotifyAccessToken(forceRefresh = false): Promise<string | null> {
  const tokens = loadSpotifyTokens()
  if (!tokens) return null
  if (!forceRefresh && tokens.expiresAt - Date.now() > REFRESH_WINDOW_MS) {
    return tokens.accessToken
  }
  const refreshed = await refreshSpotifyTokens()
  return refreshed?.accessToken ?? null
}

/** Calls the Spotify Web API with the current token, refreshing once on a 401. */
export async function spotifyApi(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Response> {
  const send = (token: string) => {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
    let body: string | undefined
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(init.body)
    }
    const url = path.startsWith('http') ? path : `${API_BASE}${path}`
    return fetch(url, { method: init.method ?? 'GET', headers, body, cache: 'no-store' })
  }

  const token = await getSpotifyAccessToken()
  if (!token) return new Response(null, { status: 401 })

  const first = await send(token)
  if (first.status !== 401) return first

  const refreshed = await getSpotifyAccessToken(true)
  if (!refreshed) return first
  return send(refreshed)
}

function base64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function createPkcePair() {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('insecure-context')
  }
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(64)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return {
    verifier,
    challenge: base64Url(new Uint8Array(digest)),
    state: base64Url(crypto.getRandomValues(new Uint8Array(16))),
  }
}

function savePending(pending: PendingAuth) {
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    // Ignore storage failures; the callback will report an expired link.
  }
}

function takePending(): PendingAuth | null {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY)
    window.localStorage.removeItem(PENDING_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<PendingAuth>
    if (
      typeof value.verifier !== 'string' ||
      typeof value.state !== 'string' ||
      typeof value.redirectUri !== 'string'
    ) {
      return null
    }
    return {
      verifier: value.verifier,
      state: value.state,
      redirectUri: value.redirectUri,
      returnTo: typeof value.returnTo === 'string' ? value.returnTo : '/deck',
    }
  } catch {
    return null
  }
}

/**
 * Starts the Authorization Code + PKCE flow. Inside an embed (like the v0 preview
 * frame) Spotify's sign-in page cannot render, so it opens in a popup; otherwise
 * the current tab navigates to Spotify and comes back through the callback page.
 */
export async function startSpotifyAuth(): Promise<{ mode: 'popup' | 'redirect'; popup: Window | null }> {
  if (!clientId) throw new Error('not-configured')
  let pair: Awaited<ReturnType<typeof createPkcePair>>
  try {
    pair = await createPkcePair()
  } catch {
    throw new Error('insecure-context')
  }

  const redirectUri = spotifyRedirectUri()
  savePending({
    verifier: pair.verifier,
    state: pair.state,
    redirectUri,
    returnTo: `${window.location.pathname}${window.location.search}`,
  })

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    state: pair.state,
    scope: SPOTIFY_SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: pair.challenge,
  })
  const url = `${AUTHORIZE_URL}?${params.toString()}`

  if (window.self !== window.top) {
    const popup = window.open(url, 'cue-spotify-auth', 'popup=yes,width=520,height=760,left=120,top=80')
    if (!popup) throw new Error('popup-blocked')
    return { mode: 'popup', popup }
  }

  window.location.assign(url)
  return { mode: 'redirect', popup: null }
}

export type SpotifyAuthResult = { ok: true; returnTo: string } | { ok: false; message: string }

export async function completeSpotifyAuth(params: {
  code?: string
  state?: string
  error?: string
}): Promise<SpotifyAuthResult> {
  const pending = takePending()

  if (params.error) {
    return {
      ok: false,
      message:
        params.error === 'access_denied'
          ? 'Spotify access was declined.'
          : 'Spotify sign-in did not complete. Go back to the deck and try again.',
    }
  }
  if (!params.code || !params.state || !pending || pending.state !== params.state) {
    return { ok: false, message: 'This sign-in link expired. Go back to the deck and connect again.' }
  }
  if (!clientId) {
    return { ok: false, message: 'Spotify is not configured for this deployment.' }
  }

  const data = await requestToken(
    new URLSearchParams({
      grant_type: 'authorization_code',
      code: params.code,
      redirect_uri: pending.redirectUri,
      client_id: clientId,
      code_verifier: pending.verifier,
    }),
  )
  if (!data?.access_token || !data.refresh_token || typeof data.expires_in !== 'number') {
    return { ok: false, message: 'Spotify rejected the sign-in. Go back to the deck and try again.' }
  }

  saveSpotifyTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
    scope: data.scope ?? '',
  })
  return { ok: true, returnTo: pending.returnTo || '/deck' }
}

export function announceSpotifyAuth() {
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channel.postMessage({ type: 'auth' })
    channel.close()
  } catch {
    // BroadcastChannel is optional; the storage event covers same-origin tabs.
  }
}

/** Fires when sign-in completes (or is cleared) in another tab, popup or window. */
export function subscribeSpotifyAuth(onChange: () => void): () => void {
  let channel: BroadcastChannel | null = null
  try {
    channel = new BroadcastChannel(CHANNEL_NAME)
    channel.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as { type?: string } | null
      if (data?.type === 'auth') onChange()
    })
  } catch {
    channel = null
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === TOKENS_KEY || event.key === null) onChange()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('storage', onStorage)
    channel?.close()
  }
}

export function mapSpotifyTrack(raw: SpotifyRawTrack | null | undefined): SpotifyTrack | null {
  if (!raw || typeof raw.uri !== 'string' || typeof raw.name !== 'string') return null
  const images = raw.album?.images ?? []
  const artists = (raw.artists ?? [])
    .map((artist) => artist.name)
    .filter((name): name is string => typeof name === 'string' && name.length > 0)
  return {
    uri: raw.uri,
    name: raw.name,
    artists: artists.join(', ') || 'Unknown artist',
    album: raw.album?.name ?? '',
    image: images[0]?.url ?? images[1]?.url ?? null,
    durationMs: typeof raw.duration_ms === 'number' ? raw.duration_ms : 0,
  }
}

export function formatSpotifyTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function mapSpotifyPlayback(json: unknown): SpotifyPlaybackSnapshot {
  const value = (json && typeof json === 'object' ? json : {}) as {
    is_playing?: boolean
    progress_ms?: number | null
    device?: { id?: string | null; name?: string | null } | null
    item?: SpotifyRawTrack | null
  }
  const track = mapSpotifyTrack(value.item)
  return {
    isPlaying: Boolean(value.is_playing),
    track,
    positionMs: typeof value.progress_ms === 'number' ? value.progress_ms : 0,
    durationMs: track?.durationMs ?? 0,
    updatedAt: Date.now(),
    deviceId: value.device?.id ?? null,
    deviceName: value.device?.name ?? null,
  }
}
