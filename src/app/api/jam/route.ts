import { NextRequest, NextResponse } from 'next/server';
import {
  createJamRoom,
  getJamRoom,
  joinJamRoom,
  leaveJamRoom,
  subscribeJam,
  syncJamRoom,
} from '@/lib/jamStore';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Room code required' }, { status: 400 });
  }

  const room = getJamRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Jam room not found' }, { status: 404 });
  }

  const sinceParam = request.nextUrl.searchParams.get('since');
  const since = sinceParam !== null ? Number(sinceParam) : -1;

  // Immediate return if client is behind or requesting snapshot
  if (since < 0 || room.version > since || request.nextUrl.searchParams.get('poll') === '1') {
    return NextResponse.json(
      { room, serverNow: Date.now() },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Instant HTTP long-polling: resolves the millisecond state changes (or after 20s heartbeat)
  const latestRoom = await new Promise<typeof room>((resolve) => {
    let settled = false;
    let unsubscribe = () => {};

    const done = (r: typeof room) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsubscribe();
      request.signal.removeEventListener('abort', onAbort);
      resolve(r);
    };

    const onAbort = () => done(getJamRoom(code) || room);
    const timer = setTimeout(() => done(getJamRoom(code) || room), 20000);

    request.signal.addEventListener('abort', onAbort, { once: true });

    unsubscribe = subscribeJam(code, (updated) => {
      if (updated.version > since) {
        done(updated);
      }
    });

    // Re-check after subscribing to avoid race condition
    const current = getJamRoom(code);
    if (current && current.version > since) {
      done(current);
    }
  });

  return NextResponse.json(
    { room: latestRoom, serverNow: Date.now() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body?.action;

    if (action === 'create') {
      const room = createJamRoom({
        clientId: String(body.clientId || 'host'),
        clientName: String(body.clientName || 'Host'),
        track: body.track || null,
        queue: Array.isArray(body.queue) ? body.queue : [],
        currentIndex: Number(body.currentIndex ?? -1),
        isPlaying: Boolean(body.isPlaying),
        position: Number(body.position || 0),
      });
      return NextResponse.json({ room, serverNow: Date.now() });
    }

    if (action === 'join') {
      const code = String(body.code || '').trim();
      const room = joinJamRoom(
        code,
        String(body.clientId || 'guest'),
        String(body.clientName || 'Guest')
      );
      if (!room) {
        return NextResponse.json(
          { error: 'Jam room not found or expired' },
          { status: 404 }
        );
      }
      return NextResponse.json({ room, serverNow: Date.now() });
    }

    if (action === 'leave') {
      leaveJamRoom(String(body.code || ''), String(body.clientId || ''));
      return NextResponse.json({ ok: true, serverNow: Date.now() });
    }

    if (action === 'sync') {
      const room = syncJamRoom({
        code: String(body.code || ''),
        clientId: String(body.clientId || ''),
        clientName: String(body.clientName || 'Listener'),
        track: body.track,
        queue: body.queue,
        currentIndex: body.currentIndex,
        isPlaying: body.isPlaying,
        position: body.position,
      });
      if (!room) {
        return NextResponse.json(
          { error: 'Jam room not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({ room, serverNow: Date.now() });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('Jam API error:', err);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
