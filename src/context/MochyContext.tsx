'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  AppCustomisation,
  AudioLabSettings,
  EqPreset,
  HistoryEntry,
  MainTab,
  NetworkTelemetry,
  Playlist,
  RepeatMode,
  Track,
} from '@/types/music';
import { DEFAULT_AUDIO_LAB, DEFAULT_CUSTOMISATION } from '@/lib/presets';
import {
  deleteLocalBlob,
  getLocalBlob,
  loadJson,
  saveJson,
  saveLocalBlob,
} from '@/lib/storage';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { JamRoomState } from '@/lib/jamStore';

export type SettingsPageId =
  | 'root'
  | 'audio_lab'
  | 'equalizer'
  | 'audio_fx'
  | 'customisation'
  | 'playback'
  | 'import_backup'
  | 'recap'
  | 'about';

export type PlayerPage = 'player' | 'lyrics' | 'queue' | 'signal';

interface NavSnapshot {
  __nilayNav: true;
  activeTab: MainTab;
  settingsPage: SettingsPageId;
  selectedPlaylistId: string | null;
  playerExpanded: boolean;
  playerPage: PlayerPage;
  showStylePicker: boolean;
  showSleepMenu: boolean;
  showRecap: boolean;
  showProfileModal: boolean;
  showJamModal: boolean;
  hasContextTrack: boolean;
}

function serializeNavKey(s: NavSnapshot): string {
  return [
    s.activeTab,
    s.settingsPage,
    s.selectedPlaylistId || '',
    s.playerExpanded ? '1' : '0',
    s.playerPage,
    s.showStylePicker ? '1' : '0',
    s.showSleepMenu ? '1' : '0',
    s.showRecap ? '1' : '0',
    s.showProfileModal ? '1' : '0',
    s.showJamModal ? '1' : '0',
    s.hasContextTrack ? '1' : '0',
  ].join('|');
}

interface MochyContextValue {
  // Navigation & UI state
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  settingsPage: SettingsPageId;
  setSettingsPage: (page: SettingsPageId) => void;
  selectedPlaylistId: string | null;
  setSelectedPlaylistId: (id: string | null) => void;
  playerExpanded: boolean;
  setPlayerExpanded: (v: boolean) => void;
  playerPage: PlayerPage;
  setPlayerPage: (p: PlayerPage) => void;
  showStylePicker: boolean;
  setShowStylePicker: (v: boolean) => void;
  showSleepMenu: boolean;
  setShowSleepMenu: (v: boolean) => void;
  showRecap: boolean;
  setShowRecap: (v: boolean) => void;
  showProfileModal: boolean;
  setShowProfileModal: (v: boolean) => void;
  showJamModal: boolean;
  setShowJamModal: (v: boolean) => void;
  contextTrack: Track | null;
  setContextTrack: (track: Track | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Listen Together (Jam)
  jamRoom: JamRoomState | null;
  jamClientId: string;
  pendingJamCode: string | null;
  createJam: () => Promise<JamRoomState | null>;
  joinJam: (code: string) => Promise<boolean>;
  leaveJam: () => Promise<void>;

  // Library
  likedTracks: Track[];
  toggleLike: (track: Track) => void;
  isLiked: (id: string) => boolean;
  playlists: Playlist[];
  createPlaylist: (name: string, description?: string) => Playlist;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  localTracks: Track[];
  importLocalFiles: (files: FileList | null) => Promise<void>;
  removeLocalTrack: (id: string) => Promise<void>;
  history: HistoryEntry[];
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;

  // Playback & Queue
  queue: Track[];
  currentIndex: number;
  currentTrack: Track | null;
  shuffle: boolean;
  repeat: RepeatMode;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  playQueue: (tracks: Track[], startIndex?: number) => void;
  playNext: (track: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (from: number, to: number) => void;
  clearQueue: () => void;
  handlePrev: () => void;
  handleNext: () => void;

  // Audio Engine
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  panPosition: number;
  analyser: AnalyserNode | null;
  sampleRate: number;
  networkStats: NetworkTelemetry;
  measureNetworkNow: () => Promise<void>;
  sleepRemainingSec: number | null;
  sleepEndOfTrack: boolean;
  setSleepTimerMinutes: (mins: number | null) => void;
  setSleepEndOfTrack: (v: boolean) => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  changeVolume: (v: number) => void;

  // Settings & FX
  audioLab: AudioLabSettings;
  setAudioLab: React.Dispatch<React.SetStateAction<AudioLabSettings>>;
  customEqPresets: EqPreset[];
  saveCustomEqPreset: (name: string) => void;
  deleteCustomEqPreset: (id: string) => void;
  customisation: AppCustomisation;
  setCustomisation: React.Dispatch<React.SetStateAction<AppCustomisation>>;
  importCustomFont: (file: File, applyAs?: 'both' | 'heading' | 'body') => Promise<void>;
  removeCustomFont: (id: string) => Promise<void>;

  // Backup / Import
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => boolean;
}

const MochyContext = createContext<MochyContextValue | null>(null);

export function MochyProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [settingsPage, setSettingsPage] = useState<SettingsPageId>('root');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [playerExpanded, setPlayerExpanded] = useState(false);
  const [playerPage, setPlayerPage] = useState<PlayerPage>('player');
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showJamModal, setShowJamModal] = useState(false);
  const [contextTrack, setContextTrack] = useState<Track | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const navInitializedRef = useRef(false);
  const historyStackKeysRef = useRef<string[]>([]);
  const skipNextPushForKeyRef = useRef<string | null>(null);
  const pendingBackToKeyRef = useRef<string | null>(null);

