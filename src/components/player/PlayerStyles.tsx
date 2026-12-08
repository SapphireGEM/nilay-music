'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Heart,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Video,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { formatTime, getCoverRadiusClass } from '@/components/MochyIcons';
import { Visualizer } from '@/components/Visualizer';
import { LyricsPanel } from '@/components/player/LyricsPanel';
import { NetworkMeter } from '@/components/NetworkMeter';

function TransportBar({ compact = false }: { compact?: boolean }) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    networkStats,
    shuffle,
    repeat,
    togglePlay,
    handlePrev,
    handleNext,
    seek,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
    setContextTrack,
  } = useMochy();

  const liked = currentTrack ? isLiked(currentTrack.id) : false;
  const isStreamLoading =
    networkStats.status === 'connecting' || networkStats.status === 'buffering';
  const playedPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="w-full space-y-3">
      {/* Live Network Speed, Latency & Buffering Bar */}
      <NetworkMeter variant="bar" />

      {/* Seek Bar with Buffered Ahead Track */}
      <div>
        <div className="relative h-5 flex items-center">
          <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none">
            <div
              className="absolute inset-y-0 left-0 bg-white/25 transition-all duration-300"
              style={{ width: `${networkStats.bufferedPercent}%` }}
            />
            <div
              className={`relative h-full bg-pink-500 transition-all duration-150 ${
                isStreamLoading ? 'animate-pulse' : ''
              }`}
              style={{ width: `${playedPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => seek(Number(e.target.value))}
            className="relative z-10 w-full opacity-0 cursor-pointer h-5"
            aria-label="Seek timeline"
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-zinc-400">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Main Transport Controls */}
      <div className="flex items-center justify-between gap-2">
        {!compact && (
          <button
            onClick={toggleShuffle}
            className={`p-2 rounded-full transition ${
              shuffle ? 'text-pink-400' : 'text-zinc-400 hover:text-white'
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-3 sm:gap-6 mx-auto">
          <button
            onClick={handlePrev}
            className="p-2 text-zinc-200 hover:text-white active:scale-95 transition"
            title="Previous"
          >
            <SkipBack className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
          </button>

          <button
            onClick={togglePlay}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white text-black flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition"
            title={isStreamLoading ? 'Buffering... tap to pause' : 'Play / Pause'}
          >
            {isStreamLoading ? (
              <Loader2 className="w-6 h-6 sm:w-7 sm:h-7 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
            ) : (
              <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
            )}
          </button>

          <button
            onClick={handleNext}
            className="p-2 text-zinc-200 hover:text-white active:scale-95 transition"
            title="Next"
          >
            <SkipForward className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
          </button>
        </div>

        {!compact && (
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              onClick={cycleRepeat}
              className={`p-2 rounded-full transition ${
                repeat !== 'off' ? 'text-pink-400' : 'text-zinc-400 hover:text-white'
              }`}
              title={`Repeat: ${repeat}`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
            </button>
            {currentTrack && (
              <>
                <button
                  onClick={() => toggleLike(currentTrack)}
                  className={`p-2 rounded-full transition ${
                    liked ? 'text-pink-500 scale-110' : 'text-zinc-400 hover:text-white'
                  }`}
                  title="Like"
                >
                  <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={() => setContextTrack(currentTrack)}
                  className="p-2 rounded-full text-zinc-400 hover:text-white transition"
                  title="More Options"
                >
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function FlagshipView() {
  const { currentTrack, customisation, analyser, isPlaying, audioLab } = useMochy();
  const radius = getCoverRadiusClass(customisation.coverRounding);

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-md mx-auto w-full py-1 sm:py-2">
      <div className="my-auto flex flex-col items-center w-full">
        <div
          className={`w-52 h-52 min-[380px]:w-60 min-[380px]:h-60 sm:w-72 sm:h-72 ${radius} overflow-hidden bg-zinc-900 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-transform duration-500 ${
            isPlaying ? 'scale-100' : 'scale-95 opacity-90'
          }`}
        >
          <img
            src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
            alt={currentTrack?.title || 'Cover'}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="w-full mt-4 sm:mt-6 text-left">
          <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
            {currentTrack?.title || 'No Track Selected'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 truncate mt-0.5">
            {currentTrack
              ? `${currentTrack.artist} • ${currentTrack.album}`
              : 'Pick a song from Home, Search, or Library'}
          </p>
        </div>

        <div className="w-full mt-3 sm:mt-4">
          <Visualizer
            analyser={analyser}
            isPlaying={isPlaying}
            accentColor={customisation.accentColor}
            height={30}
          />
        </div>

        {(audioLab.eightD.enabled ||
          audioLab.reverb.enabled ||
          audioLab.eq.enabled ||
          audioLab.loudness.enabled) && (
          <div className="flex flex-wrap gap-1.5 w-full mt-2">
            {audioLab.eq.enabled && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-200">
                EQ: {audioLab.eq.presetId}
              </span>
            )}
            {audioLab.eightD.enabled && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300">
                8D Spatial
              </span>
            )}
            {audioLab.reverb.enabled && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 capitalize">
                {audioLab.reverb.presetId} Reverb
              </span>
            )}
            {audioLab.loudness.enabled && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 capitalize">
                Loudness
              </span>
            )}
          </div>
        )}
      </div>

      <TransportBar />
    </div>
  );
}

export function TurntableView() {
  const { currentTrack, isPlaying, currentTime, duration } = useMochy();
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const armAngle = isPlaying ? 18 + progress * 16 : 2;

  return (
    <div className="flex flex-col items-center justify-between h-full max-w-md mx-auto w-full py-1 sm:py-2">
      <div className="my-auto flex flex-col items-center w-full">
        <div className="relative w-52 h-52 min-[380px]:w-60 min-[380px]:h-60 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Spinning Vinyl Disc */}
          <div
            className="w-full h-full rounded-full bg-[radial-gradient(circle,#27272a_0%,#09090b_35%,#18181b_55%,#09090b_75%,#18181b_100%)] border-4 border-zinc-800 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex items-center justify-center animate-[spin_6s_linear_infinite]"
            style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
          >
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-zinc-900 shadow-inner relative">
              <img
                src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
                alt="Vinyl Label"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 m-auto w-4 h-4 rounded-full bg-zinc-950 border border-white/30" />
            </div>
          </div>

          {/* Tonearm */}
          <div
            className="absolute -top-2 right-2 origin-top-right transition-transform duration-700 pointer-events-none"
            style={{ transform: `rotate(${armAngle}deg)` }}
          >
            <div className="w-6 h-6 rounded-full bg-zinc-300 border-2 border-zinc-600 shadow" />
            <div className="w-1.5 h-32 bg-gradient-to-b from-zinc-300 to-zinc-500 mx-auto rounded-full -mt-1" />
            <div className="w-3.5 h-6 bg-pink-500 rounded-sm mx-auto -mt-1 shadow" />
          </div>
        </div>

        <div className="w-full mt-6 text-center">
          <h2 className="text-xl font-bold text-white truncate">
            {currentTrack?.title || 'Turntable Ready'}
          </h2>
          <p className="text-sm text-zinc-400 truncate mt-0.5">
            {currentTrack?.artist || 'Select a track'}
          </p>
        </div>
      </div>

      <TransportBar />
    </div>
  );
}

export function VideoView() {
  const { currentTrack, isPlaying, currentTime } = useMochy();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const videoSrc = currentTrack
    ? currentTrack.videoId
      ? `/api/stream?provider=yt&type=video&id=${encodeURIComponent(
          currentTrack.videoId
        )}&q=${encodeURIComponent(`${currentTrack.title} ${currentTrack.artist}`)}`
      : `/api/stream?provider=yt&type=video&q=${encodeURIComponent(
          `${currentTrack.title} ${currentTrack.artist}`
        )}`
    : '';

  useEffect(() => {
    setVideoFailed(false);
  }, [currentTrack?.id]);

  // Keep muted video synced to our Web Audio-processed audio playback
  useEffect(() => {
    const v = videoRef.current;
    if (!v || videoFailed) return;
    if (isPlaying) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isPlaying, videoFailed]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || videoFailed) return;
    if (Math.abs(v.currentTime - currentTime) > 0.6) {
      v.currentTime = currentTime;
    }
  }, [currentTime, videoFailed]);

  return (
    <div className="flex flex-col justify-between h-full max-w-3xl mx-auto w-full gap-4 py-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
        <div className="relative rounded-2xl overflow-hidden bg-black border border-white/15 flex items-center justify-center min-h-[220px]">
          {videoSrc && !videoFailed ? (
            <video
              ref={videoRef}
              src={videoSrc}
              muted
              playsInline
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <img
                src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
                alt="Canvas fallback"
                className="absolute inset-0 w-full h-full object-cover opacity-35 blur-xl scale-110"
              />
              <Video className="w-10 h-10 text-zinc-400 relative z-10 mb-2" />
              <p className="text-xs text-zinc-300 relative z-10">
                Ambient Canvas Mode (Video unavailable for this track)
              </p>
            </div>
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 min-h-[220px] max-h-[340px] overflow-hidden flex flex-col">
          <LyricsPanel compact />
        </div>
      </div>

      <div className="text-center">
        <h2 className="text-lg font-bold text-white truncate">
          {currentTrack?.title || 'Full Video Mode'}
        </h2>
        <p className="text-xs text-zinc-400 truncate">{currentTrack?.artist}</p>
      </div>

      <TransportBar />
    </div>
  );
}

export function PosterView() {
  const { currentTrack } = useMochy();
  return (
    <div className="relative flex flex-col justify-end h-full max-w-md mx-auto w-full rounded-3xl overflow-hidden border border-white/15 bg-zinc-900 p-4 sm:p-6 shadow-2xl">
      {currentTrack?.coverUrl && (
        <img
          src={currentTrack.coverUrl}
          alt={currentTrack.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-transparent" />
      <div className="relative z-10 space-y-4 sm:space-y-5">
        <div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-pink-400 font-semibold">
            NOW PLAYING
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight mt-1">
            {currentTrack?.title || 'Select Track'}
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 mt-1">
            {currentTrack?.artist}
          </p>
        </div>
        <TransportBar />
      </div>
    </div>
  );
}

export function TimelineView() {
  const { currentTrack, currentTime, duration, seek } = useMochy();
  const bars = 44;
  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <div className="flex flex-col justify-between h-full max-w-md mx-auto w-full py-2 sm:py-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <img
          src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
          alt={currentTrack?.title || 'Track'}
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/15 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-bold text-white truncate">
            {currentTrack?.title || 'No Track'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 truncate">{currentTrack?.artist}</p>
        </div>
      </div>

      {/* Interactive Timeline Waveform */}
      <div className="my-auto py-4 sm:py-8">
        <div className="flex items-end justify-between gap-1 h-20 sm:h-28 px-1">
          {Array.from({ length: bars }).map((_, i) => {
            const ratio = i / bars;
            const passed = ratio <= progress;
            const barH =
              25 + Math.abs(Math.sin(i * 0.7) * 55 + Math.cos(i * 1.9) * 20);
            return (
              <button
                key={i}
                onClick={() => duration > 0 && seek(ratio * duration)}
                className={`flex-1 rounded-full transition-all ${
                  passed
                    ? 'bg-gradient-to-t from-pink-500 to-violet-400'
                    : 'bg-white/15 hover:bg-white/30'
                }`}
                style={{ height: `${Math.min(100, barH)}%` }}
              />
            );
          })}
        </div>
      </div>

      <TransportBar />
    </div>
  );
}

export function LyricsStageView() {
  const { currentTrack } = useMochy();
  return (
    <div className="flex flex-col justify-between h-full max-w-xl mx-auto w-full gap-4 py-2">
      <div className="flex items-center gap-3 pb-2 border-b border-white/10">
        <img
          src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
          alt=""
          className="w-11 h-11 rounded-xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white truncate">
            {currentTrack?.title}
          </p>
          <p className="text-xs text-zinc-400 truncate">
            {currentTrack?.artist}
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <LyricsPanel />
      </div>

      <TransportBar compact />
    </div>
  );
}

export function BedsideClockView() {
  const {
    currentTrack,
    isPlaying,
    networkStats,
    togglePlay,
    handlePrev,
    handleNext,
    currentTime,
    duration,
  } = useMochy();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isStreamLoading =
    networkStats.status === 'connecting' || networkStats.status === 'buffering';

  return (
    <div className="flex flex-col items-center justify-center h-full max-w-xl mx-auto w-full text-center gap-4 sm:gap-6 py-2 sm:py-4">
      <div className="text-5xl min-[380px]:text-6xl sm:text-8xl font-extralight tracking-tight text-white tabular-nums">
        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
      <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">
        {now.toLocaleDateString([], {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        })}
      </p>

      <NetworkMeter variant="pill" />

      {currentTrack && (
        <div className="w-full bg-white/[0.04] border border-white/10 rounded-2xl p-3 sm:p-4 flex items-center gap-3 sm:gap-4 text-left">
          <img
            src={currentTrack.coverUrl || '/placeholder-cover.svg'}
            alt=""
            className="w-14 h-14 rounded-xl object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">
              {currentTrack.title}
            </p>
            <p className="text-xs text-zinc-400 truncate">
              {isStreamLoading
                ? `${networkStats.status === 'connecting' ? 'Loading' : 'Buffering'} (${networkStats.waitingSeconds}s)...`
                : currentTrack.artist}
            </p>
            <div className="relative h-1 w-full bg-white/10 rounded-full mt-2 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-white/25"
                style={{ width: `${networkStats.bufferedPercent}%` }}
              />
              <div
                className={`relative h-full bg-pink-400 ${isStreamLoading ? 'animate-pulse' : ''}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={handlePrev} className="p-2 text-zinc-400 hover:text-white">
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              onClick={togglePlay}
              className="p-3 rounded-full bg-white text-black"
            >
              {isStreamLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>
            <button onClick={handleNext} className="p-2 text-zinc-400 hover:text-white">
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BedsideTilesView() {
  const { currentTrack } = useMochy();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full max-w-4xl mx-auto w-full py-2">
      {/* Left Tile: Music */}
      <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-5 flex flex-col justify-between">
        <div className="flex items-center gap-4">
          <img
            src={currentTrack?.coverUrl || '/placeholder-cover.svg'}
            alt=""
            className="w-20 h-20 rounded-2xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <span className="text-[10px] uppercase tracking-widest text-pink-400">
              Music Tile
            </span>
            <h3 className="text-lg font-bold text-white truncate">
              {currentTrack?.title || 'No Track'}
            </h3>
            <p className="text-xs text-zinc-400 truncate">
              {currentTrack?.artist}
            </p>
          </div>
        </div>
        <TransportBar />
      </div>

      {/* Right Tile: Clock + Lyrics */}
      <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-5 flex flex-col min-h-[260px] overflow-hidden">
        <div className="flex items-baseline justify-between border-b border-white/10 pb-3 mb-3">
          <span className="text-3xl font-light text-white tabular-nums">
            {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="text-xs text-zinc-400 flex items-center gap-1">
            <Disc3 className="w-3.5 h-3.5 text-pink-400" />
            {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <LyricsPanel compact />
        </div>
      </div>
    </div>
  );
}
