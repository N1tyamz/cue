'use client'

import { Fader } from '@/components/deck/fader'
import type { DeckController } from '@/components/deck/use-deck'
import { SCENE_META, STEMS, STEM_META } from '@/lib/deck-state'

export function MixerView({ deck }: { deck: DeckController }) {
  const { sync } = deck

  return (
    <div className="mx-auto flex h-full min-h-[440px] w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">Studio mixer</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Four synthesized stems and master. Drag a fader, or focus one and use the arrow keys.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream/[0.04] px-3 py-1.5 text-xs font-medium leading-none text-cream/65">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-mint" />
          {sync.scene ? SCENE_META[sync.scene].label : 'Custom mix'}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 gap-1.5 rounded-[26px] border border-line bg-surface/80 p-3 sm:gap-3 sm:p-6">
        {STEMS.map((stem) => (
          <Fader
            key={stem}
            label={STEM_META[stem].label}
            value={sync.levels[stem]}
            onChange={(value) => deck.setLevel(stem, value)}
            getLevel={() => deck.getMeter(stem)}
            onInteractStart={deck.interactStart}
            onInteractEnd={deck.interactEnd}
          />
        ))}
        <div aria-hidden="true" className="mx-0.5 w-px self-stretch bg-line sm:mx-1.5" />
        <Fader
          label="Master"
          value={sync.master}
          onChange={deck.setMaster}
          getLevel={() => deck.getMeter('master')}
          onInteractStart={deck.interactStart}
          onInteractEnd={deck.interactEnd}
          accent
        />
      </div>

      {deck.source === 'spotify' ? (
        <p className="text-[13px] leading-relaxed text-cream/40">
          Spotify is the active music source: Master sets its volume, and Mute or Talk duck it.
          The stem faders shape the Cue synth — switch back to Cue synth on the Deck screen to mix
          them.
        </p>
      ) : (
        <p className="text-[13px] leading-relaxed text-cream/40">
          Move a fader and the scene switches to Custom. Tap a scene on the Deck screen to snap
          everything back.
        </p>
      )}
    </div>
  )
}
