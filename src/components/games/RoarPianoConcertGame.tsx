import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gift, Music, Play, RotateCcw, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { nextGenAudio } from './RoarNextGenAudio';
import { FireworksOverlay } from './FireworksOverlay';

interface RoarPianoConcertGameProps {
  lang: string;
  config?: GameConfigRecord;
  rewards: GameRewardRecord[];
  remainingFreeToday: number;
  isSignedIn: boolean;
  userPoints: number;
  savedProgress?: { current_level: number; max_level: number; best_score: number; state_json?: any };
  onSaveProgress?: (payload: { currentLevel: number; maxLevel: number; bestScore: number; stateJson?: any }) => void;
  onPlayReal: (useExtraPoints: boolean, score: number) => Promise<any>;
  onRequireLogin: () => void;
  onDemoResult: (reward: GameRewardRecord) => void;
}

const W = 400;
const H = 560;
const LANE_W = W / 4;
const HIT_Y = 468;
const TILE_H = 104;
const KEYS = ['d', 'f', 'j', 'k'];

const SONGS: Array<{ id: string; nameVi: string; nameEn: string; speed: number; notes: number[] }> = [
  {
    id: 'highland_nocturne',
    nameVi: 'Dạ Khúc Cao Nguyên',
    nameEn: 'Highland Nocturne',
    speed: 255,
    notes: [
      392, 440, 493.88, 587.33, 659.25, 587.33, 493.88, 440,
      523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88,
      440, 523.25, 659.25, 587.33, 493.88, 392, 440, 587.33,
      659.25, 783.99, 880, 783.99, 659.25, 587.33, 493.88, 587.33,
    ],
  },
  {
    id: 'espresso_allegro',
    nameVi: 'Vũ Điệu Espresso',
    nameEn: 'Espresso Allegro',
    speed: 310,
    notes: [
      523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 880, 1046.5, 880, 783.99,
      698.46, 880, 1046.5, 1174.66, 1046.5, 880, 783.99, 659.25,
      587.33, 659.25, 783.99, 987.77, 1046.5, 783.99, 659.25, 523.25,
    ],
  },
  {
    id: 'cau_dat_sunrise',
    nameVi: 'Bình Minh Cầu Đất',
    nameEn: 'Cau Dat Sunrise',
    speed: 280,
    notes: [
      329.63, 392, 440, 523.25, 587.33, 659.25, 523.25, 440,
      392, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 392,
      440, 523.25, 659.25, 880, 783.99, 659.25, 523.25, 440,
      587.33, 659.25, 783.99, 987.77, 1046.5, 880, 783.99, 659.25,
    ],
  },
];

interface Tile {
  id: number;
  lane: number;
  y: number;
  freq: number;
  hit: boolean;
  missed: boolean;
  golden: boolean;
}

interface Burst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface RingWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Judgement {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const STARDUST = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 73 + 17) % (W - 20)) + 10,
  y: ((i * 89 + 31) % (HIT_Y - 40)) + 20,
  speed: 12 + (i % 5) * 6,
  r: 1 + (i % 3) * 0.6,
  phase: i * 0.9,
}));

