'use client';

import { Activity, ArrowRight, Cpu, Radio } from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import { Visualizer } from '@/components/Visualizer';
import { NetworkMeter } from '@/components/NetworkMeter';

export function SignalPathPanel() {
  const { currentTrack, audioLab, sampleRate, analyser, isPlaying } = useMochy();

  const stages = [
    {
      label: 'Source',
      detail:
        currentTrack?.source === 'jiosaavn'
          ? 'JioSaavn AAC 320 kbps'
          : currentTrack?.source === 'ytmusic'
          ? 'YouTube Music / Auto-Matched AAC'
          : currentTrack?.source === 'local'
          ? 'Local Device File'
          : currentTrack
          ? 'Auto-Matched AAC Stream'
          : 'Idle',
      active: Boolean(currentTrack),
    },
    {
      label: '10-Band EQ',
      detail: audioLab.eq.enabled
        ? `${audioLab.eq.presetId} (Preamp ${audioLab.eq.preamp >= 0 ? '+' : ''}${audioLab.eq.preamp}dB)`
        : 'Bypassed',
      active: audioLab.eq.enabled,
    },
    {
      label: 'Bass Boost',
      detail: audioLab.bassBoost.enabled ? `+${audioLab.bassBoost.gainDb} dB @ 110 Hz` : 'Bypassed',
      active: audioLab.bassBoost.enabled,
    },
    {
      label: 'Reverb',
      detail: audioLab.reverb.enabled
        ? `${audioLab.reverb.presetId} (${Math.round(audioLab.reverb.mix * 100)}%)`
        : 'Bypassed',
      active: audioLab.reverb.enabled,
    },
    {
      label: 'Loudness',
      detail: audioLab.loudness.enabled
        ? `${audioLab.loudness.presetId} (+${audioLab.loudness.boostDb} dB)`
        : 'Bypassed',
      active: audioLab.loudness.enabled,
    },
    {
      label: 'Stereo Stage',
      detail: audioLab.spatial.enabled
        ? `Width ${audioLab.spatial.width.toFixed(2)}x`
        : 'Standard 1.0x',
      active: audioLab.spatial.enabled,
    },
    {
      label: '8D Panner',
      detail: audioLab.eightD.enabled
        ? `${audioLab.eightD.speedHz.toFixed(2)} Hz LFO`
        : 'Bypassed',
      active: audioLab.eightD.enabled,
    },
    {
      label: 'Web Audio Output',
      detail: `${(sampleRate / 1000).toFixed(1)} kHz • 32-bit Float`,
      active: true,
    },
  ];

  return (
    <div className="space-y-4 overflow-y-auto pr-1">
      <NetworkMeter variant="card" />

      <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Activity className="w-4 h-4 text-pink-400" />
            Live Output Spectrum
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            {(sampleRate / 1000).toFixed(1)} kHz DSP
          </span>
        </div>
        <Visualizer analyser={analyser} isPlaying={isPlaying} height={64} />
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          <Cpu className="w-4 h-4 text-violet-400" />
          Audio Signal Path
        </div>
        {stages.map((st, idx) => (
          <div key={st.label} className="flex items-center gap-2.5">
            <div
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                st.active ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-zinc-700'
              }`}
            />
            <div
              className={`flex-1 flex items-center justify-between rounded-xl px-3 py-2 border text-xs ${
                st.active
                  ? 'bg-white/[0.06] border-white/15 text-white'
                  : 'bg-white/[0.02] border-white/5 text-zinc-500'
              }`}
            >
              <span className="font-medium">{st.label}</span>
              <span className="font-mono text-[11px] capitalize">{st.detail}</span>
            </div>
            {idx < stages.length - 1 && (
              <ArrowRight className="w-3 h-3 text-zinc-600 hidden sm:block shrink-0" />
            )}
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 text-zinc-400">
          <Radio className="w-4 h-4 text-sky-400" /> Playback Rate
        </span>
        <span className="font-mono text-white">
          {audioLab.playbackSpeed.toFixed(2)}x
        </span>
      </div>
    </div>
  );
}
