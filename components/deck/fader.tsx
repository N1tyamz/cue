'use client'

import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { LiveMeter } from '@/components/deck/live-meter'
import { cn } from '@/lib/utils'

type FaderProps = {
  label: string
  value: number
  onChange: (value: number) => void
  getLevel?: () => number
  accent?: boolean
  onInteractStart?: () => void
  onInteractEnd?: () => void
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function Fader({
  label,
  value,
  onChange,
  getLevel,
  accent = false,
  onInteractStart,
  onInteractEnd,
}: FaderProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const activePointer = useRef<number | null>(null)
  const lastDetent = useRef(Math.round(value * 10))
  const percent = Math.round(value * 100)

  const valueFromPointer = (clientY: number) => {
    const rect = railRef.current?.getBoundingClientRect()
    if (!rect || rect.height === 0) return value
    return clamp(1 - (clientY - rect.top) / rect.height)
  }

  const emit = (next: number, tactile: boolean) => {
    const detent = Math.round(next * 10)
    if (tactile && detent !== lastDetent.current) {
      lastDetent.current = detent
      if ('vibrate' in navigator) navigator.vibrate(8)
    } else if (!tactile) {
      lastDetent.current = detent
    }
    onChange(next)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    event.preventDefault()
    activePointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus({ preventScroll: true })
    onInteractStart?.()
    emit(valueFromPointer(event.clientY), true)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== event.pointerId) return
    emit(valueFromPointer(event.clientY), true)
  }

  const endInteraction = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== event.pointerId) return
    activePointer.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    onInteractEnd?.()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nudge = (delta: number) => {
      event.preventDefault()
      emit(clamp(Math.round((value + delta) * 100) / 100), false)
    }
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        nudge(0.05)
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        nudge(-0.05)
        break
      case 'PageUp':
        nudge(0.1)
        break
      case 'PageDown':
        nudge(-0.1)
        break
      case 'Home':
        event.preventDefault()
        emit(0, false)
        break
      case 'End':
        event.preventDefault()
        emit(1, false)
        break
      default:
        break
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2.5">
      <span
        aria-hidden="true"
        className="max-w-full truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/50"
      >
        {label}
      </span>

      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} level`}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent} percent`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endInteraction}
        onPointerCancel={endInteraction}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative min-h-[200px] w-full max-w-[84px] flex-1 cursor-ns-resize touch-none select-none rounded-[22px] border border-line bg-card outline-none transition-colors focus-visible:border-cream/60 focus-visible:ring-2 focus-visible:ring-cream/25',
          accent && 'border-brand/40 bg-[#1a1210]',
        )}
      >
        <div ref={railRef} className="absolute inset-x-0 bottom-6 top-6">
          <div
            className={cn(
              'absolute inset-x-0 bottom-0 top-0 mx-auto w-2.5 overflow-hidden rounded-full bg-cream/10',
              accent && 'w-3',
            )}
          >
            <span
              className={cn(
                'absolute inset-x-0 bottom-0 rounded-full bg-brand',
                accent && 'bg-cream',
              )}
              style={{ height: `${value * 100}%` }}
            />
            {getLevel && (
              <LiveMeter
                getLevel={getLevel}
                orientation="vertical"
                className="pointer-events-none absolute inset-x-0 bottom-0 rounded-full bg-cream/70"
              />
            )}
          </div>

          <span
            style={{ bottom: `${value * 100}%` }}
            className={cn(
              'pointer-events-none absolute left-1/2 flex size-10 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-[14px] bg-cream text-ink shadow-[0_10px_22px_rgba(0,0,0,0.6)] sm:size-11',
              accent && 'bg-brand text-cream',
            )}
          >
            <span className="h-[2px] w-4 rounded-full bg-current opacity-40" />
          </span>
        </div>
      </div>

      <span className="text-sm font-semibold leading-none tabular-nums text-cream/80">
        {percent}
      </span>
    </div>
  )
}
