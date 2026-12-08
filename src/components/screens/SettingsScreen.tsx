'use client';

import { useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Download,
  Info,
  Palette,
  PlayCircle,
  Search,
  Sliders,
  Trash2,
  Type,
  Upload,
  User,
} from 'lucide-react';
import { useMochy, SettingsPageId } from '@/context/MochyContext';
import { MochyMarkIcon } from '@/components/MochyIcons';
import {
  ACCENT_COLORS,
  BUILTIN_FONTS,
  PLAYER_STYLE_META,
} from '@/lib/presets';
import {
  AudioFxScreen,
  AudioLabHub,
  EqualizerScreen,
} from '@/components/screens/AudioLabViews';
import {
  BlurLevel,
  CoverRounding,
  HomeStyle,
  LyricsStyle,
} from '@/types/music';

export function SettingsScreen() {
  const {
    settingsPage,
    setSettingsPage,
    customisation,
    setCustomisation,
    exportBackupJson,
    importBackupJson,
    setShowRecap,
    setShowProfileModal,
    importCustomFont,
    removeCustomFont,
    showToast,
  } = useMochy();

  const [query, setQuery] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);
  const [fontTarget, setFontTarget] = useState<'heading' | 'body'>('heading');

  if (settingsPage === 'audio_lab') {
    return (
      <AudioLabHub
        onBack={() => setSettingsPage('root')}
        onNavigate={(p) => setSettingsPage(p)}
      />
    );
  }
  if (settingsPage === 'equalizer') {
    return <EqualizerScreen onBack={() => setSettingsPage('audio_lab')} />;
  }
  if (settingsPage === 'audio_fx') {
    return <AudioFxScreen onBack={() => setSettingsPage('audio_lab')} />;
  }

  if (settingsPage === 'customisation') {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
        <button
          onClick={() => setSettingsPage('root')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Settings
        </button>

        <h1 className="text-3xl font-extrabold text-white">Customisation</h1>

        {/* Font Customiser (Built-in + .ttf/.otf/.woff2 Upload) */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-pink-400" />
              <h3 className="font-bold text-sm text-white">
                Font Customiser
              </h3>
            </div>
            <div>
              <input
                ref={fontInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff2"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importCustomFont(file, 'both');
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fontInputRef.current?.click()}
                className="px-3 py-1.5 rounded-full bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/40 text-pink-300 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" /> Upload .TTF / .OTF / .WOFF2
              </button>
            </div>
          </div>

          {/* Live Typography Preview */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-1">
            <h2 className="text-xl font-extrabold text-white">
              NILAY Music — Now Playing
            </h2>
            <p className="text-xs text-zinc-400">
              Preview of your active heading and body fonts across all screens.
            </p>
          </div>

          {/* Role Toggle: Heading vs Body */}
          <div className="flex bg-black/30 rounded-full p-1 border border-white/10 max-w-xs">
            {(['heading', 'body'] as const).map((role) => (
              <button
                key={role}
                onClick={() => setFontTarget(role)}
                className={`flex-1 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                  fontTarget === role
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {role === 'heading' ? 'Heading Font' : 'Global / Body'}
              </button>
            ))}
          </div>

          {/* Built-in Expressive Fonts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BUILTIN_FONTS.map((f) => {
              const selected =
                (fontTarget === 'heading'
                  ? customisation.headingFontId
                  : customisation.fontId) === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() =>
                    setCustomisation((c) => ({
                      ...c,
                      ...(fontTarget === 'heading'
                        ? { headingFontId: f.id }
                        : { fontId: f.id }),
                    }))
                  }
                  style={{ fontFamily: f.cssValue }}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selected
                      ? 'bg-pink-500/20 border-pink-500 text-white'
                      : 'bg-black/25 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <p className="text-sm font-bold truncate">{f.name}</p>
                  <p className="text-[10px] text-zinc-400">{f.tag}</p>
                </button>
              );
            })}
          </div>

          {/* Uploaded Custom Fonts */}
          {(customisation.customFonts || []).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                Your Uploaded Fonts
              </p>
              <div className="flex flex-wrap gap-2">
                {(customisation.customFonts || []).map((cf) => {
                  const selected =
                    (fontTarget === 'heading'
                      ? customisation.headingFontId
                      : customisation.fontId) === cf.id;
                  return (
                    <div key={cf.id} className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          setCustomisation((c) => ({
                            ...c,
                            ...(fontTarget === 'heading'
                              ? { headingFontId: cf.id }
                              : { fontId: cf.id }),
                          }))
                        }
                        style={{ fontFamily: `"${cf.familyName}", sans-serif` }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          selected
                            ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                            : 'bg-black/30 border-white/10 text-zinc-200'
                        }`}
                      >
                        {cf.name}
                      </button>
                      <button
                        onClick={() => removeCustomFont(cf.id)}
                        className="p-1 text-zinc-500 hover:text-red-400"
                        title="Remove font"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Accent Color Swatches */}
          <div className="pt-2 border-t border-white/10">
            <p className="text-xs font-bold text-white mb-2">
              Visualizer & Accent Color
            </p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_COLORS.map((col) => (
                <button
                  key={col.hex}
                  onClick={() =>
                    setCustomisation((c) => ({ ...c, accentColor: col.hex }))
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition ${
                    customisation.accentColor === col.hex
                      ? 'border-white bg-white/15 text-white'
                      : 'border-white/10 bg-black/25 text-zinc-400'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: col.hex }}
                  />
                  {col.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Player Styles */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3">
          <h3 className="font-bold text-sm text-white">Player Style (9 Styles)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PLAYER_STYLE_META.map((st) => (
              <button
                key={st.id}
                onClick={() =>
                  setCustomisation((c) => ({ ...c, playerStyle: st.id }))
                }
                className={`p-3.5 rounded-2xl border text-left transition ${
                  customisation.playerStyle === st.id
                    ? 'bg-pink-500/20 border-pink-500 text-white'
                    : 'bg-black/25 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <p className="text-sm font-semibold">{st.name}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  {st.subtitle}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Home Style */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3">
          <h3 className="font-bold text-sm text-white">Home Style</h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'mochyy', label: 'NILAY Hero' },
                { id: 'listen_now', label: 'Listen Now' },
                { id: 'hop_in', label: 'Hop In' },
              ] as Array<{ id: HomeStyle; label: string }>
            ).map((h) => (
              <button
                key={h.id}
                onClick={() =>
                  setCustomisation((c) => ({ ...c, homeStyle: h.id }))
                }
                className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                  customisation.homeStyle === h.id
                    ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                    : 'bg-black/25 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cover Rounding & Blur & Lyrics Style */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-5">
          <div>
            <p className="text-sm font-bold text-white mb-2">Cover Rounding</p>
            <div className="grid grid-cols-4 gap-2">
              {(['square', 'soft', 'rounded', 'pill'] as CoverRounding[]).map(
                (r) => (
                  <button
                    key={r}
                    onClick={() =>
                      setCustomisation((c) => ({ ...c, coverRounding: r }))
                    }
                    className={`py-2 rounded-xl text-xs font-medium capitalize border transition ${
                      customisation.coverRounding === r
                        ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                        : 'bg-black/25 border-white/10 text-zinc-400'
                    }`}
                  >
                    {r}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-white mb-2">Backdrop Blur</p>
            <div className="grid grid-cols-3 gap-2">
              {(['off', 'low', 'high'] as BlurLevel[]).map((b) => (
                <button
                  key={b}
                  onClick={() =>
                    setCustomisation((c) => ({ ...c, blurLevel: b }))
                  }
                  className={`py-2 rounded-xl text-xs font-medium capitalize border transition ${
                    customisation.blurLevel === b
                      ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                      : 'bg-black/25 border-white/10 text-zinc-400'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-white mb-2">Lyrics Style</p>
            <div className="grid grid-cols-3 gap-2">
              {(['glow', 'soft', 'terminal'] as LyricsStyle[]).map((l) => (
                <button
                  key={l}
                  onClick={() =>
                    setCustomisation((c) => ({ ...c, lyricsStyle: l }))
                  }
                  className={`py-2 rounded-xl text-xs font-medium capitalize border transition ${
                    customisation.lyricsStyle === l
                      ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                      : 'bg-black/25 border-white/10 text-zinc-400'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (settingsPage === 'playback') {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
        <button
          onClick={() => setSettingsPage('root')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Settings
        </button>

        <h1 className="text-3xl font-extrabold text-white">
          Playback & Lyrics
        </h1>

        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-white">
                Continuous Autoplay
              </p>
              <p className="text-xs text-zinc-400">
                Keep advancing through queue automatically
              </p>
            </div>
            <button
              onClick={() =>
                setCustomisation((c) => ({ ...c, autoplay: !c.autoplay }))
              }
              className={`w-12 h-6 rounded-full relative transition ${
                customisation.autoplay ? 'bg-pink-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                  customisation.autoplay ? 'left-6' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div>
              <p className="text-sm font-semibold text-white">
                Streaming Audio Quality
              </p>
              <p className="text-xs text-zinc-400">
                Balanced (160 kbps AAC) loads 2x faster and prevents mid-song stalls
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'saver', label: 'Data Saver', sub: '96 kbps AAC' },
                  { id: 'balanced', label: 'Balanced', sub: '160 kbps AAC' },
                  { id: 'high', label: 'High', sub: '320 kbps AAC' },
                ] as const
              ).map((opt) => {
                const selected =
                  (customisation.streamQuality || 'balanced') === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setCustomisation((c) => ({ ...c, streamQuality: opt.id }))
                    }
                    className={`rounded-2xl p-3 border text-left transition ${
                      selected
                        ? 'bg-pink-500/20 border-pink-500 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">{opt.sub}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div>
              <p className="text-sm font-semibold text-white">
                Pure Black Surface
              </p>
              <p className="text-xs text-zinc-400">
                OLED true black background across tabs
              </p>
            </div>
            <button
              onClick={() =>
                setCustomisation((c) => ({ ...c, pureBlack: !c.pureBlack }))
              }
              className={`w-12 h-6 rounded-full relative transition ${
                customisation.pureBlack ? 'bg-pink-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                  customisation.pureBlack ? 'left-6' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (settingsPage === 'import_backup') {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
        <button
          onClick={() => setSettingsPage('root')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Settings
        </button>

        <h1 className="text-3xl font-extrabold text-white">
          Import & Backup
        </h1>

        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
          <p className="text-xs text-zinc-400 leading-relaxed">
            Export your liked songs, playlists, history, custom EQ presets, and
            customisation settings as a portable JSON file, or restore from a
            previous backup.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                const json = exportBackupJson();
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `nilay-music-backup-${new Date()
                  .toISOString()
                  .slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
                showToast('Downloaded backup JSON');
              }}
              className="px-4 py-2.5 rounded-full bg-white text-black text-xs font-bold flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export Backup JSON
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then((txt) => importBackupJson(txt));
              }}
            />
            <button
              onClick={() => backupInputRef.current?.click()}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2"
            >
              <Upload className="w-4 h-4 text-pink-400" /> Restore from JSON
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (settingsPage === 'about') {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
        <button
          onClick={() => setSettingsPage('root')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Settings
        </button>

        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <MochyMarkIcon className="w-10 h-10 text-white" />
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                <span className="font-brand tracking-[0.08em] bg-gradient-to-r from-white via-pink-200 to-violet-300 bg-clip-text text-transparent">
                  NILAY
                </span>{' '}
                Music
              </h1>
              <p className="text-xs text-zinc-400">
                GPL-3.0 • Based on realidkroo/Mochy-Music
              </p>
            </div>
          </div>

          <p className="text-xs text-zinc-300 leading-relaxed">
            Built using Next.js, Web Audio API DSP (10-band Parametric EQ,
            Convolver Reverb, 8D Spatial Panning, Mid-Side Stereo Width, and
            Loudness Dynamics), LRCLIB Synced Lyrics, and YouTube Music /
            JioSaavn full-length streaming.
          </p>

          <div className="rounded-2xl bg-black/40 border border-white/10 p-4 text-xs text-zinc-400 space-y-1.5">
            <p className="font-semibold text-zinc-200">
              Web vs Android Hardware Notes:
            </p>
            <p>
              • OS-level features like Android Auto, USB DAC exclusive kernel
              passthrough, and Android WebView OAuth cookie capture are sandboxed
              by web browsers and replaced with MediaSession hardware keys,
              IndexedDB local file persistence, and JSON backup/restore.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Root Settings List (MochySettingsScreen)
  const categories: Array<{
    id: SettingsPageId | 'recap' | 'profile';
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    keywords: string;
  }> = [
    {
      id: 'audio_lab',
      title: 'Audio Lab',
      subtitle: '10-Band EQ, 8D Spatial, Reverb, Loudness, Stage, Crossmix',
      icon: <Sliders className="w-5 h-5 text-pink-400" />,
      keywords: 'eq equalizer reverb 8d spatial bass loudness speed dsp',
    },
    {
      id: 'customisation',
      title: 'Customisation',
      subtitle: '9 Player Styles, Home Style, Cover Rounding, Blur, Lyrics',
      icon: <Palette className="w-5 h-5 text-violet-400" />,
      keywords: 'player style flagship ipod bedside turntable video theme blur',
    },
    {
      id: 'playback',
      title: 'Playback & Appearance',
      subtitle: 'Autoplay, Streaming Quality (96k–320k), Pure Black OLED',
      icon: <PlayCircle className="w-5 h-5 text-sky-400" />,
      keywords: 'autoplay quality 96k 160k 320k data saver pure black oled dark',
    },
    {
      id: 'recap',
      title: 'Stats & Rewrap',
      subtitle: 'Listening time, top songs, top artists, recap card',
      icon: <BarChart3 className="w-5 h-5 text-emerald-400" />,
      keywords: 'stats recap rewrap top songs artists',
    },
    {
      id: 'profile',
      title: 'Profile & Onboarding',
      subtitle: `${customisation.username} • Edit avatar & bio`,
      icon: <User className="w-5 h-5 text-amber-400" />,
      keywords: 'profile user avatar bio welcome',
    },
    {
      id: 'import_backup',
      title: 'Storage, Import & Backup',
      subtitle: 'Export/Restore JSON library & playlists',
      icon: <Download className="w-5 h-5 text-cyan-400" />,
      keywords: 'backup export import json restore storage',
    },
    {
      id: 'about',
      title: 'About NILAY Music',
      subtitle: 'GPL-3.0 Open Source • Capabilities & Architecture',
      icon: <Info className="w-5 h-5 text-zinc-300" />,
      keywords: 'about version license gpl',
    },
  ];

  const filtered = query.trim()
    ? categories.filter(
        (c) =>
          c.title.toLowerCase().includes(query.toLowerCase()) ||
          c.subtitle.toLowerCase().includes(query.toLowerCase()) ||
          c.keywords.toLowerCase().includes(query.toLowerCase())
      )
    : categories;

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
      {/* Mochy Settings Header */}
      <div className="space-y-1">
        <MochyMarkIcon className="w-8 h-8 text-white" />
        <h1 className="text-4xl font-black tracking-tight text-white">
          Settings
        </h1>
      </div>

      {/* Search Settings */}
      <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-2xl px-4 py-2.5">
        <Search className="w-4 h-4 text-zinc-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search settings, EQ, player styles..."
          className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-400 outline-none"
        />
      </div>

      {/* Settings Bubble Rows */}
      <div className="space-y-2.5">
        {filtered.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              if (cat.id === 'recap') setShowRecap(true);
              else if (cat.id === 'profile') setShowProfileModal(true);
              else setSettingsPage(cat.id);
            }}
            className="w-full flex items-center gap-4 p-4 rounded-3xl bg-[#0a0a0a] hover:bg-[#141414] border border-white/10 text-left transition"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#18181b] flex items-center justify-center shrink-0">
              {cat.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">{cat.title}</p>
              <p className="text-xs text-zinc-400 truncate">{cat.subtitle}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
