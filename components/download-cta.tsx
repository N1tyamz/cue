import Link from 'next/link'
import { ArrowUpRight, Play } from 'lucide-react'
import { GithubMark } from '@/components/github-mark'
import { site } from '@/lib/site'

export function DownloadCta() {
  return (
    <section id="download" className="scroll-mt-20 border-t border-line px-5 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-28">
      <div className="mx-auto w-full max-w-6xl">
        <div className="@container relative isolate overflow-hidden rounded-[28px] bg-[radial-gradient(110%_100%_at_90%_0%,#df3125_0%,#c8221a_45%,#a3140d_100%)] text-cream sm:rounded-[36px]">
        <div aria-hidden="true" className="poster-grain absolute inset-0" />
        <div className="relative p-7 sm:p-12 lg:p-16">
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em]">
            <span aria-hidden="true" className="size-2 rounded-[2px] bg-cream" />
            Free · Open source · MIT
          </p>

          <h2 className="mt-5 max-w-4xl text-balance font-display text-[clamp(2.75rem,8.2cqw,7rem)] leading-[0.92]">
            Give the phone in your drawer a job.
          </h2>

          <p className="mt-6 max-w-xl text-base leading-relaxed sm:text-lg">
            The deck is live on this site. Open it on the old phone in your drawer, add it to your
            home screen, and prop it next to your keyboard. It takes about a minute.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href={site.deck}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-cream px-6 py-3.5 text-[15px] font-semibold text-ink transition hover:bg-[#fffdf7] focus-visible:outline-ink"
            >
              <Play className="size-[18px] fill-current" aria-hidden="true" />
              Open the live deck
            </Link>
            <a
              href={site.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-3 rounded-full border border-cream/35 px-6 py-3.5 text-[15px] font-semibold text-cream transition hover:border-cream hover:bg-cream/10"
            >
              <GithubMark className="size-[18px]" />
              Get the source
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-cream">
            <a
              href={site.github}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2.5 font-semibold underline decoration-cream/35 underline-offset-4 transition hover:decoration-cream"
            >
              Star Cue on GitHub
              <ArrowUpRight
                className="size-4 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <span className="text-cream/80">Runs in your browser · Installable on Android · No account</span>
          </div>
        </div>
        </div>
      </div>
    </section>
  )
}
