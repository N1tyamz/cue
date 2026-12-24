import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Anton, Inter_Tight } from 'next/font/google'
import './globals.css'

const interTight = Inter_Tight({
  subsets: ['latin'],
  variable: '--font-inter-tight',
  display: 'swap',
})

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
  display: 'swap',
})

const title = 'Cue — Turn your old Android into a desktop control deck'
const description =
  'Cue is a free, open-source control deck that turns an old phone or tablet into a four-stem mixer, macro pad and widget board. It runs live in your browser, installs as an app, and needs no account.'

// Set NEXT_PUBLIC_SITE_URL to your custom domain; on Vercel the production and
// preview URLs are used automatically so link previews resolve correctly.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: 'Cue',
  keywords: [
    'open source',
    'control deck',
    'macro pad',
    'Android',
    'stream deck alternative',
    'desk widgets',
    'macOS',
    'Windows',
    'Linux',
  ],
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'Cue',
    images: [
      {
        url: '/og.jpg',
        width: 1200,
        height: 630,
        alt: 'Cue — the open-source control deck that gives your old Android a better job.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og.jpg'],
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
  themeColor: '#141312',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${interTight.variable} ${anton.variable} bg-background`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
