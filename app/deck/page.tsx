import type { Metadata, Viewport } from 'next'
import { DeckApp } from '@/components/deck/deck-app'
import { isDeckView } from '@/components/deck/nav'

const title = 'Cue — Live deck'
const description =
  'The Cue control deck, running live in your browser: a four-stem multitouch mixer, macro pads, scenes, lamps and widgets, all synthesized on-device.'

export const metadata: Metadata = {
  title,
  description,
  applicationName: 'Cue',
  manifest: '/deck/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Cue',
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'Cue',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  colorScheme: 'dark',
  themeColor: '#141312',
}

type DeckPageProps = {
  searchParams: Promise<{ embed?: string; view?: string; room?: string }>
}

export default async function DeckPage({ searchParams }: DeckPageProps) {
  const params = await searchParams
  const embed = params.embed === '1'
  const initialView = isDeckView(params.view) ? params.view : 'deck'
  const initialRoom = typeof params.room === 'string' && params.room.length > 0 ? params.room : undefined

  return <DeckApp embed={embed} initialView={initialView} initialRoom={initialRoom} />
}
