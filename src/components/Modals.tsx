'use client';

import { useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Copy,
  Disc3,
  LogOut,
  Radio,
  Share2,
  Sparkles,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { MochyMarkIcon } from '@/components/MochyIcons';

export function RecapModal() {
  const { showRecap, setShowRecap, history, likedTracks, playlists, customisation } =
    useMochy();

  if (!showRecap) return null;

  const totalSeconds = history.reduce((acc, h) => acc + h.listenedSeconds, 0);
  const totalPlays = history.reduce((acc, h) => acc + h.playCount, 0);
  const topSongs = [...history]
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 5);

  const artistCounts = new Map<string, number>();
  for (const h of history) {
    artistCounts.set(
      h.track.artist,
      (artistCounts.get(h.track.artist) || 0) + h.playCount
    );
  }
  const topArtists = Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => setShowRecap(false)}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-gradient-to-b from-zinc-900 to-black border border-white/15 p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-400" />
            <h2 className="text-lg font-extrabold text-white">
              NILAY Rewrap Receipt
            </h2>
          </div>
          <button
            onClick={() => setShowRecap(false)}
            className="p-1.5 rounded-full bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Clock className="w-4 h-4 text-pink-400 mx-auto mb-1" />
            <p className="text-lg font-black text-white">
              {Math.max(0, Math.round(totalSeconds / 60))}m
            </p>
            <p className="text-[10px] text-zinc-400 uppercase">Listened</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Disc3 className="w-4 h-4 text-violet-400 mx-auto mb-1" />
            <p className="text-lg font-black text-white">{totalPlays}</p>
            <p className="text-[10px] text-zinc-400 uppercase">Plays</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Award className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-lg font-black text-white">
              {likedTracks.length + playlists.length}
            </p>
            <p className="text-[10px] text-zinc-400 uppercase">Saved</p>
          </div>
        </div>

        {/* Top Songs */}
        <div className="space-y-2">
          <h3 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Top Tracks for {customisation.username}
          </h3>
          {topSongs.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Play some songs to populate your Rewrap!
            </p>
          ) : (
            topSongs.map((entry, idx) => (
              <div
                key={entry.track.id}
                className="flex items-center gap-3 bg-white/[0.04] rounded-xl p-2"
              >
                <span className="text-xs font-mono text-pink-400 w-4 text-center">
                  #{idx + 1}
                </span>
                <img
                  src={entry.track.coverUrl || '/placeholder-cover.svg'}
                  alt=""
                  className="w-9 h-9 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {entry.track.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {entry.track.artist}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  {entry.playCount}×
                </span>
              </div>
            ))
          )}
        </div>

        {/* Top Artists */}
        {topArtists.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Top Artists
            </h3>
            <div className="flex flex-wrap gap-2">
              {topArtists.map(([artist, count]) => (
                <span
                  key={artist}
                  className="px-3 py-1 rounded-full bg-white/10 text-xs text-white"
                >
                  {artist} ({count})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfileModal() {
  const { showProfileModal, setShowProfileModal, customisation, setCustomisation, showToast } =
    useMochy();
  const [name, setName] = useState(customisation.username);
  const [bio, setBio] = useState(customisation.bio);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  if (!showProfileModal) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => setShowProfileModal(false)}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-white/15 p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Your Profile</h2>
          <button
            onClick={() => setShowProfileModal(false)}
            className="p-1.5 rounded-full bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-zinc-800 border border-white/15 flex items-center justify-center">
            {customisation.avatarDataUrl ? (
              <img
                src={customisation.avatarDataUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-zinc-400" />
            )}
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  setCustomisation((c) => ({
                    ...c,
                    avatarDataUrl: reader.result as string,
                  }));
                }
              };
              reader.readAsDataURL(file);
            }}
          />
          <button
            onClick={() => avatarInputRef.current?.click()}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Change Photo
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-400">Username</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Bio</label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        <button
          onClick={() => {
            setCustomisation((c) => ({
              ...c,
              username: name.trim() || 'Listener',
              bio: bio.trim(),
            }));
            setShowProfileModal(false);
            showToast('Profile saved');
          }}
          className="w-full py-2.5 rounded-full bg-white text-black font-bold text-sm"
        >
          Save Profile
        </button>
      </div>
    </div>
  );
}

