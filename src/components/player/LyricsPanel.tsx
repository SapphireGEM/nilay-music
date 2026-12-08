'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Terminal } from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { LyricsResult } from '@/types/music';
import { formatTime } from '@/components/MochyIcons';

export function LyricsPanel({ compact = false }: { compact?: boolean }) {
  const {
    currentTrack,
    currentTime,
    seek,
    customisation,
    setCustomisation,
  } = useMochy();

  const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!currentTrack) {
      setLyrics(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({
      title: currentTrack.title,
      artist: currentTrack.artist,
      duration: String(Math.round(currentTrack.duration || 0)),
    });
    fetch(`/api/lyrics?${params.toString()}`)
      .then((r) => r.json())
      .then((data: LyricsResult) => {
        if (!cancelled) setLyrics(data);
      })
      .catch(() => {
        if (!cancelled) setLyrics(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentTrack?.id, currentTrack?.title, currentTrack?.artist, currentTrack?.duration]);

  const adjustedTime = currentTime + customisation.lyricsOffsetMs / 1000;
  let activeIndex = -1;
  if (lyrics?.synced && lyrics.lines.length > 0) {
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (lyrics.lines[i].time <= adjustedTime) activeIndex = i;
      else break;
    }
  }

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeIndex]);

  if (!currentTrack) {
    return (
      <div className="flex items-center justify-center h-64 text-zinc-500 text-sm">
        Play a track to view lyrics
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-zinc-400 text-sm">
        <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
        <span>Fetching synced lyrics...</span>
      </div>
    );
  }

  const isTerminal = customisation.lyricsStyle === 'terminal';

  return (
    <div className="flex flex-col h-full">
      {/* Lyrics toolbar: Sync offset & Terminal toggle */}
      {!compact && (
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10 text-xs">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span>Sync:</span>
            <button
              onClick={() =>
                setCustomisation((c) => ({
                  ...c,
                  lyricsOffsetMs: c.lyricsOffsetMs - 250,
                }))
              }
              className="p-1 rounded bg-white/5 hover:bg-white/15 text-white"
              title="-0.25s"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono min-w-[52px] text-center text-zinc-200">
              {(customisation.lyricsOffsetMs / 1000).toFixed(2)}s
            </span>
            <button
              onClick={() =>
                setCustomisation((c) => ({
                  ...c,
                  lyricsOffsetMs: c.lyricsOffsetMs + 250,
                }))
              }
              className="p-1 rounded bg-white/5 hover:bg-white/15 text-white"
              title="+0.25s"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {(['glow', 'soft', 'terminal'] as const).map((style) => (
              <button
                key={style}
                onClick={() =>
                  setCustomisation((c) => ({ ...c, lyricsStyle: style }))
                }
                className={`px-2.5 py-1 rounded-full capitalize transition flex items-center gap-1 ${
                  customisation.lyricsStyle === style
                    ? 'bg-pink-500/25 text-pink-300 border border-pink-500/40'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {style === 'terminal' && <Terminal className="w-3 h-3" />}
                {style}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lyrics Content */}
      <div
        className={`flex-1 overflow-y-auto pr-2 space-y-2.5 ${
          isTerminal ? 'font-mono bg-black/50 rounded-2xl p-4 border border-emerald-500/20' : ''
        }`}
      >
        {lyrics?.synced && lyrics.lines.length > 0 ? (
          lyrics.lines.map((line, i) => {
            const isActive = i === activeIndex;
            const isPast = i < activeIndex;
            return (
              <button
                key={`${line.time}-${i}`}
                ref={isActive ? activeLineRef : undefined}
                onClick={() =>
                  seek(Math.max(0, line.time - customisation.lyricsOffsetMs / 1000))
                }
                className={`w-full text-left transition-all duration-300 rounded-xl px-2 py-1 ${
                  isTerminal
                    ? isActive
                      ? 'text-emerald-300 bg-emerald-500/10 text-sm'
                      : 'text-emerald-700 text-xs hover:text-emerald-400'
                    : isActive
                    ? customisation.lyricsStyle === 'glow'
                      ? 'text-white text-xl sm:text-2xl font-bold drop-shadow-[0_0_16px_rgba(236,72,153,0.65)] scale-[1.01] origin-left'
                      : 'text-white text-xl sm:text-2xl font-bold'
                    : isPast
                    ? 'text-zinc-500 text-base sm:text-lg font-medium hover:text-zinc-300'
                    : 'text-zinc-400/80 text-base sm:text-lg font-medium hover:text-white'
                }`}
              >
                {isTerminal && (
                  <span className="text-emerald-600 mr-2">
                    [{formatTime(line.time)}]
                  </span>
                )}
                {line.text}
              </button>
            );
          })
        ) : lyrics?.plain ? (
          <pre
            className={`whitespace-pre-wrap leading-relaxed ${
              isTerminal
                ? 'text-emerald-300 text-xs font-mono'
                : 'text-zinc-200 text-base font-sans'
            }`}
          >
            {lyrics.plain}
          </pre>
        ) : (
          <div className="py-12 text-center text-zinc-500 text-sm">
            No lyrics available for this track.
          </div>
        )}
      </div>

      {lyrics && (
        <div className="pt-2 text-[11px] text-zinc-500 text-right">
          Source: {lyrics.source}
        </div>
      )}
    </div>
  );
}
