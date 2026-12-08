'use client';

import { useState } from 'react';
import {
  ChevronDown,
  Clock,
  Layers,
  Radio,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { PLAYER_STYLE_META } from '@/lib/presets';
import {
  BedsideClockView,
  BedsideTilesView,
  FlagshipView,
  LyricsStageView,
  PosterView,
  TimelineView,
  TurntableView,
  VideoView,
} from '@/components/player/PlayerStyles';
import { IpodPlayerView } from '@/components/player/IpodPlayerView';
import { LyricsPanel } from '@/components/player/LyricsPanel';
import { QueuePanel } from '@/components/player/QueuePanel';
import { SignalPathPanel } from '@/components/player/SignalPathPanel';

type PlayerPage = 'player' | 'lyrics' | 'queue' | 'signal';

export function PlayerSheet() {
  const {
    playerExpanded,
    setPlayerExpanded,
    currentTrack,
    customisation,
    setCustomisation,
    setActiveTab,
    setSettingsPage,
    sleepRemainingSec,
    sleepEndOfTrack,
    setSleepTimerMinutes,
    setSleepEndOfTrack,
    jamRoom,
    setShowJamModal,
  } = useMochy();

  const [activePage, setActivePage] = useState<PlayerPage>('player');
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);

  if (!playerExpanded) return null;

  const blurClass =
    customisation.blurLevel === 'off'
      ? 'opacity-0'
      : customisation.blurLevel === 'low'
      ? 'opacity-25 blur-2xl'
      : 'opacity-45 blur-3xl';

  const currentStyleMeta = PLAYER_STYLE_META.find(
    (s) => s.id === customisation.playerStyle
  );

  return (
    <div className="fixed inset-0 h-[100dvh] z-50 bg-[#000000] text-white flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] animate-[fadeIn_0.2s_ease-out]">
      {/* Ambient Blurred Cover Backdrop (hidden in pure #000000 AMOLED mode) */}
      {!customisation.pureBlack && currentTrack?.coverUrl && (
        <div
          className={`pointer-events-none absolute inset-0 scale-125 bg-cover bg-center transition-all duration-700 ${blurClass}`}
          style={{ backgroundImage: `url(${currentTrack.coverUrl})` }}
        />
      )}
      {!customisation.pureBlack && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/80 to-black/95" />
      )}

      {/* Top Player Bar */}
      <header className="relative z-10 flex flex-col gap-2 px-3 sm:px-6 pt-3 sm:pt-4 pb-2 max-w-5xl w-full mx-auto shrink-0">
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPlayerExpanded(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              title="Collapse Player"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowStylePicker(true)}
              className="sm:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium transition"
              title="Player Style"
            >
              <Layers className="w-3.5 h-3.5 text-pink-400" />
              <span className="max-w-[90px] truncate">{currentStyleMeta?.name || 'Flagship'}</span>
            </button>
          </div>

          {/* Desktop Mochy Pages Pill */}
          <div className="hidden sm:flex items-center bg-white/10 backdrop-blur-md rounded-full p-1 border border-white/10">
            {(
              [
                { id: 'player', label: 'Player' },
                { id: 'lyrics', label: 'Lyrics' },
                { id: 'queue', label: 'Queue' },
                { id: 'signal', label: 'Signal' },
              ] as Array<{ id: PlayerPage; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActivePage(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  activePage === tab.id
                    ? 'bg-white text-black shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Studio Style / Jam / Sleep / FX */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowStylePicker(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium transition"
              title="Player Studio (Switch Style)"
            >
              <Layers className="w-3.5 h-3.5 text-pink-400" />
              <span>{currentStyleMeta?.name || 'Flagship'}</span>
            </button>

            <button
              onClick={() => setShowJamModal(true)}
              className={`p-2 rounded-full transition ${
                jamRoom
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Listen Together (Jam)"
            >
              <Radio className={`w-4 h-4 ${jamRoom ? 'animate-pulse' : ''}`} />
            </button>

            <button
              onClick={() => setShowSleepMenu(true)}
              className={`p-2 rounded-full transition ${
                sleepRemainingSec !== null || sleepEndOfTrack
                  ? 'bg-pink-500/30 text-pink-300'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Sleep Timer"
            >
              <Clock className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setPlayerExpanded(false);
                setActiveTab('settings');
                setSettingsPage('audio_fx');
              }}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              title="Open Audio Lab FX"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Page Switcher Pill */}
        <div className="flex sm:hidden items-center justify-between bg-white/10 backdrop-blur-md rounded-full p-1 border border-white/10 w-full">
          {(
            [
              { id: 'player', label: 'Player' },
              { id: 'lyrics', label: 'Lyrics' },
              { id: 'queue', label: 'Queue' },
              { id: 'signal', label: 'Signal' },
            ] as Array<{ id: PlayerPage; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActivePage(tab.id)}
              className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                activePage === tab.id
                  ? 'bg-white text-black shadow'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col px-3 sm:px-6 pb-3 sm:pb-6 max-w-5xl w-full mx-auto overflow-y-auto">
        {activePage === 'lyrics' && <LyricsPanel />}
        {activePage === 'queue' && <QueuePanel />}
        {activePage === 'signal' && <SignalPathPanel />}
        {activePage === 'player' && (
          <>
            {customisation.playerStyle === 'flagship' && <FlagshipView />}
            {customisation.playerStyle === 'turntable' && <TurntableView />}
            {customisation.playerStyle === 'video' && <VideoView />}
            {customisation.playerStyle === 'ipod' && (
              <IpodPlayerView
                onExit={() =>
                  setCustomisation((c) => ({ ...c, playerStyle: 'flagship' }))
                }
              />
            )}
            {customisation.playerStyle === 'poster' && <PosterView />}
            {customisation.playerStyle === 'timeline' && <TimelineView />}
            {customisation.playerStyle === 'lyrics' && <LyricsStageView />}
            {customisation.playerStyle === 'bedside' && <BedsideClockView />}
            {customisation.playerStyle === 'bedside_tiles' && (
              <BedsideTilesView />
            )}
          </>
        )}
      </div>

      {/* Player Studio Modal (9 Mochy Styles) */}
      {showStylePicker && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-zinc-900 border border-white/15 rounded-3xl p-6 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-pink-400" />
                <h3 className="text-lg font-bold">Player Studio</h3>
              </div>
              <button
                onClick={() => setShowStylePicker(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 overflow-y-auto pr-1">
              {PLAYER_STYLE_META.map((style) => {
                const selected = customisation.playerStyle === style.id;
                return (
                  <button
                    key={style.id}
                    onClick={() => {
                      setCustomisation((c) => ({
                        ...c,
                        playerStyle: style.id,
                      }));
                      setActivePage('player');
                      setShowStylePicker(false);
                    }}
                    className={`text-left p-4 rounded-2xl border transition ${
                      selected
                        ? 'bg-pink-500/20 border-pink-500 text-white'
                        : 'bg-white/5 border-white/10 hover:bg-white/10 text-zinc-200'
                    }`}
                  >
                    <p className="font-semibold text-sm">{style.name}</p>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                      {style.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sleep Timer Sheet */}
      {showSleepMenu && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-white/15 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Sleep Timer</h3>
              <button
                onClick={() => setShowSleepMenu(false)}
                className="p-1 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {sleepRemainingSec !== null && (
              <p className="text-xs text-pink-400 font-mono">
                Stopping in {Math.floor(sleepRemainingSec / 60)}:
                {(sleepRemainingSec % 60).toString().padStart(2, '0')}
              </p>
            )}
            <div className="space-y-1.5">
              {[15, 30, 45, 60].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setSleepTimerMinutes(m);
                    setShowSleepMenu(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm"
                >
                  {m} minutes
                </button>
              ))}
              <button
                onClick={() => {
                  setSleepEndOfTrack(true);
                  setShowSleepMenu(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm ${
                  sleepEndOfTrack
                    ? 'bg-pink-500/20 text-pink-300'
                    : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                End of current track
              </button>
              <button
                onClick={() => {
                  setSleepTimerMinutes(null);
                  setShowSleepMenu(false);
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 text-sm"
              >
                Turn Off Timer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