export function OnboardingModal() {
  const { customisation, setCustomisation, pendingJamCode } = useMochy();
  const [name, setName] = useState('');

  if (customisation.onboarded) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/15 p-7 space-y-6 shadow-2xl text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 mx-auto flex items-center justify-center shadow-lg shadow-pink-500/25">
          <MochyMarkIcon className="w-9 h-9 text-white" />
        </div>

        <div className="space-y-2">
          {pendingJamCode && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold mb-1">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Invited to Listen Together (Jam #{pendingJamCode})
            </div>
          )}
          <h2 className="text-2xl font-black text-white">
            Welcome to{' '}
            <span className="font-brand tracking-[0.08em] bg-gradient-to-r from-white via-pink-200 to-violet-300 bg-clip-text text-transparent">
              NILAY
            </span>{' '}
            Music
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            No account required. Stream full tracks, play local files, explore
            9 player styles (Flagship, iPod, Turntable, Video, Bedside), and tune
            Audio Lab FX right in your browser.
          </p>
        </div>

        <div className="text-left">
          <label className="text-xs text-zinc-400">Your Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name..."
            className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
          />
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={() =>
              setCustomisation((c) => ({ ...c, onboarded: true }))
            }
            className="flex-1 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-zinc-300"
          >
            Skip
          </button>
          <button
            onClick={() =>
              setCustomisation((c) => ({
                ...c,
                username: name.trim() || 'Listener',
                onboarded: true,
              }))
            }
            className="flex-1 py-2.5 rounded-full bg-white text-black text-xs font-bold"
          >
            Start Listening
          </button>
        </div>
      </div>
    </div>
  );
}

export function JamModal() {
  const {
    showJamModal,
    setShowJamModal,
    jamRoom,
    jamClientId,
    createJam,
    joinJam,
    leaveJam,
    showToast,
  } = useMochy();

  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  if (!showJamModal) return null;

  const inviteUrl =
    typeof window !== 'undefined' && jamRoom
      ? `${window.location.origin}/?jam=${jamRoom.code}`
      : '';

  const copyLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    showToast('Jam invite link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => setShowJamModal(false)}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/15 p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-pink-500/20 text-pink-400">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                Listen Together (Jam)
              </h2>
              <p className="text-xs text-zinc-400">
                Real-time synced playback across devices
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowJamModal(false)}
            className="p-1.5 rounded-full bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {jamRoom ? (
          <div className="space-y-4">
            {/* Room Code & Invite Link */}
            <div className="rounded-2xl bg-gradient-to-br from-pink-500/15 to-violet-600/15 border border-pink-500/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-medium">
                  Room Code
                </span>
                <span className="text-xl font-black tracking-[0.2em] text-white font-mono">
                  {jamRoom.code}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={copyLink}
                  className="flex-1 py-2.5 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied Link
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Invite Link
                    </>
                  )}
                </button>
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    onClick={() =>
                      navigator
                        .share({
                          title: 'Join my NILAY Music Jam',
                          text: `Listen together with me on NILAY Music!`,
                          url: inviteUrl,
                        })
                        .catch(() => {})
                    }
                    className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
                    title="Share Invite"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Now Syncing */}
            {jamRoom.track && (
              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-3">
                <img
                  src={jamRoom.track.coverUrl || '/placeholder-cover.svg'}
                  alt=""
                  className="w-10 h-10 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">
                    {jamRoom.track.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {jamRoom.isPlaying ? 'Playing' : 'Paused'} • Updated by{' '}
                    {jamRoom.updatedBy}
                  </p>
                </div>
              </div>
            )}

            {/* Members */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Listening Together (
                {jamRoom.members.length})
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {jamRoom.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] text-xs"
                  >
                    <span className="flex items-center gap-2 text-white font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                      {m.name} {m.id === jamClientId && '(You)'}
                    </span>
                    {m.id === jamRoom.hostId && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300">
                        Host
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={leaveJam}
              className="w-full py-2.5 rounded-full bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Jam
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              onClick={createJam}
              className="w-full py-3 rounded-full bg-gradient-to-r from-pink-500 to-violet-600 text-white font-bold text-sm shadow-lg shadow-pink-500/20 hover:scale-[1.01] transition"
            >
              Start a New Jam
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/10" />
              <span className="px-3 text-[11px] uppercase tracking-wider text-zinc-500">
                or join with code
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!joinCode.trim()) return;
                const ok = await joinJam(joinCode);
                if (ok) setJoinCode('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-letter code (e.g. NLY842)"
                maxLength={8}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder:text-zinc-500 placeholder:normal-case outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-white text-black text-xs font-bold"
              >
                Join
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
