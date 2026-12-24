import Image from 'next/image'
import {
  Camera,
  CircleDot,
  Clock,
  CloudSun,
  Home,
  Lightbulb,
  Mic,
  Music2,
  Pause,
  Settings,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { LogoMark } from '@/components/logo'
import { cn } from '@/lib/utils'

const scenes = ['Focus', 'Studio', 'Night']

const phoneTiles: Array<{ icon: LucideIcon; value: string; label: string }> = [
  { icon: CloudSun, value: '17°', label: 'Clear' },
  { icon: Mic, value: 'Live', label: 'Mic' },
  { icon: Lightbulb, value: '85%', label: 'Lamps' },
]

const displayTiles: Array<{ icon: LucideIcon; value: string; label: string }> = [
  { icon: Clock, value: '21:34', label: 'Tonight' },
  { icon: CloudSun, value: '17°', label: 'Clear' },
  { icon: Lightbulb, value: '40%', label: 'Lamps' },
]

const channels = [
  { name: 'Vox', level: 72 },
  { name: 'Drums', level: 58 },
  { name: 'Bass', level: 84 },
  { name: 'Synth', level: 46 },
]

const pads: Array<{ label: string; icon: LucideIcon; hot?: boolean }> = [
  { label: 'Talk', icon: Mic, hot: true },
  { label: 'Mute', icon: Volume2 },
  { label: 'Record', icon: CircleDot },
  { label: 'Lamps', icon: Lightbulb },
]

export function DeviceStage() {
  return (
    <div
      role="img"
      aria-label="Cue running on three old devices: a phone in landscape showing a dashboard with a music player, a tablet behind it showing a four-channel mixer, and a smart display in front showing the same music player."
      className="relative mx-auto aspect-[1/1.08] w-full max-w-[500px] lg:aspect-[1/1.42] lg:max-w-none"
    >
      <TabletDevice />
      <DisplayDevice />
      <PhoneDevice />

      <Sticker className="right-[21%] top-[1%] -rotate-[5deg] lg:top-[1.5%]">An old tablet</Sticker>
      <Sticker className="left-[-1%] top-[30%] -rotate-[4deg] lg:top-[39%]">An old phone</Sticker>
      <Sticker className="bottom-[1%] right-[20%] -rotate-[3deg]">A Nest Hub</Sticker>
    </div>
  )
}

function Sticker({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'absolute z-30 inline-block rounded-[6px] bg-cream px-2.5 py-1.5 text-[11px] font-bold leading-none tracking-[-0.01em] text-ink shadow-[0_12px_22px_-10px_rgba(0,0,0,0.65)] sm:px-3 sm:py-2 sm:text-[13px]',
        className,
      )}
    >
      {children}
    </span>
  )
}

