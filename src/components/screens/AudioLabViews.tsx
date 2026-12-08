'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  Plus,
  Radio,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  Waves,
} from 'lucide-react';
import { useMochy } from '@/context/MochyContext';
import {
  BUILT_IN_EQ_PRESETS,
  EQ_FREQUENCIES,
  LOUDNESS_PRESETS,
  REVERB_PRESETS,
} from '@/lib/presets';
import { LoudnessPreset, ReverbPreset } from '@/types/music';
import { Visualizer } from '@/components/Visualizer';

export function AudioLabHub({
  onBack,
  onNavigate,
}: {
  onBack: () => void;
  onNavigate: (page: 'equalizer' | 'audio_fx') => void;
}) {
  const { audioLab, setAudioLab, analyser, isPlaying } = useMochy();

  const activeFxList = [
    audioLab.reverb.enabled && `${audioLab.reverb.presetId} Reverb`,
    audioLab.eightD.enabled && '8D Spatial',
    audioLab.loudness.enabled && 'Loudness',
    audioLab.spatial.enabled && 'Stereo Stage',
    audioLab.bassBoost.enabled && 'Bass Boost',
  ].filter(Boolean) as string[];

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-44 space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" /> Settings
      </button>

      <div>
        <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Audio
        </span>
        <h1 className="text-4xl font-black tracking-tight text-white">Lab</h1>
      </div>

      {/* Big Hub Cards (Equalizer + Audio FX) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate('equalizer')}
          className="text-left rounded-3xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 p-5 space-y-4 transition"
        >
          <div className="h-24 flex items-center justify-center bg-black/30 rounded-2xl p-3">
            <Visualizer analyser={analyser} isPlaying={isPlaying} height={56} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Equalizer</h3>
              <p className="text-xs text-zinc-400">
                {audioLab.eq.enabled
                  ? `Active • ${audioLab.eq.presetId}`
                  : 'Off • 10-Band Parametric'}
              </p>
            </div>
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                audioLab.eq.enabled ? 'bg-pink-500 shadow-[0_0_10px_#ec4899]' : 'bg-zinc-600'
              }`}
            />
          </div>
        </button>

        <button
          onClick={() => onNavigate('audio_fx')}
          className="text-left rounded-3xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 p-5 space-y-4 transition"
        >
          <div className="h-24 flex items-center justify-center bg-black/30 rounded-2xl">
            <Sparkles
              className={`w-10 h-10 ${
                activeFxList.length > 0 ? 'text-pink-400' : 'text-zinc-600'
              }`}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Audio Effects</h3>
              <p className="text-xs text-zinc-400 truncate max-w-[200px]">
                {activeFxList.length > 0
                  ? activeFxList.join(' • ')
                  : 'Reverb, 8D, Loudness, Stage'}
              </p>
            </div>
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                activeFxList.length > 0
                  ? 'bg-sky-400 shadow-[0_0_10px_#38bdf8]'
                  : 'bg-zinc-600'
              }`}
            />
          </div>
        </button>
      </div>

      {/* Quick Transitions / Crossfade Card */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              Crossmix & Transitions
            </h3>
            <p className="text-xs text-zinc-400">
              {audioLab.crossfadeSec > 0
                ? `Auto Crossfade (${audioLab.crossfadeSec}s)`
                : 'Off (Gapless)'}
            </p>
          </div>
          <span className="text-xs font-mono text-pink-400">
            {audioLab.crossfadeSec}s
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={12}
          step={1}
          value={audioLab.crossfadeSec}
          onChange={(e) =>
            setAudioLab((s) => ({
              ...s,
              crossfadeSec: Number(e.target.value),
            }))
          }
          className="w-full accent-pink-500"
        />
      </div>
    </div>
  );
}

