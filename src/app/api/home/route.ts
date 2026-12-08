import { NextResponse } from 'next/server';
import { getInnertube } from '@/lib/innertube';
import {
  CatalogTrackItem,
  searchJioSaavn,
  searchMonochrome,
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
  limit = 12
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

async function fetchFallbackSection(
  query: string,
  limit = 12
): Promise<CatalogTrackItem[]> {
  const [saavn, mono] = await Promise.all([
    searchJioSaavn(query, limit),
    searchMonochrome(query, limit),
  ]);
  const combined = [...saavn, ...mono].map(({ rawStreamUrl: _, ...t }) => {
    void _;
    return t;
  });
  return combined.slice(0, limit);
}

export async function GET() {
  try {
    let feedTracks: HomeTrack[] = [];

    try {
      const yt = await getInnertube();
      const home = await yt.music.getHomeFeed();
      const firstSongSection = home.sections?.find(
        (s) =>
          'contents' in s &&
          Array.isArray(s.contents) &&
          s.contents.some((c: unknown) => {
            const item = c as YTFeedItem;
            return Boolean(item?.id && !item.id.startsWith('VL'));
          })
      );
      if (
        firstSongSection &&
        'contents' in firstSongSection &&
        Array.isArray(firstSongSection.contents)
      ) {
        feedTracks = (firstSongSection.contents as unknown as YTFeedItem[])
          .map(mapYTTrack)
          .filter((t): t is HomeTrack => t !== null)
          .slice(0, 16);
      }
    } catch {
      // ignore and fall back to search/provider sections
    }

    const [ytQuick, ytGlobal, ytChill] = await Promise.all([
      feedTracks.length >= 6
        ? Promise.resolve(feedTracks)
        : fetchSongSection('top hits 2025', 14),
      fetchSongSection('global top 50 pop hits', 12),
      fetchSongSection('chill lofi late night vibes', 12),
    ]);

    const [quickPicks, globalHits, chillVibes] = await Promise.all([
      ytQuick.length > 0
        ? Promise.resolve(ytQuick)
        : fetchFallbackSection('trending hits', 12),
      ytGlobal.length > 0
        ? Promise.resolve(ytGlobal)
        : fetchFallbackSection('blinding lights', 12),
      ytChill.length > 0
        ? Promise.resolve(ytChill)
        : fetchFallbackSection('chill lofi', 12),
    ]);

    return NextResponse.json({
      heroSlides: quickPicks.slice(0, 5),
      quickPicks: quickPicks.slice(0, 12),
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
    });
  } catch (err) {
    console.error('Home API error:', err);
    return NextResponse.json(
      { heroSlides: [], quickPicks: [], globalHits: [], chillVibes: [], moods: [] },
      { status: 200 }
    );
  }
}