function StatTile({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
  return (
    <div className="min-w-0 rounded-[2.8cqw] border border-cream/[0.06] bg-[#1b1917] p-[2.4cqw] text-cream">
      <Icon className="size-[3.4cqw] text-cream/45" />
      <p className="mt-[2.2cqw] whitespace-nowrap text-[4.2cqw] font-semibold leading-none tracking-[-0.02em]">
        {value}
      </p>
      <p className="mt-[1.2cqw] truncate text-[2.4cqw] leading-none text-cream/45">{label}</p>
    </div>
  )
}

function PhoneDevice() {
  return (
    <div className="animate-device absolute left-[-3%] top-[37%] z-20 w-[81%] -rotate-[4deg] [--delay:320ms] lg:left-[-3%] lg:top-[45%] lg:w-[72%]">
      <div className="animate-drift [--drift-duration:7.5s]">
        <div className="@container aspect-[16/10] w-full">
          <div className="relative h-full w-full rounded-[9%/14%] bg-[linear-gradient(155deg,#5a5550_0%,#262422_30%,#0b0a0a_100%)] p-[1.8%] shadow-[0_34px_50px_-18px_rgba(0,0,0,0.85)] ring-1 ring-black/80">
            <div className="relative h-full w-full overflow-hidden rounded-[7.4%/11.5%] bg-[#0e0d0c] ring-1 ring-black">
              <PhoneScreen />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PhoneScreen() {
  return (
    <div className="relative h-full w-full bg-[#0f0e0d] text-cream">
      <div className="absolute inset-y-0 left-0 flex w-[7.6cqw] flex-col items-center gap-[3.6cqw] border-r border-cream/[0.06] bg-[#161412] pt-[4.4cqw]">
        <span className="grid size-[5.2cqw] place-items-center rounded-[1.7cqw] bg-brand text-cream">
          <Home className="size-[2.9cqw]" />
        </span>
        <SlidersHorizontal className="size-[3.2cqw] text-cream/40" />
        <Music2 className="size-[3.2cqw] text-cream/40" />
        <Mic className="size-[3.2cqw] text-cream/40" />
        <Camera className="size-[3.2cqw] text-cream/40" />
        <Settings className="mb-[4.6cqw] mt-auto size-[3.2cqw] text-cream/40" />
      </div>

      <div className="absolute inset-y-0 left-[7.6cqw] right-[37cqw] flex flex-col p-[3.6cqw]">
        <p className="text-[11.5cqw] font-semibold leading-none tracking-[-0.045em]">21:34</p>
        <p className="mt-[1.3cqw] text-[2.9cqw] leading-none text-cream/45">Thursday, 25 December</p>
        <div className="mt-[3.4cqw] flex gap-[1.6cqw]">
          {scenes.map((scene) => (
            <span
              key={scene}
              className={cn(
                'rounded-full px-[2.4cqw] py-[1.3cqw] text-[2.8cqw] font-medium leading-none',
                scene === 'Studio' ? 'bg-brand text-cream' : 'bg-cream/[0.07] text-cream/55',
              )}
            >
              {scene}
            </span>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-3 gap-[1.8cqw]">
          {phoneTiles.map((tile) => (
            <StatTile key={tile.label} {...tile} />
          ))}
        </div>
      </div>

      <div className="absolute inset-y-0 right-0 flex w-[37cqw] flex-col border-l border-cream/[0.06] bg-[#17110f] p-[3cqw]">
        <Image
          src="/images/album-art.webp"
          alt=""
          width={256}
          height={256}
          preload
          className="h-[19cqw] w-full rounded-[2.2cqw] object-cover"
        />
        <p className="mt-[2.2cqw] truncate text-[3.3cqw] font-semibold leading-tight">
          The Swan and the Moon
        </p>
        <p className="mt-[0.9cqw] truncate text-[2.6cqw] leading-none text-cream/45">
          Mara Voss · Quiet Hours
        </p>
        <div className="mt-auto">
          <div className="relative h-[0.9cqw] rounded-full bg-cream/15">
            <div className="absolute inset-y-0 left-0 w-[38%] rounded-full bg-cream" />
            <div className="absolute left-[38%] top-1/2 size-[1.9cqw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream" />
          </div>
          <div className="mt-[1.2cqw] flex items-center justify-between text-[2.1cqw] leading-none tabular-nums text-cream/40">
            <span>1:12</span>
            <span>3:48</span>
          </div>
          <div className="mt-[2.2cqw] flex items-center justify-center gap-[4.4cqw]">
            <SkipBack className="size-[4.2cqw] fill-cream text-cream" />
            <span className="grid size-[7.6cqw] place-items-center rounded-full bg-cream text-ink">
              <Pause className="size-[3.4cqw] fill-current" />
            </span>
            <SkipForward className="size-[4.2cqw] fill-cream text-cream" />
          </div>
        </div>
      </div>
    </div>
  )
}

function TabletDevice() {
  return (
    <div className="animate-device absolute right-[-5%] top-0 z-0 w-[61%] rotate-[6deg] [--delay:200ms] lg:right-[-4%] lg:w-[58%]">
      <div className="animate-drift [--drift-duration:9s] [--drift-delay:-2.5s]">
        <div className="@container aspect-[3/3.86] w-full">
          <div className="relative h-full w-full rounded-[7%/5.4%] bg-[linear-gradient(150deg,#5a5550_0%,#262422_32%,#0b0a0a_100%)] p-[1.9%] shadow-[0_40px_60px_-24px_rgba(0,0,0,0.85)] ring-1 ring-black/80">
            <div className="relative h-full w-full overflow-hidden rounded-[5.5%/4.3%] bg-[#0e0d0c] ring-1 ring-black">
              <TabletScreen />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TabletScreen() {
  return (
    <div className="relative flex h-full w-full flex-col bg-[#0f0e0d] p-[4.6cqw] text-cream">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[2cqw]">
          <LogoMark className="size-[4.4cqw]" />
          <span className="text-[3.5cqw] font-bold leading-none tracking-tight">Cue</span>
        </div>
        <span className="inline-flex items-center gap-[1.3cqw] rounded-full border border-cream/10 bg-cream/[0.05] px-[2.3cqw] py-[1.2cqw] text-[2.3cqw] leading-none text-cream/55">
          <span className="size-[1.4cqw] rounded-full bg-mint" />
          3 devices
        </span>
      </div>

      <div className="mt-[4.6cqw] flex items-end justify-between">
        <p className="text-[2.4cqw] font-semibold uppercase leading-none tracking-[0.2em] text-cream/40">
          Studio mixer
        </p>
        <p className="text-[2.3cqw] leading-none text-cream/35">4 channels</p>
      </div>

      <div className="mt-[2.8cqw] grid grid-cols-4 gap-[1.8cqw]">
        {channels.map((channel) => (
          <div
            key={channel.name}
            className="flex flex-col items-center rounded-[3.2cqw] border border-cream/[0.06] bg-[#191715] px-[1.2cqw] pb-[2.4cqw] pt-[2.6cqw]"
          >
            <span className="text-[2.5cqw] font-semibold uppercase leading-none tracking-[0.1em] text-cream/55">
              {channel.name}
            </span>
            <div className="relative mb-[1.2cqw] mt-[2.6cqw] h-[44cqw] w-[3cqw] rounded-full bg-cream/[0.08]">
              <div
                className="absolute inset-x-0 bottom-0 rounded-full bg-brand"
                style={{ height: `${channel.level}%` }}
              />
              <div
                className="absolute left-1/2 size-[6cqw] -translate-x-1/2 translate-y-1/2 rounded-[1.9cqw] bg-cream shadow-[0_1.4cqw_2cqw_rgba(0,0,0,0.55)]"
                style={{ bottom: `${channel.level}%` }}
              />
            </div>
            <span className="mt-[2.2cqw] text-[2.8cqw] font-medium leading-none tabular-nums text-cream/50">
              {channel.level}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-[3.6cqw] text-[2.4cqw] font-semibold uppercase leading-none tracking-[0.2em] text-cream/40">
        Pads
      </p>
      <div className="mt-[2.2cqw] grid grid-cols-2 gap-[1.8cqw]">
        {pads.map(({ label, icon: Icon, hot }) => (
          <div
            key={label}
            className={cn(
              'flex items-center gap-[1.8cqw] rounded-[2.8cqw] border px-[2.4cqw] py-[3.1cqw] text-[2.8cqw] font-medium leading-none',
              hot
                ? 'border-transparent bg-brand text-cream'
                : 'border-cream/[0.06] bg-[#191715] text-cream/70',
            )}
          >
            <Icon className="size-[3.4cqw]" />
            {label}
          </div>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-[3cqw] text-[2.2cqw] leading-none text-cream/35">
        <span>Latency 12 ms</span>
        <span>Wi-Fi 5 GHz</span>
      </div>
    </div>
  )
}

function DisplayDevice() {
  return (
    <div className="animate-device absolute bottom-[-1%] right-[-4%] z-10 w-[52%] rotate-[3deg] [--delay:380ms] lg:right-[-4%] lg:w-[51%]">
      <div className="animate-drift [--drift-duration:8.4s] [--drift-delay:-4s]">
        <div className="absolute -bottom-[6%] left-1/2 h-[12%] w-[72%] -translate-x-1/2 rounded-b-[42%] bg-[linear-gradient(180deg,#4d4a45,#262320)] shadow-[0_18px_28px_-12px_rgba(0,0,0,0.8)]" />
        <div className="@container relative aspect-[4/3] w-full">
          <div className="relative h-full w-full rounded-[10%/7.7%] bg-[linear-gradient(165deg,#fbf8f1_0%,#e9e4d9_34%,#c4beb1_100%)] p-[4.4%] shadow-[0_36px_56px_-20px_rgba(0,0,0,0.85)] ring-1 ring-black/50">
            <div className="relative h-full w-full overflow-hidden rounded-[5.6%/4.4%] bg-[#0f0e0d] ring-1 ring-black/80">
              <DisplayScreen />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DisplayScreen() {
  return (
    <div className="flex h-full w-full flex-col bg-[#0f0e0d] p-[4.8cqw] text-cream">
      <div className="flex items-center gap-[3.4cqw]">
        <Image
          src="/images/album-art.webp"
          alt=""
          width={256}
          height={256}
          loading="eager"
          className="size-[30cqw] shrink-0 rounded-[3.6cqw] object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[4.1cqw] font-semibold leading-tight tracking-[-0.01em]">
            The Swan and the Moon
          </p>
          <p className="mt-[1cqw] truncate text-[3cqw] leading-none text-cream/45">
            Mara Voss · Quiet Hours
          </p>
          <div className="relative mt-[3cqw] h-[1cqw] rounded-full bg-cream/15">
            <div className="absolute inset-y-0 left-0 w-[38%] rounded-full bg-brand" />
          </div>
          <div className="mt-[1.6cqw] flex items-center justify-between gap-[2cqw]">
            <span className="text-[2.4cqw] leading-none tabular-nums text-cream/40">1:12</span>
            <div className="flex items-center gap-[3cqw] text-cream/75">
              <SkipBack className="size-[3.6cqw] fill-current" />
              <span className="grid size-[7cqw] place-items-center rounded-full bg-cream text-ink">
                <Pause className="size-[3.2cqw] fill-current" />
              </span>
              <SkipForward className="size-[3.6cqw] fill-current" />
            </div>
            <span className="text-[2.4cqw] leading-none tabular-nums text-cream/40">3:48</span>
          </div>
        </div>
      </div>

      <div className="mt-auto grid grid-cols-3 gap-[2.2cqw]">
        {displayTiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>
    </div>
  )
}
