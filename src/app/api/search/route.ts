import { NextRequest, NextResponse } from 'next/server';
import { getInnertube } from '@/lib/innertube';
import {
  CatalogTrackItem,
  searchJioSaavn,
  searchMonochrome,
} from '@/lib/providers';

interface YTMusicItem {
  id?: string;
  title?: string;
  artists?: Array<{ name?: string }>;
  author?: { name?: string };
  album?: { name?: string };
  duration?: { seconds?: number };
  thumbnail?: { contents?: Array<{ url?: string }> };
  thumbnails?: Array<{ url?: string }>;
}

async function searchYouTubeMusic(query: string): Promise<CatalogTrackItem[]> {
  try {
    const yt = await getInnertube();
    const search = await yt.music.search(query, { type: 'song' });

    const shelfItems =
      (search as unknown as { songs?: { contents?: YTMusicItem[] } }).songs
        ?.contents ||
      (
        search as unknown as {
          contents?: Array<{ contents?: YTMusicItem[] }>;
        }
      ).contents?.[0]?.contents ||
      [];

    const tracks: CatalogTrackItem[] = [];
    for (const item of shelfItems.slice(0, 12)) {
      if (!item?.id || !item?.title) continue;

      const artist =
        item.artists?.map((a) => a.name).filter(Boolean).join(', ') ||
        item.author?.name ||
        'Unknown Artist';

      const thumbList = item.thumbnail?.contents || item.thumbnails || [];
      const rawThumb =
        thumbList[thumbList.length - 1]?.url || thumbList[0]?.url || '';
      const sizedThumb = rawThumb.replace(/=w\d+-h\d+/g, '=w544-h544');
      const coverUrl = sizedThumb
        ? `/api/image?url=${encodeURIComponent(sizedThumb)}`
        : '';

      tracks.push({
        id: `yt-${item.id}`,
        title: item.title,
        artist,
        album: item.album?.name || 'YouTube Music',
        duration: item.duration?.seconds || 0,
        coverUrl,
        audioUrl: `/api/stream?provider=yt&id=${encodeURIComponent(
          item.id
        )}&title=${encodeURIComponent(item.title)}&artist=${encodeURIComponent(
          artist
        )}`,
        source: 'ytmusic',
        videoId: item.id,
      });
    }
    return tracks;
  } catch (err) {
    console.warn('YouTube Music search error:', err);
    return [];
  }
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim();
  if (!query) {
    return NextResponse.json({ tracks: [] });
  }

  const [monoTracks, saavnTracks, ytTracks] = await Promise.all([
    searchMonochrome(query, 8),
    searchJioSaavn(query, 10),
    searchYouTubeMusic(query),
  ]);

  const merged: CatalogTrackItem[] = [];
  const maxLen = Math.max(
    monoTracks.length,
    saavnTracks.length,
    ytTracks.length
  );
  for (let i = 0; i < maxLen; i++) {
    if (i < saavnTracks.length) {
      const { rawStreamUrl: _, ...rest } = saavnTracks[i];
      void _;
      merged.push(rest);
    }
    if (i < monoTracks.length) {
      const { rawStreamUrl: _, ...rest } = monoTracks[i];
      void _;
      merged.push(rest);
    }
    if (i < ytTracks.length) merged.push(ytTracks[i]);
  }

  return NextResponse.json({ tracks: merged });
}
