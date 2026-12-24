'use client'

import { useEffect, useRef } from 'react'

type LiveMeterProps = {
  getLevel: () => number
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

/** Draws a real-time audio level straight to the DOM on every animation frame. */
export function LiveMeter({ getLevel, orientation = 'horizontal', className }: LiveMeterProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    const loop = () => {
      const el = ref.current
      if (el) {
        const level = Math.min(1, Math.max(0, getLevel()))
        if (orientation === 'vertical') {
          el.style.height = `${(level * 100).toFixed(1)}%`
        } else {
          el.style.width = `${(level * 100).toFixed(1)}%`
        }
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [getLevel, orientation])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={className}
      style={orientation === 'vertical' ? { height: '0%' } : { width: '0%' }}
    />
  )
}
