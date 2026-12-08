import CryptoJS from 'crypto-js';

const SAAVN_KEY = CryptoJS.enc.Utf8.parse('38346591');
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

export interface CatalogTrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
  source: 'ytmusic' | 'jiosaavn' | 'monochrome';
  videoId?: string;
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

function normalizeMatch(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isTrackMatch(
  targetTitle: string,
  targetArtist: string,
  candTitle: string,
  candArtist: string
): boolean {
  const t1 = normalizeMatch(targetTitle);
  const t2 = normalizeMatch(candTitle);
  if (!t1 || !t2) return false;
  const titleMatch = t1 === t2 || t1.includes(t2) || t2.includes(t1);
  if (!titleMatch) return false;

  const a1 = normalizeMatch(targetArtist.split(/[,&]/)[0] || '');
  const a2 = normalizeMatch(candArtist);
  if (!a1 || a1 === 'artist' || a1 === 'unknown artist') return true;
  return a2.includes(a1) || a1.includes(a2.split(' ')[0] || '');
}

function decryptSaavnUrl(encrypted: string, has320: boolean): string | null {
  try {
    const decrypted = CryptoJS.DES.decrypt(
      {
        ciphertext: CryptoJS.enc.Base64.parse(encrypted.trim()),
      } as CryptoJS.lib.CipherParams,
      SAAVN_KEY,
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
    ).toString(CryptoJS.enc.Utf8);

    if (!decrypted.startsWith('http')) return null;
    if (has320) {
      return decrypted.replace(/_(96|160)\.(mp4|m4a|aac|mp3)/i, '_320.$2');
    }
    return decrypted.replace(/_96\.(mp4|m4a|aac|mp3)/i, '_160.$2');
  } catch {
    return null;
  }
}

export async function searchMonochrome(
  query: string,
  limit = 8
): Promise<Array<CatalogTrackItem & { rawStreamUrl: string }>> {
  try {
    const url = `https://tracks.monochrome.st/search/tracks?q=${encodeURIComponent(
      query
    )}&limit=${limit}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.tracks) ? data.tracks : [];

    const out: Array<CatalogTrackItem & { rawStreamUrl: string }> = [];
    for (const t of list) {
      if (t.playable === false) continue;
      const id = String(t.trackId || t.id || '');
      if (!id || !t.title) continue;

      const rawStreamUrl = `https://tracks.monochrome.st/track/${id}`;
      const artwork = t.artwork
        ? `/api/image?url=${encodeURIComponent(String(t.artwork))}`
        : '';
      const rawDuration = Number(t.duration || 0);
      const duration =
        rawDuration > 10000 ? Math.round(rawDuration / 1000) : rawDuration;

      out.push({
        id: `mono-${id}`,
        title: String(t.title),
        artist: Array.isArray(t.artistNames)
          ? t.artistNames.join(', ')
          : 'Unknown Artist',
        album: String(t.albumTitle || t.releaseTitle || 'Single'),
        duration,
        coverUrl: artwork,
        audioUrl: `/api/stream?provider=monochrome&id=${encodeURIComponent(id)}`,
        source: 'monochrome',
        rawStreamUrl,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function searchJioSaavn(
  query: string,
  limit = 10
): Promise<Array<CatalogTrackItem & { rawStreamUrl: string }>> {
  try {
    const url = `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=android&p=1&n=${limit}&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        Cookie: 'explicit_content=1',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];

    const tracks: Array<CatalogTrackItem & { rawStreamUrl: string }> = [];
    for (const song of results) {
      const more = song?.more_info;
      const encrypted = more?.encrypted_media_url;
      if (!encrypted) continue;

      const has320 = String(more?.['320kbps']).toLowerCase() === 'true';
      const rawUrl = decryptSaavnUrl(encrypted, has320);
      if (!rawUrl) continue;

      const primaryArtists = Array.isArray(more?.artistMap?.primary_artists)
        ? more.artistMap.primary_artists.map((a: { name?: string }) =>
            unescapeHtml(a.name || '')
          )
        : [];
      const artist =
        primaryArtists.filter(Boolean).join(', ') ||
        unescapeHtml(song?.subtitle || 'Unknown Artist');

      const rawCoverUrl = String(song?.image || '').replace(
        /150x150|50x50/g,
        '500x500'
      );
      const coverUrl = rawCoverUrl
        ? `/api/image?url=${encodeURIComponent(rawCoverUrl)}`
        : '';

      tracks.push({
        id: `saavn-${song.id}`,
        title: unescapeHtml(song.title || 'Unknown'),
        artist,
        album: unescapeHtml(more?.album || 'Single'),
        duration: Number(more?.duration || 0),
        coverUrl,
        audioUrl: `/api/stream?provider=saavn&url=${encodeURIComponent(rawUrl)}`,
        source: 'jiosaavn',
        rawStreamUrl: rawUrl,
      });
    }
    return tracks;
  } catch {
    return [];
  }
}
