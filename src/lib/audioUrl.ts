import { StreamQuality, Track } from '@/types/music';

/**
 * Resolves the playable stream URL for a track, rewriting legacy Monochrome FLAC URLs
 * saved in browser storage and appending the user's selected audio quality tier.
 */
export function getPlayableAudioUrl(
  track: Pick<Track, 'audioUrl' | 'title' | 'artist' | 'source'>,
  quality: StreamQuality = 'balanced'
): string {
  if (track.source === 'local' || track.audioUrl.startsWith('blob:')) {
    return track.audioUrl;
  }

  let url = track.audioUrl;
  if (url.includes('provider=monochrome') && track.title) {
    url = `/api/stream?provider=auto&title=${encodeURIComponent(
      track.title
    )}&artist=${encodeURIComponent(track.artist || '')}`;
  }

  if (url.startsWith('/api/stream') && !url.includes('quality=')) {
    const sep = url.includes('?') ? '&' : '?';
    url = `${url}${sep}quality=${encodeURIComponent(quality)}`;
  }
  return url;
}
