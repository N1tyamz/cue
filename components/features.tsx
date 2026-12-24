import { features } from '@/lib/site'

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-3xl">
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-[2px] bg-brand" />
            What&apos;s on the deck
          </p>
          <h2 className="mt-4 text-balance text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
            Everything your desk touches, within thumb reach.
          </h2>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-[28px] border border-line bg-line sm:grid-cols-2">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <article
                key={feature.title}
                className="group bg-background p-7 transition-colors duration-300 hover:bg-surface sm:p-9"
              >
                <div className="flex items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[14px] border border-line bg-surface text-brand transition-colors duration-300 group-hover:border-brand group-hover:bg-brand group-hover:text-cream">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold tracking-[-0.01em]">{feature.title}</h3>
                </div>
                <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
