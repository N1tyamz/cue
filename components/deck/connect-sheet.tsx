'use client'

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  Camera,
  Check,
  Link2,
  Monitor,
  QrCode,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { DeckController } from '@/components/deck/use-deck'
import { extractRoomCode, formatRoomCode, normalizeRoomCode, roomJoinPath } from '@/lib/deck-room'
import { cn } from '@/lib/utils'

type ConnectSheetProps = {
  open: boolean
  onClose: () => void
  deck: DeckController
}

type QrDetector = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>
}
type QrDetectorCtor = new (options: { formats: string[] }) => QrDetector

function getBarcodeDetector(): QrDetectorCtor | null {
  if (typeof window === 'undefined') return null
  const ctor = (window as unknown as { BarcodeDetector?: QrDetectorCtor }).BarcodeDetector
  return typeof ctor === 'function' ? ctor : null
}

export function ConnectSheet({ open, onClose, deck }: ConnectSheetProps) {
  const { session } = deck
  const isRemote = session?.role === 'remote'

  const [origin, setOrigin] = useState('')
  const [copied, setCopied] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [rotateFailed, setRotateFailed] = useState(false)
  const [code, setCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  const [scanning, setScanning] = useState(false)
  const [canScan, setCanScan] = useState(false)

  const panelRef = useRef<HTMLDivElement>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (!open) return
    setOrigin(window.location.origin)
    setCopied(false)
    setRotating(false)
    setRotateFailed(false)
    setCode('')
    setMessage(null)
    setScanning(false)
    setCanScan(
      getBarcodeDetector() !== null && Boolean(navigator.mediaDevices?.getUserMedia),
    )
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

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
      if (messageTimer.current) clearTimeout(messageTimer.current)
    },
    [],
  )

  const showMessage = useCallback((tone: 'error' | 'info', text: string) => {
    setMessage({ tone, text })
    if (messageTimer.current) clearTimeout(messageTimer.current)
    messageTimer.current = setTimeout(() => setMessage(null), 4500)
  }, [])

  if (!open) return null

  const devices = deck.syncInfo.devices
  const host = devices.find((entry) => entry.role === 'host')
  const online = deck.syncInfo.online
  const roomUrl = session && origin ? `${origin}${roomJoinPath(session.room)}` : ''

  const copyLink = async () => {
    if (!roomUrl) return
    try {
      await navigator.clipboard.writeText(roomUrl)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      showMessage('error', 'Clipboard is blocked here — share the code instead.')
    }
  }

  const rotateCode = async () => {
    setRotating(true)
    setRotateFailed(false)
    const ok = await deck.startFreshCode()
    setRotating(false)
    if (!ok) {
      setRotateFailed(true)
      return
    }
    setCopied(false)
  }

  const submitJoin = async (raw: string) => {
    const normalized = normalizeRoomCode(raw)
    if (!normalized) {
      showMessage('error', 'Codes are 6 letters and numbers, like 7KQ2MF.')
      return
    }
    if (normalized === deck.session?.room) {
      showMessage('info', 'This device is already on that session.')
      return
    }
    setJoining(true)
    try {
      const res = await fetch(`/api/deck/rooms?code=${encodeURIComponent(normalized)}`, {
        cache: 'no-store',
      })
      if (res.status === 404) {
        showMessage('error', 'That code is not live. Check the main screen and try again.')
        return
      }
      if (!res.ok) {
        showMessage('error', 'Could not reach the sync service. Try again.')
        return
      }
      deck.joinRoom(normalized)
    } catch {
      showMessage('error', 'Could not reach the sync service. Try again.')
    } finally {
      setJoining(false)
    }
  }

  const handleScanResult = (value: string) => {
    const found = extractRoomCode(value)
    if (!found) {
      showMessage('error', 'That QR code is not a Cue deck code.')
      return
    }
    setScanning(false)
    setCode(found)
    void submitJoin(found)
  }

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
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

  const statusDot = isRemote
    ? online && host
      ? 'bg-mint'
      : 'bg-lamp'
    : online
      ? 'bg-mint'
      : 'bg-cream/30'

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cue-connect-title"
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-md animate-rise flex-col overflow-y-auto rounded-t-[28px] border border-line bg-surface p-5 shadow-[0_-24px_80px_-24px_rgba(0,0,0,0.9)] outline-none sm:rounded-[28px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cream/50">
              <span aria-hidden="true" className={cn('size-1.5 rounded-full', statusDot)} />
              {isRemote ? 'Remote link' : 'Main deck'}
            </p>
            <h2
              id="cue-connect-title"
              className="mt-2 text-balance text-2xl font-semibold tracking-[-0.02em]"
            >
              {isRemote
                ? host
                  ? `Connected to ${host.name}`
                  : 'Waiting for the main screen'
                : 'Pair a phone or tablet'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close connect panel"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-cream/60 transition hover:border-cream/25 hover:text-cream"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {isRemote && session ? (
          <div className="mt-5 rounded-[24px] border border-line bg-cream/[0.03] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[15px] font-medium tracking-[0.24em] text-cream">
                {formatRoomCode(session.room)}
              </span>
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-[0.14em] text-cream/55">
                Remote
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-cream/65">
              {online && host
                ? 'Sound plays on the main device. Faders, pads, scenes and lamps you touch here update it instantly.'
                : 'Keep this screen open — it reconnects as soon as the main device is back.'}
            </p>
            {online && !host && (
              <p
                role="status"
                className="mt-3 rounded-2xl border border-lamp/30 bg-lamp/10 px-3.5 py-2.5 text-[13px] leading-snug text-lamp"
              >
                The main screen is not on this session right now.
              </p>
            )}
            <button
              type="button"
              onClick={deck.leaveSession}
              className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-semibold text-cream/80 transition hover:border-cream/25 hover:text-cream"
            >
              Disconnect · use this device as main
            </button>
          </div>
        ) : session ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-cream/65">
              This screen plays the sound. Scan the code with a phone or tablet to turn it into a
              remote — every change syncs both ways.
            </p>

            <div className="mt-5 flex flex-col items-center rounded-[24px] border border-line bg-cream/[0.03] p-4 sm:p-5">
              <div className="rounded-[20px] bg-cream p-2.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]">
                {roomUrl ? (
                  <QRCodeSVG
                    value={roomUrl}
                    size={184}
                    marginSize={2}
                    level="M"
                    bgColor="#f7f2e8"
                    fgColor="#160b09"
                    title="Join this Cue deck session"
                  />
                ) : (
                  <div className="size-[184px] animate-pulse rounded-[14px] bg-ink/10" />
                )}
              </div>
              <p className="mt-4 font-mono text-xl font-medium tracking-[0.3em] text-cream">
                {formatRoomCode(session.room)}
              </p>
              <p className="mt-1.5 max-w-xs text-center text-xs leading-relaxed text-cream/45">
                Scan with the camera app. No camera? Open Cue on the other device and enter this
                code.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:brightness-95"
                >
                  {copied ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Link2 className="size-4" aria-hidden="true" />
                  )}
                  {copied ? 'Link copied' : 'Copy link'}
                </button>
                <button
                  type="button"
                  onClick={() => void rotateCode()}
                  disabled={rotating}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-medium text-cream/80 transition hover:border-cream/25 hover:text-cream disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw
                    className={cn('size-3.5', rotating && 'animate-spin')}
                    aria-hidden="true"
                  />
                  New code
                </button>
              </div>
              {rotateFailed && (
                <p role="status" className="mt-2 text-xs leading-relaxed text-lamp">
                  Could not create a new code. Check the connection and try again.
                </p>
              )}
            </div>
            <p className="mt-2 px-1 text-[11px] leading-relaxed text-cream/40">
              Anyone with this code can control this deck. A new code disconnects every remote.
            </p>
          </>
        ) : (
          <div className="mt-5 rounded-[24px] border border-line bg-cream/[0.03] p-4 text-sm leading-relaxed text-cream/65">
            Sync is not reachable from this screen right now, so the deck is running on its own.
            Check the connection and reload to pair devices.
          </div>
        )}

        {session && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/50">
                On this session
              </h3>
              <span className="text-[11px] font-medium text-cream/40">
                {devices.length} {devices.length === 1 ? 'device' : 'devices'}
              </span>
            </div>
            {devices.length > 0 ? (
              <ul className="mt-2.5 flex flex-col gap-1.5">
                {devices.map((entry) => (
                  <li
                    key={entry.device}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-2.5"
                  >
                    {entry.role === 'host' ? (
                      <Monitor className="size-4 shrink-0 text-cream/55" aria-hidden="true" />
                    ) : (
                      <Smartphone className="size-4 shrink-0 text-cream/55" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-cream/90">
                      {entry.name}
                      {entry.device === deck.deviceId && (
                        <span className="text-cream/40"> · this device</span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-[0.12em]',
                        entry.role === 'host'
                          ? 'bg-cream text-ink'
                          : 'border border-line text-cream/55',
                      )}
                    >
                      {entry.role === 'host' ? 'Main' : 'Remote'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2.5 rounded-2xl border border-dashed border-line px-3.5 py-3 text-[13px] text-cream/45">
                Looking for this session…
              </p>
            )}
          </div>
        )}

        <form
          className="mt-5 border-t border-line pt-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submitJoin(code)
          }}
        >
          <label
            htmlFor="cue-join-code"
            className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/50"
          >
            <QrCode className="size-3.5" aria-hidden="true" />
            Join another screen
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="cue-join-code"
              value={code}
              onChange={(event) =>
                setCode(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 6),
                )
              }
              placeholder="7KQ2MF"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby="cue-join-hint"
              className="min-w-0 flex-1 rounded-full border border-line bg-card px-4 py-2.5 font-mono text-sm uppercase tracking-[0.22em] text-cream outline-none placeholder:text-cream/25 focus-visible:border-cream/40"
            />
            <button
              type="submit"
              disabled={joining || code.length < 6}
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-cream px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {joining ? 'Joining…' : 'Join'}
            </button>
          </div>
          <p id="cue-join-hint" className="mt-2 text-xs leading-relaxed text-cream/45">
            Enter the 6-character code from the main screen to control it from this device.
          </p>

          {message && (
            <p
              role="status"
              className={cn(
                'mt-2 text-xs leading-relaxed',
                message.tone === 'error' ? 'text-lamp' : 'text-cream/65',
              )}
            >
              {message.text}
            </p>
          )}

          {canScan && (
            <div className="mt-4">
              {scanning ? (
                <QrScanner
                  onResult={handleScanResult}
                  onCancel={() => setScanning(false)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setScanning(true)
                    setMessage(null)
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-[13px] font-medium text-cream/80 transition hover:border-cream/25 hover:text-cream"
                >
                  <Camera className="size-4" aria-hidden="true" />
                  Scan the QR instead
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

function QrScanner({
  onResult,
  onCancel,
}: {
  onResult: (value: string) => void
  onCancel: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const resultRef = useRef(onResult)
  resultRef.current = onResult
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const Detector = getBarcodeDetector()

    const start = async () => {
      if (!Detector) {
        setError('Camera scanning is not supported in this browser. Use your camera app or type the code.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        const detector = new Detector({ formats: ['qr_code'] })

        const scan = async () => {
          if (cancelled) return
          const current = videoRef.current
          if (!current || current.readyState < 2) {
            timer = setTimeout(scan, 200)
            return
          }
          try {
            const hits = await detector.detect(current)
            const value = hits[0]?.rawValue
            if (value) {
              resultRef.current(value)
              // Keep scanning briefly: if the sheet rejects the code it can try again.
              timer = setTimeout(scan, 600)
              return
            }
          } catch {
            // Individual frames can fail to decode; keep scanning.
          }
          timer = setTimeout(scan, 220)
        }
        void scan()
      } catch {
        if (!cancelled) {
          setError('Camera access was blocked. Allow the camera or type the code instead.')
        }
      }
    }

    void start()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return (
    <div className="mt-1">
      <div className="relative overflow-hidden rounded-[20px] border border-line bg-ink">
        <video ref={videoRef} muted playsInline className="aspect-[4/3] w-full object-cover" />
        {!error && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="size-36 rounded-[18px] border-2 border-cream/80 shadow-[0_0_0_9999px_rgba(22,11,9,0.45)]" />
          </div>
        )}
        {error && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center bg-ink/90 p-5 text-center text-[13px] leading-relaxed text-cream/75"
          >
            {error}
          </p>
        )}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-cream/45">
          {error ? 'Enter the code above instead.' : 'Point the camera at the QR on the main screen.'}
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="shrink-0 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-cream/70 transition hover:border-cream/25 hover:text-cream"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
