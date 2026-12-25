export const dynamic = 'force-dynamic'

/** Exposes the public PKCE Client ID at runtime so it needs no rebuild to change. */
export async function GET() {
  const clientId = (process.env.SPOTIFY_CLIENT_ID ?? '').trim()
  return Response.json(
    { clientId },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
