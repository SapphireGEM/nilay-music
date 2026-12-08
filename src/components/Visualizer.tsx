'use client';

import { useEffect, useRef } from 'react';

interface VisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  accentColor?: string;
  height?: number;
}

export function Visualizer({
  analyser,
  isPlaying,
  accentColor = '#ec4899',
  height = 44,
}: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number;
    const bufferLength = analyser ? analyser.frequencyBinCount : 32;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const { width, height: h } = canvas;
      ctx.clearRect(0, 0, width, h);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        dataArray.fill(6);
      }

      const barCount = Math.min(32, bufferLength);
      const barWidth = (width / barCount) * 0.58;
      const gap = (width / barCount) * 0.42;

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i] / 255;
        const barHeight = Math.max(3, val * h * 0.92);
        const x = i * (barWidth + gap) + gap / 2;
        const y = h - barHeight;

        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(1, '#a78bfa');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [analyser, isPlaying, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={height}
      className="w-full opacity-90"
      style={{ height }}
    />
  );
}
