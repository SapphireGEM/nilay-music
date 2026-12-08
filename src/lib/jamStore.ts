import { Track } from '@/types/music';

export interface JamMember {
  id: string;
  name: string;
  joinedAt: number;
  lastSeen: number;
}

export interface JamRoomState {
  code: string;
  hostId: string;
  members: JamMember[];
  track: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  position: number; // seconds at updatedAt
  updatedAt: number; // epoch ms
  updatedBy: string;
  version: number;
}

type Listener = (state: JamRoomState) => void;

interface JamStore {
  rooms: Map<string, JamRoomState>;
  listeners: Map<string, Set<Listener>>;
}

const globalForJam = globalThis as unknown as { __nilayJamStore?: JamStore };
const store: JamStore = globalForJam.__nilayJamStore || {
  rooms: new Map(),
  listeners: new Map(),
};
globalForJam.__nilayJamStore = store;

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return store.rooms.has(code) ? generateCode() : code;
}

function broadcast(code: string, state: JamRoomState) {
  const subs = store.listeners.get(code);
  if (!subs) return;
  for (const fn of subs) {
    try {
      fn(state);
    } catch {
      // ignore closed listener
    }
  }
}

export function subscribeJam(code: string, listener: Listener): () => void {
  const upper = code.toUpperCase();
  if (!store.listeners.has(upper)) {
    store.listeners.set(upper, new Set());
  }
  store.listeners.get(upper)!.add(listener);

  const existing = store.rooms.get(upper);
  if (existing) listener(existing);

  return () => {
    const set = store.listeners.get(upper);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) store.listeners.delete(upper);
  };
}

export function getJamRoom(code: string): JamRoomState | null {
  return store.rooms.get(code.toUpperCase()) || null;
}

export function createJamRoom(params: {
  clientId: string;
  clientName: string;
  track: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  position: number;
}): JamRoomState {
  const code = generateCode();
  const now = Date.now();
  const room: JamRoomState = {
    code,
    hostId: params.clientId,
    members: [
      {
        id: params.clientId,
        name: params.clientName || 'Listener',
        joinedAt: now,
        lastSeen: now,
      },
    ],
    track: params.track,
    queue: params.queue,
    currentIndex: params.currentIndex,
    isPlaying: params.isPlaying,
    position: params.position,
    updatedAt: now,
    updatedBy: params.clientName || 'Host',
    version: 1,
  };
  store.rooms.set(code, room);
  return room;
}

export function joinJamRoom(
  code: string,
  clientId: string,
  clientName: string
): JamRoomState | null {
  const upper = code.toUpperCase();
  const room = store.rooms.get(upper);
  if (!room) return null;

  const now = Date.now();
  const existingIdx = room.members.findIndex((m) => m.id === clientId);
  const nextMembers =
    existingIdx >= 0
      ? room.members.map((m, i) =>
          i === existingIdx
            ? { ...m, name: clientName || m.name, lastSeen: now }
            : m
        )
      : [
          ...room.members,
          {
            id: clientId,
            name: clientName || 'Guest',
            joinedAt: now,
            lastSeen: now,
          },
        ];

  const updated: JamRoomState = {
    ...room,
    members: nextMembers,
    version: room.version + 1,
  };
  store.rooms.set(upper, updated);
  broadcast(upper, updated);
  return updated;
}

export function leaveJamRoom(code: string, clientId: string): void {
  const upper = code.toUpperCase();
  const room = store.rooms.get(upper);
  if (!room) return;

  const nextMembers = room.members.filter((m) => m.id !== clientId);
  if (nextMembers.length === 0) {
    store.rooms.delete(upper);
    return;
  }

  const updated: JamRoomState = {
    ...room,
    hostId: room.hostId === clientId ? nextMembers[0].id : room.hostId,
    members: nextMembers,
    version: room.version + 1,
  };
  store.rooms.set(upper, updated);
  broadcast(upper, updated);
}

export function syncJamRoom(params: {
  code: string;
  clientId: string;
  clientName: string;
  track?: Track | null;
  queue?: Track[];
  currentIndex?: number;
  isPlaying?: boolean;
  position?: number;
}): JamRoomState | null {
  const upper = params.code.toUpperCase();
  const room = store.rooms.get(upper);
  if (!room) return null;

  const now = Date.now();
  const members = room.members.map((m) =>
    m.id === params.clientId ? { ...m, lastSeen: now } : m
  );

  const updated: JamRoomState = {
    ...room,
    members,
    track: params.track !== undefined ? params.track : room.track,
    queue: params.queue !== undefined ? params.queue : room.queue,
    currentIndex:
      params.currentIndex !== undefined ? params.currentIndex : room.currentIndex,
    isPlaying:
      params.isPlaying !== undefined ? params.isPlaying : room.isPlaying,
    position: params.position !== undefined ? params.position : room.position,
    updatedAt: now,
    updatedBy: params.clientName || 'Someone',
    version: room.version + 1,
  };
  store.rooms.set(upper, updated);
  broadcast(upper, updated);
  return updated;
}
