import type { NextRequest } from 'next/server'
import { closeRoom, createRoom, ensureRoom, getDeckHub, getRoom, roomDevices } from '@/lib/deck-hub'
import { normalizeRoomCode } from '@/lib/deck-room'

export const dynamic = 'force-dynamic'

const noStore = { 'Cache-Control': 'no-store' }

export async function GET(request: NextRequest) {
  const code = normalizeRoomCode(request.nextUrl.searchParams.get('code'))
  if (!code) return Response.json({ exists: false }, { status: 400, headers: noStore })

  const room = getRoom(getDeckHub(), code)
  if (!room) return Response.json({ exists: false }, { status: 404, headers: noStore })

  return Response.json(
    { exists: true, code: room.code, version: room.version, devices: roomDevices(room) },
    { headers: noStore },
  )
}

export async function POST(request: NextRequest) {
  let body: { code?: unknown } = {}
  try {
    body = ((await request.json()) ?? {}) as { code?: unknown }
  } catch {
    // The body is optional; an empty request creates a fresh code.
  }

  const hub = getDeckHub()
  const requested = normalizeRoomCode(body.code)
  const room = requested ? ensureRoom(hub, requested) : createRoom(hub)

  return Response.json(
    { code: room.code, version: room.version, devices: roomDevices(room) },
    { headers: noStore },
  )
}

export async function DELETE(request: NextRequest) {
  const code = normalizeRoomCode(request.nextUrl.searchParams.get('code'))
  if (!code) return Response.json({ error: 'Invalid room code.' }, { status: 400, headers: noStore })

  closeRoom(getDeckHub(), code)
  return Response.json({ closed: true }, { headers: noStore })
}
