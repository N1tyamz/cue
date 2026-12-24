import { DownloadCta } from '@/components/download-cta'
import { Features } from '@/components/features'
import { Hero } from '@/components/hero'
import { LiveDeck } from '@/components/live-deck'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Steps } from '@/components/steps'

export default function Page() {
  return (
    <div id="top">
      <SiteHeader />
      <main>
        <Hero />
        <Features />
        <Steps />
        <LiveDeck />
        <DownloadCta />
      </main>
      <SiteFooter />
    </div>
  )
}
