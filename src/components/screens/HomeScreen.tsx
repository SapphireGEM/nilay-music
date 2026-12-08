'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Heart,
  Loader2,
  MoreVertical,
  Play,
  Radio,
  Sparkles,
  User,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import {
  MochyMarkIcon,
  formatTime,
  getCoverRadiusClass,
} from '@/components/MochyIcons';
import { NetworkMeter } from '@/components/NetworkMeter';
import { Track } from '@/types/music';

interface HomeData {
  heroSlides: Track[];
  quickPicks: Track[];
  globalHits: Track[];
  chillVibes: Track[];
  moods: Array<{ id: string; name: string; color: string; query: string }>;
}

export function HomeScreen({
  onSelectMood,
}: {
  onSelectMood: (query: string) => void;
}) {
  const {
    history,
    playlists,
    likedTracks,
    playTrack,
    playQueue,
    currentTrack,
    isPlaying,
    toggleLike,
    isLiked,
    setContextTrack,
    customisation,
    setShowRecap,
    setShowProfileModal,
    setShowJamModal,
    jamRoom,
  } = useMochy();

  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [loadElapsed, setLoadElapsed] = useState(0);

  useEffect(() => {
    fetch('/api/home')
      .then((r) => r.json())
      .then((d: HomeData) => setHomeData(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (homeData) return;
    const t = setInterval(() => setLoadElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [homeData]);

  const heroSlides = homeData?.heroSlides || [];
  const activeHero = heroSlides[heroIdx] || heroSlides[0];
  const radius = getCoverRadiusClass(customisation.coverRounding);

  const recentTracks = history.slice(0, 10).map((h) => h.track);

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-6 sm:space-y-8">
      {/* Mochy Top Header */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <MochyMarkIcon className="w-7 h-7 sm:w-8 sm:h-8 text-white shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-brand text-lg sm:text-2xl font-black tracking-[0.14em] bg-gradient-to-r from-white via-pink-200 to-violet-300 bg-clip-text text-transparent leading-none">
                NILAY
              </span>
              <span className="hidden sm:inline-flex text-[9px] px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-zinc-300 uppercase tracking-[0.2em] font-semibold">
                Music
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex">
              <NetworkMeter variant="pill" />
            </div>
            <button
              onClick={() => setShowJamModal(true)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                jamRoom
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200'
              }`}
              title="Listen Together (Jam)"
            >
              <Radio className={`w-3.5 h-3.5 ${jamRoom ? 'animate-pulse text-emerald-400' : 'text-pink-400'}`} />
              <span>{jamRoom ? `Jam · ${jamRoom.members.length}` : 'Jam'}</span>
            </button>

            <button
              onClick={() => setShowRecap(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition"
              title="Rewrap Stats"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              <span className="hidden min-[380px]:inline">Rewrap</span>
            </button>

            <button
              onClick={() => setShowProfileModal(true)}
              className="w-9 h-9 rounded-full overflow-hidden bg-zinc-800 border border-white/15 flex items-center justify-center hover:scale-105 transition shrink-0"
              title={customisation.username}
            >
              {customisation.avatarDataUrl ? (
                <img
                  src={customisation.avatarDataUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-zinc-300" />
              )}
            </button>
          </div>
        </div>

        {/* Dedicated Mobile Network Meter Strip (prevents cramped header on phones) */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <NetworkMeter variant="pill" />
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            {(customisation.streamQuality || 'balanced') === 'saver'
              ? '96k Saver'
              : customisation.streamQuality === 'high'
              ? '320k High'
              : '160k AAC'}
          </span>
        </div>
      </div>

      {/* Hero Carousel (Mochyy Style) */}
      {customisation.homeStyle === 'mochyy' && activeHero && (
        <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 min-h-[200px] sm:min-h-[260px] flex items-end p-4 sm:p-7 shadow-2xl">
          <img
            src={activeHero.coverUrl || '/placeholder-cover.svg'}
            alt={activeHero.title}
            className="absolute inset-0 w-full h-full object-cover opacity-55 scale-105 transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 w-full">
            <div className="space-y-1 max-w-lg min-w-0">
              <span className="text-[10px] uppercase tracking-[0.25em] text-pink-400 font-bold">
                Featured Pick
              </span>
              <h2 className="text-xl sm:text-3xl font-extrabold text-white leading-tight line-clamp-2">
                {activeHero.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 truncate">{activeHero.artist}</p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() =>
                  playTrack(activeHero, homeData?.quickPicks || heroSlides)
                }
                className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-sm flex items-center gap-2 hover:scale-105 transition shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" /> Play
              </button>
              <button
                onClick={() => toggleLike(activeHero)}
                className={`p-2.5 rounded-full border border-white/20 backdrop-blur-md transition ${
                  isLiked(activeHero.id)
                    ? 'bg-pink-500 text-white border-pink-400'
                    : 'bg-black/40 text-white hover:bg-black/60'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    isLiked(activeHero.id) ? 'fill-current' : ''
                  }`}
                />
              </button>
              {heroSlides.length > 1 && (
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={() =>
                      setHeroIdx(
                        (i) => (i - 1 + heroSlides.length) % heroSlides.length
                      )
                    }
                    className="p-2 rounded-full bg-black/40 hover:bg-black/70 border border-white/15"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      setHeroIdx((i) => (i + 1) % heroSlides.length)
                    }
                    className="p-2 rounded-full bg-black/40 hover:bg-black/70 border border-white/15"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Keep Listening (History) */}
      {recentTracks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Keep Listening</h3>
            <span className="text-xs text-zinc-500">
              {recentTracks.length} recent
            </span>
          </div>
          <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 snap-x snap-mandatory">
            {recentTracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              return (
                <button
                  key={`${track.id}-${idx}`}
                  onClick={() => playQueue(recentTracks, idx)}
                  className="group w-32 sm:w-36 shrink-0 text-left space-y-2 snap-start"
                >
                  <div
                    className={`relative w-32 h-32 sm:w-36 sm:h-36 ${radius} overflow-hidden bg-zinc-900 border border-white/10`}
                  >
                    <img
                      src={track.coverUrl || '/placeholder-cover.svg'}
                      alt={track.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {active && isPlaying && (
                      <div className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-pink-500 flex items-center justify-center shadow">
                        <Disc3 className="w-4 h-4 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-xs font-semibold truncate ${
                        active ? 'text-pink-400' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {track.artist}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick Picks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Quick Picks</h3>
          {homeData?.quickPicks?.length ? (
            <button
              onClick={() => playQueue(homeData.quickPicks, 0)}
              className="text-xs text-pink-400 hover:underline font-medium"
            >
              Play All
            </button>
          ) : null}
        </div>

        {!homeData ? (
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-zinc-300">
              <Loader2 className="w-3.5 h-3.5 text-pink-400 animate-spin" />
              <span>
                {loadElapsed >= 3
                  ? `Waking server & loading catalog (${loadElapsed}s)...`
                  : 'Loading home picks...'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 rounded-2xl bg-white/5 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {homeData.quickPicks.slice(0, 8).map((track, idx) => {
              const active = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center gap-3 p-2 rounded-2xl border transition ${
                    active
                      ? 'bg-pink-500/15 border-pink-500/40'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/5'
                  }`}
                >
                  <button
                    onClick={() => playQueue(homeData.quickPicks, idx)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <img
                      src={track.coverUrl || '/placeholder-cover.svg'}
                      alt={track.title}
                      className={`w-12 h-12 ${radius} object-cover bg-zinc-800 shrink-0`}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          active ? 'text-pink-300' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {track.artist}
                      </p>
                    </div>
                  </button>
                  {track.duration > 0 && (
                    <span className="text-[11px] font-mono text-zinc-500">
                      {formatTime(track.duration)}
                    </span>
                  )}
                  <button
                    onClick={() => setContextTrack(track)}
                    className="p-1.5 rounded-full text-zinc-400 hover:text-white"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Your Playlists & Liked Shortcut */}
      {(playlists.length > 0 || likedTracks.length > 0) && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-white">Your Mixes & Likes</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {likedTracks.length > 0 && (
              <button
                onClick={() => playQueue(likedTracks, 0)}
                className="p-4 rounded-2xl bg-gradient-to-br from-pink-600/30 to-rose-900/30 border border-pink-500/30 text-left hover:scale-[1.02] transition"
              >
                <Heart className="w-6 h-6 text-pink-400 fill-current mb-2" />
                <p className="text-sm font-bold text-white">Liked Songs</p>
                <p className="text-xs text-zinc-400">
                  {likedTracks.length} track(s)
                </p>
              </button>
            )}
            {playlists.slice(0, 3).map((pl) => (
              <button
                key={pl.id}
                onClick={() => pl.tracks.length > 0 && playQueue(pl.tracks, 0)}
                className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 text-left hover:bg-white/[0.09] transition"
              >
                <Disc3 className="w-6 h-6 text-violet-400 mb-2" />
                <p className="text-sm font-bold text-white truncate">
                  {pl.name}
                </p>
                <p className="text-xs text-zinc-400">
                  {pl.tracks.length} track(s)
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Global Hits */}
      {homeData?.globalHits?.length ? (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-white">Global Hits</h3>
          <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 snap-x snap-mandatory">
            {homeData.globalHits.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => playQueue(homeData.globalHits, idx)}
                className="group w-32 sm:w-36 shrink-0 text-left space-y-2 snap-start"
              >
                <div
                  className={`w-32 h-32 sm:w-36 sm:h-36 ${radius} overflow-hidden bg-zinc-900 border border-white/10`}
                >
                  <img
                    src={track.coverUrl || '/placeholder-cover.svg'}
                    alt={track.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white truncate">
                    {track.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {track.artist}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Moods & Genres */}
      {homeData?.moods?.length ? (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-white">Moods & Genres</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {homeData.moods.map((mood) => (
              <button
                key={mood.id}
                onClick={() => onSelectMood(mood.query)}
                className="relative overflow-hidden rounded-2xl p-4 text-left border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] transition"
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{ backgroundColor: mood.color }}
                />
                <p className="text-sm font-semibold text-white pl-1.5">
                  {mood.name}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
