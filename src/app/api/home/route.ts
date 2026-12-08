import { NextResponse } from 'next/server';
import { getInnertube } from '@/lib/innertube';
import {
  CatalogTrackItem,
  normalizeMatch,
  searchJioSaavn,
} from '@/lib/providers';

interface HomeTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
  source: 'ytmusic';
  videoId: string;
}

interface YTFeedItem {
  id?: string;
  title?: string | { text?: string };
  artists?: Array<{ name?: string }>;
  author?: { name?: string };
  subtitle?: { text?: string };
  duration?: { seconds?: number };
  thumbnail?: { contents?: Array<{ url?: string }> };
  thumbnails?: Array<{ url?: string }>;
}

interface CachedHomePayload {
  data: Record<string, unknown>;
  expiresAt: number;
}

const HOME_CACHE_TTL_MS = 5 * 60 * 1000;
let homeCache: CachedHomePayload | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

function mapYTTrack(item: YTFeedItem): HomeTrack | null {
  const title =
    typeof item?.title === 'string' ? item.title : item?.title?.text;
  if (
    !item?.id ||
    !title ||
    item.id.startsWith('VL') ||
    item.id.startsWith('MPRE')
  ) {
    return null;
  }

  const artist =
    item.artists?.map((a) => a.name).filter(Boolean).join(', ') ||
    item.author?.name ||
    item.subtitle?.text?.split('•')?.[0]?.trim() ||
    'Artist';

  const thumbs = item.thumbnail?.contents || item.thumbnails || [];
  const rawThumb = thumbs[thumbs.length - 1]?.url || thumbs[0]?.url || '';
  const sizedThumb = rawThumb.replace(/=w\d+-h\d+/g, '=w544-h544');
  const coverUrl = sizedThumb
    ? `/api/image?url=${encodeURIComponent(sizedThumb)}`
    : '';

  const audioUrl = `/api/stream?provider=yt&id=${encodeURIComponent(
    item.id
  )}&title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`;

  return {
    id: `yt-${item.id}`,
    title,
    artist,
    album: 'YouTube Music',
    duration: item.duration?.seconds || 0,
    coverUrl,
    audioUrl,
    source: 'ytmusic',
    videoId: item.id,
  };
}

async function fetchSongSection(
  query: string,
  limit = 10
): Promise<HomeTrack[]> {
  try {
    const yt = await getInnertube();
    const search = await yt.music.search(query, { type: 'song' });
    const items =
      (search as unknown as { songs?: { contents?: YTFeedItem[] } }).songs
        ?.contents ||
      (
        search as unknown as {
          contents?: Array<{ contents?: YTFeedItem[] }>;
        }
      ).contents?.[0]?.contents ||
      [];

    return items
      .map(mapYTTrack)
      .filter((t): t is HomeTrack => t !== null)
      .slice(0, limit);
  } catch {
    return [];
  }
}

async function fetchSaavnSection(
  query: string,
  limit = 12
): Promise<CatalogTrackItem[]> {
  const saavn = await searchJioSaavn(query, limit);
  return saavn.slice(0, limit).map(({ rawStreamUrl: _, ...t }) => {
    void _;
    return t;
  });
}

function mergeReliableFirst(
  saavn: CatalogTrackItem[],
  yt: CatalogTrackItem[],
  limit = 12
): CatalogTrackItem[] {
  // Prioritize directly-streamable JioSaavn hits so taps start immediately without 404s,
  // followed by YouTube Music picks for variety.
  const seen = new Set<string>();
  const combined: CatalogTrackItem[] = [];
  for (const t of [...saavn, ...yt]) {
    const key = `${normalizeMatch(t.title)}::${normalizeMatch(t.artist.split(',')[0] || '')}`;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    combined.push(t);
    if (combined.length >= limit) break;
  }
  return combined;
}

export async function GET() {
  if (homeCache && homeCache.expiresAt > Date.now()) {
    return NextResponse.json(homeCache.data);
  }

  try {
    const [
      saavnQuick,
      saavnGlobal,
      saavnChill,
      ytQuick,
      ytGlobal,
      ytChill,
    ] = await Promise.all([
      fetchSaavnSection('arijit singh top hits', 10),
      fetchSaavnSection('english trending hits', 10),
      fetchSaavnSection('lofi chill hindi', 10),
      withTimeout(fetchSongSection('trending hits', 8), 4500, []),
      withTimeout(fetchSongSection('global top 50 pop hits', 8), 4500, []),
      withTimeout(fetchSongSection('chill lofi late night vibes', 8), 4500, []),
    ]);

    const quickPicks = mergeReliableFirst(saavnQuick, ytQuick, 12);
    const globalHits = mergeReliableFirst(saavnGlobal, ytGlobal, 12);
    const chillVibes = mergeReliableFirst(saavnChill, ytChill, 12);

    const data = {
      heroSlides: quickPicks.slice(0, 5),
      quickPicks,
      globalHits,
      chillVibes,
      moods: [
        { id: 'chill', name: 'Chill & Lofi', color: '#38bdf8', query: 'chill lofi beats' },
        { id: 'workout', name: 'Workout', color: '#f43f5e', query: 'high energy workout phonk' },
        { id: 'party', name: 'Party Hits', color: '#a855f7', query: 'dance party hits' },
        { id: 'romance', name: 'Romance', color: '#ec4899', query: 'romantic acoustic songs' },
        { id: 'focus', name: 'Deep Focus', color: '#10b981', query: 'ambient study focus music' },
        { id: 'indian', name: 'Desi & Bollywood', color: '#f59e0b', query: 'arijit singh top hits' },
        { id: 'rock', name: 'Rock & Indie', color: '#ef4444', query: 'indie rock classics' },
        { id: 'sleep', name: 'Night & Sleep', color: '#6366f1', query: 'soft ambient sleep rain' },
      ],
    };

    if (quickPicks.length > 0) {
      homeCache = { data, expiresAt: Date.now() + HOME_CACHE_TTL_MS };
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Home API error:', err);
    return NextResponse.json(
      { heroSlides: [], quickPicks: [], globalHits: [], chillVibes: [], moods: [] },
      { status: 200 }
    );
  }
}
