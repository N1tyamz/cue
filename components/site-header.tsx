import Link from 'next/link'
import { Play } from 'lucide-react'
import { GithubMark } from '@/components/github-mark'
import { LogoMark } from '@/components/logo'
import { site } from '@/lib/site'

const links: Array<{ href: string; label: string; route?: boolean }> = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: site.deck, label: 'Live deck', route: true },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="#top"
          className="flex items-center gap-2.5 rounded-full text-[17px] font-bold tracking-tight"
        >
          <LogoMark className="size-6" />
          <span>{site.name}</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-muted-foreground sm:flex">
          {links.map((link) =>
            link.route ? (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={site.github}
            target="_blank"
            rel="noreferrer"
            aria-label={`${site.name} on GitHub (opens in a new tab)`}
            className="grid size-10 place-items-center rounded-full border border-line text-foreground transition-colors hover:border-foreground/30 hover:bg-surface"
          >
            <GithubMark className="size-[18px]" />
          </a>
          <Link
            href={site.deck}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-cream transition hover:brightness-110"
          >
            <Play className="size-3.5 fill-current" aria-hidden="true" />
            Open deck
          </Link>
        </div>
      </div>
    </header>
  )
}