export function EqualizerScreen({ onBack }: { onBack: () => void }) {
  const {
    audioLab,
    setAudioLab,
    customEqPresets,
    saveCustomEqPreset,
    deleteCustomEqPreset,
  } = useMochy();

  const [tab, setTab] = useState<'graph' | 'bands'>('graph');
  const [newPresetName, setNewPresetName] = useState('');

  const allPresets = [...BUILT_IN_EQ_PRESETS, ...customEqPresets];
  const eq = audioLab.eq;

  const applyPreset = (id: string) => {
    const preset = allPresets.find((p) => p.id === id);
    if (!preset) return;
    setAudioLab((prev) => ({
      ...prev,
      eq: {
        ...prev.eq,
        enabled: true,
        presetId: preset.id,
        preamp: preset.preamp,
        bands: prev.eq.bands.map((b, i) => ({
          ...b,
          gain: preset.gains[i] ?? 0,
        })),
      },
    }));
  };

  const updateBandGain = (index: number, gain: number) => {
    setAudioLab((prev) => ({
      ...prev,
      eq: {
        ...prev.eq,
        enabled: true,
        presetId: 'custom',
        bands: prev.eq.bands.map((b, i) => (i === index ? { ...b, gain } : b)),
      },
    }));
  };

  // Build SVG polyline points for EQ curve
  const svgW = 500;
  const svgH = 160;
  const points = eq.bands
    .map((b, i) => {
      const x = 24 + (i / (eq.bands.length - 1)) * (svgW - 48);
      const y = svgH / 2 - (b.gain / 12) * (svgH / 2 - 18);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-44 space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" /> Audio Lab
      </button>

      <div className="flex items-center justify-between bg-white/[0.05] border border-white/10 rounded-3xl p-4">
        <div>
          <h1 className="text-xl font-bold text-white">Equalizer</h1>
          <p className="text-xs text-zinc-400">
            10-Band Parametric Web Audio DSP
          </p>
        </div>
        <button
          onClick={() =>
            setAudioLab((s) => ({
              ...s,
              eq: { ...s.eq, enabled: !s.eq.enabled },
            }))
          }
          className={`w-12 h-6 rounded-full relative transition ${
            eq.enabled ? 'bg-pink-500' : 'bg-zinc-700'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
              eq.enabled ? 'left-6' : 'left-0.5'
            }`}
          />
        </button>
      </div>

      {/* Mode Switch (Graph vs Bands) */}
      <div className="flex bg-white/5 rounded-full p-1 border border-white/10 max-w-xs">
        {(['graph', 'bands'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
              tab === t ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Presets */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {allPresets.map((p) => (
            <div key={p.id} className="flex items-center gap-1">
              <button
                onClick={() => applyPreset(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  eq.presetId === p.id
                    ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                {p.name}
              </button>
              {p.custom && (
                <button
                  onClick={() => deleteCustomEqPreset(p.id)}
                  className="p-1 text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPresetName.trim()) return;
            saveCustomEqPreset(newPresetName);
            setNewPresetName('');
          }}
          className="flex gap-2 pt-2"
        >
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder="Save current curve as preset..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Save Preset
          </button>
        </form>
      </div>

      {/* EQ Graph Curve */}
      {tab === 'graph' && (
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
            <line
              x1="0"
              y1={svgH / 2}
              x2={svgW}
              y2={svgH / 2}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="4 4"
            />
            <polyline
              fill="none"
              stroke="#ec4899"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
            {eq.bands.map((b, i) => {
              const x = 24 + (i / (eq.bands.length - 1)) * (svgW - 48);
              const y = svgH / 2 - (b.gain / 12) * (svgH / 2 - 18);
              return (
                <g key={b.frequency}>
                  <circle cx={x} cy={y} r="6" fill="#fff" stroke="#ec4899" strokeWidth="2.5" />
                  <text
                    x={x}
                    y={svgH - 2}
                    textAnchor="middle"
                    fill="#71717a"
                    fontSize="10"
                  >
                    {b.frequency >= 1000 ? `${b.frequency / 1000}k` : b.frequency}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Band Sliders */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {EQ_FREQUENCIES.map((freq, idx) => {
            const gain = eq.bands[idx]?.gain || 0;
            return (
              <div
                key={freq}
                className="flex flex-col items-center gap-2 bg-black/25 rounded-2xl p-3 border border-white/5"
              >
                <span className="text-[11px] font-mono text-pink-300">
                  {gain >= 0 ? '+' : ''}
                  {gain.toFixed(1)} dB
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={gain}
                  onChange={(e) => updateBandGain(idx, Number(e.target.value))}
                  className="w-full accent-pink-500"
                />
                <span className="text-[11px] text-zinc-400 font-medium">
                  {freq >= 1000 ? `${freq / 1000} kHz` : `${freq} Hz`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Preamp */}
        <div className="pt-3 border-t border-white/10">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-zinc-300 font-medium">Preamp Output Gain</span>
            <span className="font-mono text-zinc-400">
              {eq.preamp >= 0 ? '+' : ''}
              {eq.preamp.toFixed(1)} dB
            </span>
          </div>
          <input
            type="range"
            min={-12}
            max={6}
            step={0.5}
            value={eq.preamp}
            onChange={(e) =>
              setAudioLab((s) => ({
                ...s,
                eq: { ...s.eq, preamp: Number(e.target.value) },
              }))
            }
            className="w-full accent-violet-500"
          />
        </div>
      </div>
    </div>
  );
}

export function AudioFxScreen({ onBack }: { onBack: () => void }) {
  const { audioLab, setAudioLab, panPosition } = useMochy();

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-44 space-y-5">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" /> Audio Lab
      </button>

      <div>
        <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Audio
        </span>
        <h1 className="text-4xl font-black tracking-tight text-white">FX</h1>
      </div>

      {/* Reverb Card */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-400">
              <Waves className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white">Reverb</h3>
              <p className="text-xs text-zinc-400 capitalize">
                {REVERB_PRESETS[audioLab.reverb.presetId].name} • Mix{' '}
                {Math.round(audioLab.reverb.mix * 100)}%
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              setAudioLab((s) => ({
                ...s,
                reverb: { ...s.reverb, enabled: !s.reverb.enabled },
              }))
            }
            className={`w-12 h-6 rounded-full relative transition ${
              audioLab.reverb.enabled ? 'bg-sky-400' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                audioLab.reverb.enabled ? 'left-6' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {audioLab.reverb.enabled && (
          <div className="space-y-4 pt-2 border-t border-white/10">
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(REVERB_PRESETS) as ReverbPreset[]).map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    const p = REVERB_PRESETS[id];
                    setAudioLab((s) => ({
                      ...s,
                      reverb: {
                        ...s.reverb,
                        presetId: id,
                        mix: p.mix,
                        roomSize: p.roomSize,
                        damping: p.damping,
                        lowCutHz: p.lowCutHz,
                      },
                    }));
                  }}
                  className={`py-2 rounded-xl text-xs font-medium border transition ${
                    audioLab.reverb.presetId === id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-black/25 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {REVERB_PRESETS[id].name}
                </button>
              ))}
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Room Mix</span>
                <span className="font-mono text-zinc-400">
                  {Math.round(audioLab.reverb.mix * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioLab.reverb.mix}
                onChange={(e) =>
                  setAudioLab((s) => ({
                    ...s,
                    reverb: { ...s.reverb, mix: Number(e.target.value) },
                  }))
                }
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* 8D Audio Card */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-pink-500/15 text-pink-400">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white">8D Spatial Audio</h3>
              <p className="text-xs text-zinc-400">
                Pans music continuously around your head
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              setAudioLab((s) => ({
                ...s,
                eightD: { ...s.eightD, enabled: !s.eightD.enabled },
              }))
            }
            className={`w-12 h-6 rounded-full relative transition ${
              audioLab.eightD.enabled ? 'bg-pink-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                audioLab.eightD.enabled ? 'left-6' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {audioLab.eightD.enabled && (
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
              <span>L</span>
              <div className="relative flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="absolute top-0 w-4 h-2 bg-pink-500 rounded-full -translate-x-1/2"
                  style={{ left: `${((panPosition + 1) / 2) * 100}%` }}
                />
              </div>
              <span>R</span>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Rotation Speed</span>
                <span className="font-mono text-zinc-400">
                  {audioLab.eightD.speedHz.toFixed(2)} Hz
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.5}
                step={0.01}
                value={audioLab.eightD.speedHz}
                onChange={(e) =>
                  setAudioLab((s) => ({
                    ...s,
                    eightD: { ...s.eightD, speedHz: Number(e.target.value) },
                  }))
                }
                className="w-full accent-pink-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Spatial Depth</span>
                <span className="font-mono text-zinc-400">
                  {Math.round(audioLab.eightD.depth * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={audioLab.eightD.depth}
                onChange={(e) =>
                  setAudioLab((s) => ({
                    ...s,
                    eightD: { ...s.eightD, depth: Number(e.target.value) },
                  }))
                }
                className="w-full accent-pink-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Loudness / Compressor Card */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white">Loudness & Dynamics</h3>
              <p className="text-xs text-zinc-400">
                Boost punch & compress quiet details
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              setAudioLab((s) => ({
                ...s,
                loudness: { ...s.loudness, enabled: !s.loudness.enabled },
              }))
            }
            className={`w-12 h-6 rounded-full relative transition ${
              audioLab.loudness.enabled ? 'bg-amber-400' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                audioLab.loudness.enabled ? 'left-6' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {audioLab.loudness.enabled && (
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/10">
            {(Object.keys(LOUDNESS_PRESETS) as LoudnessPreset[]).map((id) => (
              <button
                key={id}
                onClick={() => {
                  const p = LOUDNESS_PRESETS[id];
                  setAudioLab((s) => ({
                    ...s,
                    loudness: {
                      ...s.loudness,
                      presetId: id,
                      boostDb: p.boostDb,
                      compression: p.compression,
                    },
                  }));
                }}
                className={`py-2 rounded-xl text-xs font-medium border transition ${
                  audioLab.loudness.presetId === id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-black/25 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {LOUDNESS_PRESETS[id].name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stereo Stage & Bass Boost & Speed */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-white flex items-center gap-2">
              <Disc3 className="w-4 h-4 text-violet-400" /> Stereo Stage
            </span>
            <button
              onClick={() =>
                setAudioLab((s) => ({
                  ...s,
                  spatial: { ...s.spatial, enabled: !s.spatial.enabled },
                }))
              }
              className={`w-10 h-5 rounded-full relative transition ${
                audioLab.spatial.enabled ? 'bg-violet-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  audioLab.spatial.enabled ? 'left-5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.05}
            value={audioLab.spatial.width}
            onChange={(e) =>
              setAudioLab((s) => ({
                ...s,
                spatial: {
                  enabled: true,
                  width: Number(e.target.value),
                },
              }))
            }
            className="w-full accent-violet-500"
          />
          <p className="text-xs text-zinc-400 font-mono">
            Width: {audioLab.spatial.width.toFixed(2)}x
          </p>
        </div>

        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" /> Bass Boost
            </span>
            <button
              onClick={() =>
                setAudioLab((s) => ({
                  ...s,
                  bassBoost: {
                    ...s.bassBoost,
                    enabled: !s.bassBoost.enabled,
                  },
                }))
              }
              className={`w-10 h-5 rounded-full relative transition ${
                audioLab.bassBoost.enabled ? 'bg-emerald-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  audioLab.bassBoost.enabled ? 'left-5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={audioLab.bassBoost.gainDb}
            onChange={(e) =>
              setAudioLab((s) => ({
                ...s,
                bassBoost: {
                  enabled: Number(e.target.value) > 0,
                  gainDb: Number(e.target.value),
                },
              }))
            }
            className="w-full accent-emerald-400"
          />
          <p className="text-xs text-zinc-400 font-mono">
            +{audioLab.bassBoost.gainDb} dB
          </p>
        </div>
      </div>

      {/* Playback Speed */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-bold text-white">Playback Speed</span>
          <span className="font-mono text-pink-400">
            {audioLab.playbackSpeed.toFixed(2)}x
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={2.0}
          step={0.05}
          value={audioLab.playbackSpeed}
          onChange={(e) =>
            setAudioLab((s) => ({
              ...s,
              playbackSpeed: Number(e.target.value),
            }))
          }
          className="w-full accent-pink-500"
        />
      </div>
    </div>
  );
}
