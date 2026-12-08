'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  AudioLabSettings,
  NetworkTelemetry,
  PlaybackStatus,
  ReverbPreset,
  StreamQuality,
  Track,
} from '@/types/music';
import { EQ_FREQUENCIES, REVERB_PRESETS } from '@/lib/presets';
import { getPlayableAudioUrl } from '@/lib/audioUrl';

function createImpulseResponse(
  ctx: AudioContext,
  duration: number,
  decay: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
    }
  }
  return impulse;
}

function pickNextSpeed(
  measuredMbps: number | null,
  liveStreamMbps: number | null,
  prevMbps: number | null,
  fallbackMbps: number | null
): number | null {
  return measuredMbps ?? liveStreamMbps ?? prevMbps ?? fallbackMbps;
}

export function useAudioEngine(
  currentTrack: Track | null,
  settings: AudioLabSettings,
  onEnded: () => void,
  onPrev: () => void,
  onNext: () => void,
  onListenTick?: (seconds: number) => void,
  streamQuality: StreamQuality = 'balanced',
  onStreamError?: (message: string) => void
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const preampGainRef = useRef<GainNode | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const convolverRef = useRef<ConvolverNode | null>(null);
  const reverbLowCutRef = useRef<BiquadFilterNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const loudnessGainRef = useRef<GainNode | null>(null);
  const sideGainRef = useRef<GainNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const masterMuteGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const impulseBufferRef = useRef<AudioBuffer | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isPlayingRef = useRef(false);
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onPrevRef = useRef(onPrev);
  onPrevRef.current = onPrev;
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;
  const onListenTickRef = useRef(onListenTick);
  onListenTickRef.current = onListenTick;
  const onStreamErrorRef = useRef(onStreamError);
  onStreamErrorRef.current = onStreamError;
  const streamQualityRef = useRef<StreamQuality>(streamQuality);
  streamQualityRef.current = streamQuality;

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.88);
  const [panPosition, setPanPosition] = useState(0);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [sampleRate, setSampleRate] = useState(48000);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);
  const sleepEndOfTrackRef = useRef(false);
  sleepEndOfTrackRef.current = sleepEndOfTrack;

  const lastLoadedUrlRef = useRef<string>('');
  const pendingSeekRef = useRef<number | null>(null);
  const pendingAutoPlayRef = useRef<boolean>(true);
  const pendingLoadAnchorRef = useRef<{
    baseTime: number;
    setAtPerf: number;
  } | null>(null);
  const loadStartPerfRef = useRef<number | null>(null);
  const waitStartedPerfRef = useRef<number | null>(null);
  const lastResourceCountRef = useRef<number>(0);
  const lastBufSampleRef = useRef<{ bufferedEnd: number; atPerf: number } | null>(null);

  const [networkStats, setNetworkStats] = useState<NetworkTelemetry>({
    status: 'idle',
    latencyMs: null,
    pingMs: null,
    trackStartMs: null,
    speedMbps: null,
    connectionType: null,
    bufferedAheadSec: 0,
    bufferedPercent: 0,
    waitingSeconds: 0,
    errorMessage: null,
  });

  const sampleNetworkContext = useCallback((): {
    measuredMbps: number | null;
    fallbackMbps: number | null;
    connectionType: string | null;
  } => {
    let measuredMbps: number | null = null;
    let fallbackMbps: number | null = null;
    let connectionType: string | null = null;

    if (typeof navigator !== 'undefined') {
      const conn = (
        navigator as Navigator & {
          connection?: { downlink?: number; effectiveType?: string };
        }
      ).connection;
      if (conn) {
        if (typeof conn.downlink === 'number' && conn.downlink > 0) {
          fallbackMbps = Number(conn.downlink.toFixed(2));
        }
        if (typeof conn.effectiveType === 'string') {
          connectionType = conn.effectiveType;
        }
      }
    }

    if (typeof performance !== 'undefined' && performance.getEntriesByType) {
      const entries = performance.getEntriesByType(
        'resource'
      ) as PerformanceResourceTiming[];
      if (entries.length > lastResourceCountRef.current) {
        const fresh = entries.slice(lastResourceCountRef.current);
        lastResourceCountRef.current = entries.length;
        for (let i = fresh.length - 1; i >= 0; i--) {
          const e = fresh[i];
          const dtSec = (e.responseEnd - e.responseStart) / 1000;
          if (
            e.name.includes('/api/') &&
            e.transferSize > 4096 &&
            dtSec > 0.005
          ) {
            const mbps = (e.transferSize * 8) / dtSec / 1_000_000;
            if (Number.isFinite(mbps) && mbps > 0 && mbps < 1000) {
              measuredMbps = Number(mbps.toFixed(2));
              break;
            }
          }
        }
      }
    }

    return { measuredMbps, fallbackMbps, connectionType };
  }, []);

  const pingServer = useCallback(
    async (withBandwidthProbe = false) => {
      try {
        const t0 = performance.now();
        const res = await fetch('/api/ping', { cache: 'no-store' });
        if (!res.ok) return;
        await res.json();
        const rtt = Math.max(1, Math.round(performance.now() - t0));

        let probeMbps: number | null = null;
        if (withBandwidthProbe) {
          const p0 = performance.now();
          const probe = await fetch('/api/ping?bytes=65536', { cache: 'no-store' });
          if (probe.ok) {
            const buf = await probe.arrayBuffer();
            const sec = Math.max(0.005, (performance.now() - p0) / 1000);
            probeMbps = Number(((buf.byteLength * 8) / sec / 1_000_000).toFixed(2));
          }
        }

        const ctxInfo = sampleNetworkContext();
        setNetworkStats((prev) => ({
          ...prev,
          pingMs: rtt,
          latencyMs: prev.trackStartMs ?? rtt,
          speedMbps: pickNextSpeed(
            probeMbps ?? ctxInfo.measuredMbps,
            null,
            prev.speedMbps,
            ctxInfo.fallbackMbps
          ),
          connectionType: ctxInfo.connectionType ?? prev.connectionType,
        }));
      } catch {
        // ignore transient offline ping failures
      }
    },
    [sampleNetworkContext]
  );

  // Measure RTT on mount and lightly every 25s while visible
  useEffect(() => {
    pingServer(false);
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        pingServer(false);
      }
    }, 25_000);
    return () => clearInterval(id);
  }, [pingServer]);

  // Live waiting seconds ticker so connecting/buffering UI visibly ticks every 0.5s
  useEffect(() => {
    if (networkStats.status !== 'connecting' && networkStats.status !== 'buffering') {
      return;
    }
    const id = setInterval(() => {
      if (waitStartedPerfRef.current !== null) {
        const sec = Math.max(
          0,
          Math.floor((performance.now() - waitStartedPerfRef.current) / 1000)
        );
        setNetworkStats((prev) =>
          prev.waitingSeconds === sec ? prev : { ...prev, waitingSeconds: sec }
        );
      }
    }, 500);
    return () => clearInterval(id);
  }, [networkStats.status]);

  const initAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    setSampleRate(ctx.sampleRate);

    const source = ctx.createMediaElementSource(audio);
    const s = settingsRef.current;

    // 1. Preamp
    const preamp = ctx.createGain();
    preamp.gain.value = s.eq.enabled ? Math.pow(10, s.eq.preamp / 20) : 1;

    // 2. 10-band Parametric Equalizer
    const eqNodes = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = ctx.createBiquadFilter();
      filter.type =
        idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = s.eq.bands[idx]?.q || 1.41;
      filter.gain.value = s.eq.enabled ? s.eq.bands[idx]?.gain || 0 : 0;
      return filter;
    });

    // 3. Bass Boost
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.value = 110;
    bassFilter.gain.value = s.bassBoost.enabled ? s.bassBoost.gainDb : 0;

    // 4. Reverb (dry/wet parallel)
    const reverbLowCut = ctx.createBiquadFilter();
    reverbLowCut.type = 'highpass';
    reverbLowCut.frequency.value = s.reverb.lowCutHz;

    const convolver = ctx.createConvolver();
    const presetCfg = REVERB_PRESETS[s.reverb.presetId as ReverbPreset] || REVERB_PRESETS.hall;
    const ir = createImpulseResponse(ctx, presetCfg.duration, presetCfg.decay);
    impulseBufferRef.current = ir;
    convolver.buffer = ir;

    const wetGain = ctx.createGain();
    const dryGain = ctx.createGain();
    const effectiveReverb = s.reverb.enabled
      ? s.reverb.mix
      : s.eightD.enabled
      ? s.eightD.reverbLevel
      : 0;
    wetGain.gain.value = effectiveReverb * 0.9;
    dryGain.gain.value = 1 - effectiveReverb * 0.25;

    const reverbSum = ctx.createGain();

    // 5. Loudness / Dynamics Compressor
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = s.loudness.enabled
      ? -12 - s.loudness.compression * 24
      : 0;
    compressor.ratio.value = s.loudness.enabled
      ? 1 + s.loudness.compression * 8
      : 1;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;

    const loudnessGain = ctx.createGain();
    loudnessGain.gain.value = s.loudness.enabled
      ? Math.pow(10, s.loudness.boostDb / 20)
      : 1;

    // 6. Mid-Side Stereo Stage Width (using L/R splitter + cross-gain)
    const splitter = ctx.createChannelSplitter(2);
    const merger = ctx.createChannelMerger(2);
    const midGainL = ctx.createGain();
    const midGainR = ctx.createGain();
    const sideGain = ctx.createGain();
    const widthFactor = s.spatial.enabled ? s.spatial.width : 1.0;
    midGainL.gain.value = 0.5 + 0.5 * widthFactor;
    midGainR.gain.value = 0.5 + 0.5 * widthFactor;
    sideGain.gain.value = 0.5 - 0.5 * widthFactor;

    // 7. 8D Stereo Panner + Master Mute Gate + Analyser
    const panner = ctx.createStereoPanner();
    panner.pan.value = 0;

    const masterMute = ctx.createGain();
    masterMute.gain.value = 1;

    const analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 128;

    // Chain connection:
    source.connect(preamp);
    let prevNode: AudioNode = preamp;
    for (const eqNode of eqNodes) {
      prevNode.connect(eqNode);
      prevNode = eqNode;
    }
    prevNode.connect(bassFilter);

    // Dry + Reverb
    bassFilter.connect(dryGain);
    dryGain.connect(reverbSum);

    bassFilter.connect(reverbLowCut);
    reverbLowCut.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(reverbSum);

    // Loudness
    reverbSum.connect(compressor);
    compressor.connect(loudnessGain);

    // Stereo Width Mid-Side Matrix
    loudnessGain.connect(splitter);
    splitter.connect(midGainL, 0);
    splitter.connect(sideGain, 1);
    midGainL.connect(merger, 0, 0);
    sideGain.connect(merger, 0, 0);

    splitter.connect(midGainR, 1);
    splitter.connect(sideGain, 0);
    midGainR.connect(merger, 0, 1);
    sideGain.connect(merger, 0, 1);

    merger.connect(panner);
    panner.connect(masterMute);
    masterMute.connect(analyserNode);
    analyserNode.connect(ctx.destination);

    audioCtxRef.current = ctx;
    sourceNodeRef.current = source;
    preampGainRef.current = preamp;
    eqFiltersRef.current = eqNodes;
    bassFilterRef.current = bassFilter;
    convolverRef.current = convolver;
    reverbLowCutRef.current = reverbLowCut;
    wetGainRef.current = wetGain;
    dryGainRef.current = dryGain;
    compressorRef.current = compressor;
    loudnessGainRef.current = loudnessGain;
    sideGainRef.current = sideGain;
    pannerRef.current = panner;
    masterMuteGainRef.current = masterMute;
    analyserRef.current = analyserNode;
    setAnalyser(analyserNode);
  }, []);

  // Audio Element Lifecycle (StrictMode Safe)
  useEffect(() => {
    const audio = new Audio();
    // Preload full buffer ahead instead of metadata-only to stop 1s->stall->4s->stall underruns
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    let lastTickSec = 0;

    const computeBufferStats = () => {
      let bufferedEnd = 0;
      let bufferedAhead = 0;
      const cur = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;

      try {
        for (let i = 0; i < audio.buffered.length; i++) {
          const start = audio.buffered.start(i);
          const end = audio.buffered.end(i);
          if (cur >= start - 0.5 && cur <= end + 0.5) {
            bufferedAhead = Math.max(bufferedAhead, end - cur);
          }
          bufferedEnd = Math.max(bufferedEnd, end);
        }
      } catch {
        // ignore buffered range read errors
      }

      const bufferedPercent =
        dur > 0 ? Math.min(100, Math.round((bufferedEnd / dur) * 100)) : 0;
      return {
        bufferedEnd,
        bufferedAheadSec: Number(bufferedAhead.toFixed(1)),
        bufferedPercent,
      };
    };

    const handleTimeUpdate = () => {
      const t = audio.currentTime || 0;
      setCurrentTime(t);
      const buf = computeBufferStats();
      setNetworkStats((prev) =>
        Math.abs(prev.bufferedAheadSec - buf.bufferedAheadSec) >= 1 ||
        prev.bufferedPercent !== buf.bufferedPercent
          ? {
              ...prev,
              bufferedAheadSec: buf.bufferedAheadSec,
              bufferedPercent: buf.bufferedPercent,
            }
          : prev
      );
      if (isPlayingRef.current && Math.floor(t) !== lastTickSec) {
        lastTickSec = Math.floor(t);
        onListenTickRef.current?.(1);
      }
    };
    const applyAnchorSeek = () => {
      let target = pendingSeekRef.current;
      if (pendingLoadAnchorRef.current) {
        const elapsed =
          (performance.now() - pendingLoadAnchorRef.current.setAtPerf) / 1000;
        target = pendingLoadAnchorRef.current.baseTime + Math.max(0, elapsed);
        pendingLoadAnchorRef.current = null;
      }
      if (target !== null) {
        const clamped = Math.min(
          target,
          Number.isFinite(audio.duration) && audio.duration > 1
            ? audio.duration - 0.5
            : target
        );
        if (Math.abs(audio.currentTime - clamped) > 0.2) {
          audio.currentTime = Math.max(0, clamped);
          setCurrentTime(Math.max(0, clamped));
        }
        pendingSeekRef.current = null;
      }
    };

    const handleLoadStart = () => {
      const now = performance.now();
      loadStartPerfRef.current = now;
      waitStartedPerfRef.current = now;
      lastBufSampleRef.current = null;
      const ctxInfo = sampleNetworkContext();
      setNetworkStats((prev) => ({
        ...prev,
        status: 'connecting',
        trackStartMs: null,
        latencyMs: prev.pingMs,
        speedMbps: pickNextSpeed(
          ctxInfo.measuredMbps,
          null,
          prev.speedMbps,
          ctxInfo.fallbackMbps
        ),
        connectionType: ctxInfo.connectionType ?? prev.connectionType,
        bufferedAheadSec: 0,
        bufferedPercent: 0,
        waitingSeconds: 0,
        errorMessage: null,
      }));
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      applyAnchorSeek();
    };

    const handleCanPlay = () => {
      const now = performance.now();
      const startMs =
        loadStartPerfRef.current !== null
          ? Math.max(1, Math.round(now - loadStartPerfRef.current))
          : null;
      const buf = computeBufferStats();
      const ctxInfo = sampleNetworkContext();
      setNetworkStats((prev) => ({
        ...prev,
        trackStartMs: prev.trackStartMs ?? startMs,
        latencyMs: prev.pingMs ?? prev.trackStartMs ?? startMs,
        speedMbps: pickNextSpeed(
          ctxInfo.measuredMbps,
          null,
          prev.speedMbps,
          ctxInfo.fallbackMbps
        ),
        connectionType: ctxInfo.connectionType ?? prev.connectionType,
        bufferedAheadSec: buf.bufferedAheadSec,
        bufferedPercent: buf.bufferedPercent,
        status: audio.paused
          ? prev.status === 'connecting'
            ? 'paused'
            : prev.status
          : 'playing',
      }));
    };

    const handlePlaying = () => {
      const now = performance.now();
      const startMs =
        loadStartPerfRef.current !== null
          ? Math.max(1, Math.round(now - loadStartPerfRef.current))
          : null;
      waitStartedPerfRef.current = null;
      const buf = computeBufferStats();
      const ctxInfo = sampleNetworkContext();
      setNetworkStats((prev) => ({
        ...prev,
        status: 'playing',
        waitingSeconds: 0,
        errorMessage: null,
        trackStartMs: prev.trackStartMs ?? startMs,
        latencyMs: prev.pingMs ?? prev.trackStartMs ?? startMs,
        speedMbps: pickNextSpeed(
          ctxInfo.measuredMbps,
          null,
          prev.speedMbps,
          ctxInfo.fallbackMbps
        ),
        connectionType: ctxInfo.connectionType ?? prev.connectionType,
        bufferedAheadSec: buf.bufferedAheadSec,
        bufferedPercent: buf.bufferedPercent,
      }));
    };

    const handleWaitingOrStalled = () => {
      if (audio.paused && audio.networkState !== HTMLMediaElement.NETWORK_LOADING) {
        return;
      }
      const nextStatus: PlaybackStatus =
        audio.readyState < 2 ? 'connecting' : 'buffering';
      if (waitStartedPerfRef.current === null) {
        waitStartedPerfRef.current = performance.now();
      }
      const ctxInfo = sampleNetworkContext();
      setNetworkStats((prev) => ({
        ...prev,
        status: audio.paused ? prev.status : nextStatus,
        speedMbps: pickNextSpeed(
          ctxInfo.measuredMbps,
          null,
          prev.speedMbps,
          ctxInfo.fallbackMbps
        ),
        connectionType: ctxInfo.connectionType ?? prev.connectionType,
      }));
    };

    const handleProgress = () => {
      const buf = computeBufferStats();
      const now = performance.now();
      let liveStreamMbps: number | null = null;
      if (lastBufSampleRef.current && buf.bufferedEnd > lastBufSampleRef.current.bufferedEnd) {
        const dSec = (now - lastBufSampleRef.current.atPerf) / 1000;
        const dAudioSec = buf.bufferedEnd - lastBufSampleRef.current.bufferedEnd;
        const bitrateKbps =
          streamQualityRef.current === 'saver'
            ? 96
            : streamQualityRef.current === 'high'
            ? 320
            : 160;
        if (dSec > 0.15 && dAudioSec > 0.5) {
          const estMbps = (dAudioSec * bitrateKbps) / 1000 / dSec;
          if (Number.isFinite(estMbps) && estMbps > 0.02 && estMbps < 500) {
            liveStreamMbps = Number(estMbps.toFixed(2));
          }
        }
      }
      lastBufSampleRef.current = { bufferedEnd: buf.bufferedEnd, atPerf: now };

      const ctxInfo = sampleNetworkContext();
      setNetworkStats((prev) => ({
        ...prev,
        bufferedAheadSec: buf.bufferedAheadSec,
        bufferedPercent: buf.bufferedPercent,
        speedMbps: pickNextSpeed(
          ctxInfo.measuredMbps,
          liveStreamMbps,
          prev.speedMbps,
          ctxInfo.fallbackMbps
        ),
        connectionType: ctxInfo.connectionType ?? prev.connectionType,
      }));
    };

    const handleError = () => {
      waitStartedPerfRef.current = null;
      isPlayingRef.current = false;
      setIsPlaying(false);
      const code = audio.error?.code;
      const msg =
        code === 4
          ? 'Stream unavailable for this source'
          : code === 2
          ? 'Network connection interrupted'
          : 'Failed to decode audio stream';
      setNetworkStats((prev) => ({
        ...prev,
        status: 'error',
        waitingSeconds: 0,
        errorMessage: msg,
      }));
      onStreamErrorRef.current?.(msg);
    };

    const handlePlay = () => {
      isPlayingRef.current = true;
      setIsPlaying(true);
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== 'closed') {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        if (masterMuteGainRef.current) {
          masterMuteGainRef.current.gain.setValueAtTime(0, ctx.currentTime);
          masterMuteGainRef.current.gain.setTargetAtTime(1, ctx.currentTime, 0.008);
        }
      }
      applyAnchorSeek();
      if (audio.readyState < 3) {
        if (waitStartedPerfRef.current === null) {
          waitStartedPerfRef.current = performance.now();
        }
        setNetworkStats((prev) => ({
          ...prev,
          status: audio.readyState < 2 ? 'connecting' : 'buffering',
        }));
      } else {
        waitStartedPerfRef.current = null;
        setNetworkStats((prev) => ({
          ...prev,
          status: 'playing',
          waitingSeconds: 0,
        }));
      }
    };
    const handlePause = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
      waitStartedPerfRef.current = null;
      setNetworkStats((prev) => ({
        ...prev,
        status: prev.status === 'error' ? 'error' : 'paused',
        waitingSeconds: 0,
      }));
      // Immediately kill dry + reverb tail and flush ConvolverNode buffer
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== 'closed') {
        if (masterMuteGainRef.current) {
          masterMuteGainRef.current.gain.setValueAtTime(0, ctx.currentTime);
        }
        if (convolverRef.current && impulseBufferRef.current) {
          convolverRef.current.buffer = impulseBufferRef.current;
        }
        if (ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        }
      }
    };
    const handleEnded = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
      waitStartedPerfRef.current = null;
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== 'closed') {
        if (masterMuteGainRef.current) {
          masterMuteGainRef.current.gain.setValueAtTime(0, ctx.currentTime);
        }
        if (convolverRef.current && impulseBufferRef.current) {
          convolverRef.current.buffer = impulseBufferRef.current;
        }
      }
      if (sleepEndOfTrackRef.current) {
        setSleepEndOfTrack(false);
        return;
      }
      onEndedRef.current();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaitingOrStalled);
    audio.addEventListener('stalled', handleWaitingOrStalled);
    audio.addEventListener('progress', handleProgress);
    audio.addEventListener('error', handleError);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaitingOrStalled);
      audio.removeEventListener('stalled', handleWaitingOrStalled);
      audio.removeEventListener('progress', handleProgress);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);

      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      audioRef.current = null;
      audioCtxRef.current = null;
      sourceNodeRef.current = null;
      preampGainRef.current = null;
      eqFiltersRef.current = [];
      bassFilterRef.current = null;
      convolverRef.current = null;
      reverbLowCutRef.current = null;
      wetGainRef.current = null;
      dryGainRef.current = null;
      compressorRef.current = null;
      loudnessGainRef.current = null;
      sideGainRef.current = null;
      pannerRef.current = null;
      masterMuteGainRef.current = null;
      impulseBufferRef.current = null;
      analyserRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load new track + update MediaSession
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    const playableUrl = getPlayableAudioUrl(currentTrack, streamQualityRef.current);
    if (lastLoadedUrlRef.current !== playableUrl) {
      lastLoadedUrlRef.current = playableUrl;
      audio.src = playableUrl;
      audio.load();
      audio.playbackRate = settingsRef.current.playbackSpeed;
      setCurrentTime(0);
      setDuration(currentTrack.duration || 0);

      initAudioGraph();

      if (pendingAutoPlayRef.current) {
        audio.play().catch((err) => {
          console.warn('Autoplay blocked or stream error:', err);
          isPlayingRef.current = false;
          setIsPlaying(false);
        });
      } else {
        pendingAutoPlayRef.current = true;
        audio.pause();
        isPlayingRef.current = false;
        setIsPlaying(false);
      }
    }

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.coverUrl
          ? [{ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => onPrevRef.current());
      navigator.mediaSession.setActionHandler('nexttrack', () => onNextRef.current());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          audio.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    }
  }, [currentTrack, initAudioGraph]);

  // Live EQ updates
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (preampGainRef.current) {
      const preamp = settings.eq.enabled ? Math.pow(10, settings.eq.preamp / 20) : 1;
      preampGainRef.current.gain.setTargetAtTime(preamp, ctx.currentTime, 0.03);
    }
    eqFiltersRef.current.forEach((node, idx) => {
      const band = settings.eq.bands[idx];
      const gain = settings.eq.enabled && band ? band.gain : 0;
      node.gain.setTargetAtTime(gain, ctx.currentTime, 0.03);
      if (band?.q) node.Q.setTargetAtTime(band.q, ctx.currentTime, 0.03);
    });
  }, [settings.eq]);

  // Live Bass Boost
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const bass = bassFilterRef.current;
    if (ctx && bass) {
      bass.gain.setTargetAtTime(
        settings.bassBoost.enabled ? settings.bassBoost.gainDb : 0,
        ctx.currentTime,
        0.03
      );
    }
  }, [settings.bassBoost]);

  // Live Reverb Impulse when preset changes
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const convolver = convolverRef.current;
    if (ctx && convolver) {
      const cfg = REVERB_PRESETS[settings.reverb.presetId] || REVERB_PRESETS.hall;
      const ir = createImpulseResponse(ctx, cfg.duration, cfg.decay);
      impulseBufferRef.current = ir;
      convolver.buffer = ir;
    }
  }, [settings.reverb.presetId]);

  // Live Reverb Wet/Dry & Low-Cut
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const wet = wetGainRef.current;
    const dry = dryGainRef.current;
    const lowCut = reverbLowCutRef.current;
    if (ctx && wet && dry) {
      const effectiveReverb = settings.reverb.enabled
        ? settings.reverb.mix
        : settings.eightD.enabled
        ? settings.eightD.reverbLevel
        : 0;
      wet.gain.setTargetAtTime(effectiveReverb * 0.9, ctx.currentTime, 0.04);
      dry.gain.setTargetAtTime(1 - effectiveReverb * 0.25, ctx.currentTime, 0.04);
    }
    if (ctx && lowCut) {
      lowCut.frequency.setTargetAtTime(settings.reverb.lowCutHz, ctx.currentTime, 0.04);
    }
  }, [settings.reverb, settings.eightD.enabled, settings.eightD.reverbLevel]);

  // Live Loudness
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const comp = compressorRef.current;
    const gain = loudnessGainRef.current;
    if (ctx && comp && gain) {
      comp.threshold.setTargetAtTime(
        settings.loudness.enabled ? -12 - settings.loudness.compression * 24 : 0,
        ctx.currentTime,
        0.04
      );
      comp.ratio.setTargetAtTime(
        settings.loudness.enabled ? 1 + settings.loudness.compression * 8 : 1,
        ctx.currentTime,
        0.04
      );
      gain.gain.setTargetAtTime(
        settings.loudness.enabled ? Math.pow(10, settings.loudness.boostDb / 20) : 1,
        ctx.currentTime,
        0.04
      );
    }
  }, [settings.loudness]);

  // Live Stereo Width
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const side = sideGainRef.current;
    if (ctx && side) {
      const w = settings.spatial.enabled ? settings.spatial.width : 1.0;
      side.gain.setTargetAtTime(0.5 - 0.5 * w, ctx.currentTime, 0.04);
    }
  }, [settings.spatial]);

  // Live Playback Speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings.playbackSpeed]);

  // Continuous 8D Spatial Panning LFO
  useEffect(() => {
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();
    let frameCount = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const ctx = audioCtxRef.current;
      const panner = pannerRef.current;
      const eightD = settingsRef.current.eightD;

      if (ctx && panner) {
        if (eightD.enabled && isPlayingRef.current) {
          phase = (phase + dt * 2 * Math.PI * eightD.speedHz) % (2 * Math.PI);
          const pan = Math.sin(phase) * eightD.depth;
          panner.pan.setValueAtTime(pan, ctx.currentTime);
          frameCount++;
          if (frameCount % 4 === 0) {
            setPanPosition(pan);
          }
        } else if (!eightD.enabled && Math.abs(panner.pan.value) > 0.001) {
          panner.pan.setTargetAtTime(0, ctx.currentTime, 0.05);
          setPanPosition(0);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      audioRef.current?.pause();
      setSleepRemainingSec(null);
      return;
    }
    const timer = setInterval(() => {
      setSleepRemainingSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepRemainingSec]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    initAudioGraph();
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentTrack, initAudioGraph]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const setRemotePlayback = useCallback(
    (shouldPlay: boolean, targetTime?: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      initAudioGraph();
      if (typeof targetTime === 'number' && Number.isFinite(targetTime)) {
        if (audio.readyState >= 1) {
          if (Math.abs(audio.currentTime - targetTime) > 0.22) {
            audio.currentTime = Math.max(0, targetTime);
            setCurrentTime(Math.max(0, targetTime));
          }
        } else {
          pendingSeekRef.current = Math.max(0, targetTime);
          pendingLoadAnchorRef.current = shouldPlay
            ? { baseTime: Math.max(0, targetTime), setAtPerf: performance.now() }
            : null;
        }
      }
      if (shouldPlay && audio.paused) {
        audio.play().catch(() => {});
      } else if (!shouldPlay && !audio.paused) {
        audio.pause();
      }
    },
    [initAudioGraph]
  );

  const primeNextLoad = useCallback((shouldPlay: boolean, seekSec: number) => {
    pendingAutoPlayRef.current = shouldPlay;
    pendingSeekRef.current = seekSec > 0.2 ? seekSec : null;
    pendingLoadAnchorRef.current = shouldPlay
      ? { baseTime: Math.max(0, seekSec), setAtPerf: performance.now() }
      : null;
  }, []);

  const changeVolume = useCallback((val: number) => {
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    volume,
    panPosition,
    analyser,
    sampleRate,
    networkStats,
    measureNetworkNow: () => pingServer(true),
    sleepRemainingSec,
    sleepEndOfTrack,
    setSleepTimerMinutes: (mins: number | null) => {
      setSleepEndOfTrack(false);
      setSleepRemainingSec(mins ? mins * 60 : null);
    },
    setSleepEndOfTrack: (enabled: boolean) => {
      setSleepRemainingSec(null);
      setSleepEndOfTrack(enabled);
    },
    togglePlay,
    seek,
    setRemotePlayback,
    primeNextLoad,
    changeVolume,
  };
}
