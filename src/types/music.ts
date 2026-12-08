export type MainTab = 'home' | 'search' | 'library' | 'settings';

export type PlayerStyle =
  | 'flagship'
  | 'turntable'
  | 'video'
  | 'ipod'
  | 'poster'
  | 'timeline'
  | 'lyrics'
  | 'bedside'
  | 'bedside_tiles';

export type HomeStyle = 'mochyy' | 'listen_now' | 'hop_in';
export type CoverRounding = 'square' | 'soft' | 'rounded' | 'pill';
export type BlurLevel = 'off' | 'low' | 'high';
export type LyricsStyle = 'glow' | 'soft' | 'terminal';
export type RepeatMode = 'off' | 'all' | 'one';
export type StreamQuality = 'saver' | 'balanced' | 'high';

export type PlaybackStatus =
  | 'idle'
  | 'connecting'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'error';

export interface NetworkTelemetry {
  status: PlaybackStatus;
  latencyMs: number | null;
  pingMs: number | null;
  trackStartMs: number | null;
  speedMbps: number | null;
  connectionType: string | null;
  bufferedAheadSec: number;
  bufferedPercent: number;
  waitingSeconds: number;
  errorMessage: string | null;
}

export type ReverbPreset =
  | 'room'
  | 'studio'
  | 'bathroom'
  | 'plate'
  | 'hall'
  | 'cathedral'
  | 'stadium'
  | 'dream';

export type LoudnessPreset = 'gentle' | 'punchy' | 'night' | 'max';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  coverUrl: string;
  audioUrl: string;
  source: 'local' | 'ytmusic' | 'jiosaavn';
  videoId?: string;
  addedAt?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  tracks: Track[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  track: Track;
  playedAt: number;
  playCount: number;
  listenedSeconds: number;
}

export interface EqBand {
  frequency: number;
  gain: number; // -12 to +12 dB
  q: number;
}

export interface EqPreset {
  id: string;
  name: string;
  preamp: number;
  gains: number[]; // 10 bands
  custom?: boolean;
}

export interface EqSettings {
  enabled: boolean;
  preamp: number;
  bands: EqBand[];
  presetId: string;
}

export interface AudioLabSettings {
  eq: EqSettings;
  reverb: {
    enabled: boolean;
    mix: number;
    roomSize: number;
    damping: number;
    lowCutHz: number;
    presetId: ReverbPreset;
  };
  eightD: {
    enabled: boolean;
    speedHz: number;
    depth: number;
    reverbLevel: number;
  };
  loudness: {
    enabled: boolean;
    boostDb: number;
    compression: number;
    presetId: LoudnessPreset;
  };
  spatial: {
    enabled: boolean;
    width: number; // 0.5 to 2.0
  };
  bassBoost: {
    enabled: boolean;
    gainDb: number; // 0 to 12
  };
  playbackSpeed: number; // 0.5 to 2.0
  crossfadeSec: number; // 0 to 12
}

export interface CustomFontMeta {
  id: string;
  name: string;
  familyName: string;
}

export interface AppCustomisation {
  playerStyle: PlayerStyle;
  homeStyle: HomeStyle;
  coverRounding: CoverRounding;
  blurLevel: BlurLevel;
  lyricsStyle: LyricsStyle;
  lyricsOffsetMs: number;
  autoplay: boolean;
  streamQuality?: StreamQuality;
  pureBlack: boolean;
  accentColor: string;
  fontId: string;
  headingFontId: string;
  customFonts: CustomFontMeta[];
  username: string;
  bio: string;
  avatarDataUrl: string;
  onboarded: boolean;
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface LyricsResult {
  synced: boolean;
  lines: LyricLine[];
  plain: string;
  source: string;
}
