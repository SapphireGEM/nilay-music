'use client';

import { ArrowDown, ArrowUp, Repeat, Repeat1, Shuffle, Trash2 } from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { formatTime } from '@/components/MochyIcons';

export function QueuePanel() {
  const {
    queue,
    currentIndex,
    playQueue,
    removeFromQueue,
    moveQueueItem,
    clearQueue,
    shuffle,
    repeat,
    toggleShuffle,
    cycleRepeat,
  } = useMochy();

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
        <div>
          <h3 className="text-sm font-semibold text-white">Up Next Queue</h3>
          <p className="text-xs text-zinc-400">{queue.length} track(s)</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleShuffle}
            className={`p-2 rounded-full transition ${
              shuffle
                ? 'bg-pink-500/25 text-pink-300'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            onClick={cycleRepeat}
            className={`p-2 rounded-full transition ${
              repeat !== 'off'
                ? 'bg-pink-500/25 text-pink-300'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
            title={`Repeat: ${repeat}`}
          >
            {repeat === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
          {queue.length > 0 && (
            <button
              onClick={clearQueue}
              className="p-2 rounded-full bg-white/5 text-zinc-400 hover:text-red-400 transition"
              title="Clear Queue"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
        {queue.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-sm">
            Your queue is empty
          </div>
        ) : (
          queue.map((track, idx) => {
            const active = idx === currentIndex;
            return (
              <div
                key={`${track.id}-${idx}`}
                className={`flex items-center gap-2.5 p-2 rounded-xl transition ${
                  active
                    ? 'bg-pink-500/20 border border-pink-500/40'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] border border-transparent'
                }`}
              >
                <button
                  onClick={() => playQueue(queue, idx)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left"
                >
                  <img
                    src={track.coverUrl || '/placeholder-cover.svg'}
                    alt={track.title}
                    className="w-10 h-10 rounded-lg object-cover bg-zinc-800 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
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
                <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
                  {formatTime(track.duration)}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => moveQueueItem(idx, idx - 1)}
                    disabled={idx === 0}
                    className="p-1 text-zinc-500 hover:text-white disabled:opacity-25"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveQueueItem(idx, idx + 1)}
                    disabled={idx === queue.length - 1}
                    className="p-1 text-zinc-500 hover:text-white disabled:opacity-25"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => removeFromQueue(idx)}
                    className="p-1 text-zinc-500 hover:text-red-400"
                    title="Remove"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
