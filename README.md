<div align="center">
  <img src=".github/assets/hero.svg" alt="Cue — turn your old Android into a desktop control deck" width="100%" />
</div>

<div align="center">

[![GitHub stars](https://img.shields.io/github/stars/N1tyamz/cue?style=for-the-badge&labelColor=141312&color=d3261b&logo=github&logoColor=f4f0e8)](https://github.com/N1tyamz/cue/stargazers)
[![License: MIT](https://img.shields.io/badge/LICENSE-MIT-1f9d57?style=for-the-badge&labelColor=141312)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/NEXT.JS-16-1b1917?style=for-the-badge&labelColor=141312&logo=nextdotjs&logoColor=f4f0e8)](https://nextjs.org)
[![Runs in your browser](https://img.shields.io/badge/RUNS-IN%20YOUR%20BROWSER-b07a22?style=for-the-badge&labelColor=141312)](https://github.com/N1tyamz/cue)
[![No account](https://img.shields.io/badge/ACCOUNT-NONE-96938c?style=for-the-badge&labelColor=141312)](https://github.com/N1tyamz/cue)
[![PRs welcome](https://img.shields.io/badge/PRS-WELCOME-b07a22?style=for-the-badge&labelColor=141312)](https://github.com/N1tyamz/cue/issues)

</div>

<div align="center">
  <h3>Your old Android deserves a better job.</h3>
  <p>Cue turns the phone or tablet in your drawer into a desktop control deck —<br />
  a four-stem mixer, macro pads, scenes, lamps and widgets that run live in the browser.</p>
  <p><a href="https://github.com/N1tyamz/cue"><strong>github.com/N1tyamz/cue</strong></a></p>
</div>

<img src=".github/assets/spectrum.svg" alt="" width="100%" />

## The deck, live

<p align="center">
  <img src="docs/screenshots/deck-home.png" alt="Cue home screen with a live clock, now-playing card, weather, timer and lamp widgets" width="49%" />
  <img src="docs/screenshots/deck-mixer.png" alt="Cue studio mixer with five multitouch faders labelled Vox, Drums, Bass, Synth and Master" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/deck-pads.png" alt="Cue macro pads on a phone: Talk, Mute, Lamps, Music, Scene and Reset mix" width="300" />
</p>

No install, no sign-in. Open the deck on any screen — the phone in your drawer becomes the hardware.

## What&apos;s in the box

- **A real four-stem mixer.** Vox, Drums, Bass and Synth are synthesized on-device with the Web Audio API, each with a multitouch fader, a live RMS level meter, and a shared master bus. Detent haptics buzz in your palm on Android.
- **Macro pads that do something.** Hold **Talk** to duck the master to 22%, **Mute** the bus, cycle **Lamps**, pause **Music**, step through **Scenes**, or **Reset mix** with one thumb.
- **Scenes.** Focus, Studio and Night presets snap every fader, the master level and the lamp glow to a useful mix in one tap.
- **Widgets that pull their weight.** A live clock, weather for your city from Open-Meteo, a countdown timer, a stopwatch, and lamps that warm the glow behind the whole deck.
- **Multi-screen pairing.** Scan a QR code or type a six-character room code and your old phone drives the mix on the main screen — or mirrors it — in real time.
- **Installable and offline-ready.** A PWA manifest, an offline shell, fullscreen mode and a screen wake lock keep the deck on the desk where it belongs.
- **Yours, and only yours.** No account, no cloud relay, no telemetry. The mix is saved in `localStorage` on your device and the weather is fetched straight from your browser.

## Pairing, in one picture

```mermaid
flowchart LR
  subgraph host ["Main screen — speakers + mixer"]
    direction TB
    L["localStorage mix"] --> S["Mixer · pads · widgets"]
    S --> A["Web Audio engine<br/>4 stems · 92 BPM"]
  end

  subgraph hub ["Pairing hub — /api/deck/sync"]
    R["Room code<br/>Server-Sent Events"]
  end

  subgraph remote ["Remotes — old phones and tablets"]
    direction TB
    P1["Phone · PWA"]
    P2["Tablet · PWA"]
  end

  S -- "mix state + presence" --> R
  R -- "syncs to" --> P1
  R -- "syncs to" --> P2
  P1 -- "remote changes" --> R
  P2 -- "remote changes" --> R
  R -- "remote changes" --> S

  classDef node fill:#24211e,stroke:#3a342f,color:#f7f2e8;
  class S,A,L,R,P1,P2 node;
  style host fill:#1b1917,stroke:#d3261b,color:#f4f0e8
  style hub fill:#1b1917,stroke:#f4c170,color:#f4f0e8
  style remote fill:#1b1917,stroke:#2a2622,color:#f4f0e8
```

The main screen hosts a room (`app/api/deck/rooms/route.ts`) and streams state over Server-Sent Events (`app/api/deck/sync/route.ts`). Remotes join with the six-character code — no 0/O or 1/I/L, because codes get read off one screen and typed into another. Every change is validated by `sanitizeSyncState` before it reaches a room.

Rooms live in the server process&apos;s memory with a 30-minute idle TTL: they survive reconnects, but they are not a database and reset when the server restarts.

## The sound

Nothing is streamed and no audio files ship with Cue. The loop — "The Swan and the Moon" by Mara Voss — is a four-bar generative piece in A minor at 92 BPM, built note by note from oscillators, noise and filters in `lib/deck-audio.ts`:

| Stem | What it plays |
| --- | --- |
| **Vox** | Warm four-note pad chords, one per bar |
| **Drums** | Synthesized kick, snare and hi-hat pattern |
| **Bass** | Sub-bass roots on a syncopated step pattern |
| **Synth** | Plucked 16th-note arp |

| Scene | Character |
| --- | --- |
| **Focus** | Quiet drums, bright arp |
| **Studio** | Full four-channel mix |
| **Night** | Warm pads, low lamps |

Browsers only start audio after a gesture, so the deck opens behind a **Wake the deck** screen — one tap on **Power on** starts the engine and the wake lock.

## Put it on the old phone

1. Open the site&apos;s live deck and tap **Power on** — or open `/deck` directly on any phone, tablet or computer.
2. In Chrome, pick **Add to Home screen**. Cue gets its own icon, opens fullscreen, and keeps the screen awake while it runs.
3. On the main screen (the computer with the speakers), tap **Pair a device**, then scan the QR code or type the room code into the phone.
4. Drag faders, hold **Talk**, pick a scene — the mix stays mirrored on every screen in the room.

The offline shell (`public/deck-sw.js`) registers in production builds. Everything else — the synth, the widgets, the mix — runs in the tab.

## Run it locally

You need Node.js 20+ and pnpm.

```bash
git clone https://github.com/N1tyamz/cue.git
cd cue
pnpm install
pnpm dev
```

- Site: [http://localhost:3000](http://localhost:3000)
- Live deck: [http://localhost:3000/deck](http://localhost:3000/deck)

```bash
pnpm build && pnpm start   # production build, with the offline shell
```

## Project map

```text
app/
  page.tsx                  landing page
  deck/page.tsx             the live deck (PWA entry, embeddable with ?embed=1)
  api/deck/rooms/route.ts   create, look up and close pairing rooms
  api/deck/sync/route.ts    Server-Sent Events hub: state, presence, broadcasts
components/
  deck/                     deck-app, mixer, faders, pads, widgets, connect sheet
  hero, features, steps…    landing page sections
lib/
  deck-audio.ts             Web Audio synth engine for the four-stem loop
  deck-hub.ts               in-memory room hub (SSE fan-out, presence, TTLs)
  deck-state.ts             shared mix state, scenes and validation
  deck-room.ts              room codes, device naming, join helpers
  site.ts                   every link and line of site copy
public/
  deck-sw.js                service worker (network-first offline shell)
  deck/manifest.webmanifest PWA manifest
  icons/                    app icons
extras/share-card/          OG image and social post sources
docs/screenshots/           screenshots used in this README
.github/assets/             animated SVGs used in this README
```

## Built with

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19 |
| Styling | Tailwind CSS v4, shadcn/ui on Base UI, lucide-react |
| Audio | Web Audio API — synthesis, gain ramps, AnalyserNode meters |
| Sync | Server-Sent Events + `fetch`, in-memory room hub |
| Weather | Open-Meteo, fetched client-side with SWR |
| Pairing | QR codes with `qrcode.react`, six-character room codes |
| Install | Web App Manifest, service worker, Wake Lock API, Fullscreen API |
| Storage | `localStorage` on your device — no database, no accounts |

## Contributing

Issues and pull requests are welcome at [github.com/N1tyamz/cue](https://github.com/N1tyamz/cue).

- Found a bug? [Open an issue](https://github.com/N1tyamz/cue/issues).
- Want to test a build? Grab the [latest release](https://github.com/N1tyamz/cue/releases).
- Site copy and links all live in [`lib/site.ts`](lib/site.ts), so rebranding or fixing a link takes one file.

## License

MIT — see [LICENSE](LICENSE). Use it, fork it, put it on your desk.

<div align="center">
  <img src=".github/assets/spectrum.svg" alt="" width="100%" />
  <p><strong>Cue</strong> — the open-source control deck · <a href="https://github.com/N1tyamz/cue">github.com/N1tyamz/cue</a></p>
</div>
