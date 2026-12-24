import { Home, LayoutGrid, SlidersHorizontal, Timer, type LucideIcon } from 'lucide-react'

export type DeckView = 'deck' | 'mixer' | 'pads' | 'widgets'

export const DECK_VIEWS: Array<{ id: DeckView; label: string; title: string; icon: LucideIcon }> = [
  { id: 'deck', label: 'Deck', title: 'Cue · live deck', icon: Home },
  { id: 'mixer', label: 'Mixer', title: 'Mixer', icon: SlidersHorizontal },
  { id: 'pads', label: 'Pads', title: 'Macro pads', icon: LayoutGrid },
  { id: 'widgets', label: 'Widgets', title: 'Widgets', icon: Timer },
]

export function isDeckView(value: string | undefined): value is DeckView {
  return DECK_VIEWS.some((view) => view.id === value)
}
