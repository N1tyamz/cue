import Link from 'next/link'
import { ArrowUpRight, Play } from 'lucide-react'
import { BadgeRow } from '@/components/badges'
import { DeckPoster } from '@/components/deck-poster'
import { GithubMark } from '@/components/github-mark'
import { site } from '@/lib/site'

export function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14 lg:pb-24">
        <div className="animate-rise flex items-center justify-between gap-6 text-[13px] leading-none text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-[2px] bg-brand" />
            Open source · MIT licensed
          </span>
          <span className="hidden sm:inline">Live in your browser · Installable on Android</span>
        </div>

        <h1 className="animate-rise mt-6 text-[clamp(4.5rem,15vw,9.75rem)] font-extrabold leading-[0.8] tracking-[-0.06em] [--delay:70ms]">
          {site.name}
          <span className="text-brand">.</span>
        </h1>

        <p className="animate-rise mt-7 max-w-[48rem] text-pretty text-lg leading-relaxed text-foreground/85 sm:text-2xl sm:leading-relaxed [--delay:140ms]">
          Open-source app that turns the old Android phone or tablet in your drawer into a
          customizable control deck — a four-stem mixer, macro pads, scenes, lamps and widgets.
          It runs right here in your browser.
        </p>

        <div className="animate-rise mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 sm:mt-10 [--delay:210ms]">
          <Link
            href={site.deck}
            className="group inline-flex items-center gap-3 rounded-full bg-brand py-3 pl-5 pr-4 text-base font-semibold text-cream shadow-[0_20px_38px_-20px_rgba(211,38,27,0.95)] transition duration-200 hover:brightness-110 sm:text-lg"
          >
            <Play className="size-[18px] fill-current" aria-hidden="true" />
            Open the live deck
            <ArrowUpRight
              className="size-[18px] transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <a
            href={site.github}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-3 rounded-full border border-cream/15 bg-cream/[0.055] py-2.5 pl-4 pr-5 backdrop-blur transition duration-200 hover:border-cream/30 hover:bg-cream/[0.09]"
          >
            <GithubMark className="size-6" />
            <span className="text-base font-semibold tracking-tight sm:text-lg">{site.repoLabel}</span>
            <ArrowUpRight
              className="size-4 text-muted-foreground transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
              aria-hidden="true"
            />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>

        <div className="animate-rise mt-5 [--delay:245ms]">
          <BadgeRow />
        </div>

        <div className="animate-rise mt-10 sm:mt-14 [--delay:280ms]">
          <DeckPoster />
        </div>
      </div>
    </section>
  )
}
