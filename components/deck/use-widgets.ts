'use client'

import { useCallback, useEffect, useState } from 'react'
import useSWR from 'swr'
import { TIMER_PRESETS_SECONDS } from '@/lib/deck-state'

export type City = { id: string; name: string; lat: number; lon: number }

export const CITIES: City[] = [
  { id: 'london', name: 'London', lat: 51.5072, lon: -0.1276 },
  { id: 'new-york', name: 'New York', lat: 40.7128, lon: -74.006 },
  { id: 'san-francisco', name: 'San Francisco', lat: 37.7749, lon: -122.4194 },
  { id: 'berlin', name: 'Berlin', lat: 52.52, lon: 13.405 },
  { id: 'karachi', name: 'Karachi', lat: 24.8607, lon: 67.0011 },
  { id: 'mumbai', name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { id: 'singapore', name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { id: 'sydney', name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  { id: 'tokyo', name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
]

const CITY_STORAGE_KEY = 'cue.deck.city'

const WEATHER_LABELS: Array<{ max: number; label: string }> = [
  { max: 0, label: 'Clear' },
  { max: 2, label: 'Partly cloudy' },
  { max: 3, label: 'Overcast' },
  { max: 48, label: 'Fog' },
  { max: 57, label: 'Drizzle' },
  { max: 67, label: 'Rain' },
  { max: 77, label: 'Snow' },
  { max: 82, label: 'Showers' },
  { max: 86, label: 'Snow showers' },
  { max: 99, label: 'Thunderstorm' },
]

export function describeWeather(code: number) {
  return WEATHER_LABELS.find((entry) => code <= entry.max)?.label ?? 'Weather'
}

type Weather = { temp: number; code: number }

async function fetchWeather(url: string): Promise<Weather> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`)
  const json = await response.json()
  return {
    temp: Math.round(json.current.temperature_2m),
    code: Number(json.current.weather_code),
  }
}

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern)
}

export function useDeckWidgets({ embed }: { embed: boolean }) {
  const [cityId, setCityId] = useState(CITIES[0].id)

  useEffect(() => {
    if (embed) return
    try {
      const stored = window.localStorage.getItem(CITY_STORAGE_KEY)
      if (stored && CITIES.some((city) => city.id === stored)) setCityId(stored)
    } catch {
      // Storage can be unavailable in private windows; the default city still works.
    }
  }, [embed])

  const changeCity = useCallback(
    (id: string) => {
      setCityId(id)
      if (embed) return
      try {
        window.localStorage.setItem(CITY_STORAGE_KEY, id)
      } catch {
        // Ignore storage failures.
      }
    },
    [embed],
  )

  const city = CITIES.find((entry) => entry.id === cityId) ?? CITIES[0]
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
    '&current=temperature_2m,weather_code&timezone=auto'

  const weatherRequest = useSWR<Weather>(weatherUrl, fetchWeather, {
    refreshInterval: 15 * 60 * 1000,
    revalidateOnFocus: false,
    dedupingInterval: 60_000,
  })
  const weather = weatherRequest.data
    ? { ...weatherRequest.data, label: describeWeather(weatherRequest.data.code) }
    : null

  // Countdown timer
  const [timerTotal, setTimerTotal] = useState(TIMER_PRESETS_SECONDS)
  const [timerRemaining, setTimerRemaining] = useState(TIMER_PRESETS_SECONDS)
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null)
  const [timerDone, setTimerDone] = useState(false)
  const timerRunning = timerEndsAt !== null

  useEffect(() => {
    if (timerEndsAt === null) return
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000))
      setTimerRemaining(remaining)
      if (remaining === 0) {
        setTimerEndsAt(null)
        setTimerDone(true)
        vibrate([180, 90, 180])
      }
    }
    tick()
    const id = setInterval(tick, 200)
    return () => clearInterval(id)
  }, [timerEndsAt])

  const toggleTimer = useCallback(() => {
    if (timerEndsAt !== null) {
      setTimerRemaining(Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000)))
      setTimerEndsAt(null)
    } else {
      if (timerRemaining <= 0) return
      setTimerTotal(timerRemaining)
      setTimerEndsAt(Date.now() + timerRemaining * 1000)
    }
    setTimerDone(false)
  }, [timerEndsAt, timerRemaining])

  const adjustTimer = useCallback(
    (deltaSeconds: number) => {
      if (timerEndsAt !== null) return
      setTimerRemaining((current) => {
        const next = Math.min(90 * 60, Math.max(60, current + deltaSeconds))
        setTimerTotal(next)
        return next
      })
      setTimerDone(false)
    },
    [timerEndsAt],
  )

  const resetTimer = useCallback(() => {
    setTimerEndsAt(null)
    setTimerRemaining(TIMER_PRESETS_SECONDS)
    setTimerTotal(TIMER_PRESETS_SECONDS)
    setTimerDone(false)
  }, [])

  // Stopwatch
  const [swElapsed, setSwElapsed] = useState(0)
  const [swStartedAt, setSwStartedAt] = useState<number | null>(null)
  const swRunning = swStartedAt !== null

  useEffect(() => {
    if (swStartedAt === null) return
    const id = setInterval(() => setSwElapsed(Date.now() - swStartedAt), 47)
    return () => clearInterval(id)
  }, [swStartedAt])

  const toggleStopwatch = useCallback(() => {
    if (swStartedAt !== null) {
      setSwElapsed(Date.now() - swStartedAt)
      setSwStartedAt(null)
    } else {
      setSwStartedAt(Date.now() - swElapsed)
    }
  }, [swElapsed, swStartedAt])

  const resetStopwatch = useCallback(() => {
    setSwStartedAt(null)
    setSwElapsed(0)
  }, [])

  return {
    city,
    cities: CITIES,
    changeCity,
    weather,
    weatherLoading: weatherRequest.isLoading,
    weatherError: Boolean(weatherRequest.error),
    refreshWeather: () => void weatherRequest.mutate(),
    timer: {
      total: timerTotal,
      remaining: timerRemaining,
      running: timerRunning,
      done: timerDone,
      toggle: toggleTimer,
      adjust: adjustTimer,
      reset: resetTimer,
    },
    stopwatch: {
      elapsed: swElapsed,
      running: swRunning,
      toggle: toggleStopwatch,
      reset: resetStopwatch,
    },
  }
}

export type DeckWidgets = ReturnType<typeof useDeckWidgets>

export function formatClock(seconds: number) {
  const safe = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatStopwatch(ms: number) {
  const safe = Math.max(0, ms)
  const minutes = Math.floor(safe / 60000)
  const seconds = Math.floor((safe % 60000) / 1000)
  const centis = Math.floor((safe % 1000) / 10)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`
}
