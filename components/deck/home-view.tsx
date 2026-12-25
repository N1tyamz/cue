'use client'

import { CloudSun, Lightbulb, Timer, type LucideIcon } from 'lucide-react'
import { NowPlayingCard } from '@/components/deck/now-playing-card'
import type { DeckView } from '@/components/deck/nav'
import { useNow } from '@/components/deck/use-now'
import type { DeckController } from '@/components/deck/use-deck'
import { formatClock, type DeckWidgets } from '@/components/deck/use-widgets'
import { SCENES, SCENE_META } from '@/lib/deck-state'
import { cn } from '@/lib/utils'

type HomeViewProps = {
  deck: DeckController
  widgets: DeckWidgets
  embed: boolean
  onNavigate: (view: DeckView) => void
}

export function HomeView({ deck, widgets, embed, onNavigate }: HomeViewProps) {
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

      <NowPlayingCard deck={deck} embed={embed} />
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