export const RoarPianoConcertGame: React.FC<RoarPianoConcertGameProps> = ({
  lang,
  config,
  rewards,
  remainingFreeToday,
  isSignedIn,
  userPoints,
  savedProgress,
  onSaveProgress,
  onPlayReal,
  onRequireLogin,
  onDemoResult,
}) => {
  const isVi = lang !== 'en';
  const minScoreToWin = Number(config?.min_score_to_win || 550);
  const extraCost = Number(config?.extra_play_cost_points || 20);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [songIdx, setSongIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [bestScore, setBestScore] = useState(() => Number(savedProgress?.best_score || 0));
  const [muted, setMuted] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [showFx, setShowFx] = useState(false);

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    songIdx: 0,
    tiles: [] as Tile[],
    bursts: [] as Burst[],
    rings: [] as RingWave[],
    judgements: [] as Judgement[],
    laneGlow: [0, 0, 0, 0],
    keyPress: [0, 0, 0, 0],
    eqBars: Array.from({ length: 24 }, () => 0.14),
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    noteCursor: 0,
    lastLane: -1,
    spawnAccum: 0,
    elapsed: 0,
    speedMul: 1,
    nextId: 1,
    hitLineFlare: 0,
    shake: 0,
  });

  const bestScoreRef = useRef(bestScore);
  bestScoreRef.current = bestScore;
  const onSaveProgressRef = useRef(onSaveProgress);
  onSaveProgressRef.current = onSaveProgress;
  const savedMaxLevelRef = useRef(Number(savedProgress?.max_level || 1));
  savedMaxLevelRef.current = Number(savedProgress?.max_level || 1);

  const endSession = useCallback(
    (finalScore: number) => {
      const s = stateRef.current;
      s.phase = 'gameover';
      setPhase('gameover');
      setScore(finalScore);
      const newBest = Math.max(bestScoreRef.current, finalScore);
      setBestScore(newBest);
      onSaveProgressRef.current?.({
        currentLevel: s.songIdx + 1,
        maxLevel: Math.max(savedMaxLevelRef.current, s.songIdx + 1),
        bestScore: newBest,
      });
      if (finalScore >= minScoreToWin) {
        nextGenAudio.victory();
        setShowFx(true);
        window.setTimeout(() => setShowFx(false), 3200);
      }
    },
    [minScoreToWin]
  );

  const endSessionRef = useRef(endSession);
  endSessionRef.current = endSession;

  const startGame = useCallback(
    (selectedSongIdx = songIdx) => {
      const s = stateRef.current;
      s.phase = 'playing';
      s.songIdx = selectedSongIdx;
      s.tiles = [];
      s.bursts = [];
      s.rings = [];
      s.judgements = [];
      s.laneGlow = [0, 0, 0, 0];
      s.keyPress = [0, 0, 0, 0];
      s.score = 0;
      s.combo = 0;
      s.maxCombo = 0;
      s.lives = 3;
      s.noteCursor = 0;
      s.lastLane = -1;
      s.spawnAccum = 0;
      s.elapsed = 0;
      s.speedMul = 1;
      s.hitLineFlare = 0;
      s.shake = 0;
      setSongIdx(selectedSongIdx);
      setPhase('playing');
      setScore(0);
      setCombo(0);
      setLives(3);
      setClaimed(false);
      setClaimError('');
      nextGenAudio.pianoNote(523.25, 0.9, 0.55);
    },
    [songIdx]
  );

  const triggerLane = useCallback((lane: number) => {
    const s = stateRef.current;
    if (s.phase !== 'playing') return;
    s.laneGlow[lane] = 1;
    s.keyPress[lane] = 1;

    let bestTile: Tile | null = null;
    let bestDist = Infinity;
    for (const tile of s.tiles) {
      if (tile.lane !== lane || tile.hit || tile.missed) continue;
      const center = tile.y + TILE_H * 0.55;
      const dist = Math.abs(center - HIT_Y);
      if (dist < 110 && dist < bestDist) {
        bestDist = dist;
        bestTile = tile;
      }
    }

    const cx = lane * LANE_W + LANE_W / 2;

    if (bestTile) {
      bestTile.hit = true;
      const isPerfect = bestDist < 42;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const feverMul = s.combo >= 15 ? 2 : 1;
      const pts = (isPerfect ? 40 : 25) * (bestTile.golden ? 2 : 1) * feverMul;
      s.score += pts;
      s.hitLineFlare = isPerfect ? 1 : 0.65;
      setScore(s.score);
      setCombo(s.combo);

      // Pump equalizer bars around this lane
      const barBase = lane * 6;
      for (let b = 0; b < 6; b++) {
        s.eqBars[barBase + b] = Math.min(1, 0.6 + Math.random() * 0.45);
      }

      nextGenAudio.pianoNote(bestTile.freq, isPerfect ? 1.05 : 0.8, 0.72);
      const burstColor = bestTile.golden ? '#FDE047' : isPerfect ? '#34D399' : '#38BDF8';
      for (let i = 0; i < (isPerfect ? 24 : 14); i++) {
        const ang = (Math.PI * 2 * i) / (isPerfect ? 24 : 14) + Math.random() * 0.3;
        const spd = 65 + Math.random() * 190;
        s.bursts.push({
          x: cx,
          y: HIT_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          life: 0.42 + Math.random() * 0.3,
          maxLife: 0.72,
          color: i % 3 === 0 ? '#FEF08A' : burstColor,
          size: 2.2 + Math.random() * 3.2,
        });
      }
      s.rings.push({ x: cx, y: HIT_Y, r: 10, maxR: isPerfect ? 72 : 52, life: 0.34, maxLife: 0.34, color: burstColor });
      if (isPerfect) {
        s.rings.push({ x: cx, y: HIT_Y, r: 6, maxR: 46, life: 0.28, maxLife: 0.28, color: '#FEF08A' });
      }
      s.judgements.push({
        x: cx,
        y: HIT_Y - 36,
        text: bestTile.golden
          ? `GOLDEN +${pts}`
          : isPerfect
            ? `PERFECT +${pts}`
            : `GOOD +${pts}`,
        color: bestTile.golden ? '#FDE047' : isPerfect ? '#34D399' : '#38BDF8',
        life: 0.78,
      });
    } else {
      s.combo = 0;
      s.lives -= 1;
      s.shake = 8;
      setCombo(0);
      setLives(s.lives);
      nextGenAudio.pianoMiss();
      s.judgements.push({ x: cx, y: HIT_Y - 32, text: 'MISS!', color: '#FB7185', life: 0.75 });
      if (s.lives <= 0) {
        endSessionRef.current(s.score);
      }
    }
  }, []);

  // Keyboard bindings (D F J K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const idx = KEYS.indexOf(e.key.toLowerCase());
      if (idx >= 0 && stateRef.current.phase === 'playing') {
        e.preventDefault();
        triggerLane(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerLane]);

  // Main 60fps Concert Stage Loop — mounts ONCE
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.036, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;
      s.elapsed += dt;
      const song = SONGS[s.songIdx] || SONGS[0];

      if (s.phase === 'playing') {
        s.speedMul = 1 + Math.min(0.82, s.elapsed * 0.015);
        const fallSpeed = song.speed * s.speedMul;
        const spawnInterval = Math.max(0.24, (TILE_H + 14) / fallSpeed);
        s.spawnAccum += dt;

        if (s.spawnAccum >= spawnInterval) {
          s.spawnAccum -= spawnInterval;
          let lane = Math.floor(Math.random() * 4);
          if (lane === s.lastLane) lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
          s.lastLane = lane;
          const freq = song.notes[s.noteCursor % song.notes.length];
          s.noteCursor += 1;
          s.tiles.push({
            id: s.nextId++,
            lane,
            y: -TILE_H,
            freq,
            hit: false,
            missed: false,
            golden: s.noteCursor % 8 === 0,
          });
        }

        for (let i = s.tiles.length - 1; i >= 0; i--) {
          const tile = s.tiles[i];
          tile.y += fallSpeed * dt;
          if (!tile.hit && !tile.missed && tile.y > HIT_Y + 42) {
            tile.missed = true;
            s.combo = 0;
            s.lives -= 1;
            s.shake = 9;
            setCombo(0);
            setLives(s.lives);
            nextGenAudio.pianoMiss();
            s.judgements.push({
              x: tile.lane * LANE_W + LANE_W / 2,
              y: HIT_Y - 18,
              text: 'MISSED',
              color: '#FB7185',
              life: 0.75,
            });
            if (s.lives <= 0) {
              endSessionRef.current(s.score);
              break;
            }
          }
          if (tile.y > H + 40 || tile.hit) {
            s.tiles.splice(i, 1);
          }
        }
      }

      // Decay FX
      for (let i = 0; i < 4; i++) {
        s.laneGlow[i] = Math.max(0, s.laneGlow[i] - dt * 4.2);
        s.keyPress[i] = Math.max(0, s.keyPress[i] - dt * 7);
      }
      for (let i = 0; i < s.eqBars.length; i++) {
        const idle = 0.08 + 0.07 * Math.abs(Math.sin(s.elapsed * 3.2 + i * 0.45));
        s.eqBars[i] = Math.max(idle, s.eqBars[i] - dt * 1.9);
      }
      for (let i = s.bursts.length - 1; i >= 0; i--) {
        const b = s.bursts[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 320 * dt;
        b.life -= dt;
        if (b.life <= 0) s.bursts.splice(i, 1);
      }
      for (let i = s.rings.length - 1; i >= 0; i--) {
        const rg = s.rings[i];
        rg.life -= dt;
        const t = 1 - Math.max(0, rg.life / rg.maxLife);
        rg.r = 8 + (rg.maxR - 8) * (1 - Math.pow(1 - t, 3));
        if (rg.life <= 0) s.rings.splice(i, 1);
      }
      for (let i = s.judgements.length - 1; i >= 0; i--) {
        s.judgements[i].y -= 42 * dt;
        s.judgements[i].life -= dt;
        if (s.judgements[i].life <= 0) s.judgements.splice(i, 1);
      }
      s.hitLineFlare = Math.max(0, s.hitLineFlare - dt * 4.5);
      s.shake = Math.max(0, s.shake - dt * 28);

      // ======================== AAA CONCERT HALL RENDER ========================
      ctx.save();
      if (s.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake * 0.5);
      }

      const fever = s.combo >= 15;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, fever ? '#1B1103' : '#02150D');
      bg.addColorStop(0.55, fever ? '#0E2417' : '#031E14');
      bg.addColorStop(1, '#010A06');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Sweeping Stage Spotlights
      for (let l = 0; l < 4; l++) {
        const lx = l * LANE_W + LANE_W / 2;
        const sway = Math.sin(s.elapsed * (fever ? 2.4 : 1.1) + l * 1.4) * 45;
        const spot = ctx.createLinearGradient(lx + sway, 0, lx, HIT_Y);
        spot.addColorStop(
          0,
          fever
            ? 'rgba(253, 224, 71, 0.14)'
            : l % 2 === 0
              ? 'rgba(16, 185, 129, 0.10)'
              : 'rgba(198, 166, 103, 0.08)'
        );
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.moveTo(lx + sway - 14, 0);
        ctx.lineTo(lx + sway + 14, 0);
        ctx.lineTo(lx + 46, HIT_Y);
        ctx.lineTo(lx - 46, HIT_Y);
        ctx.closePath();
        ctx.fill();
      }

      // Live 24-Bar Audio Visualizer Equalizer at Top
      const barW = W / s.eqBars.length;
      for (let i = 0; i < s.eqBars.length; i++) {
        const bh = s.eqBars[i] * 58;
        const barGrad = ctx.createLinearGradient(0, 0, 0, bh);
        barGrad.addColorStop(0, fever ? 'rgba(253,224,71,0.55)' : 'rgba(52,211,153,0.45)');
        barGrad.addColorStop(1, 'rgba(52,211,153,0.03)');
        ctx.fillStyle = barGrad;
        ctx.fillRect(i * barW + 2, 0, barW - 4, bh);
      }

      // Ambient Floating Golden Stardust
      for (const sd of STARDUST) {
        const sy = (sd.y + s.elapsed * sd.speed) % (HIT_Y - 12);
        const alpha = 0.22 + 0.38 * Math.abs(Math.sin(s.elapsed * 2 + sd.phase));
        ctx.fillStyle = fever ? `rgba(253,224,71,${alpha})` : `rgba(198,166,103,${alpha})`;
        ctx.beginPath();
        ctx.arc(sd.x, sy, sd.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lane Dividers & Reactive Vertical Light Beams
      for (let i = 0; i < 4; i++) {
        const x = i * LANE_W;
        if (s.laneGlow[i] > 0.02) {
          const lg = ctx.createLinearGradient(0, HIT_Y - 260, 0, HIT_Y);
          lg.addColorStop(0, 'rgba(198,166,103,0)');
          lg.addColorStop(1, fever ? `rgba(253,224,71,${s.laneGlow[i] * 0.42})` : `rgba(52,211,153,${s.laneGlow[i] * 0.34})`);
          ctx.fillStyle = lg;
          ctx.fillRect(x + 2, HIT_Y - 260, LANE_W - 4, 260);
        }
        if (i > 0) {
          ctx.strokeStyle = 'rgba(198,166,103,0.16)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
          ctx.stroke();
        }
      }

      // Falling 3D-Beveled Piano Tiles with Light Streaks
      for (const tile of s.tiles) {
        const x = tile.lane * LANE_W + 7;
        const tw = LANE_W - 14;

        // Subtle ascending light tail above tile
        const tailG = ctx.createLinearGradient(0, tile.y - 44, 0, tile.y);
        tailG.addColorStop(0, 'rgba(0,0,0,0)');
        tailG.addColorStop(1, tile.golden ? 'rgba(253,224,71,0.28)' : 'rgba(16,185,129,0.22)');
        ctx.fillStyle = tailG;
        ctx.fillRect(x + 6, tile.y - 44, tw - 12, 44);

        ctx.save();
        ctx.shadowColor = tile.golden ? '#FDE047' : '#10B981';
        ctx.shadowBlur = tile.golden ? 18 : 10;
        const tg = ctx.createLinearGradient(x, tile.y, x, tile.y + TILE_H);
        if (tile.golden) {
          tg.addColorStop(0, '#FEF9C3');
          tg.addColorStop(0.45, '#F59E0B');
          tg.addColorStop(1, '#92400E');
        } else {
          tg.addColorStop(0, '#34D399');
          tg.addColorStop(0.5, '#00552B');
          tg.addColorStop(1, '#022C19');
        }
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.roundRect(x, tile.y, tw, TILE_H, 12);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = tile.golden ? '#FEF08A' : '#C6A667';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top specular glass highlight bar
        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.roundRect(x + 7, tile.y + 7, tw - 14, 10, 5);
        ctx.fill();

        // Bottom ivory note indicator
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile.golden ? '★ 2X' : '♪', x + tw / 2, tile.y + TILE_H - 18);
        ctx.restore();
      }

      // Hit-Line Laser Bar with Reactive Flare
      ctx.save();
      ctx.shadowColor = fever ? '#FDE047' : '#34D399';
      ctx.shadowBlur = 12 + s.hitLineFlare * 18;
      ctx.strokeStyle = fever ? '#FDE047' : '#E5C484';
      ctx.lineWidth = 3 + s.hitLineFlare * 2;
      ctx.beginPath();
      ctx.moveTo(0, HIT_Y);
      ctx.lineTo(W, HIT_Y);
      ctx.stroke();
      ctx.restore();

      // Physical 3D-Depressing Concert Piano Keys (D F J K)
      for (let i = 0; i < 4; i++) {
        const x = i * LANE_W + 4;
        const kw = LANE_W - 8;
        const dep = s.keyPress[i] * 7;
        const ky = HIT_Y + 8 + dep;
        const kh = H - HIT_Y - 14 - dep;
        const pressed = s.keyPress[i] > 0.1;

        // Key recess shadow
        ctx.fillStyle = '#010805';
        ctx.beginPath();
        ctx.roundRect(x, HIT_Y + 8, kw, H - HIT_Y - 12, 10);
        ctx.fill();

        const kg = ctx.createLinearGradient(x, ky, x, ky + kh);
        if (pressed) {
          kg.addColorStop(0, fever ? '#FEF08A' : '#34D399');
          kg.addColorStop(1, fever ? '#B45309' : '#00552B');
        } else {
          kg.addColorStop(0, '#132A20');
          kg.addColorStop(1, '#07150F');
        }
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.roundRect(x, ky, kw, kh, 10);
        ctx.fill();

        ctx.strokeStyle = pressed ? '#FEF08A' : 'rgba(198,166,103,0.4)';
        ctx.lineWidth = pressed ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = pressed ? '#111111' : 'rgba(255,255,255,0.75)';
        ctx.font = '900 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(KEYS[i].toUpperCase(), i * LANE_W + LANE_W / 2, ky + kh / 2 + 5);
      }

      // Harmonic Shockwave Rings & Particle Fountains
      for (const rg of s.rings) {
        const a = Math.max(0, rg.life / rg.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3 * a;
        ctx.shadowColor = rg.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const b of s.bursts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const j of s.judgements) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, j.life * 1.5);
        ctx.font = '900 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(j.text, j.x, j.y);
        ctx.fillStyle = j.color;
        ctx.fillText(j.text, j.x, j.y);
        ctx.restore();
      }

      // Live Animated Combo Pop Overlay
      if (s.phase === 'playing' && s.combo >= 5) {
        const popScale = 1 + Math.min(0.22, s.hitLineFlare * 0.22);
        ctx.save();
        ctx.translate(W / 2, 92);
        ctx.scale(popScale, popScale);
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 4;
        const txt = fever ? `★ ${s.combo} COMBO · FEVER 2X! ★` : `${s.combo} COMBO`;
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = fever ? '#FDE047' : '#34D399';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const lane = Math.max(0, Math.min(3, Math.floor(x / LANE_W)));
    triggerLane(lane);
  };

  const handleClaim = async (useExtra = false) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    setClaimError('');
    try {
      const res = await onPlayReal(useExtra, score);
      if (res?.ok !== false) setClaimed(true);
    } catch (err: any) {
      setClaimError(err?.message || (isVi ? 'Không thể nhận quà lúc này.' : 'Could not claim reward.'));
    } finally {
      setClaiming(false);
    }
  };

  const toggleMute = () => {
    nextGenAudio.muted = !muted;
    setMuted(!muted);
  };

  const qualified = score >= minScoreToWin;

  return (
    <div className="relative flex flex-col items-center gap-3 w-full max-w-[430px] mx-auto select-none">
      <FireworksOverlay active={showFx} />

      {/* Top HUD */}
      <div className="w-full grid grid-cols-4 gap-1.5 bg-[#041C12] border border-[#C6A667]/30 rounded-xl p-2 text-white">
        <div className="bg-black/35 rounded-lg px-2 py-1.5 text-center">
          <div className="text-[10px] text-white/60 uppercase font-semibold">{isVi ? 'Điểm' : 'Score'}</div>
          <div className="font-mono text-sm font-black text-[#FDE047] tabular-nums">{score}</div>
        </div>
        <div className="bg-black/35 rounded-lg px-2 py-1.5 text-center">
          <div className="text-[10px] text-white/60 uppercase font-semibold">Combo</div>
          <div className="font-mono text-sm font-black text-emerald-400 tabular-nums">x{combo}</div>
        </div>
        <div className="bg-black/35 rounded-lg px-2 py-1.5 text-center">
          <div className="text-[10px] text-white/60 uppercase font-semibold">{isVi ? 'Tim' : 'Lives'}</div>
          <div className="font-mono text-sm font-black text-rose-400">{'♥'.repeat(Math.max(0, lives))}</div>
        </div>
        <div className="bg-black/35 rounded-lg px-2 py-1.5 text-center">
          <div className="text-[10px] text-white/60 uppercase font-semibold">{isVi ? 'Kỷ lục' : 'Best'}</div>
          <div className="font-mono text-sm font-black text-[#C6A667] tabular-nums">{bestScore}</div>
        </div>
      </div>

      {/* Song Selector */}
      <div className="w-full flex items-center gap-1.5">
        {SONGS.map((sg, idx) => (
          <button
            key={sg.id}
            type="button"
            onClick={() => {
              setSongIdx(idx);
              stateRef.current.songIdx = idx;
              if (phase === 'playing') startGame(idx);
            }}
            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold truncate cursor-pointer border transition-colors ${
              songIdx === idx
                ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]'
                : 'bg-[#041C12] text-white/80 border-white/10 hover:text-white'
            }`}
          >
            {isVi ? sg.nameVi : sg.nameEn}
          </button>
        ))}
        <button
          type="button"
          onClick={toggleMute}
          aria-label="Toggle sound"
          className="p-1.5 rounded-lg bg-[#041C12] border border-white/15 text-white/80 hover:text-white cursor-pointer shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Concert Stage Canvas */}
      <div className="relative w-full aspect-[400/560] rounded-2xl overflow-hidden border-2 border-[#C6A667]/45 shadow-2xl bg-[#02120B]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          className="w-full h-full block touch-none cursor-pointer"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-[#02120B]/82 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C6A667] to-[#00552B] flex items-center justify-center shadow-lg mb-3">
              <Music className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-black text-[#FDE68A]">ROAR MAGIC PIANO CONCERT</h3>
            <p className="text-xs text-white/80 mt-2 max-w-[300px] leading-relaxed">
              {isVi
                ? `Chạm đúng 4 phím đàn (hoặc gõ phím D · F · J · K) khi phím rơi chạm vạch vàng! Đạt Combo 15 kích hoạt FEVER 2X, vượt ${minScoreToWin} điểm nhận quà.`
                : `Tap the 4 piano lanes (or press D · F · J · K) on the golden hit line! Hit 15 Combo for FEVER 2X and score ${minScoreToWin}+ pts to claim rewards.`}
            </p>
            <button
              type="button"
              onClick={() => startGame(songIdx)}
              className="mt-5 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C6A667] via-[#FDE68A] to-[#C6A667] text-[#111111] font-black text-sm inline-flex items-center gap-2 shadow-lg hover:brightness-105 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {isVi ? 'BẮT ĐẦU HÒA TẤU' : 'PLAY CONCERT'}
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-[#02120B]/88 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center text-white">
            <Trophy className={`w-11 h-11 mb-2 ${qualified ? 'text-[#FDE047]' : 'text-white/50'}`} />
            <h4 className="text-xl font-black text-[#FDE68A]">
              {qualified ? (isVi ? 'MÀN TRÌNH DIỄN ĐỈNH CAO!' : 'ENCORE PERFORMANCE!') : (isVi ? 'KẾT THÚC BẢN NHẠC' : 'CONCERT ENDED')}
            </h4>
            <div className="mt-2 font-mono text-3xl font-black text-white tabular-nums">{score} {isVi ? 'điểm' : 'pts'}</div>
            <p className="text-xs text-white/75 mt-1">
              {qualified
                ? isVi ? `Đạt mốc ${minScoreToWin} điểm — Mở hộp quà ROAR ngay!` : `Reached ${minScoreToWin} pts — Claim your reward!`
                : isVi ? `Cần tối thiểu ${minScoreToWin} điểm để nhận quà thật.` : `Score at least ${minScoreToWin} pts to claim a reward.`}
            </p>
            {claimError && <p className="mt-2 text-xs text-rose-300 font-semibold">{claimError}</p>}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {qualified && !claimed && (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => handleClaim(remainingFreeToday <= 0)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C6A667] to-[#FDE68A] text-[#111111] font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Gift className="w-4 h-4" />
                  {claiming
                    ? isVi ? 'Đang mở quà...' : 'Claiming...'
                    : remainingFreeToday > 0
                      ? isVi ? 'Nhận Quà Miễn Phí' : 'Claim Free Reward'
                      : isVi ? `Đổi ${extraCost} điểm nhận quà` : `Use ${extraCost} pts`}
                </button>
              )}
              {qualified && !isSignedIn && rewards.length > 0 && (
                <button
                  type="button"
                  onClick={() => onDemoResult(rewards[Math.floor(Math.random() * rewards.length)])}
                  className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FDE047]" />
                  {isVi ? 'Mở thử quà' : 'Demo Prize'}
                </button>
              )}
              <button
                type="button"
                onClick={() => startGame(songIdx)}
                className="px-4 py-2.5 rounded-xl bg-[#00552B] hover:bg-[#006B37] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isVi ? 'Chơi lại' : 'Play Again'}
              </button>
            </div>
            {userPoints > 0 && (
              <p className="mt-2 text-[11px] text-white/55">
                {isVi ? `Điểm ROAR hiện có: ${userPoints.toLocaleString()}` : `ROAR Balance: ${userPoints.toLocaleString()} pts`}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
