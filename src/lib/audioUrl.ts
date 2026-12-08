import { Track } from '@/types/music';

/**
 * Rewrites legacy Monochrome FLAC URLs saved in local browser storage to the
 * compressed auto-matched stream endpoint so persisted tracks keep playing without FLAC.
 */
export function getPlayableAudioUrl(
  track: Pick<Track, 'audioUrl' | 'title' | 'artist'>
): string {
  if (track.audioUrl.includes('provider=monochrome') && track.title) {
    return `/api/stream?provider=auto&title=${encodeURIComponent(
      track.title
    )}&artist=${encodeURIComponent(track.artist || '')}`;
  }
  return track.audioUrl;
}
