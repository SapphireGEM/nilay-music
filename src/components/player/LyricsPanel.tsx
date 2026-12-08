'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Sparkles, Terminal } from 'lucide-react';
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
      <div className="relative overflow-hidden rounded-3xl border border-red-500/20 bg-[#090305] flex flex-col items-center justify-center h-64 gap-3 text-zinc-300 text-sm">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(239,68,68,0.22), transparent 65%)',
          }}
        />
        <div className="relative z-10 w-6 h-6 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
        <span className="relative z-10 bg-gradient-to-r from-white via-rose-200 to-red-400 bg-clip-text text-transparent font-medium">
          Fetching synced lyrics...
        </span>
      </div>
    );
  }

  const isTerminal = customisation.lyricsStyle === 'terminal';

  const getBlurClass = (distance: number) => {
    if (activeIndex < 0) {
      return distance <= 2 ? 'opacity-85 blur-0' : 'opacity-45 blur-[1.2px]';
    }
    if (distance === 0) return 'opacity-100 blur-0';
    if (distance === 1) return 'opacity-65 blur-[1.2px]';
    if (distance === 2) return 'opacity-40 blur-[2.2px]';
    return 'opacity-25 blur-[3.2px]';
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Lyrics toolbar: Sync offset & style toggle */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10 text-xs shrink-0">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span>Sync:</span>
            <button
              onClick={() =>
                setCustomisation((c) => ({
                  ...c,
                  lyricsOffsetMs: c.lyricsOffsetMs - 250,
                }))
              }
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white"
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
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white"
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
                    ? 'bg-red-500/25 text-rose-200 border border-red-400/50 shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {style === 'glow' && <Sparkles className="w-3 h-3 text-red-400" />}
                {style === 'terminal' && <Terminal className="w-3 h-3" />}
                {style}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Glowing Lyrics Stage Backdrop */}
      <div
        className={`relative flex-1 min-h-0 overflow-hidden rounded-3xl border ${
          isTerminal
            ? 'bg-black/60 border-emerald-500/20'
            : 'bg-[#080204]/95 border-red-500/20 shadow-[inset_0_0_60px_rgba(220,38,38,0.16),0_0_40px_rgba(220,38,38,0.12)]'
        }`}
      >
        {/* Multi-layer ambient crimson/white radial glow behind lyrics */}
        {!isTerminal && (
          <>
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 85% 50% at 50% 48%, rgba(239,68,68,0.22) 0%, rgba(190,18,60,0.10) 48%, transparent 80%)',
              }}
            />
            <div
              className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full blur-3xl opacity-35 animate-pulse"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(239,68,68,0.32) 45%, transparent 75%)',
              }}
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-12 w-56 h-56 rounded-full blur-3xl opacity-35 animate-pulse"
              style={{
                background:
                  'radial-gradient(circle, rgba(239,68,68,0.32) 0%, rgba(185,28,28,0.18) 50%, transparent 75%)',
              }}
            />
            {/* Top & bottom soft vignette fade into stage edges */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#080204] to-transparent z-10" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#080204] to-transparent z-10" />
          </>
        )}

        {/* Scrollable Lyrics Content */}
        <div
          className={`relative z-0 h-full overflow-y-auto px-3 sm:px-6 ${
            compact ? 'py-10 space-y-2.5' : 'py-20 sm:py-28 space-y-3 sm:space-y-4'
          } ${isTerminal ? 'font-mono p-4' : ''}`}
        >
          {lyrics?.synced && lyrics.lines.length > 0 ? (
            lyrics.lines.map((line, i) => {
              const isActive = i === activeIndex;
              const distance = activeIndex >= 0 ? Math.abs(i - activeIndex) : i;
              const blurState = getBlurClass(distance);
              const isSoft = customisation.lyricsStyle === 'soft';

              return (
                <button
                  key={`${line.time}-${i}`}
                  ref={isActive ? activeLineRef : undefined}
                  onClick={() =>
                    seek(Math.max(0, line.time - customisation.lyricsOffsetMs / 1000))
                  }
                  className={`w-full text-left transition-all duration-500 ease-out rounded-2xl px-3 sm:px-4 ${
                    isTerminal
                      ? isActive
                        ? 'py-2 text-emerald-300 bg-emerald-500/15 text-sm shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                        : 'py-1.5 text-emerald-700 text-xs hover:text-emerald-400'
                      : isActive
                      ? `py-2.5 sm:py-3 scale-[1.02] sm:scale-[1.03] origin-left border-l-2 ${
                          isSoft
                            ? 'bg-white/[0.08] border-rose-300/70'
                            : 'bg-gradient-to-r from-red-500/20 via-rose-500/10 to-transparent border-red-400 shadow-[0_0_32px_rgba(239,68,68,0.28)]'
                        }`
                      : `py-1.5 ${blurState} hover:blur-0 hover:opacity-95`
                  }`}
                >
                  {isTerminal ? (
                    <>
                      <span className="text-emerald-600 mr-2">
                        [{formatTime(line.time)}]
                      </span>
                      {line.text}
                    </>
                  ) : isActive ? (
                    <span
                      className={`inline-block max-w-full leading-snug tracking-tight font-extrabold ${
                        compact ? 'text-lg sm:text-xl' : 'text-[22px] sm:text-3xl'
                      } bg-gradient-to-r from-white via-rose-300 to-red-500 bg-clip-text text-transparent ${
                        isSoft
                          ? 'drop-shadow-[0_0_10px_rgba(244,63,94,0.45)]'
                          : 'drop-shadow-[0_0_20px_rgba(239,68,68,0.85)]'
                      }`}
                    >
                      {line.text}
                    </span>
                  ) : (
                    <span
                      className={`inline-block max-w-full leading-snug font-semibold ${
                        compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                      } bg-gradient-to-r from-white/90 via-rose-300/75 to-red-500/85 bg-clip-text text-transparent`}
                    >
                      {line.text}
                    </span>
                  )}
                </button>
              );
            })
          ) : lyrics?.plain ? (
            <div className="space-y-2 py-2">
              {lyrics.plain.split('\n').map((row, idx) => (
                <p key={idx} className="leading-relaxed font-medium">
                  <span
                    className={`inline-block max-w-full ${
                      isTerminal
                        ? 'text-emerald-300 text-xs font-mono'
                        : 'text-base sm:text-lg font-sans bg-gradient-to-r from-white via-rose-200 to-red-500 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(239,68,68,0.35)]'
                    }`}
                  >
                    {row || '\u00A0'}
                  </span>
                </p>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-zinc-400 text-sm">
              No lyrics available for this track.
            </div>
          )}
        </div>
      </div>

      {lyrics && (
        <div className="pt-2 text-[11px] text-zinc-500 text-right shrink-0">
          Source: {lyrics.source}
        </div>
      )}
    </div>
  );
}
