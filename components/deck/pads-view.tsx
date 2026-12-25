'use client'

import {
  Lightbulb,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react'
import type { DeckController } from '@/components/deck/use-deck'
import { SCENE_META } from '@/lib/deck-state'
import { cn } from '@/lib/utils'

const padBase =
  'flex min-h-[118px] select-none flex-col items-start justify-between gap-4 rounded-[24px] border p-5 text-left transition duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70'
const padIdle = 'border-line bg-card text-cream hover:border-cream/20 hover:bg-[#201d1a]'
const padActive =
  'border-transparent bg-brand text-cream shadow-[0_18px_30px_-16px_rgba(211,38,27,0.85)]'
const padWarm =
  'border-transparent bg-lamp text-ink shadow-[0_18px_30px_-16px_rgba(244,193,112,0.7)]'

function PadChrome({
  icon: Icon,
  label,
  hint,
  active,
  warm,
}: {
  icon: LucideIcon
  label: string
  hint: string
  active: boolean
  warm?: boolean
}) {
  return (
    <>
      <span
        className={cn(
          'grid size-10 place-items-center rounded-[14px] border',
          active
            ? warm
              ? 'border-ink/10 bg-ink/10'
              : 'border-cream/15 bg-cream/15'
            : 'border-line bg-surface text-cream/70',
        )}
      >
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="block w-full">
        <span className="block text-base font-semibold tracking-[-0.01em]">{label}</span>
        <span className="mt-1 block text-xs leading-snug opacity-60">{hint}</span>
      </span>
    </>
  )
}

function TogglePad({
  icon,
  label,
  hint,
  active,
  warm,
  onClick,
}: {
  icon: LucideIcon
  label: string
  hint: string
  active: boolean
  warm?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(padBase, active ? (warm ? padWarm : padActive) : padIdle)}
    >
      <PadChrome icon={icon} label={label} hint={hint} active={active} warm={warm} />
    </button>
  )
}

export function PadsView({ deck }: { deck: DeckController }) {
  const { sync, ducking } = deck
  const lampPercent = Math.round(sync.lamps * 100)
  const sceneLabel = sync.scene ? SCENE_META[sync.scene].label : 'Custom'

  const holdTalk = (down: boolean) => {
    deck.setDucking(down)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 lg:h-full lg:justify-center">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Macro pads</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One thumb, real changes: ducking, muting, lamps, playback and scenes.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button
          type="button"
          aria-pressed={ducking}
          onPointerDown={(event) => {
            event.preventDefault()
            event.currentTarget.setPointerCapture(event.pointerId)
            holdTalk(true)
          }}
          onPointerUp={() => holdTalk(false)}
          onPointerCancel={() => holdTalk(false)}
          onLostPointerCapture={() => holdTalk(false)}
          onKeyDown={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
              event.preventDefault()
              holdTalk(true)
            }
          }}
          onKeyUp={(event) => {
            if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault()
              holdTalk(false)
            }
          }}
          onBlur={() => holdTalk(false)}
          onContextMenu={(event) => event.preventDefault()}
          className={cn(padBase, ducking ? padActive : padIdle)}
        >
          <PadChrome
            icon={Mic}
            label="Talk"
            hint={ducking ? 'Ducking to 22%' : 'Hold to duck the mix'}
            active={ducking}
          />
        </button>

        <TogglePad
          icon={sync.muted ? VolumeX : Volume2}
          label="Mute"
          hint={sync.muted ? 'Master is silenced' : 'Silence the master'}
          active={sync.muted}
          onClick={deck.toggleMute}
        />

        <TogglePad
          icon={Lightbulb}
          label="Lamps"
          hint={`Tap to cycle · ${lampPercent}%`}
          active={sync.lamps > 0.05}
          warm
          onClick={deck.cycleLamps}
        />

        <TogglePad
          icon={sync.playing ? Pause : Play}
          label="Music"
          hint={
            sync.playing
              ? `${deck.source === 'spotify' ? 'Spotify' : 'Synth'} playing · tap to pause`
              : 'Paused · tap to play'
          }
          active={sync.playing && !sync.muted}
          onClick={deck.togglePlay}
        />

        <TogglePad
          icon={Shuffle}
          label="Scene"
          hint={`${sceneLabel} · tap for next`}
          active={false}
          onClick={() => deck.cycleScene(1)}
        />

        <TogglePad
          icon={RotateCcw}
          label="Reset mix"
          hint="Back to the Studio preset"
          active={false}
          onClick={deck.resetMix}
        />
      </div>

      <p className="text-[13px] leading-relaxed text-cream/40">
        Talk is momentary — press and hold, on touch or with Space, and the master bus drops to
        22% until you let go. Lamps light up the glow behind the deck too.
      </p>
    </div>
  )
}
