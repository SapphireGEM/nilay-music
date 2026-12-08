import { NextRequest, NextResponse } from 'next/server';

interface LrcLibRecord {
  id: number;
  trackName?: string;
  artistName?: string;
  plainLyrics?: string;
  syncedLyrics?: string;
}

interface ParsedLine {
  time: number;
  text: string;
}

function parseLrc(lrc: string): ParsedLine[] {
  const lines: ParsedLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lrc.split('\n')) {
    const matches = Array.from(rawLine.matchAll(regex));
    if (matches.length === 0) continue;
    const text = rawLine.replace(regex, '').trim();
    if (!text) continue;

    for (const m of matches) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const msRaw = m[3] || '0';
      const ms = Number(msRaw.padEnd(3, '0').slice(0, 3)) / 1000;
      lines.push({
        time: min * 60 + sec + ms,
        text,
      });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export async function GET(request: NextRequest) {
  const title = request.nextUrl.searchParams.get('title')?.trim() || '';
  const artist = request.nextUrl.searchParams.get('artist')?.trim() || '';
  const duration = request.nextUrl.searchParams.get('duration')?.trim() || '';

  if (!title) {
    return NextResponse.json({
      synced: false,
      lines: [],
      plain: '',
      source: 'none',
    });
  }

  const cleanTitle = title.replace(/\s*\(.*?\)\s*/g, '').replace(/\s*\[.*?\]\s*/g, '').trim();
  const primaryArtist = artist.split(/[,&]/)[0]?.trim() || '';

  try {
    // 1. Try exact match on lrclib.net
    const params = new URLSearchParams({
      track_name: cleanTitle || title,
      artist_name: primaryArtist || artist,
    });
    if (duration && Number(duration) > 0) {
      params.set('duration', String(Math.round(Number(duration))));
    }

    let record: LrcLibRecord | null = null;

    const exactRes = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      headers: { 'User-Agent': 'MochyMusicWeb/1.0' },
      next: { revalidate: 3600 },
    });

    if (exactRes.ok) {
      record = (await exactRes.json()) as LrcLibRecord;
    }

    // 2. Fallback to lrclib search if exact get didn't return synced lyrics
    if (!record?.syncedLyrics && !record?.plainLyrics) {
      const searchRes = await fetch(
        `https://lrclib.net/api/search?q=${encodeURIComponent(
          `${cleanTitle} ${primaryArtist}`.trim()
        )}`,
        {
          headers: { 'User-Agent': 'MochyMusicWeb/1.0' },
          next: { revalidate: 3600 },
        }
      );
      if (searchRes.ok) {
        const list = (await searchRes.json()) as LrcLibRecord[];
        record =
          list.find((r) => Boolean(r.syncedLyrics)) ||
          list.find((r) => Boolean(r.plainLyrics)) ||
          null;
      }
    }

    if (!record) {
      return NextResponse.json({
        synced: false,
        lines: [],
        plain: '',
        source: 'LRCLIB (Not Found)',
      });
    }

    if (record.syncedLyrics) {
      const lines = parseLrc(record.syncedLyrics);
      return NextResponse.json({
        synced: lines.length > 0,
        lines,
        plain: record.plainLyrics || lines.map((l) => l.text).join('\n'),
        source: 'LRCLIB Synced',
      });
    }

    return NextResponse.json({
      synced: false,
      lines: [],
      plain: record.plainLyrics || '',
      source: 'LRCLIB Plain',
    });
  } catch (err) {
    console.warn('Lyrics API error:', err);
    return NextResponse.json({
      synced: false,
      lines: [],
      plain: '',
      source: 'Error',
    });
  }
}
