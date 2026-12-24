'use client'

import Image from 'next/image'
import {
  CloudSun,
  Lightbulb,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Timer,
  type LucideIcon,
} from 'lucide-react'
import { LiveMeter } from '@/components/deck/live-meter'
import type { DeckView } from '@/components/deck/nav'
import { useNow } from '@/components/deck/use-now'
import type { DeckController } from '@/components/deck/use-deck'
import { formatClock, type DeckWidgets } from '@/components/deck/use-widgets'
import { SCENES, SCENE_META, STEMS, STEM_META } from '@/lib/deck-state'
import { cn } from '@/lib/utils'

type HomeViewProps = {
  deck: DeckController
  widgets: DeckWidgets
  onNavigate: (view: DeckView) => void
}

export function HomeView({ deck, widgets, onNavigate }: HomeViewProps) {
  const { sync } = deck
  const now = useNow()
  const time = now
    ? now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
    : '--:--'
  const date = now
    ? now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : '\u00a0'

  const weatherValue = widgets.weather
    ? `${widgets.weather.temp}°`
    : widgets.weatherError
      ? '—'
      : '…'
  const weatherLabel = widgets.weather
    ? widgets.weather.label
    : widgets.weatherError
      ? 'Weather offline'
      : widgets.city.name

  const timerLabel = widgets.timer.running
    ? 'Timer running'
    : widgets.timer.done
      ? 'Timer done'
      : 'Timer'

  const audible = sync.playing && !sync.muted

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5 lg:h-full lg:grid-cols-[1.04fr_0.96fr] lg:content-center">
      <section className="flex flex-col gap-5">
        <div className="rounded-[26px] border border-line bg-surface/80 p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {date}
          </p>
          <p className="mt-1 text-[clamp(4rem,17vw,7rem)] font-semibold leading-[0.88] tracking-[-0.055em] tabular-nums">
            {time}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Scenes">
            {SCENES.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => deck.setScene(id)}
                aria-pressed={sync.scene === id}
                title={SCENE_META[id].hint}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-medium leading-none transition',
                  sync.scene === id
                    ? 'bg-brand text-cream'
                    : 'bg-cream/[0.07] text-cream/60 hover:bg-cream/[0.12] hover:text-cream',
                )}
              >
                {SCENE_META[id].label}
              </button>
            ))}
            {sync.scene === null && (
              <span className="px-1 text-xs text-cream/40">Custom mix</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Tile
            icon={CloudSun}
            value={weatherValue}
            label={weatherLabel}
            onClick={() => onNavigate('widgets')}
            ariaLabel={`Weather for ${widgets.city.name}. Open widgets.`}
          />
          <Tile
            icon={Timer}
            value={formatClock(widgets.timer.remaining)}
            label={timerLabel}
            highlight={widgets.timer.running}
            onClick={() => onNavigate('widgets')}
            ariaLabel="Timer. Open widgets."
          />
          <Tile
            icon={Lightbulb}
            value={`${Math.round(sync.lamps * 100)}%`}
            label="Lamps"
            onClick={deck.cycleLamps}
            ariaLabel={`Lamps at ${Math.round(sync.lamps * 100)} percent. Tap to cycle.`}
          />
        </div>
      </section>

      <section className="flex flex-col rounded-[26px] border border-line bg-surface/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Now playing
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/[0.04] px-2.5 py-1 text-[11px] font-medium leading-none text-cream/60">
            <span
              aria-hidden="true"
              className={cn('size-1.5 rounded-full', audible ? 'bg-mint' : 'bg-cream/30')}
            />
            {audible ? 'Synthesized live' : sync.muted ? 'Muted' : 'Paused'}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <Image
            src="/images/album-art.webp"
            alt="Quiet Hours album art"
            width={112}
            height={112}
            preload
            className="size-24 shrink-0 rounded-[20px] object-cover sm:size-28"
          />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold tracking-[-0.01em] sm:text-xl">
              The Swan and the Moon
            </p>
            <p className="mt-1 truncate text-sm text-muted-foreground">Mara Voss · Quiet Hours</p>
            <p className="mt-2 text-xs leading-none text-cream/40">4 stems · 92 BPM · A minor</p>
          </div>
        </div>

        <div className="relative mt-6 h-1.5 overflow-hidden rounded-full bg-cream/10">
          <LiveMeter
            getLevel={() => deck.getMeter('master')}
            className={cn(
              'pointer-events-none absolute inset-y-0 left-0 rounded-full bg-brand',
              !audible && 'opacity-0',
            )}
          />
        </div>

        <div className="mt-4 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => deck.cycleScene(-1)}
            aria-label="Previous scene"
            className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream"
          >
            <SkipBack className="size-5 fill-current" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={deck.togglePlay}
            aria-label={sync.playing ? 'Pause music' : 'Play music'}
            aria-pressed={sync.playing}
            className="grid size-16 place-items-center rounded-full bg-cream text-ink shadow-[0_16px_30px_-12px_rgba(0,0,0,0.7)] transition hover:brightness-95 active:scale-95"
          >
            {sync.playing ? (
              <Pause className="size-6 fill-current" aria-hidden="true" />
            ) : (
              <Play className="size-6 translate-x-0.5 fill-current" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => deck.cycleScene(1)}
            aria-label="Next scene"
            className="grid size-11 place-items-center rounded-full text-cream/70 transition hover:bg-cream/[0.07] hover:text-cream"
          >
            <SkipForward className="size-5 fill-current" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3">
          {STEMS.map((stem) => (
            <StemMeter
              key={stem}
              label={STEM_META[stem].label}
              value={sync.levels[stem]}
              getLevel={() => deck.getMeter(stem)}
              silent={!audible}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

function Tile({
  icon: Icon,
  value,
  label,
  onClick,
  highlight = false,
  ariaLabel,
}: {
  icon: LucideIcon
  value: string
  label: string
  onClick: () => void
  highlight?: boolean
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="group flex min-w-0 flex-col items-start rounded-[20px] border border-line bg-card p-3.5 text-left transition hover:border-cream/20 hover:bg-[#201d1a] sm:p-4"
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-[18px] text-cream/40 transition group-hover:text-cream/70',
          highlight && 'text-mint group-hover:text-mint',
        )}
      />
      <span className="mt-3 whitespace-nowrap text-xl font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-2xl">
        {value}
      </span>
      <span className="mt-1.5 w-full truncate text-[11px] leading-none text-cream/45">
        {label}
      </span>
    </button>
  )
}

function StemMeter({
  label,
  value,
  getLevel,
  silent,
}: {
  label: string
  value: number
  getLevel: () => number
  silent: boolean
}) {
  return (
    <div className="min-w-0">
      <div className="relative h-1.5 overflow-hidden rounded-full bg-cream/10">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-cream/25"
          style={{ width: `${value * 100}%` }}
        />
        <LiveMeter
          getLevel={getLevel}
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 rounded-full bg-cream',
            silent && 'opacity-0',
          )}
        />
      </div>
      <p className="mt-1.5 truncate text-[11px] font-medium leading-none text-cream/45">{label}</p>
    </div>
  )
}
