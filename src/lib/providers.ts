import CryptoJS from 'crypto-js';
import { StreamQuality } from '@/types/music';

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
  source: 'ytmusic' | 'jiosaavn';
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

export function normalizeMatch(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanQuerySegment(str: string): string {
  return str
    .replace(/\((?:feat\.?|ft\.?|official.*?|lyric.*?|audio.*?|video.*?|[A-Z]{2})\)/gi, '')
    .replace(/\[.*?\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNWANTED_MODIFIERS = /\b(karaoke|nightcore|slowed|reverb|sped up|instrumental|8d audio|lofi flip)\b/i;

export function isTrackMatch(
  targetTitle: string,
  targetArtist: string,
  candTitle: string,
  candArtist: string
): boolean {
  // Reject karaoke/slowed/nightcore covers unless explicitly requested in targetTitle
  if (UNWANTED_MODIFIERS.test(candTitle) && !UNWANTED_MODIFIERS.test(targetTitle)) {
    return false;
  }

  const t1 = normalizeMatch(targetTitle);
  const t2 = normalizeMatch(candTitle);
  if (!t1 || !t2) return false;
  const titleMatch = t1 === t2 || t1.includes(t2) || t2.includes(t1);
  if (!titleMatch) return false;

  const a1 = normalizeMatch(cleanQuerySegment(targetArtist).split(/[,&]/)[0] || '');
  const a2 = normalizeMatch(candArtist);
  if (!a1 || a1 === 'artist' || a1 === 'unknown artist') return true;
  return a2.includes(a1) || a1.includes(a2.split(' ')[0] || '');
}

export function applySaavnBitrate(
  url: string,
  quality: StreamQuality = 'balanced',
  has320 = true
): string {
  const targetRate =
    quality === 'saver' ? '96' : quality === 'high' && has320 ? '320' : '160';
  return url.replace(/_(96|160|320)\.(mp4|m4a|aac|mp3)/i, `_${targetRate}.$2`);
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
    // Default to 160 kbps balanced AAC for fast startup and stall-free streaming
    return applySaavnBitrate(decrypted, 'balanced', has320);
  } catch {
    return null;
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
      signal: AbortSignal.timeout(5500),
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
