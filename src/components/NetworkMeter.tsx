'use client';

import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Gauge,
  Loader2,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';

export function formatSpeed(mbps: number | null): string {
  if (mbps === null || !Number.isFinite(mbps)) return '--';
  if (mbps < 1) return `${Math.max(1, Math.round(mbps * 1000))} Kbps`;
  return `${mbps >= 10 ? mbps.toFixed(0) : mbps.toFixed(1)} Mbps`;
}

export function formatLatency(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '--';
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

function getHealthTone(
  status: string,
  pingMs: number | null,
  speedMbps: number | null
): { dot: string; text: string; label: string } {
  if (status === 'error') {
    return {
      dot: 'bg-red-400',
      text: 'text-red-300',
      label: 'Error',
    };
  }
  if (status === 'connecting' || status === 'buffering') {
    return {
      dot: 'bg-amber-400 animate-pulse',
      text: 'text-amber-300',
      label: status === 'connecting' ? 'Connecting' : 'Buffering',
    };
  }
  if ((pingMs !== null && pingMs > 800) || (speedMbps !== null && speedMbps < 0.6)) {
    return {
      dot: 'bg-amber-400',
      text: 'text-amber-300',
      label: 'Slow Net',
    };
  }
  return {
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    label: status === 'playing' ? 'Live' : 'Ready',
  };
}

export function NetworkMeter({
  variant = 'pill',
}: {
  variant?: 'pill' | 'bar' | 'card';
}) {
  const { networkStats, measureNetworkNow, customisation } = useMochy();
  const [testing, setTesting] = useState(false);

  const isLoading =
    networkStats.status === 'connecting' || networkStats.status === 'buffering';
  const tone = getHealthTone(
    networkStats.status,
    networkStats.pingMs,
    networkStats.speedMbps
  );
  const displayLatency = networkStats.trackStartMs ?? networkStats.pingMs;

  const handleTest = async () => {
    if (testing) return;
    setTesting(true);
    try {
      await measureNetworkNow();
    } finally {
      setTesting(false);
    }
  };

  if (variant === 'pill') {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono text-zinc-300 shrink-0"
        title={`Status: ${tone.label} | Internet Speed: ${formatSpeed(
          networkStats.speedMbps
        )} | Music Latency: ${formatLatency(displayLatency)}`}
      >
        {isLoading ? (
          <Loader2 className="w-2.5 h-2.5 text-amber-400 animate-spin shrink-0" />
        ) : (
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`} />
        )}
        <span className={tone.text}>
          {formatSpeed(networkStats.speedMbps)}
        </span>
        <span className="text-zinc-600">•</span>
        <span>{formatLatency(displayLatency)}</span>
        {isLoading && networkStats.waitingSeconds > 0 && (
          <span className="text-amber-300">({networkStats.waitingSeconds}s)</span>
        )}
      </div>
    );
  }

  if (variant === 'bar') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] font-mono">
        <div className="flex items-center gap-2 min-w-0">
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
          ) : networkStats.status === 'error' ? (
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
          ) : (
            <span className={`w-2 h-2 rounded-full shrink-0 ${tone.dot}`} />
          )}
          <span className={`truncate font-sans font-medium ${tone.text}`}>
            {networkStats.status === 'connecting'
              ? `Loading song (${networkStats.waitingSeconds}s)...`
              : networkStats.status === 'buffering'
              ? `Buffering audio (${networkStats.waitingSeconds}s)...`
              : networkStats.status === 'error'
              ? networkStats.errorMessage || 'Stream error'
              : networkStats.status === 'playing'
              ? 'Streaming smooth'
              : 'Network ready'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-zinc-300 shrink-0">
          <span title="Internet download speed">
            ↓ {formatSpeed(networkStats.speedMbps)}
          </span>
          <span className="text-zinc-600">|</span>
          <span title="Music latency / Ping">
            {formatLatency(displayLatency)}
          </span>
          {networkStats.bufferedAheadSec > 0 && (
            <>
              <span className="text-zinc-600">|</span>
              <span className="text-emerald-300" title="Audio buffered ahead">
                +{Math.round(networkStats.bufferedAheadSec)}s buf
              </span>
            </>
          )}
        </div>
      </div>
    );
  }

  const speedPct = networkStats.speedMbps
    ? Math.min(100, Math.max(8, Math.round((networkStats.speedMbps / 25) * 100)))
    : 0;
  const qualityLabel =
    customisation.streamQuality === 'saver'
      ? '96 kbps Saver'
      : customisation.streamQuality === 'high'
      ? '320 kbps High'
      : '160 kbps Balanced';

  return (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Gauge className="w-4 h-4 text-emerald-400" />
          Network Speed & Latency
        </div>
        <button
          onClick={handleTest}
          disabled={testing}
          className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${testing ? 'animate-spin' : ''}`} />
          {testing ? 'Testing...' : 'Test Speed'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-xl bg-black/40 border border-white/10 p-2.5">
          <p className="text-[10px] text-zinc-400 uppercase">Status</p>
          <p className={`text-xs font-semibold mt-0.5 flex items-center gap-1.5 ${tone.text}`}>
            {isLoading && <Loader2 className="w-3 h-3 animate-spin" />}
            {isLoading && networkStats.waitingSeconds > 0
              ? `${tone.label} (${networkStats.waitingSeconds}s)`
              : tone.label}
          </p>
        </div>

        <div className="rounded-xl bg-black/40 border border-white/10 p-2.5">
          <p className="text-[10px] text-zinc-400 uppercase flex items-center gap-1">
            <Wifi className="w-3 h-3 text-sky-400" /> Speed
          </p>
          <p className="text-sm font-mono font-bold text-white mt-0.5">
            {formatSpeed(networkStats.speedMbps)}
          </p>
        </div>

        <div className="rounded-xl bg-black/40 border border-white/10 p-2.5">
          <p className="text-[10px] text-zinc-400 uppercase flex items-center gap-1">
            <Activity className="w-3 h-3 text-pink-400" /> Music Latency
          </p>
          <p className="text-sm font-mono font-bold text-white mt-0.5">
            {formatLatency(networkStats.trackStartMs ?? networkStats.pingMs)}
          </p>
        </div>

        <div className="rounded-xl bg-black/40 border border-white/10 p-2.5">
          <p className="text-[10px] text-zinc-400 uppercase">Buffer / Ping</p>
          <p className="text-xs font-mono font-semibold text-white mt-0.5">
            +{Math.round(networkStats.bufferedAheadSec)}s • {formatLatency(networkStats.pingMs)}
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400 transition-all duration-300"
            style={{ width: `${speedPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
          <span>
            {networkStats.connectionType
              ? `Link: ${networkStats.connectionType.toUpperCase()}`
              : 'Direct Proxy Stream'}
          </span>
          <span>Tier: {qualityLabel}</span>
        </div>
      </div>
    </div>
  );
}
