'use client';

import { useState } from 'react';
import {
  Download,
  Heart,
  ListEnd,
  ListPlus,
  Play,
  Plus,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { getPlayableAudioUrl } from '@/lib/audioUrl';

export function TrackContextSheet() {
  const { contextTrack } = useMochy();
  if (!contextTrack) return null;
  return <TrackContextSheetInner key={contextTrack.id} />;
}

function TrackContextSheetInner() {
  const {
    contextTrack,
    setContextTrack,
    playTrack,
    playNext,
    addToQueue,
    toggleLike,
    isLiked,
    playlists,
    addTrackToPlaylist,
    createPlaylist,
    showToast,
    customisation,
  } = useMochy();

  const [showPlaylists, setShowPlaylists] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showShareCard, setShowShareCard] = useState(false);

  if (!contextTrack) return null;

  const liked = isLiked(contextTrack.id);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = getPlayableAudioUrl(
      contextTrack,
      customisation.streamQuality || 'balanced'
    );
    a.download = `${contextTrack.artist} - ${contextTrack.title}.m4a`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Started audio download');
    setContextTrack(null);
  };

  if (showShareCard) {
    return (
      <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl overflow-hidden bg-gradient-to-br from-pink-600/30 via-zinc-900 to-violet-700/30 border border-white/20 p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.2em] text-pink-300 font-semibold">
              NILAY Song Card
            </span>
            <button
              onClick={() => {
                setShowShareCard(false);
                setContextTrack(null);
              }}
              className="p-1.5 rounded-full bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <img
            src={contextTrack.coverUrl || '/placeholder-cover.svg'}
            alt=""
            className="w-full aspect-square rounded-2xl object-cover shadow-2xl"
          />

          <div>
            <h3 className="text-xl font-bold text-white">
              {contextTrack.title}
            </h3>
            <p className="text-sm text-zinc-300">{contextTrack.artist}</p>
            <p className="text-xs text-zinc-500 mt-1">{contextTrack.album}</p>
          </div>

          <button
            onClick={async () => {
              const text = `Listening to "${contextTrack.title}" by ${contextTrack.artist} on NILAY Music`;
              if (navigator.share) {
                await navigator.share({ title: contextTrack.title, text }).catch(() => {});
              } else {
                await navigator.clipboard.writeText(text);
                showToast('Copied song info to clipboard');
              }
              setShowShareCard(false);
              setContextTrack(null);
            }}
            className="w-full py-2.5 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" /> Share Song
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
      onClick={() => {
        setShowPlaylists(false);
        setContextTrack(null);
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/15 p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <img
            src={contextTrack.coverUrl || '/placeholder-cover.svg'}
            alt=""
            className="w-12 h-12 rounded-xl object-cover bg-zinc-800 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">
              {contextTrack.title}
            </p>
            <p className="text-xs text-zinc-400 truncate">
              {contextTrack.artist}
            </p>
          </div>
          <button
            onClick={() => {
              setShowPlaylists(false);
              setContextTrack(null);
            }}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/15"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showPlaylists ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Add to Playlist
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlaylistName.trim()) return;
                const pl = createPlaylist(newPlaylistName);
                addTrackToPlaylist(pl.id, contextTrack);
                setNewPlaylistName('');
                setShowPlaylists(false);
                setContextTrack(null);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-pink-500 text-white text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create
              </button>
            </form>

            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => {
                    addTrackToPlaylist(pl.id, contextTrack);
                    setShowPlaylists(false);
                    setContextTrack(null);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm"
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="text-xs text-zinc-400">
                    {pl.tracks.length} songs
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <button
              onClick={() => {
                playTrack(contextTrack);
                setContextTrack(null);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <Play className="w-4 h-4 text-pink-400" /> Play Now
            </button>
            <button
              onClick={() => {
                playNext(contextTrack);
                setContextTrack(null);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <ListEnd className="w-4 h-4 text-sky-400" /> Play Next
            </button>
            <button
              onClick={() => {
                addToQueue(contextTrack);
                setContextTrack(null);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <ListPlus className="w-4 h-4 text-violet-400" /> Add to Queue
            </button>
            <button
              onClick={() => {
                toggleLike(contextTrack);
                setContextTrack(null);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <Heart
                className={`w-4 h-4 ${
                  liked ? 'text-pink-500 fill-current' : 'text-zinc-300'
                }`}
              />
              {liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
            </button>
            <button
              onClick={() => setShowPlaylists(true)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <Plus className="w-4 h-4 text-emerald-400" /> Add to Playlist
            </button>
            <button
              onClick={handleDownload}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <Download className="w-4 h-4 text-amber-400" /> Download Track
            </button>
            <button
              onClick={() => setShowShareCard(true)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm"
            >
              <Sparkles className="w-4 h-4 text-pink-400" /> Create Share Card
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
