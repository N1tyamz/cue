export const ROOM_CODE_LENGTH = 6

// No 0/O or 1/I/L: codes get read off one screen and typed into another.
export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export type DeckRole = 'host' | 'remote'

export type DeckDevice = {
  device: string
  name: string
  role: DeckRole
}

export function normalizeRoomCode(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const code = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length !== ROOM_CODE_LENGTH) return null
  for (const char of code) {
    if (!ROOM_ALPHABET.includes(char)) return null
  }
  return code
}

export function formatRoomCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`
}

/** Reads a room code from a bare code or a pasted/scanned Cue join URL. */
export function extractRoomCode(input: string): string | null {
  const direct = normalizeRoomCode(input)
  if (direct) return direct
  try {
    return normalizeRoomCode(new URL(input.trim()).searchParams.get('room'))
  } catch {
    return null
  }
}

export function roomJoinPath(code: string): string {
  return `/deck?room=${code}`
}

export function sanitizeDeviceName(input: unknown, fallback = 'Device'): string {
  if (typeof input !== 'string') return fallback
  const cleaned = input
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
  return cleaned || fallback
}

export function describeDevice(userAgent: string, maxTouchPoints = 0): string {
  const iPadOs = /Macintosh/.test(userAgent) && maxTouchPoints > 1
  let device = 'Browser'
  if (/iPhone/.test(userAgent)) device = 'iPhone'
  else if (/iPad/.test(userAgent) || iPadOs) device = 'iPad'
  else if (/Android/.test(userAgent)) device = /Mobile/.test(userAgent) ? 'Android phone' : 'Android tablet'
  else if (/Macintosh/.test(userAgent)) device = 'Mac'
  else if (/Windows/.test(userAgent)) device = 'Windows PC'
  else if (/CrOS/.test(userAgent)) device = 'Chromebook'
  else if (/Linux/.test(userAgent)) device = 'Linux PC'

  let browser = ''
  if (/Edg\//.test(userAgent)) browser = 'Edge'
  else if (/OPR\//.test(userAgent)) browser = 'Opera'
  else if (/SamsungBrowser\//.test(userAgent)) browser = 'Samsung Internet'
  else if (/Chrome\//.test(userAgent)) browser = 'Chrome'
  else if (/Firefox\//.test(userAgent)) browser = 'Firefox'
  else if (/Safari\//.test(userAgent)) browser = 'Safari'

  return browser ? `${device} · ${browser}` : device
}
