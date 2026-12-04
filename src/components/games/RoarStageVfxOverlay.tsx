import React, { useEffect, useRef, useState } from 'react';
import { gameSound, type StageVfxEvent } from './RoarGamesSound';

export type GraphicsQualityMode = 'ultra' | 'balanced' | 'minimal';

interface RoarStageVfxOverlayProps {
  quality: GraphicsQualityMode;
  musicActive: boolean;
  accentColor?: string;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  decay: number;
  kind: 'spark' | 'star' | 'ribbon';
  rot: number;
  vrot: number;
}

interface StageShockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  width: number;
}

interface StageBolt {
  pts: Array<{ x: number; y: number }>;
  color: string;
  life: number;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
}

const VICTORY_COLORS = ['#FDE047', '#34D399', '#38BDF8', '#F472B6', '#FB923C', '#C6A667', '#FFFFFF'];

function buildArc(x1: number, y1: number, x2: number, y2: number, steps = 9, jitter = 22) {
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter * 2,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 1.4,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

export const RoarStageVfxOverlay: React.FC<RoarStageVfxOverlayProps> = ({
  quality,
  musicActive,
  accentColor = '#C6A667',
  containerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const qualityRef = useRef(quality);
  const musicActiveRef = useRef(musicActive);
  const accentRef = useRef(accentColor);
  qualityRef.current = quality;
  musicActiveRef.current = musicActive;
  accentRef.current = accentColor;

  useEffect(() => {
    if (quality === 'minimal') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 320;
    let height = 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(240, parent?.clientWidth || 320);
      height = Math.max(200, parent?.clientHeight || 320);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    const sparks: SparkParticle[] = [];
    const waves: StageShockwave[] = [];
    const bolts: StageBolt[] = [];
    const motes: AmbientMote[] = [];
    let flashAlpha = 0;
    let flashColor = '#FDE047';
    let smoothedBass = 0;

    // Seed gentle edge-framed aurora fireflies for Ultra HD+ mode
    const motePalette = ['rgba(253,224,71,0.55)', 'rgba(52,211,153,0.48)', 'rgba(198,166,103,0.55)', 'rgba(56,189,248,0.42)'];
    for (let i = 0; i < 20; i++) {
      const edgeSide = i % 2 === 0;
      motes.push({
        x: edgeSide ? (Math.random() < 0.5 ? Math.random() * 68 : width - Math.random() * 68) : Math.random() * width,
        y: Math.random() * height,
        r: 1.5 + Math.random() * 3.4,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.18 - Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        color: motePalette[i % motePalette.length],
      });
    }

    const spawnBurst = (cx: number, cy: number, count: number, colors: string[], speedMul = 1, includeRibbons = false) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (1.6 + Math.random() * 5.8) * speedMul;
        sparks.push({
          x: cx + (Math.random() - 0.5) * 14,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (includeRibbons ? 2.4 : 1.1),
          size: includeRibbons && i % 3 === 0 ? 4.5 + Math.random() * 3.5 : 2 + Math.random() * 3.6,
          color: colors[i % colors.length],
          life: 1,
          decay: includeRibbons ? 0.012 + Math.random() * 0.01 : 0.022 + Math.random() * 0.018,
          kind: includeRibbons && i % 3 === 0 ? 'ribbon' : i % 3 === 0 ? 'star' : 'spark',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
        });
      }
      if (sparks.length > 220) sparks.splice(0, sparks.length - 220);
    };

    const handleVfx = (evt: StageVfxEvent) => {
      if (qualityRef.current === 'minimal') return;
      const isUltra = qualityRef.current === 'ultra';
      const intensity = Math.max(0.6, Math.min(1.8, evt.intensity || 1));
      const c = evt.color || accentRef.current;

      if (evt.type === 'victory') {
        const spots = [
          [width * 0.22, height * 0.24],
          [width * 0.78, height * 0.22],
          [width * 0.5, height * 0.34],
        ];
        spots.forEach(([sx, sy], idx) => {
          waves.push({
            x: sx,
            y: sy,
            r: 8,
            maxR: 130 * intensity,
            color: VICTORY_COLORS[idx % VICTORY_COLORS.length],
            life: 1,
            width: 5.5,
          });
          spawnBurst(sx, sy, isUltra ? 34 : 20, VICTORY_COLORS, 1.2, true);
        });
        flashAlpha = Math.max(flashAlpha, 0.2);
        flashColor = '#FDE047';
        return;
      }

      if (evt.type === 'lightning') {
        bolts.push({
          pts: buildArc(width * 0.04, height * 0.14, width * 0.96, height * 0.24, 10, 26),
          color: c,
          life: 1,
        });
        if (isUltra) {
          bolts.push({
            pts: buildArc(width * 0.95, height * 0.72, width * 0.08, height * 0.84, 8, 20),
            color: '#FDE047',
            life: 0.9,
          });
        }
        spawnBurst(width * 0.5, height * 0.22, isUltra ? 22 : 12, ['#FFFFFF', c, '#FDE047'], 1.15);
        flashAlpha = Math.max(flashAlpha, 0.16);
        flashColor = c;
        return;
      }

      if (evt.type === 'explosion' || evt.type === 'boss') {
        const cx = width * (0.35 + Math.random() * 0.3);
        const cy = height * (0.35 + Math.random() * 0.3);
        waves.push(
          { x: cx, y: cy, r: 10, maxR: 155 * intensity, color: c, life: 1, width: 6.5 },
          { x: cx, y: cy, r: 4, maxR: 105 * intensity, color: '#FEF08A', life: 0.9, width: 3.5 }
        );
        spawnBurst(cx, cy, isUltra ? 30 : 16, ['#FFFFFF', '#FEF08A', c, '#EF4444'], 1.25);
        flashAlpha = Math.max(flashAlpha, evt.type === 'boss' ? 0.18 : 0.14);
        flashColor = c;
        return;
      }

      // combo / impact
      const cx = width * (0.25 + Math.random() * 0.5);
      const cy = height * (0.22 + Math.random() * 0.45);
      waves.push({ x: cx, y: cy, r: 8, maxR: 88 * intensity, color: c, life: 0.9, width: 3.8 });
      spawnBurst(cx, cy, isUltra ? 16 : 9, ['#FFFFFF', c, '#FDE047'], 0.95);
    };

    const unsub = gameSound.onVfxEvent(handleVfx);

    // Passive tactile micro-spark on stage click/tap in Ultra HD+ mode
    const hostEl = containerRef?.current || canvas.parentElement;
    const onPointerDown = (e: PointerEvent) => {
      if (qualityRef.current !== 'ultra') return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      spawnBurst(x, y, 7, ['#FFFFFF', accentRef.current, '#FDE047'], 0.58);
      waves.push({ x, y, r: 4, maxR: 34, color: accentRef.current, life: 0.65, width: 2 });
    };
    hostEl?.addEventListener('pointerdown', onPointerDown, { passive: true });

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const isUltra = qualityRef.current === 'ultra';
      const energy = gameSound.getAudioEnergy();
      smoothedBass += (energy.bass - smoothedBass) * 0.22;

      // 1. Live Beat-Reactive Edge Luminescence & Ambient Fireflies (Ultra HD+ mode)
      if (isUltra) {
        const glowStrength = musicActiveRef.current ? 0.08 + smoothedBass * 0.22 : 0.045;
        const edgeGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.36,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
        edgeGrad.addColorStop(0.78, 'rgba(0,85,43,0.03)');
        edgeGrad.addColorStop(1, `rgba(198,166,103,${glowStrength.toFixed(3)})`);
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, 0, width, height);

        // Subtle live audio visualizer rail at very top edge when DJ music plays
        if (musicActiveRef.current && smoothedBass > 0.02) {
          const barCount = 24;
          const bw = width / barCount;
          for (let i = 0; i < barCount; i++) {
            const sym = Math.abs(i - barCount / 2) / (barCount / 2);
            const h = Math.max(1.5, (1 - sym * 0.55) * (energy.bass * 12 + energy.mid * 8 + energy.treble * 6));
            ctx.fillStyle = i % 2 === 0 ? accentRef.current : '#34D399';
            ctx.globalAlpha = 0.42;
            ctx.fillRect(i * bw + 1, 0, Math.max(1, bw - 2), h);
          }
          ctx.globalAlpha = 1;
        }

        // Drifting golden aurora motes along stage margins
        for (const m of motes) {
          m.phase += 0.024 + smoothedBass * 0.04;
          m.x += m.vx + Math.sin(m.phase) * 0.2;
          m.y += m.vy - smoothedBass * 0.45;
          if (m.y < -12) {
            m.y = height + 10;
            m.x = Math.random() < 0.7 ? (Math.random() < 0.5 ? Math.random() * 54 : width - Math.random() * 54) : Math.random() * width;
          }
          const alpha = 0.25 + Math.sin(m.phase) * 0.2 + smoothedBass * 0.25;
          ctx.save();
          ctx.globalAlpha = Math.max(0.08, Math.min(0.85, alpha));
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * (1 + smoothedBass * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 2. Shockwaves
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += (wv.maxR - wv.r) * 0.19;
        wv.life -= 0.042;
        if (wv.life <= 0.02) {
          waves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = wv.life;
        ctx.strokeStyle = wv.color;
        ctx.shadowColor = wv.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(1, wv.width * wv.life);
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Electric Lightning Arcs
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life -= 0.07;
        if (b.life <= 0.02) {
          bolts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = b.life;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 5;
        ctx.beginPath();
        b.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Sparks, Stars & Confetti Ribbons
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy += p.kind === 'ribbon' ? 0.12 : 0.16;
        p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'ribbon') {
          ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        } else if (p.kind === 'star') {
          const s = p.size * 1.45;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.28, -s * 0.28);
          ctx.lineTo(s, 0);
          ctx.lineTo(s * 0.28, s * 0.28);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.28, s * 0.28);
          ctx.lineTo(-s, 0);
          ctx.lineTo(-s * 0.28, -s * 0.28);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Screen Impact Flash
      if (flashAlpha > 0.008) {
        ctx.save();
        ctx.globalAlpha = flashAlpha;
        ctx.fillStyle = flashColor;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        flashAlpha *= 0.84;
      } else {
        flashAlpha = 0;
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(raf);
      unsub();
      hostEl?.removeEventListener('pointerdown', onPointerDown);
      ro?.disconnect();
    };
  }, [quality, containerRef]);

  if (quality === 'minimal') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-20 rounded-xl"
    />
  );
};

export const LiveAudioEqBars: React.FC<{ active: boolean; accent?: string }> = ({
  active,
  accent = '#C6A667',
}) => {
  const [bars, setBars] = useState<number[]>([0.25, 0.55, 0.35, 0.45]);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 75) {
        last = now;
        const e = gameSound.getAudioEnergy();
        setBars(
          e.bars.map((v, idx) =>
            Math.max(0.18, Math.min(1, v + Math.sin(now * 0.012 + idx * 1.3) * 0.14 + 0.16))
          )
        );
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active]);

  return (
    <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5 justify-center" aria-hidden="true">
      {(active ? bars : [0.28, 0.52, 0.36, 0.24]).map((h, i) => (
        <span
          key={i}
          className="w-[2.5px] rounded-full transition-[height] duration-75"
          style={{
            height: `${Math.round(h * 100)}%`,
            backgroundColor: active ? accent : 'currentColor',
          }}
        />
      ))}
    </span>
  );
};
