'use client';

import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Disc3,
  FolderOpen,
  Heart,
  MoreVertical,
  Play,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { formatTime, getCoverRadiusClass } from '@/components/MochyIcons';
import { NetworkMeter } from '@/components/NetworkMeter';
import { Playlist, Track } from '@/types/music';

type LibTab = 'liked' | 'playlists' | 'local' | 'history';

export function LibraryScreen() {
  const {
    likedTracks,
    playlists,
    localTracks,
    history,
    playQueue,
    currentTrack,
    createPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    importLocalFiles,
    removeLocalTrack,
    setContextTrack,
    customisation,
  } = useMochy();

  const [tab, setTab] = useState<LibTab>('liked');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(
    null
  );
  const [newPlName, setNewPlName] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const radius = getCoverRadiusClass(customisation.coverRounding);

  const livePlaylist = selectedPlaylist
    ? playlists.find((p) => p.id === selectedPlaylist.id) || null
    : null;

  const renderTrackList = (list: Track[], onRemove?: (t: Track) => void) => {
    if (list.length === 0) {
      return (
        <div className="py-16 text-center text-zinc-500 text-sm">
          Nothing here yet.
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        {list.map((track, idx) => {
          const active = currentTrack?.id === track.id;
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
                onClick={() => playQueue(list, idx)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left"
              >
                <img
                  src={track.coverUrl || '/placeholder-cover.svg'}
                  alt={track.title}
                  className={`w-11 h-11 ${radius} object-cover bg-zinc-800 shrink-0`}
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
                <span className="text-xs font-mono text-zinc-500">
                  {formatTime(track.duration)}
                </span>
              )}
              {onRemove && (
                <button
                  onClick={() => onRemove(track)}
                  className="p-1.5 rounded-full text-zinc-500 hover:text-red-400"
                  title="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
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
    );
  };

  if (livePlaylist) {
    return (
      <div className="max-w-4xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
        <button
          onClick={() => setSelectedPlaylist(null)}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Library
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-white/5 border border-white/10 rounded-3xl p-4 sm:p-6">
          <div>
            <span className="text-[10px] uppercase tracking-[0.2em] text-pink-400 font-semibold">
              Playlist
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {livePlaylist.name}
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              {livePlaylist.tracks.length} song(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                livePlaylist.tracks.length > 0 &&
                playQueue(livePlaylist.tracks, 0)
              }
              className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Play All
            </button>
            <button
              onClick={() => {
                if (livePlaylist.tracks.length === 0) return;
                const shuffled = [...livePlaylist.tracks].sort(
                  () => Math.random() - 0.5
                );
                playQueue(shuffled, 0);
              }}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" /> Shuffle
            </button>
            <button
              onClick={() => {
                deletePlaylist(livePlaylist.id);
                setSelectedPlaylist(null);
              }}
              className="p-2 rounded-full bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400"
              title="Delete Playlist"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {renderTrackList(livePlaylist.tracks, (t) =>
          removeTrackFromPlaylist(livePlaylist.id, t.id)
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-4 pt-[max(16px,env(safe-area-inset-top))] pb-44 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Your Library
          </h1>
          <NetworkMeter variant="pill" />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              importLocalFiles(e.target.files);
              setTab('local');
            }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
          >
            <FolderOpen className="w-4 h-4 text-pink-400" /> Import Local
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 rounded-full bg-pink-500 hover:bg-pink-400 text-white text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" /> New Playlist
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPlName.trim()) return;
            createPlaylist(newPlName);
            setNewPlName('');
            setShowCreate(false);
            setTab('playlists');
          }}
          className="flex gap-2 bg-white/5 border border-white/10 rounded-2xl p-3"
        >
          <input
            type="text"
            value={newPlName}
            onChange={(e) => setNewPlName(e.target.value)}
            placeholder="Playlist name..."
            className="flex-1 bg-transparent text-sm text-white outline-none px-2"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-xl bg-white text-black text-xs font-bold"
          >
            Create
          </button>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'liked', label: `Liked (${likedTracks.length})` },
            { id: 'playlists', label: `Playlists (${playlists.length})` },
            { id: 'local', label: `Local Files (${localTracks.length})` },
            { id: 'history', label: `History (${history.length})` },
          ] as Array<{ id: LibTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
              tab === item.id
                ? 'bg-white text-black'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'liked' && (
        <div className="space-y-4">
          {likedTracks.length > 0 && (
            <button
              onClick={() => playQueue(likedTracks, 0)}
              className="px-4 py-2 rounded-full bg-pink-500/20 border border-pink-500/40 text-pink-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-current" /> Play All Liked
            </button>
          )}
          {renderTrackList(likedTracks)}
        </div>
      )}

      {tab === 'playlists' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {playlists.length === 0 ? (
            <div className="col-span-full py-16 text-center text-zinc-500 text-sm">
              No playlists yet. Click &ldquo;New Playlist&rdquo; to create one.
            </div>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                onClick={() => setSelectedPlaylist(pl)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-500/30 to-violet-600/30 border border-white/10 flex items-center justify-center shrink-0">
                  {pl.tracks[0]?.coverUrl ? (
                    <img
                      src={pl.tracks[0].coverUrl}
                      alt=""
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <Disc3 className="w-6 h-6 text-pink-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-zinc-400">
                    {pl.tracks.length} song(s)
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'local' && (
        <div className="space-y-4">
          {localTracks.length > 0 && (
            <button
              onClick={() => playQueue(localTracks, 0)}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Play Local Library
            </button>
          )}
          {renderTrackList(localTracks, (t) => removeLocalTrack(t.id))}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 text-sm flex flex-col items-center gap-2">
              <Clock className="w-6 h-6 text-zinc-600" />
              <span>Play a song to build your listening history.</span>
            </div>
          ) : (
            renderTrackList(history.map((h) => h.track))
          )}
        </div>
      )}
    </div>
  );
}
