import { NextRequest, NextResponse } from 'next/server';
import { getInnertube } from '@/lib/innertube';
import { isTrackMatch, searchJioSaavn } from '@/lib/providers';

const IOS_USER_AGENT =
  'com.google.ios.youtube/19.29.1 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)';
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const CHUNK_SIZE = 512 * 1024;

interface ResolvedStreamTarget {
  url: string;
  kind: 'yt' | 'saavn';
  expiresAt: number;
}

const resolvedCache = new Map<string, ResolvedStreamTarget>();

async function resolveYouTubeMediaUrl(
  videoId: string,
  mediaType: 'audio' | 'video'
): Promise<string | null> {
  const cacheKey = `yt:${mediaType}:${videoId}`;
  const cached = resolvedCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  try {
    const yt = await getInnertube();
    const info = await yt.getBasicInfo(videoId, { client: 'IOS' });

    if (mediaType === 'video') {
      const mp4Adaptive =
        info.streaming_data?.adaptive_formats?.find(
          (f) =>
            f.has_video &&
            f.mime_type?.includes('video/mp4') &&
            Boolean(f.url) &&
            (f.quality_label === '720p' ||
              f.quality_label === '480p' ||
              f.quality_label === '1080p')
        ) ||
        info.streaming_data?.adaptive_formats?.find(
          (f) =>
            f.has_video && f.mime_type?.includes('video/mp4') && Boolean(f.url)
        );

      if (mp4Adaptive?.url) {
        resolvedCache.set(cacheKey, {
          url: mp4Adaptive.url,
          kind: 'yt',
          expiresAt: Date.now() + 10 * 60 * 1000,
        });
        return mp4Adaptive.url;
      }
      return null;
    }

    const format = info.chooseFormat({ type: 'audio', quality: 'best' });
    if (format?.url) {
      resolvedCache.set(cacheKey, {
        url: format.url,
        kind: 'yt',
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      return format.url;
    }
  } catch (err) {
    console.error('Failed to resolve YT stream:', err);
  }
  return null;
}

async function resolveSaavnMatch(
  title: string,
  artist: string
): Promise<ResolvedStreamTarget | null> {
  if (!title) return null;
  const q = `${title} ${artist === 'Artist' ? '' : artist}`.trim();
  const saavnResults = await searchJioSaavn(q, 5);
  const saavnMatch = saavnResults.find((t) =>
    isTrackMatch(title, artist, t.title, t.artist)
  );
  if (!saavnMatch) return null;
  return {
    url: saavnMatch.rawStreamUrl,
    kind: 'saavn',
    expiresAt: Date.now() + 30 * 60 * 1000,
  };
}

async function resolveFullAudioForYt(
  videoId: string,
  title: string,
  artist: string
): Promise<ResolvedStreamTarget | null> {
  const key = `full:${videoId}`;
  const cached = resolvedCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const saavnTarget = await resolveSaavnMatch(title, artist);
  if (saavnTarget) {
    resolvedCache.set(key, saavnTarget);
    return saavnTarget;
  }

  const ytUrl = await resolveYouTubeMediaUrl(videoId, 'audio');
  if (!ytUrl) return null;
  const fallback: ResolvedStreamTarget = {
    url: ytUrl,
    kind: 'yt',
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  resolvedCache.set(key, fallback);
  return fallback;
}

async function resolveAutoAudio(
  title: string,
  artist: string
): Promise<{ target: ResolvedStreamTarget; ytId: string | null } | null> {
  const key = `auto:${title.toLowerCase()}:${artist.toLowerCase()}`;
  const cached = resolvedCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { target: cached, ytId: null };
  }

  const saavnTarget = await resolveSaavnMatch(title, artist);
  if (saavnTarget) {
    resolvedCache.set(key, saavnTarget);
    return { target: saavnTarget, ytId: null };
  }

  try {
    const yt = await getInnertube();
    const q = `${title} ${artist === 'Artist' ? '' : artist}`.trim();
    const search = await yt.music.search(q, { type: 'song' });
    const songs =
      (search as unknown as { songs?: { contents?: Array<{ id?: string }> } }).songs
        ?.contents ||
      (search as unknown as { contents?: Array<{ contents?: Array<{ id?: string }> }> })
        .contents?.[0]?.contents ||
      [];
    const videoId = songs.find((s) => Boolean(s?.id))?.id;
    if (videoId) {
      const ytUrl = await resolveYouTubeMediaUrl(videoId, 'audio');
      if (ytUrl) {
        const target: ResolvedStreamTarget = {
          url: ytUrl,
          kind: 'yt',
          expiresAt: Date.now() + 10 * 60 * 1000,
        };
        resolvedCache.set(key, target);
        return { target, ytId: videoId };
      }
    }
  } catch {
    // ignore fallback error
  }
  return null;
}

async function lookupMusicVideoId(query: string): Promise<string | null> {
  try {
    const yt = await getInnertube();
    const res = await yt.search(`${query} official music video`, {
      type: 'video',
    });
    const first = res.videos?.[0] as unknown as { id?: string } | undefined;
    return first?.id || null;
  } catch {
    return null;
  }
}

function isAllowedSaavnUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.saavncdn.com') ||
        parsed.hostname === 'saavncdn.com')
    );
  } catch {
    return false;
  }
}

