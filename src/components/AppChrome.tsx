'use client';

import {
  Home,
  Library,
  Loader2,
  Pause,
  Play,
  Radio,
  Search,
  SkipForward,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { MochyMarkIcon } from '@/components/MochyIcons';
import { NetworkMeter } from '@/components/NetworkMeter';
import { MainTab } from '@/types/music';

export function AppChrome() {
  const {
    activeTab,
    setActiveTab,
    setSettingsPage,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    networkStats,
    togglePlay,
    handleNext,
    setPlayerExpanded,
    toastMessage,
    jamRoom,
    setShowJamModal,
  } = useMochy();

  const progress =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isStreamLoading =
    networkStats.status === 'connecting' || networkStats.status === 'buffering';

  const navItems: Array<{ id: MainTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'search', label: 'Search' },
    { id: 'library', label: 'Library' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <>
      {/* Top Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-zinc-900/95 border border-white/15 text-xs font-medium text-white shadow-2xl backdrop-blur-xl animate-[fadeIn_0.15s_ease-out]">
          {toastMessage}
        </div>
      )}

      {/* Floating Pill Mini-Player + Bottom Pill Navigation Bar (Mochy Signature Chrome) */}
      <div className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-16px)] sm:w-[calc(100%-24px)] max-w-lg flex flex-col gap-2 pointer-events-none">
        {currentTrack && (
          <div className="pointer-events-auto relative overflow-hidden rounded-full bg-[#050505]/95 border border-white/12 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.9)] px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3">
            {/* Subtle bottom buffered + playback progress bar inside pill */}
            <div className="absolute bottom-0 left-5 right-5 h-[2px] bg-white/10 rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-white/25 transition-all duration-300"
                style={{ width: `${networkStats.bufferedPercent}%` }}
              />
              <div
                className={`relative h-full bg-pink-500 transition-all duration-200 ${
                  isStreamLoading ? 'animate-pulse' : ''
                }`}
                style={{ width: `${isStreamLoading && progress === 0 ? 35 : progress}%` }}
              />
            </div>

            <button
              onClick={() => setPlayerExpanded(true)}
              className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 text-left"
            >
              <img
                src={currentTrack.coverUrl || '/placeholder-cover.svg'}
                alt={currentTrack.title}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover bg-zinc-800 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] sm:text-sm font-semibold text-white truncate leading-tight">
                  {currentTrack.title}
                </p>
                <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
                  <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                    {isStreamLoading
                      ? `${
                          networkStats.status === 'connecting'
                            ? 'Loading'
                            : 'Buffering'
                        }${
                          networkStats.waitingSeconds > 0
                            ? ` ${networkStats.waitingSeconds}s`
                            : '...'
                        }`
                      : networkStats.status === 'error'
                      ? networkStats.errorMessage || 'Stream error'
                      : currentTrack.artist}
                  </p>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div className="hidden sm:flex">
                <NetworkMeter variant="pill" />
              </div>
              {jamRoom && (
                <button
                  onClick={() => setShowJamModal(true)}
                  className="px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 flex items-center gap-1"
                  title="Jam Active"
                >
                  <Radio className="w-3 h-3 animate-pulse" />
                  {jamRoom.members.length}
                </button>
              )}
              <button
                onClick={togglePlay}
                className="p-2.5 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition relative"
                title={
                  isStreamLoading
                    ? 'Buffering... tap to cancel/pause'
                    : isPlaying
                    ? 'Pause'
                    : 'Play'
                }
              >
                {isStreamLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                onClick={handleNext}
                className="p-2 rounded-full text-zinc-300 hover:text-white active:scale-95 transition"
                title="Next"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        )}

        {/* Floating Stadium Bottom Nav */}
        <nav className="pointer-events-auto h-14 sm:h-16 rounded-full bg-[#050505]/95 border border-white/12 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.9)] px-1.5 sm:px-3 flex items-center justify-around">
          {navItems.map((item) => {
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'settings' && activeTab === 'settings') {
                    setSettingsPage('root');
                  }
                  setActiveTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 sm:px-4 py-1.5 rounded-full transition active:scale-95 ${
                  selected
                    ? 'text-white'
                    : 'text-zinc-400/75 hover:text-zinc-200'
                }`}
              >
                {item.id === 'home' && (
                  <Home
                    className={`w-5 h-5 ${selected ? 'stroke-[2.5]' : ''}`}
                  />
                )}
                {item.id === 'search' && (
                  <Search
                    className={`w-5 h-5 ${selected ? 'stroke-[2.5]' : ''}`}
                  />
                )}
                {item.id === 'library' && (
                  <Library
                    className={`w-5 h-5 ${selected ? 'stroke-[2.5]' : ''}`}
                  />
                )}
                {item.id === 'settings' && (
                  <MochyMarkIcon className="w-5 h-5" filled={selected} />
                )}
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