  const [jamRoom, setJamRoom] = useState<JamRoomState | null>(null);
  const [pendingJamCode, setPendingJamCode] = useState<string | null>(null);
  const jamClientIdRef = useRef<string>('user-pending');
  const jamRoomRef = useRef<JamRoomState | null>(null);
  jamRoomRef.current = jamRoom;
  const lastJamVersionRef = useRef<number>(0);
  const jamPollAbortRef = useRef<AbortController | null>(null);
  const serverClockOffsetRef = useRef<number>(0);

  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [customEqPresets, setCustomEqPresets] = useState<EqPreset[]>([]);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');

  const [audioLab, setAudioLab] = useState<AudioLabSettings>(DEFAULT_AUDIO_LAB);
  const [customisation, setCustomisation] =
    useState<AppCustomisation>(DEFAULT_CUSTOMISATION);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Hydrate persisted state from localStorage + IndexedDB local blobs
  useEffect(() => {
    setLikedTracks(loadJson<Track[]>('mochy_liked', []));
    setPlaylists(loadJson<Playlist[]>('mochy_playlists', []));
    setHistory(loadJson<HistoryEntry[]>('mochy_history', []));
    setRecentSearches(loadJson<string[]>('mochy_recent_searches', []));
    setCustomEqPresets(loadJson<EqPreset[]>('mochy_eq_presets', []));
    setAudioLab({
      ...DEFAULT_AUDIO_LAB,
      ...loadJson<Partial<AudioLabSettings>>('mochy_audiolab', {}),
    });
    const loadedCustom = {
      ...DEFAULT_CUSTOMISATION,
      ...loadJson<Partial<AppCustomisation>>('mochy_customisation', {}),
    };
    setCustomisation(loadedCustom);

    // Rehydrate uploaded custom font files from IndexedDB
    if (Array.isArray(loadedCustom.customFonts) && loadedCustom.customFonts.length > 0) {
      loadedCustom.customFonts.forEach(async (cf) => {
        const blob = await getLocalBlob(cf.id);
        if (!blob) return;
        try {
          const buf = await blob.arrayBuffer();
          const face = new FontFace(cf.familyName, buf);
          await face.load();
          document.fonts.add(face);
        } catch (err) {
          console.warn('Failed to rehydrate custom font:', cf.name, err);
        }
      });
    }

    const savedLocalMeta = loadJson<Track[]>('mochy_local_tracks', []);
    if (savedLocalMeta.length > 0) {
      Promise.all(
        savedLocalMeta.map(async (t) => {
          const blob = await getLocalBlob(t.id);
          if (!blob) return null;
          return { ...t, audioUrl: URL.createObjectURL(blob) };
        })
      ).then((resolved) => {
        setLocalTracks(resolved.filter((t): t is Track => t !== null));
      });
    }

    setHydrated(true);

    jamClientIdRef.current = `user-${Math.random().toString(36).slice(2, 9)}`;

    // Check if opened via a Jam invite link (?jam=CODE)
    if (typeof window !== 'undefined') {
      const code = new URLSearchParams(window.location.search).get('jam')?.trim();
      if (code) setPendingJamCode(code.toUpperCase());
    }
  }, []);

  // Browser Back button / gesture navigation sync (prevents mobile Back from closing the app)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as Partial<NavSnapshot> | null;
      if (!state || state.__nilayNav !== true) return;

