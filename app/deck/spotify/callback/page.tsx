import type { Metadata } from 'next'
import { SpotifyCallback } from '@/components/deck/spotify-callback'

export const metadata: Metadata = {
  title: 'Cue — Spotify sign-in',
  robots: { index: false },
}

type SpotifyCallbackPageProps = {
  searchParams: Promise<{ code?: string; state?: string; error?: string }>
}

export default async function SpotifyCallbackPage({ searchParams }: SpotifyCallbackPageProps) {
  const params = await searchParams
  return (
    <SpotifyCallback
      code={typeof params.code === 'string' ? params.code : ''}
      state={typeof params.state === 'string' ? params.state : ''}
      error={typeof params.error === 'string' ? params.error : ''}
    />
  )
}
