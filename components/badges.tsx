import type { ReactNode } from 'react'
import Link from 'next/link'
import { Download, LayoutGrid, SlidersHorizontal, Smartphone } from 'lucide-react'
import { site } from '@/lib/site'
import { cn } from '@/lib/utils'

type Tone = 'red' | 'mint' | 'ink'

const toneClasses: Record<Tone, string> = {
  red: 'bg-brand text-cream',
  mint: 'bg-mint text-ink',
  ink: 'bg-[#0c0b0a] text-cream',
}

type BadgeProps = {
  href: string
  icon?: ReactNode
  label: string
  value: string
  tone: Tone
  external?: boolean
}

const badgeClass =
  'group inline-flex overflow-hidden rounded-[5px] text-[11px] font-bold uppercase leading-none tracking-[0.09em] ring-1 ring-cream/15 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 sm:text-xs'

function BadgeBody({ icon, label, value, tone, external }: Omit<BadgeProps, 'href'>) {
  return (
    <>
      <span className="inline-flex items-center gap-1.5 bg-steel px-2.5 py-2 text-ink">
        {icon}
        {label}
      </span>
      <span className={cn('inline-flex items-center px-2.5 py-2', toneClasses[tone])}>
        {value}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </span>
    </>
  )
}

function Badge({ href, icon, label, value, tone, external = false }: BadgeProps) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={badgeClass}>
        <BadgeBody icon={icon} label={label} value={value} tone={tone} external />
      </a>
    )
  }
  return (
    <Link href={href} className={badgeClass}>
      <BadgeBody icon={icon} label={label} value={value} tone={tone} />
    </Link>
  )
}

export function BadgeRow() {
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Quick links">
      <li>
        <Badge
          href={site.deckMixer}
          icon={<SlidersHorizontal className="size-3.5" aria-hidden="true" />}
          label="Try the"
          value="mixer"
          tone="red"
        />
      </li>
      <li>
        <Badge
          href={site.deckPads}
          icon={<LayoutGrid className="size-3.5" aria-hidden="true" />}
          label="Press the"
          value="pads"
          tone="mint"
        />
      </li>
      <li>
        <Badge
          href="#how-it-works"
          icon={<Smartphone className="size-3.5" aria-hidden="true" />}
          label="Install"
          value="as an app"
          tone="ink"
        />
      </li>
      <li>
        <Badge
          href={site.github}
          external
          icon={<Download className="size-3.5" aria-hidden="true" />}
          label="Source"
          value="on GitHub"
          tone="red"
        />
      </li>
    </ul>
  )
}