      const restored: NavSnapshot = {
        __nilayNav: true,
        activeTab: state.activeTab || 'home',
        settingsPage: state.settingsPage || 'root',
        selectedPlaylistId: state.selectedPlaylistId ?? null,
        playerExpanded: Boolean(state.playerExpanded),
        playerPage: state.playerPage || 'player',
        showStylePicker: Boolean(state.showStylePicker),
        showSleepMenu: Boolean(state.showSleepMenu),
        showRecap: Boolean(state.showRecap),
        showProfileModal: Boolean(state.showProfileModal),
        showJamModal: Boolean(state.showJamModal),
        hasContextTrack: Boolean(state.hasContextTrack),
      };
      const restoredKey = serializeNavKey(restored);

      // Ignore synthetic popstate fired immediately after a UI Back/Close called history.back()
      if (pendingBackToKeyRef.current === restoredKey) {
        pendingBackToKeyRef.current = null;
        return;
      }

      const stack = historyStackKeysRef.current;
      const existingIdx = stack.lastIndexOf(restoredKey);
      if (existingIdx >= 0) {
        historyStackKeysRef.current = stack.slice(0, existingIdx + 1);
      } else {
        historyStackKeysRef.current = [restoredKey];
      }

      skipNextPushForKeyRef.current = restoredKey;
      setActiveTab(restored.activeTab);
      setSettingsPage(restored.settingsPage);
      setSelectedPlaylistId(restored.selectedPlaylistId);
      setPlayerExpanded(restored.playerExpanded);
      setPlayerPage(restored.playerPage);
      setShowStylePicker(restored.showStylePicker);
      setShowSleepMenu(restored.showSleepMenu);
      setShowRecap(restored.showRecap);
      setShowProfileModal(restored.showProfileModal);
      setShowJamModal(restored.showJamModal);
      if (!restored.hasContextTrack) {
        setContextTrack(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const snap: NavSnapshot = {
      __nilayNav: true,
      activeTab,
      settingsPage,
      selectedPlaylistId,
      playerExpanded,
      playerPage,
      showStylePicker,
      showSleepMenu,
      showRecap,
      showProfileModal,
      showJamModal,
      hasContextTrack: Boolean(contextTrack),
    };
    const key = serializeNavKey(snap);
    const currentUrl =
      window.location.pathname + window.location.search + window.location.hash;

    if (!navInitializedRef.current) {
      navInitializedRef.current = true;
      window.history.replaceState(snap, '', currentUrl);
      historyStackKeysRef.current = [key];
      return;
    }

    if (skipNextPushForKeyRef.current === key) {
      skipNextPushForKeyRef.current = null;
      return;
    }

    const stack = historyStackKeysRef.current;
    if (stack[stack.length - 1] === key) {
      return;
    }

    // If UI Back/Close returned directly to the immediate previous history entry,
    // step browser history back so the hardware Back button never jumps into closed views.
    if (stack.length >= 2 && stack[stack.length - 2] === key) {
      stack.pop();
      pendingBackToKeyRef.current = key;
      window.history.back();
      return;
    }

    window.history.pushState(snap, '', currentUrl);
    stack.push(key);
  }, [
    activeTab,
    settingsPage,
    selectedPlaylistId,
    playerExpanded,
    playerPage,
    showStylePicker,
    showSleepMenu,
    showRecap,
    showProfileModal,
    showJamModal,
    contextTrack,
  ]);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_liked', likedTracks);
  }, [likedTracks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_playlists', playlists);
  }, [playlists, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_history', history.slice(0, 300));
  }, [history, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_recent_searches', recentSearches);
  }, [recentSearches, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_eq_presets', customEqPresets);
  }, [customEqPresets, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_audiolab', audioLab);
  }, [audioLab, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson('mochy_customisation', customisation);
  }, [customisation, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const stripped = localTracks.map((t) => ({ ...t, audioUrl: '' }));
    saveJson('mochy_local_tracks', stripped);
  }, [localTracks, hydrated]);

  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  const currentTrackRef = useRef<Track | null>(null);
  currentTrackRef.current = currentTrack;
  const queueRef = useRef<Track[]>([]);
  queueRef.current = queue;
  const currentIndexRef = useRef<number>(-1);
  currentIndexRef.current = currentIndex;

  // Record track play into history
  const recordPlay = useCallback((track: Track) => {
    setHistory((prev) => {
      const idx = prev.findIndex((h) => h.track.id === track.id);
      if (idx >= 0) {
        const existing = prev[idx];
        const updated: HistoryEntry = {
          ...existing,
          track,
          playedAt: Date.now(),
          playCount: existing.playCount + 1,
        };
        return [updated, ...prev.filter((_, i) => i !== idx)];
      }
      return [
        { track, playedAt: Date.now(), playCount: 1, listenedSeconds: 0 },
        ...prev,
      ];
    });
  }, []);

  const handleListenTick = useCallback(
    (seconds: number) => {
      if (!currentTrack) return;
      setHistory((prev) => {
        const idx = prev.findIndex((h) => h.track.id === currentTrack.id);
        if (idx < 0) return prev;
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          listenedSeconds: copy[idx].listenedSeconds + seconds,
        };
        return copy;
      });
    },
    [currentTrack]
  );

  const handleNextSyncedRef = useRef<() => void>(() => {});
  const handlePrevSyncedRef = useRef<() => void>(() => {});

  const engine = useAudioEngine(
    currentTrack,
    audioLab,
    () => {
      if (repeat === 'one') {
        engine.seek(0);
        engine.togglePlay();
      } else {
        handleNextSyncedRef.current();
      }
    },
    () => handlePrevSyncedRef.current(),
    () => handleNextSyncedRef.current(),
    handleListenTick,
    customisation.streamQuality || 'balanced',
    showToast
  );
  const engineRef = useRef(engine);
  engineRef.current = engine;

  const updateClockOffset = useCallback(
    (t0: number, serverNow?: number) => {
      if (typeof serverNow !== 'number') return;
      const t1 = Date.now();
      const rtt = Math.max(0, t1 - t0);
      serverClockOffsetRef.current = serverNow - (t0 + rtt / 2);
    },
    []
  );

  // Broadcast local playback changes to active Jam room
  const broadcastJam = useCallback(
    async (patch: {
      track?: Track | null;
      queue?: Track[];
      currentIndex?: number;
      isPlaying?: boolean;
      position?: number;
    }) => {
      const room = jamRoomRef.current;
      if (!room) return;
      try {
        const t0 = Date.now();
        const res = await fetch('/api/jam', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sync',
            code: room.code,
            clientId: jamClientIdRef.current,
            clientName: customisation.username,
            ...patch,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          updateClockOffset(t0, data?.serverNow);
          if (data?.room?.version) {
            lastJamVersionRef.current = Math.max(
              lastJamVersionRef.current,
              data.room.version
            );
            setJamRoom(data.room);
          }
        }
      } catch {
        // ignore network hiccup
      }
    },
    [customisation.username, updateClockOffset]
  );

  // Apply incoming remote Jam room update with server-clock & buffer drift compensation
  const applyRemoteJam = useCallback(
    (room: JamRoomState) => {
      setJamRoom(room);
      if (room.version <= lastJamVersionRef.current) return;
      lastJamVersionRef.current = room.version;

      const estimatedServerNow = Date.now() + serverClockOffsetRef.current;
      const elapsedSinceUpdate = room.isPlaying
        ? Math.max(0, (estimatedServerNow - room.updatedAt) / 1000)
        : 0;
      const targetTime = room.position + elapsedSinceUpdate;

      const localTrack = currentTrackRef.current;
      const remoteTrack = room.track;

      if (remoteTrack && remoteTrack.id !== localTrack?.id) {
        engineRef.current.primeNextLoad(room.isPlaying, targetTime);
        const nextQueue =
          room.queue.length > 0 ? room.queue : [remoteTrack];
        const nextIdx =
          room.currentIndex >= 0 && room.currentIndex < nextQueue.length
            ? room.currentIndex
            : 0;
        setQueue(nextQueue);
        setCurrentIndex(nextIdx);
        showToast(`${room.updatedBy} played "${remoteTrack.title}"`);
      } else if (remoteTrack) {
        if (room.queue.length > 0) {
          setQueue(room.queue);
          setCurrentIndex(room.currentIndex);
        }
        engineRef.current.setRemotePlayback(room.isPlaying, targetTime);
      }
    },
    [showToast]
  );

  // Instant HTTP Long-Polling loop (zero Cloudflare buffering, ~50-100ms reaction)
  const startJamLongPoll = useCallback(
    (code: string) => {
      if (jamPollAbortRef.current) {
        jamPollAbortRef.current.abort();
      }
      const ac = new AbortController();
      jamPollAbortRef.current = ac;

      (async () => {
        while (!ac.signal.aborted) {
          try {
            const t0 = Date.now();
            const res = await fetch(
              `/api/jam?code=${encodeURIComponent(code)}&since=${lastJamVersionRef.current}`,
              { signal: ac.signal }
            );
            if (res.status === 404) {
              setJamRoom(null);
              break;
            }
            if (!res.ok) {
              await new Promise((r) => setTimeout(r, 800));
              continue;
            }
            const data = await res.json();
            updateClockOffset(t0, data?.serverNow);
            if (data?.room && data.room.version > lastJamVersionRef.current) {
              applyRemoteJam(data.room as JamRoomState);
            }
          } catch {
            if (ac.signal.aborted) break;
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      })();
    },
    [applyRemoteJam, updateClockOffset]
  );

  const createJam = useCallback(async (): Promise<JamRoomState | null> => {
    try {
      const t0 = Date.now();
      const res = await fetch('/api/jam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          clientId: jamClientIdRef.current,
          clientName: customisation.username,
          track: currentTrackRef.current,
          queue: queueRef.current,
          currentIndex: currentIndexRef.current,
          isPlaying: engineRef.current.isPlaying,
          position: engineRef.current.currentTime,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      updateClockOffset(t0, data?.serverNow);
      const room = data.room as JamRoomState;
      lastJamVersionRef.current = room.version;
      setJamRoom(room);
      startJamLongPoll(room.code);
      showToast(`Jam started! Code: ${room.code}`);
      return room;
    } catch {
      showToast('Could not start Jam');
      return null;
    }
  }, [startJamLongPoll, customisation.username, showToast, updateClockOffset]);

  const joinJam = useCallback(
    async (code: string): Promise<boolean> => {
      const clean = code.trim().toUpperCase();
      if (!clean) return false;
      try {
        const t0 = Date.now();
        const res = await fetch('/api/jam', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'join',
            code: clean,
            clientId: jamClientIdRef.current,
            clientName: customisation.username,
          }),
        });
        if (!res.ok) {
          showToast('Jam room not found or expired');
          return false;
        }
        const data = await res.json();
        updateClockOffset(t0, data?.serverNow);
        const room = data.room as JamRoomState;
        lastJamVersionRef.current = 0;
        applyRemoteJam(room);
        startJamLongPoll(room.code);
        setPendingJamCode(null);
        showToast(`Joined Jam ${room.code}`);
        return true;
      } catch {
        showToast('Failed to join Jam');
        return false;
      }
    },
    [applyRemoteJam, startJamLongPoll, customisation.username, showToast, updateClockOffset]
  );

  const leaveJam = useCallback(async () => {
    const room = jamRoomRef.current;
    if (jamPollAbortRef.current) {
      jamPollAbortRef.current.abort();
      jamPollAbortRef.current = null;
    }
    setJamRoom(null);
    lastJamVersionRef.current = 0;
    if (room) {
      await fetch('/api/jam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'leave',
          code: room.code,
          clientId: jamClientIdRef.current,
        }),
      }).catch(() => {});
    }
    showToast('Left Jam');
  }, [showToast]);

  // Auto-join Jam invite from ?jam=CODE once user completes onboarding
  useEffect(() => {
    if (hydrated && customisation.onboarded && pendingJamCode && !jamRoom) {
      joinJam(pendingJamCode);
    }
  }, [hydrated, customisation.onboarded, pendingJamCode, jamRoom, joinJam]);

  // Light continuous drift correction while playing in a Jam
  useEffect(() => {
    if (!jamRoom?.code || !jamRoom.isPlaying || !jamRoom.track) return;
    const timer = setInterval(() => {
      const room = jamRoomRef.current;
      if (!room || !room.isPlaying || !room.track) return;
      if (currentTrackRef.current?.id !== room.track.id) return;
      const estimatedServerNow = Date.now() + serverClockOffsetRef.current;
      const targetTime =
        room.position + Math.max(0, (estimatedServerNow - room.updatedAt) / 1000);
      const localTime = engineRef.current.currentTime;
      if (Math.abs(localTime - targetTime) > 0.35) {
        engineRef.current.setRemotePlayback(true, targetTime);
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [jamRoom?.code, jamRoom?.isPlaying, jamRoom?.track?.id]);

  // Cleanup long-poll on unmount
  useEffect(() => {
    return () => {
      if (jamPollAbortRef.current) {
        jamPollAbortRef.current.abort();
        jamPollAbortRef.current = null;
      }
    };
  }, []);

  // Jam-aware wrapped controls
  const togglePlaySynced = useCallback(() => {
    const nextPlay = !engineRef.current.isPlaying;
    const pos = engineRef.current.currentTime;
    engineRef.current.togglePlay();
    broadcastJam({ isPlaying: nextPlay, position: pos });
  }, [broadcastJam]);

  const seekSynced = useCallback(
    (time: number) => {
      engineRef.current.seek(time);
      broadcastJam({ position: time, isPlaying: engineRef.current.isPlaying });
    },
    [broadcastJam]
  );

  const handleNextSynced = useCallback(() => {
    if (queue.length === 0) return;
    if (repeat === 'one') return;
    let nextIdx = currentIndex + 1;
    if (shuffle && queue.length > 1) {
      nextIdx = Math.floor(Math.random() * queue.length);
      if (nextIdx === currentIndex) nextIdx = (nextIdx + 1) % queue.length;
    } else if (nextIdx >= queue.length) {
      if (repeat === 'all') nextIdx = 0;
      else return;
    }
    setCurrentIndex(nextIdx);
    const t = queue[nextIdx];
    recordPlay(t);
    broadcastJam({
      track: t,
      queue,
      currentIndex: nextIdx,
      isPlaying: true,
      position: 0,
    });
  }, [queue, currentIndex, repeat, shuffle, recordPlay, broadcastJam]);

  const handlePrevSynced = useCallback(() => {
    if (queue.length === 0) return;
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    setCurrentIndex(prevIdx);
    const t = queue[prevIdx];
    recordPlay(t);
    broadcastJam({
      track: t,
      queue,
      currentIndex: prevIdx,
      isPlaying: true,
      position: 0,
    });
  }, [queue, currentIndex, recordPlay, broadcastJam]);

  handleNextSyncedRef.current = handleNextSynced;
  handlePrevSyncedRef.current = handlePrevSynced;

  const playTrack = useCallback(
    (track: Track, newQueue?: Track[]) => {
      let nextQ: Track[];
      let nextIdx: number;
      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.findIndex((t) => t.id === track.id);
        nextQ = newQueue;
        nextIdx = idx >= 0 ? idx : 0;
      } else {
        const existing = queueRef.current.findIndex((t) => t.id === track.id);
        if (existing >= 0) {
          nextQ = queueRef.current;
          nextIdx = existing;
        } else {
          nextQ = [track, ...queueRef.current];
          nextIdx = 0;
        }
      }
      setQueue(nextQ);
      setCurrentIndex(nextIdx);
      recordPlay(track);
      broadcastJam({
        track,
        queue: nextQ,
        currentIndex: nextIdx,
        isPlaying: true,
        position: 0,
      });
    },
    [recordPlay, broadcastJam]
  );

  const playQueue = useCallback(
    (tracks: Track[], startIndex = 0) => {
      if (tracks.length === 0) return;
      const safeIdx = Math.max(0, Math.min(startIndex, tracks.length - 1));
      setQueue(tracks);
      setCurrentIndex(safeIdx);
      recordPlay(tracks[safeIdx]);
      broadcastJam({
        track: tracks[safeIdx],
        queue: tracks,
        currentIndex: safeIdx,
        isPlaying: true,
        position: 0,
      });
    },
    [recordPlay, broadcastJam]
  );

  const playNext = useCallback(
    (track: Track) => {
      const prev = queueRef.current;
      let nextQ: Track[];
      let nextIdx = currentIndex;
      if (prev.length === 0 || currentIndex < 0) {
        nextQ = [track];
        nextIdx = 0;
        setQueue(nextQ);
        setCurrentIndex(0);
        recordPlay(track);
        broadcastJam({
          track,
          queue: nextQ,
          currentIndex: 0,
          isPlaying: true,
          position: 0,
        });
      } else {
        nextQ = [...prev];
        nextQ.splice(currentIndex + 1, 0, track);
        setQueue(nextQ);
        broadcastJam({ queue: nextQ, currentIndex: nextIdx });
      }
      showToast(`Playing next: ${track.title}`);
    },
    [currentIndex, recordPlay, showToast, broadcastJam]
  );

  const addToQueue = useCallback(
    (track: Track) => {
      const prev = queueRef.current;
      if (prev.length === 0) {
        const nextQ = [track];
        setQueue(nextQ);
        setCurrentIndex(0);
        recordPlay(track);
        broadcastJam({
          track,
          queue: nextQ,
          currentIndex: 0,
          isPlaying: true,
          position: 0,
        });
      } else {
        const nextQ = [...prev, track];
        setQueue(nextQ);
        broadcastJam({ queue: nextQ });
      }
      showToast(`Added to queue: ${track.title}`);
    },
    [recordPlay, showToast, broadcastJam]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (index < currentIndex) {
          setCurrentIndex((c) => Math.max(0, c - 1));
        } else if (index === currentIndex && next.length === 0) {
          setCurrentIndex(-1);
        } else if (currentIndex >= next.length) {
          setCurrentIndex(next.length - 1);
        }
        return next;
      });
    },
    [currentIndex]
  );

  const moveQueueItem = useCallback(
    (from: number, to: number) => {
      setQueue((prev) => {
        if (from < 0 || to < 0 || from >= prev.length || to >= prev.length)
          return prev;
        const copy = [...prev];
        const [item] = copy.splice(from, 1);
        copy.splice(to, 0, item);
        if (currentIndex === from) setCurrentIndex(to);
        else if (from < currentIndex && to >= currentIndex)
          setCurrentIndex(currentIndex - 1);
        else if (from > currentIndex && to <= currentIndex)
          setCurrentIndex(currentIndex + 1);
        return copy;
      });
    },
    [currentIndex]
  );

  const clearQueue = useCallback(() => {
    setQueue([]);
    setCurrentIndex(-1);
  }, []);

  const toggleLike = useCallback(
    (track: Track) => {
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast('Removed from Liked Songs');
          return prev.filter((t) => t.id !== track.id);
        }
        showToast('Added to Liked Songs');
        return [{ ...track, addedAt: Date.now() }, ...prev];
      });
    },
    [showToast]
  );

  const isLiked = useCallback(
    (id: string) => likedTracks.some((t) => t.id === id),
    [likedTracks]
  );

  const createPlaylist = useCallback(
    (name: string, description = ''): Playlist => {
      const p: Playlist = {
        id: `pl-${Date.now()}`,
        name: name.trim() || 'Untitled Playlist',
        description,
        tracks: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setPlaylists((prev) => [p, ...prev]);
      showToast(`Created playlist "${p.name}"`);
      return p;
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const renamePlaylist = useCallback((id: string, name: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, name, updatedAt: Date.now() } : p
      )
    );
  }, []);

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.tracks.some((t) => t.id === track.id)) return p;
          return {
            ...p,
            tracks: [...p.tracks, track],
            updatedAt: Date.now(),
          };
        })
      );
      showToast('Added to playlist');
    },
    [showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? {
                ...p,
                tracks: p.tracks.filter((t) => t.id !== trackId),
                updatedAt: Date.now(),
              }
            : p
        )
      );
    },
    []
  );

  const importLocalFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const audioFiles = Array.from(files).filter(
        (f) =>
          f.type.startsWith('audio/') ||
          /\.(mp3|wav|ogg|flac|m4a|aac|opus)$/i.test(f.name)
      );
      if (audioFiles.length === 0) {
        showToast('No supported audio files found');
        return;
      }

      const imported: Track[] = [];
      for (const file of audioFiles) {
        const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await saveLocalBlob(id, file);
        const url = URL.createObjectURL(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        const parts = cleanName.split(' - ');
        imported.push({
          id,
          title: parts.length > 1 ? parts.slice(1).join(' - ').trim() : cleanName,
          artist: parts.length > 1 ? parts[0].trim() : 'Local File',
          album: 'On This Device',
          duration: 0,
          coverUrl: '',
          audioUrl: url,
          source: 'local',
          addedAt: Date.now(),
        });
      }

      setLocalTracks((prev) => [...imported, ...prev]);
      showToast(`Imported ${imported.length} local track(s)`);
    },
    [showToast]
  );

  const removeLocalTrack = useCallback(async (id: string) => {
    await deleteLocalBlob(id);
    setLocalTracks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => [
      clean,
      ...prev.filter((s) => s.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 12));
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const saveCustomEqPreset = useCallback(
    (name: string) => {
      const preset: EqPreset = {
        id: `eq-custom-${Date.now()}`,
        name: name.trim() || 'Custom EQ',
        preamp: audioLab.eq.preamp,
        gains: audioLab.eq.bands.map((b) => b.gain),
        custom: true,
      };
      setCustomEqPresets((prev) => [...prev, preset]);
      setAudioLab((prev) => ({
        ...prev,
        eq: { ...prev.eq, presetId: preset.id },
      }));
      showToast(`Saved EQ preset "${preset.name}"`);
    },
    [audioLab.eq, showToast]
  );

  const deleteCustomEqPreset = useCallback((id: string) => {
    setCustomEqPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const importCustomFont = useCallback(
    async (file: File, applyAs: 'both' | 'heading' | 'body' = 'both') => {
      try {
        const buf = await file.arrayBuffer();
        const id = `font-${Date.now()}`;
        const cleanName = file.name.replace(/\.[^/.]+$/, '').trim() || 'Custom Font';
        const familyName = `NilayCustom_${id}`;
        const face = new FontFace(familyName, buf);
        await face.load();
        document.fonts.add(face);
        await saveLocalBlob(id, file);

        setCustomisation((prev) => ({
          ...prev,
          customFonts: [
            ...(prev.customFonts || []),
            { id, name: cleanName, familyName },
          ],
          fontId: applyAs === 'heading' ? prev.fontId : id,
          headingFontId: applyAs === 'body' ? prev.headingFontId : id,
        }));
        showToast(`Loaded custom font "${cleanName}"`);
      } catch {
        showToast('Failed to load font file (.ttf, .otf, .woff2)');
      }
    },
    [showToast]
  );

  const removeCustomFont = useCallback(
    async (id: string) => {
      await deleteLocalBlob(id);
      setCustomisation((prev) => ({
        ...prev,
        customFonts: (prev.customFonts || []).filter((f) => f.id !== id),
        fontId: prev.fontId === id ? 'outfit' : prev.fontId,
        headingFontId: prev.headingFontId === id ? 'syne' : prev.headingFontId,
      }));
      showToast('Removed custom font');
    },
    [showToast]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        likedTracks: likedTracks.filter((t) => t.source !== 'local'),
        playlists,
        history: history.slice(0, 200),
        customEqPresets,
        audioLab,
        customisation,
      },
      null,
      2
    );
  }, [likedTracks, playlists, history, customEqPresets, audioLab, customisation]);

  const importBackupJson = useCallback(
    (raw: string): boolean => {
      try {
        const data = JSON.parse(raw);
        if (Array.isArray(data.likedTracks)) setLikedTracks(data.likedTracks);
        if (Array.isArray(data.playlists)) setPlaylists(data.playlists);
        if (Array.isArray(data.history)) setHistory(data.history);
        if (Array.isArray(data.customEqPresets))
          setCustomEqPresets(data.customEqPresets);
        if (data.audioLab)
          setAudioLab((prev) => ({ ...prev, ...data.audioLab }));
        if (data.customisation)
          setCustomisation((prev) => ({ ...prev, ...data.customisation }));
        showToast('Backup restored successfully');
        return true;
      } catch {
        showToast('Invalid backup JSON file');
        return false;
      }
    },
    [showToast]
  );

  return (
    <MochyContext.Provider
      value={{
        activeTab,
        setActiveTab,
        settingsPage,
        setSettingsPage,
        selectedPlaylistId,
        setSelectedPlaylistId,
        playerExpanded,
        setPlayerExpanded,
        playerPage,
        setPlayerPage,
        showStylePicker,
        setShowStylePicker,
        showSleepMenu,
        setShowSleepMenu,
        showRecap,
        setShowRecap,
        showProfileModal,
        setShowProfileModal,
        showJamModal,
        setShowJamModal,
        contextTrack,
        setContextTrack,
        toastMessage,
        showToast,
        jamRoom,
        jamClientId: jamClientIdRef.current,
        pendingJamCode,
        createJam,
        joinJam,
        leaveJam,
        likedTracks,
        toggleLike,
        isLiked,
        playlists,
        createPlaylist,
        deletePlaylist,
        renamePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        localTracks,
        importLocalFiles,
        removeLocalTrack,
        history,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        queue,
        currentIndex,
        currentTrack,
        shuffle,
        repeat,
        toggleShuffle: () => setShuffle((s) => !s),
        cycleRepeat: () =>
          setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
        playTrack,
        playQueue,
        playNext,
        addToQueue,
        removeFromQueue,
        moveQueueItem,
        clearQueue,
        handlePrev: handlePrevSynced,
        handleNext: handleNextSynced,
        ...engine,
        togglePlay: togglePlaySynced,
        seek: seekSynced,
        audioLab,
        setAudioLab,
        customEqPresets,
        saveCustomEqPreset,
        deleteCustomEqPreset,
        customisation,
        setCustomisation,
        importCustomFont,
        removeCustomFont,
        exportBackupJson,
        importBackupJson,
      }}
    >
      {children}
    </MochyContext.Provider>
  );
}

export function useMochy() {
  const ctx = useContext(MochyContext);
  if (!ctx) throw new Error('useMochy must be used inside MochyProvider');
  return ctx;
}
