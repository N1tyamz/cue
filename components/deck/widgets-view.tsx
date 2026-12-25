'use client'

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Timer as TimerIcon,
  type LucideIcon,
} from 'lucide-react'
import type { DeckController } from '@/components/deck/use-deck'
import {
  formatClock,
  formatStopwatch,
  type DeckWidgets,
} from '@/components/deck/use-widgets'
import { cn } from '@/lib/utils'

type WidgetsViewProps = {
  deck: DeckController
  widgets: DeckWidgets
  embed: boolean
}

function weatherIcon(code: number | undefined): LucideIcon {
  if (code === undefined) return CloudSun
  if (code === 0) return Sun
  if (code <= 2) return CloudSun
  if (code <= 3) return Cloud
  if (code <= 48) return CloudFog
  if (code <= 57) return CloudDrizzle
  if (code <= 67) return CloudRain
  if (code <= 77) return CloudSnow
  if (code <= 82) return CloudRain
  if (code <= 86) return CloudSnow
  return CloudLightning
}

function Card({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string
  icon: LucideIcon
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col rounded-[24px] border border-line bg-surface/80 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          <Icon className="size-4 text-cream/45" aria-hidden="true" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

const smallButton =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-2 text-[13px] font-medium leading-none text-cream/80 transition hover:border-cream/25 hover:text-cream disabled:cursor-not-allowed disabled:opacity-40'

export function WidgetsView({ deck, widgets, embed }: WidgetsViewProps) {
  const { sync, engine } = deck
  const { timer, stopwatch, weather } = widgets
  const WeatherIcon = weatherIcon(weather?.code)
  const lampPercent = Math.round(sync.lamps * 100)
  const progress = timer.total > 0 ? Math.min(1, timer.remaining / timer.total) : 0

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 lg:h-full lg:justify-center">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Widgets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Clock, weather, timer, stopwatch and lamps — saved and synced with the rest of the mix.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card
          title="Weather"
          icon={WeatherIcon}
          action={
            <button
              type="button"
              onClick={widgets.refreshWeather}
              aria-label="Refresh weather"
              className="grid size-8 place-items-center rounded-full border border-line text-cream/60 transition hover:border-cream/25 hover:text-cream"
            >
              <RefreshCw
                className={cn('size-3.5', widgets.weatherLoading && 'animate-spin')}
                aria-hidden="true"
              />
            </button>
          }
        >
          <div className="mt-4 flex items-end gap-4">
            <p className="text-5xl font-semibold leading-none tracking-[-0.04em] tabular-nums">
              {weather ? `${weather.temp}°` : widgets.weatherError ? '—' : '…'}
            </p>
            <div className="min-w-0 pb-0.5">
              <p className="truncate text-sm font-medium">
                {weather ? weather.label : widgets.weatherError ? 'Weather offline' : 'Fetching'}
              </p>
              <p className="mt-0.5 truncate text-xs text-cream/45">
                {widgets.weatherError
                  ? 'Check the connection and refresh'
                  : `Open-Meteo · ${widgets.city.name}`}
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <label htmlFor="cue-city" className="sr-only">
              City for the weather widget
            </label>
            <select
              id="cue-city"
              value={widgets.city.id}
              onChange={(event) => widgets.changeCity(event.target.value)}
              className="w-full rounded-full border border-line bg-card px-4 py-2 text-[13px] font-medium text-cream outline-none transition focus-visible:border-cream/50"
            >
              {widgets.cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
        </Card>

        <Card title="Timer" icon={TimerIcon}>
          <p className="mt-4 text-5xl font-semibold leading-none tracking-[-0.04em] tabular-nums">
            {formatClock(timer.remaining)}
          </p>
          <div className="relative mt-5 h-1.5 overflow-hidden rounded-full bg-cream/10">
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-y-0 left-0 rounded-full transition-[width] duration-200',
                timer.done ? 'bg-mint' : 'bg-brand',
              )}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => timer.adjust(-60)}
              disabled={timer.running}
              aria-label="Subtract one minute"
              className={smallButton}
            >
              <Minus className="size-3.5" aria-hidden="true" />
              1 min
            </button>
            <button
              type="button"
              onClick={timer.toggle}
              disabled={timer.remaining <= 0 && !timer.running}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[13px] font-semibold leading-none text-cream transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {timer.running ? (
                <Pause className="size-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="size-3.5 fill-current" aria-hidden="true" />
              )}
              {timer.running ? 'Pause' : timer.done ? 'Done' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => timer.adjust(60)}
              disabled={timer.running}
              aria-label="Add one minute"
              className={smallButton}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              1 min
            </button>
            <button
              type="button"
              onClick={timer.reset}
              aria-label="Reset timer"
              className="ml-auto grid size-8 place-items-center rounded-full border border-line text-cream/60 transition hover:border-cream/25 hover:text-cream"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </Card>

        <Card title="Stopwatch" icon={TimerIcon}>
          <p className="mt-4 text-5xl font-semibold leading-none tracking-[-0.04em] tabular-nums">
            {formatStopwatch(stopwatch.elapsed)}
          </p>
          <p className="mt-3 text-xs text-cream/45">
            {stopwatch.running ? 'Running' : stopwatch.elapsed > 0 ? 'Paused' : 'Ready'}
          </p>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={stopwatch.toggle}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-cream px-4 py-2 text-[13px] font-semibold leading-none text-ink transition hover:brightness-95"
            >
              {stopwatch.running ? (
                <Pause className="size-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="size-3.5 fill-current" aria-hidden="true" />
              )}
              {stopwatch.running ? 'Pause' : 'Start'}
            </button>
            <button type="button" onClick={stopwatch.reset} className={smallButton}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </Card>

        <Card title="Lamps" icon={Lightbulb}>
          <div className="mt-4 flex items-end justify-between gap-4">
            <p className="text-5xl font-semibold leading-none tracking-[-0.04em] tabular-nums">
              {lampPercent}%
            </p>
            <div className="flex gap-2 pb-0.5">
              {[
                { label: 'Off', value: 0 },
                { label: 'Low', value: 0.4 },
                { label: 'High', value: 0.85 },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => deck.setLamps(option.value)}
                  aria-pressed={Math.abs(sync.lamps - option.value) < 0.02}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium leading-none transition',
                    Math.abs(sync.lamps - option.value) < 0.02
                      ? 'bg-lamp text-ink'
                      : 'bg-cream/[0.07] text-cream/60 hover:bg-cream/[0.12] hover:text-cream',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <label htmlFor="cue-lamps" className="sr-only">
            Lamp brightness
          </label>
          <input
            id="cue-lamps"
            type="range"
            min={0}
            max={100}
            step={1}
            value={lampPercent}
            onChange={(event) => deck.setLamps(Number(event.target.value) / 100)}
            className="mt-6 h-2 w-full cursor-pointer accent-lamp"
          />
          <p className="mt-3 text-xs text-cream/45">
            The lamp glow washes over the deck and syncs to every screen.
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 text-xs text-cream/40">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              'size-1.5 rounded-full',
              deck.source === 'spotify'
                ? deck.spotify.playback.isPlaying
                  ? 'bg-mint'
                  : 'bg-cream/30'
                : engine?.state === 'running'
                  ? 'bg-mint'
                  : 'bg-cream/30',
            )}
          />
          {deck.source === 'spotify'
            ? deck.spotify.playback.isPlaying
              ? `Spotify live · ${deck.spotify.onThisDeck ? 'this deck' : (deck.spotify.playback.deviceName ?? 'remote device')}`
              : 'Spotify paused'
            : engine?.state === 'running'
              ? `Web Audio live · ${Math.round(engine.sampleRate / 1000)} kHz`
              : embed
                ? 'Audio waits until you open the deck'
                : deck.session?.role === 'remote'
                  ? 'Audio plays on the main device'
                  : 'Audio engine idle'}
        </span>
        {!embed && (
          <span>
            Tip: use your browser&apos;s Add to Home screen to run Cue fullscreen, like an app.
          </span>
        )}
      </div>
    </div>
  )
}
