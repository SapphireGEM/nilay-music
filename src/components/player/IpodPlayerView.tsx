'use client';

import { useState } from 'react';
import { ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { formatTime } from '@/components/MochyIcons';

type IpodView = 'now_playing' | 'menu' | 'coverflow' | 'queue' | 'liked';

export function IpodPlayerView({ onExit }: { onExit: () => void }) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    queue,
    likedTracks,
    togglePlay,
    handlePrev,
    handleNext,
    playQueue,
  } = useMochy();

  const [view, setView] = useState<IpodView>('now_playing');
  const [menuCursor, setMenuCursor] = useState(0);
  const [listCursor, setListCursor] = useState(0);

  const menuItems: Array<{ label: string; target: IpodView | 'exit' }> = [
    { label: 'Now Playing', target: 'now_playing' },
    { label: 'Cover Flow', target: 'coverflow' },
    { label: `Up Next (${queue.length})`, target: 'queue' },
    { label: `Liked Songs (${likedTracks.length})`, target: 'liked' },
    { label: 'Exit iPod Mode', target: 'exit' },
  ];

  const activeList = view === 'liked' ? likedTracks : queue;

  const handleWheelUp = () => {
    if (view === 'menu') {
      setMenuCursor((c) => (c - 1 + menuItems.length) % menuItems.length);
    } else if (view === 'queue' || view === 'liked') {
      if (activeList.length > 0)
        setListCursor((c) => (c - 1 + activeList.length) % activeList.length);
    } else if (view === 'coverflow') {
      handlePrev();
    } else {
      handlePrev();
    }
  };

  const handleWheelDown = () => {
    if (view === 'menu') {
      setMenuCursor((c) => (c + 1) % menuItems.length);
    } else if (view === 'queue' || view === 'liked') {
      if (activeList.length > 0)
        setListCursor((c) => (c + 1) % activeList.length);
    } else if (view === 'coverflow') {
      handleNext();
    } else {
      handleNext();
    }
  };

  const handleCenterSelect = () => {
    if (view === 'menu') {
      const picked = menuItems[menuCursor];
      if (picked.target === 'exit') {
        onExit();
      } else {
        setListCursor(0);
        setView(picked.target);
      }
    } else if (view === 'queue' || view === 'liked') {
      if (activeList.length > 0) {
        playQueue(activeList, listCursor);
        setView('now_playing');
      }
    } else {
      togglePlay();
    }
  };

  const handleMenuButton = () => {
    if (view === 'menu') {
      setView('now_playing');
    } else {
      setView('menu');
    }
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex flex-col items-center justify-center py-1 sm:py-2 select-none">
      {/* iPod Classic Shell */}
      <div className="w-full max-w-[315px] sm:max-w-[340px] rounded-[36px] bg-gradient-to-b from-zinc-200 via-zinc-300 to-zinc-400 p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-white/70 text-zinc-900">
        {/* LCD Screen */}
        <div className="bg-gradient-to-b from-sky-50 to-slate-200 rounded-xl border-[5px] border-zinc-900 p-3 h-[225px] flex flex-col justify-between shadow-inner overflow-hidden">
          {/* LCD Top Status Bar */}
          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-800 border-b border-zinc-300 pb-1">
            <span>
              {view === 'menu'
                ? 'NILAY Pod'
                : view === 'coverflow'
                ? 'Cover Flow'
                : view === 'queue'
                ? 'Up Next'
                : view === 'liked'
                ? 'Liked Songs'
                : 'Now Playing'}
            </span>
            <span className="flex items-center gap-1.5">
              <span>{isPlaying ? '▶' : '❚❚'}</span>
              <span className="inline-block w-4 h-2 border border-zinc-700 rounded-[2px] relative">
                <span className="absolute inset-0.5 bg-emerald-600" />
              </span>
            </span>
          </div>

          {/* LCD Body */}
          {view === 'menu' && (
            <div className="flex-1 py-1.5 space-y-0.5 overflow-hidden">
              {menuItems.map((item, idx) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setMenuCursor(idx);
                    if (item.target === 'exit') onExit();
                    else {
                      setListCursor(0);
                      setView(item.target);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1 rounded text-xs font-semibold transition ${
                    menuCursor === idx
                      ? 'bg-gradient-to-b from-sky-500 to-blue-600 text-white'
                      : 'text-zinc-800 hover:bg-black/5'
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}

          {(view === 'queue' || view === 'liked') && (
            <div className="flex-1 py-1 space-y-0.5 overflow-y-auto">
              {activeList.length === 0 ? (
                <p className="text-center text-xs text-zinc-500 mt-12">
                  Empty list
                </p>
              ) : (
                activeList.slice(0, 20).map((t, idx) => (
                  <button
                    key={`${t.id}-${idx}`}
                    onClick={() => {
                      playQueue(activeList, idx);
                      setView('now_playing');
                    }}
                    className={`w-full text-left px-2 py-1 rounded text-[11px] truncate ${
                      listCursor === idx
                        ? 'bg-gradient-to-b from-sky-500 to-blue-600 text-white font-semibold'
                        : 'text-zinc-800 hover:bg-black/5'
                    }`}
                  >
                    {t.title} — {t.artist}
                  </button>
                ))
              )}
            </div>
          )}

          {view === 'coverflow' && (
            <div className="flex-1 flex flex-col items-center justify-center">
              {queue.length > 0 ? (
                <>
                  <div className="flex items-center justify-center gap-2">
                    {[-1, 0, 1].map((offset) => {
                      const idx =
                        (queue.findIndex((t) => t.id === currentTrack?.id) +
                          offset +
                          queue.length) %
                        queue.length;
                      const item = queue[idx];
                      if (!item) return null;
                      return (
                        <img
                          key={`${item.id}-${offset}`}
                          src={item.coverUrl || '/placeholder-cover.svg'}
                          alt={item.title}
                          onClick={() => playQueue(queue, idx)}
                          className={`object-cover rounded shadow-md cursor-pointer transition-all ${
                            offset === 0
                              ? 'w-24 h-24 z-10 border border-white'
                              : 'w-16 h-16 opacity-60 scale-90'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <p className="text-xs font-bold text-zinc-900 truncate max-w-full mt-2">
                    {currentTrack?.title}
                  </p>
                  <p className="text-[10px] text-zinc-600 truncate max-w-full">
                    {currentTrack?.artist}
                  </p>
                </>
              ) : (
                <p className="text-xs text-zinc-500">Queue is empty</p>
              )}
            </div>
          )}

          {view === 'now_playing' && (
            <>
              {currentTrack ? (
                <div className="flex items-center gap-3 my-auto">
                  <img
                    src={currentTrack.coverUrl || '/placeholder-cover.svg'}
                    alt={currentTrack.title}
                    className="w-20 h-20 rounded-md object-cover shadow-md border border-zinc-400/50 bg-zinc-300 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-900 truncate">
                      {currentTrack.title}
                    </p>
                    <p className="text-xs text-zinc-700 truncate">
                      {currentTrack.artist}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                      {currentTrack.album}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="my-auto text-center text-xs text-zinc-600">
                  No song selected
                </div>
              )}

              <div>
                <div className="h-2 w-full bg-zinc-300 rounded-full overflow-hidden border border-zinc-400/70">
                  <div
                    className="h-full bg-sky-500 transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-zinc-600 mt-1">
                  <span>{formatTime(currentTime)}</span>
                  <span>
                    -{formatTime(Math.max(0, duration - currentTime))}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Click Wheel */}
        <div className="mt-5 sm:mt-7 mb-1 sm:mb-2 flex justify-center">
          <div className="relative w-48 h-48 rounded-full bg-white shadow-inner border border-zinc-300 flex items-center justify-center">
            <button
              onClick={handleMenuButton}
              className="absolute top-3.5 text-[11px] font-bold tracking-wider text-zinc-500 hover:text-zinc-900 transition"
            >
              MENU
            </button>
            <button
              onClick={handleWheelUp}
              className="absolute left-3.5 p-2 text-zinc-500 hover:text-zinc-900 transition"
              title="Previous / Up"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={handleWheelDown}
              className="absolute right-3.5 p-2 text-zinc-500 hover:text-zinc-900 transition"
              title="Next / Down"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={togglePlay}
              className="absolute bottom-3.5 p-2 text-zinc-500 hover:text-zinc-900 transition"
              title="Play / Pause"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </button>

            <button
              onClick={handleCenterSelect}
              className="w-16 h-16 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-300 border border-zinc-400/70 shadow active:scale-95 transition"
              title="Select / Play"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
