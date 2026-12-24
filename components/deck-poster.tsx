import { DeviceStage } from '@/components/device-stage'
import { LogoMark } from '@/components/logo'
import { site } from '@/lib/site'

export function DeckPoster() {
  return (
    <div className="relative rounded-[26px] border border-cream/10 bg-[linear-gradient(180deg,#4a3f3a_0%,#2b2623_36%,#181615_100%)] p-1.5 shadow-[0_44px_90px_-32px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.16)] sm:rounded-[36px] sm:p-2.5">
      <div className="rounded-[20px] border border-black/60 bg-[#0d0c0b] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:rounded-[29px] sm:p-2">
        <div className="@container relative isolate overflow-hidden rounded-[15px] bg-[radial-gradient(120%_90%_at_85%_0%,#df3125_0%,#c8221a_42%,#ae170f_100%)] text-cream sm:rounded-[23px]">
          <div aria-hidden="true" className="poster-grain absolute inset-0" />
          <div className="relative grid gap-9 p-6 sm:p-9 lg:grid-cols-[1.04fr_0.96fr] lg:items-start lg:gap-5 lg:p-11">
            <div className="flex flex-col">
              <div className="flex items-center gap-2.5">
                <LogoMark tone="red" className="size-6" />
                <span className="text-[17px] font-bold leading-none tracking-tight">{site.name}</span>
              </div>

              <h2 className="mt-7 font-display text-[clamp(3rem,9.4cqw,6.5rem)] leading-[0.9] sm:mt-10">
                Your old
                <br />
                Android
                <br />
                deserves
                <br />
                a better
                <br />
                job.
              </h2>

              <p className="mt-7 max-w-sm text-sm leading-relaxed text-cream sm:text-[15px] lg:mt-auto lg:pt-10">
                Open the deck on the phone in your drawer, add it to your home screen, and it starts
                running your mixer, your macros and your lights. No account. No cloud. Just the
                hardware you already own.
              </p>
            </div>

            <DeviceStage />
          </div>
        </div>
      </div>
    </div>
  )
}
