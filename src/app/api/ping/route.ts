import { NextRequest, NextResponse } from 'next/server';

/**
 * Lightweight endpoint for measuring client-to-server RTT and optional tiny on-demand throughput probes.
 */
export async function GET(request: NextRequest) {
  const bytesParam = Number(request.nextUrl.searchParams.get('bytes') || 0);
  if (Number.isFinite(bytesParam) && bytesParam > 0) {
    const size = Math.min(Math.max(1024, Math.floor(bytesParam)), 131072);
    const payload = new Uint8Array(size);
    return new NextResponse(payload, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(size),
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  }

  return NextResponse.json(
    { ok: true, serverTime: Date.now() },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
