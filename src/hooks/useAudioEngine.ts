'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { AudioLabSettings, ReverbPreset, Track } from '@/types/music';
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

export function useAudioEngine(
  currentTrack: Track | null,
  settings: AudioLabSettings,
  onEnded: () => void,
  onPrev: () => void,
  onNext: () => void,
  onListenTick?: (seconds: number) => void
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
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    let lastTickSec = 0;

    const handleTimeUpdate = () => {
      const t = audio.currentTime || 0;
      setCurrentTime(t);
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

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      applyAnchorSeek();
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
    };
    const handlePause = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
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
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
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

    const playableUrl = getPlayableAudioUrl(currentTrack);
    if (lastLoadedUrlRef.current !== playableUrl) {
      lastLoadedUrlRef.current = playableUrl;
      audio.src = playableUrl;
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
