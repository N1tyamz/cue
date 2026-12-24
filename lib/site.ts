import {
  Command,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'

// Every link and line of copy lives here, so renaming the app or pointing it at
// your real repository only takes one file.
export const site = {
  name: 'Cue',
  deck: '/deck',
  deckMixer: '/deck?view=mixer',
  deckPads: '/deck?view=pads',
  repoLabel: 'github.com/yourname/cue',
  github: 'https://github.com/yourname/cue',
  releases: 'https://github.com/yourname/cue/releases',
  android: 'https://github.com/yourname/cue/releases/latest',
  demo: '/deck',
  issues: 'https://github.com/yourname/cue/issues',
  license: 'https://github.com/yourname/cue/blob/main/LICENSE',
}

export const features: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: SlidersHorizontal,
    title: 'Faders that feel like hardware',
    body: 'Multitouch faders for four synthesized stems and master, with detents that buzz in your palm on Android phones and live level meters on every channel.',
  },
  {
    icon: Command,
    title: 'Pads for the boring stuff',
    body: 'Hold Talk to duck the mix, Mute the master, cycle the lamps or reset the whole thing with one thumb. Every pad makes a real change.',
  },
  {
    icon: LayoutGrid,
    title: 'Widgets that pull their weight',
    body: 'A live clock, weather for your city, a countdown timer and a stopwatch, plus lamps that warm the room behind the deck.',
  },
  {
    icon: ShieldCheck,
    title: 'Yours, and only yours',
    body: 'Runs entirely in your browser. No account, no cloud relay, no telemetry. Syncs across open tabs and screens, installs as an app, MIT licensed.',
  },
]

export const steps = [
  {
    number: '01',
    title: 'Open the deck',
    body: 'Tap Open the live deck on any phone, tablet or computer. It runs in the browser — nothing to install, nothing to sign in to.',
  },
  {
    number: '02',
    title: 'Add it to your home screen',
    body: 'On Android Chrome, pick Add to Home screen. Cue gets its own icon and opens fullscreen, with no browser bars.',
  },
  {
    number: '03',
    title: 'Make the desk yours',
    body: 'Drag the faders, hold Talk to duck the music, set the lamps and a timer. Your mix is saved on the device and mirrored to every screen.',
  },
]
