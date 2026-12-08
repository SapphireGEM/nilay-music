'use client';

import { useEffect, useState } from 'react';
import {
  Clock,
  Heart,
  MoreVertical,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { formatTime, getCoverRadiusClass } from '@/components/MochyIcons';
import { NetworkMeter } from '@/components/NetworkMeter';
import { Track } from '@/types/music';

const GENRE_CARDS = [
  { name: 'Pop Hits', query: 'pop hits 2025', color: '#ec4899' },
  { name: 'Hip-Hop & Rap', query: 'hip hop rap hits', color: '#f97316' },
  { name: 'Bollywood & Desi', query: 'bollywood romantic hits', color: '#eab308' },
  { name: 'Electronic / Phonk', query: 'electronic edm phonk', color: '#06b6d4' },
  { name: 'Indie & Alt', query: 'indie alternative rock', color: '#8b5cf6' },
  { name: 'R&B / Soul', query: 'rnb soul hits', color: '#10b981' },
];

export function SearchScreen({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const {
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    localTracks,
    playQueue,
    currentTrack,
    toggleLike,
    isLiked,
    setContextTrack,
    customisation,
  } = useMochy();

  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<'online' | 'local'>('online');
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  const performSearch = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    addRecentSearch(clean);
    if (scope === 'local') return;

    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setResults(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const localFiltered = query.trim()
    ? localTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(query.toLowerCase()) ||
          t.artist.toLowerCase().includes(query.toLowerCase())
      )
    : localTracks;

  const shownTracks = scope === 'local' ? localFiltered : results;
  const radius = getCoverRadiusClass(customisation.coverRounding);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Search
        </h1>
        <NetworkMeter variant="pill" />
      </div>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          performSearch(query);
        }}
        className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-2xl px-4 py-3 focus-within:border-pink-500/60 transition"
      >
        <Search className="w-5 h-5 text-zinc-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any song, artist, album..."
          className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-400 outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="p-1 rounded-full hover:bg-white/10 text-zinc-400"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Scope Toggle */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['online', 'local'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setScope(tab)}
            className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold capitalize shrink-0 transition ${
              scope === tab
                ? 'bg-white text-black'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            {tab === 'online'
              ? 'All Sources (Saavn + YT)'
              : `Local (${localTracks.length})`}
          </button>
        ))}
      </div>

      {/* Empty state: Recent Searches + Genre Cards */}
      {scope === 'online' && results.length === 0 && !loading && (
        <div className="space-y-6">
          {recentSearches.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Recent Searches
                </span>
                <button
                  onClick={clearRecentSearches}
                  className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setQuery(item);
                      performSearch(item);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200"
                  >
                    <Clock className="w-3 h-3 text-zinc-400" />
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Browse Categories
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GENRE_CARDS.map((g) => (
                <button
                  key={g.name}
                  onClick={() => {
                    setQuery(g.query);
                    performSearch(g.query);
                  }}
                  className="relative overflow-hidden rounded-2xl p-4 h-24 text-left border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition flex items-end"
                >
                  <div
                    className="absolute -right-4 -top-4 w-20 h-20 rounded-full opacity-35 blur-md"
                    style={{ backgroundColor: g.color }}
                  />
                  <span className="text-sm font-bold text-white relative z-10">
                    {g.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Results List */}
      {loading ? (
        <div className="py-12 flex flex-col items-center gap-3 text-zinc-400 text-sm">
          <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <span>Searching YouTube Music & JioSaavn...</span>
        </div>
      ) : (
        shownTracks.length > 0 && (
          <div className="space-y-1.5">
            {shownTracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              const liked = isLiked(track.id);
              return (
                <div
                  key={`${track.id}-${idx}`}
                  className={`flex items-center gap-3 p-2.5 rounded-2xl border transition ${
                    active
                      ? 'bg-pink-500/15 border-pink-500/40'
                      : 'bg-white/[0.03] hover:bg-white/[0.07] border-transparent'
                  }`}
                >
                  <button
                    onClick={() => playQueue(shownTracks, idx)}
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
                        {track.artist} • {track.album}
                      </p>
                    </div>
                  </button>

                  {track.duration > 0 && (
                    <span className="text-xs font-mono text-zinc-500 hidden sm:inline">
                      {formatTime(track.duration)}
                    </span>
                  )}

                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-400 uppercase shrink-0">
                    {track.source === 'jiosaavn'
                      ? 'Saavn'
                      : track.source === 'ytmusic'
                      ? 'YT'
                      : track.source === 'local'
                      ? 'Local'
                      : 'Audio'}
                  </span>

                  <button
                    onClick={() => toggleLike(track)}
                    className={`p-1.5 rounded-full ${
                      liked ? 'text-pink-500' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  </button>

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
        )
      )}
    </div>
  );
}
