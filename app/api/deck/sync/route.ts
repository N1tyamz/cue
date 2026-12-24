import type { NextRequest } from 'next/server'
import { sanitizeSyncState } from '@/lib/deck-state'
import {
  broadcastPresence,
  ensureRoom,
  getDeckHub,
  getRoom,
  publishDeckState,
  roomDevices,
} from '@/lib/deck-hub'
import { normalizeRoomCode, sanitizeDeviceName, type DeckRole } from '@/lib/deck-room'

export const dynamic = 'force-dynamic'

const encoder = new TextEncoder()
const noStore = { 'Cache-Control': 'no-store' }

function sse(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

function parseRole(value: unknown): DeckRole {
  return value === 'host' ? 'host' : 'remote'
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const code = normalizeRoomCode(params.get('room'))
  if (!code) return Response.json({ error: 'Invalid room code.' }, { status: 400, headers: noStore })

  const device = (params.get('device') ?? '').trim().slice(0, 64)
  if (!device) return Response.json({ error: 'Missing device id.' }, { status: 400, headers: noStore })

  const name = sanitizeDeviceName(params.get('name'))
  const role = parseRole(params.get('role'))
  const hub = getDeckHub()
  // The main device may restore its own room after a server restart; remotes
  // can only join a room that is already live.
  const room = role === 'host' ? ensureRoom(hub, code) : getRoom(hub, code)
  if (!room) return Response.json({ error: 'room_not_found' }, { status: 404, headers: noStore })

  const id = crypto.randomUUID()

  let closed = false
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let cleanup = () => {}

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const subscriber = {
        id,
        device,
        name,
        role,
        lastSeen: Date.now(),
        send: (event: string, data: unknown) => {
          if (closed) return
          controller.enqueue(sse(event, data))
          subscriber.lastSeen = Date.now()
        },
      }
      room.subscribers.set(id, subscriber)
      room.updatedAt = Date.now()

      try {
        controller.enqueue(
          sse('state', {
            state: room.state,
            version: room.version,
            from: null,
            devices: roomDevices(room),
          }),
        )
      } catch {
        room.subscribers.delete(id)
        return
      }
      broadcastPresence(room)

      cleanup = () => {
        if (closed) return
        closed = true
        if (heartbeat) clearInterval(heartbeat)
        if (room.subscribers.delete(id)) {
          room.updatedAt = Date.now()
          broadcastPresence(room)
        }
        try {
          controller.close()
        } catch {
          // Already closed by the runtime.
        }
      }

      heartbeat = setInterval(() => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(': ping\n\n'))
        } catch {
          cleanup()
          return
        }
        subscriber.lastSeen = Date.now()
        room.updatedAt = Date.now()
        broadcastPresence(room)
      }, 15000)

      request.signal.addEventListener('abort', cleanup)
    },
    cancel() {
      cleanup()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Expected a JSON body.' }, { status: 400, headers: noStore })
  }

  const {
    room: rawRoom,
    device: rawDevice,
    role: rawRole,
    state,
  } = (body ?? {}) as {
    room?: unknown
    device?: unknown
    role?: unknown
    state?: unknown
  }

  const code = normalizeRoomCode(rawRoom)
  if (!code) return Response.json({ error: 'Invalid room code.' }, { status: 400, headers: noStore })
  if (typeof rawDevice !== 'string' || rawDevice.length === 0 || rawDevice.length > 64) {
    return Response.json({ error: 'Missing device id.' }, { status: 400, headers: noStore })
  }

  const hub = getDeckHub()
  const role = parseRole(rawRole)
  const room = role === 'host' ? ensureRoom(hub, code) : getRoom(hub, code)
  if (!room) return Response.json({ error: 'room_not_found' }, { status: 404, headers: noStore })

  const result = publishDeckState(room, rawDevice, sanitizeSyncState(state, room.state))
  return Response.json(result, { headers: noStore })
}
