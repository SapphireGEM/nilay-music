import {
  AppCustomisation,
  AudioLabSettings,
  EqPreset,
  LoudnessPreset,
  PlayerStyle,
  ReverbPreset,
} from '@/types/music';

export const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const BUILT_IN_EQ_PRESETS: EqPreset[] = [
  { id: 'flat', name: 'Flat', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass_boost', name: 'Bass Boost', preamp: -2, gains: [6, 5, 4, 2, 0, 0, 0, 0, 1, 1] },
  { id: 'vocal', name: 'Vocal', preamp: -1, gains: [-2, -2, -1, 1, 3, 4, 4, 3, 1, 0] },
  { id: 'pop', name: 'Pop', preamp: -1, gains: [-1, 1, 3, 3, 2, 0, -1, 1, 2, 3] },
  { id: 'rock', name: 'Rock', preamp: -2, gains: [4, 3, 2, 0, -1, -1, 1, 3, 4, 4] },
  { id: 'electronic', name: 'Electronic', preamp: -2, gains: [5, 4, 2, 0, -2, 0, 2, 3, 4, 5] },
  { id: 'jazz', name: 'Jazz', preamp: -1, gains: [3, 2, 1, 2, -1, -1, 0, 2, 3, 3] },
  { id: 'rnb', name: 'R&B', preamp: -2, gains: [5, 4, 2, -1, -1, 1, 2, 2, 3, 3] },
  { id: 'classical', name: 'Classical', preamp: 0, gains: [2, 2, 1, 0, 0, 0, 1, 2, 3, 3] },
  { id: 'late_night', name: 'Late Night', preamp: 1, gains: [-3, -1, 1, 2, 2, 2, 1, 0, -1, -2] },
];

export const REVERB_PRESETS: Record<
  ReverbPreset,
  { name: string; mix: number; roomSize: number; damping: number; lowCutHz: number; duration: number; decay: number }
> = {
  room: { name: 'Room', mix: 0.45, roomSize: 0.55, damping: 0.45, lowCutHz: 180, duration: 1.4, decay: 2.8 },
  studio: { name: 'Studio', mix: 0.35, roomSize: 0.3, damping: 0.65, lowCutHz: 250, duration: 0.9, decay: 3.4 },
  bathroom: { name: 'Bathroom', mix: 0.5, roomSize: 0.42, damping: 0.05, lowCutHz: 120, duration: 1.2, decay: 1.9 },
  plate: { name: 'Plate', mix: 0.45, roomSize: 0.65, damping: 0.1, lowCutHz: 300, duration: 2.1, decay: 2.4 },
  hall: { name: 'Hall', mix: 0.5, roomSize: 0.78, damping: 0.35, lowCutHz: 150, duration: 2.8, decay: 2.0 },
  cathedral: { name: 'Cathedral', mix: 0.55, roomSize: 0.95, damping: 0.2, lowCutHz: 120, duration: 4.5, decay: 1.5 },
  stadium: { name: 'Stadium', mix: 0.6, roomSize: 0.9, damping: 0.5, lowCutHz: 200, duration: 3.6, decay: 1.8 },
  dream: { name: 'Dreamy', mix: 0.7, roomSize: 0.93, damping: 0.6, lowCutHz: 300, duration: 5.2, decay: 1.2 },
};

export const LOUDNESS_PRESETS: Record<
  LoudnessPreset,
  { name: string; boostDb: number; compression: number }
> = {
  gentle: { name: 'Gentle', boostDb: 2, compression: 0.15 },
  punchy: { name: 'Punchy', boostDb: 4, compression: 0.3 },
  night: { name: 'Night', boostDb: 3, compression: 0.85 },
  max: { name: 'Max', boostDb: 8, compression: 0.55 },
};

export const PLAYER_STYLE_META: Array<{
  id: PlayerStyle;
  name: string;
  subtitle: string;
}> = [
  { id: 'flagship', name: 'Flagship', subtitle: 'Frosted ambient cover & expressive controls' },
  { id: 'turntable', name: 'Turntable', subtitle: 'Spinning vinyl disc with tonearm scrubber' },
  { id: 'video', name: 'Full Video', subtitle: 'YouTube video playback with synced lyrics' },
  { id: 'ipod', name: 'iPod', subtitle: 'Classic click-wheel, LCD menu & Cover Flow' },
  { id: 'poster', name: 'Poster', subtitle: 'Editorial full-bleed cover & bold typography' },
  { id: 'timeline', name: 'Timeline', subtitle: 'Interactive wave scrubber & synced markers' },
  { id: 'lyrics', name: 'Lyrics Stage', subtitle: 'Synced glowing lyrics front and center' },
  { id: 'bedside', name: 'Bedside Clock', subtitle: 'Quiet nightstand clock & minimal controls' },
  { id: 'bedside_tiles', name: 'Bedside Tiles', subtitle: 'Split clock + music & lyrics side-by-side' },
];

export const DEFAULT_AUDIO_LAB: AudioLabSettings = {
  eq: {
    enabled: false,
    preamp: 0,
    presetId: 'flat',
    bands: EQ_FREQUENCIES.map((frequency) => ({ frequency, gain: 0, q: 1.41 })),
  },
  reverb: {
    enabled: false,
    mix: 0.5,
    roomSize: 0.78,
    damping: 0.35,
    lowCutHz: 150,
    presetId: 'hall',
  },
  eightD: {
    enabled: false,
    speedHz: 0.15,
    depth: 0.9,
    reverbLevel: 0.3,
  },
  loudness: {
    enabled: false,
    boostDb: 4,
    compression: 0.3,
    presetId: 'punchy',
  },
  spatial: {
    enabled: false,
    width: 1.35,
  },
  bassBoost: {
    enabled: false,
    gainDb: 5,
  },
  playbackSpeed: 1.0,
  crossfadeSec: 0,
};

export const BUILTIN_FONTS: Array<{
  id: string;
  name: string;
  tag: string;
  cssValue: string;
}> = [
  { id: 'outfit', name: 'Outfit', tag: 'Modern Geometric', cssValue: 'var(--font-outfit), sans-serif' },
  { id: 'space_grotesk', name: 'Space Grotesk', tag: 'Tech / Expressive', cssValue: 'var(--font-space-grotesk), sans-serif' },
  { id: 'bricolage', name: 'Bricolage Grotesque', tag: 'Quirky Editorial', cssValue: 'var(--font-bricolage), sans-serif' },
  { id: 'syne', name: 'Syne', tag: 'Bold Display', cssValue: 'var(--font-syne), sans-serif' },
  { id: 'playfair', name: 'Playfair Display', tag: 'Luxury Serif', cssValue: 'var(--font-playfair), serif' },
  { id: 'geist', name: 'Geist Sans', tag: 'Clean Default', cssValue: 'var(--font-geist-sans), sans-serif' },
  { id: 'jetbrains_mono', name: 'JetBrains Mono', tag: 'Terminal Mono', cssValue: 'var(--font-jetbrains-mono), monospace' },
];

export const ACCENT_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Sakura Pink', hex: '#ec4899' },
  { name: 'Electric Violet', hex: '#8b5cf6' },
  { name: 'Sky Cyan', hex: '#38bdf8' },
  { name: 'Emerald Mint', hex: '#10b981' },
  { name: 'Sunset Amber', hex: '#f59e0b' },
  { name: 'Pure White', hex: '#ffffff' },
];

export const DEFAULT_CUSTOMISATION: AppCustomisation = {
  playerStyle: 'flagship',
  homeStyle: 'mochyy',
  coverRounding: 'rounded',
  blurLevel: 'high',
  lyricsStyle: 'glow',
  lyricsOffsetMs: 0,
  autoplay: true,
  streamQuality: 'balanced',
  pureBlack: true,
  accentColor: '#ec4899',
  fontId: 'outfit',
  headingFontId: 'syne',
  customFonts: [],
  username: 'Listener',
  bio: 'Listening on NILAY Music',
  avatarDataUrl: '',
  onboarded: false,
};