function parseRangeHeader(
  rangeHeader: string | null
): { start: number; end: number | null } | null {
  if (!rangeHeader) return null;
  const match = /^bytes=(\d+)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;
  const start = Number(match[1]);
  const end = match[2] ? Number(match[2]) : null;
  if (!Number.isFinite(start) || start < 0) return null;
  return { start, end };
}

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get('provider');
  const mediaType =
    request.nextUrl.searchParams.get('type') === 'video' ? 'video' : 'audio';
  const lookupQuery = request.nextUrl.searchParams.get('q')?.trim();
  const title = request.nextUrl.searchParams.get('title')?.trim() || '';
  const artist = request.nextUrl.searchParams.get('artist')?.trim() || '';

  let target: ResolvedStreamTarget | null = null;
  let resolvedId: string | null = null;

  if (provider === 'saavn') {
    const url = request.nextUrl.searchParams.get('url')?.trim();
    if (!url || !isAllowedSaavnUrl(url)) {
      return NextResponse.json({ error: 'Invalid stream url' }, { status: 400 });
    }
    target = { url, kind: 'saavn', expiresAt: Date.now() + 3600_000 };
  } else if (provider === 'auto') {
    if (!title) {
      return NextResponse.json({ error: 'Missing track title' }, { status: 400 });
    }
    const auto = await resolveAutoAudio(title, artist);
    if (auto) {
      target = auto.target;
      resolvedId = auto.ytId;
    }
  } else if (provider === 'yt') {
    let id = request.nextUrl.searchParams.get('id')?.trim() || '';
    if (mediaType === 'video' && lookupQuery && !id) {
      id = (await lookupMusicVideoId(lookupQuery)) || '';
    }
    if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return NextResponse.json({ error: 'Invalid video id' }, { status: 400 });
    }
    resolvedId = id;

    if (mediaType === 'video') {
      let vUrl = await resolveYouTubeMediaUrl(id, 'video');
      if (!vUrl && lookupQuery) {
        const mvId = await lookupMusicVideoId(lookupQuery);
        if (mvId) {
          resolvedId = mvId;
          vUrl = await resolveYouTubeMediaUrl(mvId, 'video');
        }
      }
      if (vUrl) {
        target = { url: vUrl, kind: 'yt', expiresAt: Date.now() + 600_000 };
      }
    } else {
      target = await resolveFullAudioForYt(id, title, artist);
    }
  } else {
    return NextResponse.json(
      { error: 'Unsupported provider' },
      { status: 400 }
    );
  }

  if (!target) {
    return NextResponse.json({ error: 'Stream unavailable' }, { status: 404 });
  }

  const ua = target.kind === 'yt' ? IOS_USER_AGENT : DESKTOP_USER_AGENT;
  const parsedRange = parseRangeHeader(request.headers.get('range'));

  const fetchUpstream = async (rangeStr: string | null): Promise<Response> => {
    const hdrs: Record<string, string> = { 'User-Agent': ua };
    if (rangeStr) hdrs['Range'] = rangeStr;

    let res = await fetch(target!.url, { headers: hdrs });
    if (
      target!.kind === 'yt' &&
      resolvedId &&
      (res.status === 403 || res.status === 404)
    ) {
      resolvedCache.delete(`yt:${mediaType}:${resolvedId}`);
      const fresh = await resolveYouTubeMediaUrl(resolvedId, mediaType);
      if (fresh) {
        target!.url = fresh;
        res = await fetch(target!.url, { headers: hdrs });
      }
    }
    return res;
  };

  try {
    if (parsedRange) {
      const { start, end } = parsedRange;
      const boundedRange =
        target.kind === 'yt'
          ? `bytes=${start}-${
              end !== null
                ? Math.min(end, start + CHUNK_SIZE - 1)
                : start + CHUNK_SIZE - 1
            }`
          : `bytes=${start}-${end !== null ? end : ''}`;

      const upstream = await fetchUpstream(boundedRange);

      if (!upstream.ok && upstream.status !== 206) {
        return NextResponse.json(
          { error: `Upstream returned ${upstream.status}` },
          { status: upstream.status }
        );
      }

      const headers = new Headers();
      for (const h of [
        'content-type',
        'content-length',
        'content-range',
        'accept-ranges',
      ]) {
        const val = upstream.headers.get(h);
        if (val) headers.set(h, val);
      }
      if (!headers.has('accept-ranges')) headers.set('accept-ranges', 'bytes');
      headers.set('cache-control', 'no-store');

      return new NextResponse(upstream.body, {
        status: upstream.status,
        headers,
      });
    }

    // Non-range request
    const upstream = await fetchUpstream(
      target.kind === 'yt' ? `bytes=0-${CHUNK_SIZE - 1}` : null
    );
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream returned ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const headers = new Headers();
    for (const h of ['content-type', 'content-length', 'accept-ranges']) {
      const val = upstream.headers.get(h);
      if (val) headers.set(h, val);
    }
    headers.set('cache-control', 'no-store');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    console.error('Stream proxy error:', err);
    return NextResponse.json(
      { error: 'Failed to proxy media stream' },
      { status: 502 }
    );
  }
}
