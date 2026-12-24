import { steps } from '@/lib/site'

export function Steps() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              <span aria-hidden="true" className="size-2 rounded-[2px] bg-brand" />
              How it works
            </p>
            <h2 className="mt-4 text-balance text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
              Three steps. About a minute.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            No cables, no developer mode, no root. If it can open a browser, it can run Cue.
          </p>
        </div>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-[28px] border border-line bg-line md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.number} className="flex flex-col bg-surface p-7 sm:p-9">
              <span aria-hidden="true" className="font-display text-[3.5rem] leading-none text-brand">
                {step.number}
              </span>
              <h3 className="mt-6 text-xl font-semibold tracking-[-0.015em]">{step.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
