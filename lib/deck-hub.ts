import { DEFAULT_SYNC_STATE, type SyncState } from '@/lib/deck-state'
import {
  ROOM_ALPHABET,
  ROOM_CODE_LENGTH,
  sanitizeDeviceName,
  type DeckDevice,
  type DeckRole,
} from '@/lib/deck-room'

export type DeckSubscriber = {
  id: string
  device: string
  name: string
  role: DeckRole
  lastSeen: number
  send: (event: string, data: unknown) => void
}

export type DeckRoom = {
  code: string
  state: SyncState
  version: number
  updatedAt: number
  subscribers: Map<string, DeckSubscriber>
}

type DeckHub = {
  rooms: Map<string, DeckRoom>
}

declare global {
  // eslint-disable-next-line no-var
  var __cueDeckHub: DeckHub | undefined
}

const STALE_AFTER_MS = 45_000
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000

function pruneSubscribers(room: DeckRoom) {
  const cutoff = Date.now() - STALE_AFTER_MS
  for (const [id, subscriber] of room.subscribers) {
    if (subscriber.lastSeen < cutoff) room.subscribers.delete(id)
  }
}

function pruneRooms(hub: DeckHub) {
  const cutoff = Date.now() - ROOM_IDLE_TTL_MS
  for (const [code, room] of hub.rooms) {
    pruneSubscribers(room)
    if (room.subscribers.size === 0 && room.updatedAt < cutoff) hub.rooms.delete(code)
  }
}

function allocateCode(hub: DeckHub) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const bytes = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH))
    let code = ''
    for (const byte of bytes) code += ROOM_ALPHABET[byte % ROOM_ALPHABET.length]
    if (!hub.rooms.has(code)) return code
  }
  throw new Error('Unable to allocate a deck room code.')
}

// One in-memory hub per server process. Each pairing session is a room: the
// main device hosts it and remotes join with its code, so unrelated screens
// never share a mix.
export function getDeckHub(): DeckHub {
  if (!globalThis.__cueDeckHub) globalThis.__cueDeckHub = { rooms: new Map() }
  return globalThis.__cueDeckHub
}

export function createRoom(hub: DeckHub): DeckRoom {
  pruneRooms(hub)
  const room: DeckRoom = {
    code: allocateCode(hub),
    state: DEFAULT_SYNC_STATE,
    version: 0,
    updatedAt: Date.now(),
    subscribers: new Map(),
  }
  hub.rooms.set(room.code, room)
  return room
}

/** Returns the room, restoring it when the main device reconnects after a restart. */
export function ensureRoom(hub: DeckHub, code: string): DeckRoom {
  pruneRooms(hub)
  const existing = hub.rooms.get(code)
  if (existing) {
    existing.updatedAt = Date.now()
    return existing
  }
  const room: DeckRoom = {
    code,
    state: DEFAULT_SYNC_STATE,
    version: 0,
    updatedAt: Date.now(),
    subscribers: new Map(),
  }
  hub.rooms.set(code, room)
  return room
}

export function getRoom(hub: DeckHub, code: string): DeckRoom | undefined {
  pruneRooms(hub)
  return hub.rooms.get(code)
}

export function roomDevices(room: DeckRoom): DeckDevice[] {
  pruneSubscribers(room)
  const devices = new Map<string, DeckDevice>()
  for (const subscriber of room.subscribers.values()) {
    const current = devices.get(subscriber.device)
    if (!current) {
      devices.set(subscriber.device, {
        device: subscriber.device,
        name: sanitizeDeviceName(subscriber.name),
        role: subscriber.role,
      })
    } else if (subscriber.role === 'host' && current.role !== 'host') {
      current.role = 'host'
    }
  }
  return [...devices.values()]
}

export function broadcast(room: DeckRoom, event: string, data: unknown) {
  for (const [id, subscriber] of room.subscribers) {
    try {
      subscriber.send(event, data)
    } catch {
      room.subscribers.delete(id)
    }
  }
}

export function broadcastPresence(room: DeckRoom) {
  broadcast(room, 'presence', { devices: roomDevices(room) })
}

/** Ends a room on purpose (the main device rotated its code) and tells its remotes. */
export function closeRoom(hub: DeckHub, code: string) {
  const room = hub.rooms.get(code)
  if (!room) return
  broadcast(room, 'closed', { reason: 'new_code' })
  hub.rooms.delete(code)
}

export function publishDeckState(room: DeckRoom, device: string, next: SyncState) {
  room.state = next
  room.version += 1
  room.updatedAt = Date.now()
  const devices = roomDevices(room)
  broadcast(room, 'state', {
    state: room.state,
    version: room.version,
    from: device,
    devices,
  })
  return { version: room.version, devices }
}
