import type { GameKey } from '../../lib/gamesCatalog';
import {
  ensureLoudspeakerAudioSession,
  registerLoudspeakerContext,
} from '../../lib/mobileLoudspeakerAudio';

export type ThemeScaleKey = 'pentatonic' | 'minor' | 'major' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'harmonic';
export type ThemeLeadWave = 'triangle' | 'sawtooth' | 'square' | 'sine';
export type ThemeDrumStyle = 'four_floor' | 'breakbeat' | 'trap' | 'latin' | 'retro' | 'chill' | 'halftime' | 'march';

export interface GameThemeSpec {
  gameKey: GameKey;
  titleVi: string;
  titleEn: string;
  genre: string;
  bpm: number;
  rootMidi: number;
  scale: ThemeScaleKey;
  leadWave: ThemeLeadWave;
  drumStyle: ThemeDrumStyle;
  accent: string;
  melodyA: number[];
  melodyB: number[];
  bass: number[];
  chords: number[];
}

const SCALE_INTERVALS: Record<ThemeScaleKey, number[]> = {
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
  lydian: [0, 2, 4, 6, 7, 9, 11, 12],
  mixolydian: [0, 2, 4, 5, 7, 9, 10, 12],
  harmonic: [0, 2, 3, 5, 7, 8, 11, 12],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Deterministic distinct A/B melody & bass generator per game seed so every single one of the 74 games has an unmistakably unique riff!
function buildSignaturePatterns(seed: number): { melodyA: number[]; melodyB: number[]; bass: number[]; chords: number[] } {
  const s = Math.abs(seed * 2654435761) >>> 0;
  const pick = (offset: number, mod: number) => ((s >>> (offset % 24)) + offset * 7 + seed * 3) % mod;
  const melodyA: number[] = [];
  const melodyB: number[] = [];
  const bass: number[] = [];
  const chords = [0, pick(3, 5) + 2, pick(7, 4) + 3, pick(11, 5) + 1];

  for (let i = 0; i < 16; i++) {
    const restA = (i + seed) % 5 === 4 && i % 4 !== 0;
    const restB = (i + seed * 2) % 6 === 5 && i % 4 !== 0;
    melodyA.push(restA ? -1 : (pick(i + 1, 7) + (i % 4 === 0 ? 0 : 1)) % 8);
    melodyB.push(restB ? -1 : (pick(i + 17, 7) + 2) % 8);
    bass.push(i % 4 === 0 ? chords[Math.floor(i / 4) % 4] % 6 : i % 2 === 0 ? (chords[Math.floor(i / 4) % 4] + 2) % 6 : -1);
  }
  return { melodyA, melodyB, bass, chords };
}

type RawThemeDef = [
  GameKey,
  string, // titleVi
  string, // titleEn
  string, // genre
  number, // bpm (116..158)
  number, // rootMidi (55..67)
  ThemeScaleKey,
  ThemeLeadWave,
  ThemeDrumStyle,
  string // accent hex
];

const RAW_GAME_THEMES: RawThemeDef[] = [
  ['wheel', 'Vòng Quay Hoàng Kim', 'Golden Spin Fanfare', 'Disco Brass', 124, 60, 'major', 'triangle', 'four_floor', '#F59E0B'],
  ['latteart', 'Nhịp Rót Sữa Đêm', 'Midnight Latte Groove', 'Nu-Jazz House', 116, 62, 'dorian', 'sine', 'chill', '#EAB308'],
  ['roaster', 'Lửa Trống Rang Bazan', 'Basalt Drum Fire', 'Industrial Synth', 132, 57, 'minor', 'sawtooth', 'four_floor', '#EF4444'],
  ['phinstack', 'Tháp Phin Đại Ngàn', 'Highland Phin Tower', 'Tropical Bounce', 122, 64, 'pentatonic', 'triangle', 'latin', '#D97706'],
  ['pinball', 'Đạn Bạc Neon Pinball', 'Neon Silver Pinball', 'Electro Arcade', 142, 65, 'mixolydian', 'square', 'retro', '#06B6D4'],
  ['beandash', 'Bước Chạy Hạt Rang', 'Roasted Bean Sprint', 'Hyper Synthwave', 146, 62, 'minor', 'sawtooth', 'four_floor', '#FB923C'],
  ['wordbrew', 'Mật Mã Chữ Cà Phê', 'Brew Cipher Lounge', 'Lo-Fi Funk', 118, 60, 'lydian', 'sine', 'chill', '#8B5CF6'],
  ['blockblast', 'Khối Nổ Sắc Màu', 'Chromatic Block Surge', 'Future Bass', 134, 64, 'major', 'triangle', 'trap', '#EC4899'],
  ['cubeaway', 'Lập Phương Không Gian', 'Orbital Cube Pulse', 'Tech Trance', 136, 59, 'dorian', 'sawtooth', 'four_floor', '#38BDF8'],
  ['candysaga', 'Kẹo Nổ Cầu Vồng', 'Rainbow Sugar Pop', 'Kawaii Electro', 128, 67, 'major', 'triangle', 'four_floor', '#F472B6'],
  ['fruitninja', 'Lưỡi Kiếm Trái Cây', 'Blade of Citrus Storm', 'Taiko Cyber', 148, 57, 'phrygian', 'sawtooth', 'breakbeat', '#22C55E'],
  ['mergecup', 'Hợp Nhất Tách Vàng', 'Golden Cup Fusion', 'Chill Bounce', 120, 62, 'pentatonic', 'sine', 'chill', '#FBBF24'],
  ['tripletile', 'Tam Bảo Xếp Ngói', 'Triple Tile Zen', 'Oriental Synth', 121, 64, 'pentatonic', 'triangle', 'latin', '#14B8A6'],
  ['layersort', 'Sắc Tầng Pha Chế', 'Layered Brew Flow', 'Deep Pluck', 119, 60, 'lydian', 'sine', 'chill', '#6366F1'],
  ['baristarush', 'Bão Đơn Quầy Bar', 'Espresso Rush Hour', 'Funky House', 138, 65, 'mixolydian', 'sawtooth', 'four_floor', '#F97316'],
  ['woodbolts', 'Xưởng Gỗ Cơ Khí', 'Artisan Timber Click', 'Acoustic Electro', 123, 58, 'major', 'triangle', 'retro', '#B45309'],
  ['quiz', 'Đấu Trường Tri Thức', 'Knowledge Showdown', 'Quiz Synth', 126, 60, 'mixolydian', 'square', 'march', '#3B82F6'],
  ['memory', 'Ký Ức Hương Thơm', 'Aroma Recall Pulse', 'Dreamwave', 117, 63, 'lydian', 'sine', 'chill', '#A855F7'],
  ['harvest', 'Mùa Gặt Cao Nguyên', 'Highland Harvest Joy', 'Folk EDM', 127, 62, 'pentatonic', 'triangle', 'four_floor', '#84CC16'],
  ['mystery', 'Rương Báu Huyền Bí', 'Vault of Mysteries', 'Dark Electro', 130, 56, 'harmonic', 'sawtooth', 'halftime', '#9333EA'],
  ['shake', 'Lắc Nhiệt Barista', 'Shaker Fiesta Beat', 'Latin House', 135, 64, 'mixolydian', 'triangle', 'latin', '#F59E0B'],
  ['fortune', 'Quẻ Xuân Khai Vận', 'Lunar Fortune Bell', 'Festive Pentatonic', 125, 67, 'pentatonic', 'triangle', 'march', '#DC2626'],
  ['roar2048', 'Lũy Thừa 2048 Đỉnh', 'Exponential 2048 Glide', 'Minimal Synth', 122, 60, 'dorian', 'sine', 'chill', '#10B981'],
  ['coffeeconnect', 'Mạch Nối Đôi Hạt', 'Dual Bean Circuit', 'Chiptune Pop', 129, 65, 'major', 'square', 'retro', '#0EA5E9'],
  ['roarfarm', 'Nông Trại Rừng Xanh', 'Emerald Farm Breeze', 'Sunny Indie Synth', 118, 64, 'major', 'triangle', 'chill', '#22C55E'],
  ['phindrip', 'Giọt Phin Tĩnh Lặng', 'Golden Drip Resonance', 'Ambient Groove', 116, 59, 'pentatonic', 'sine', 'chill', '#C6A667'],
  ['plinko', 'Thác Bi Đổi Thưởng', 'Cascade Plinko Drop', 'Arcade Bounce', 133, 62, 'major', 'square', 'four_floor', '#E879F9'],
  ['clawmachine', 'Gắp Quà Siêu Tốc', 'Cyber Claw Grab', 'Tokyo Arcade', 131, 66, 'major', 'square', 'retro', '#FB7185'],
  ['coffeejam', 'Kẹt Đơn Cao Điểm', 'Morning Jam Shuffle', 'Nu-Disco', 128, 61, 'dorian', 'triangle', 'four_floor', '#F97316'],
  ['scratchcard', 'Cào Lộc Kim Cương', 'Diamond Scratch Spark', 'Glitz Pop', 124, 65, 'lydian', 'triangle', 'four_floor', '#FACC15'],
  ['beattap', 'Nhịp Phách Ánh Sáng', 'Neon Beat Tapper', 'Electro Dance', 144, 60, 'minor', 'sawtooth', 'four_floor', '#2DD4BF'],
  ['bubblepop', 'Bong Bóng Sắc Hạ', 'Summer Bubble Burst', 'Bubblegum Synth', 126, 67, 'major', 'sine', 'four_floor', '#38BDF8'],
  ['brickbreaker', 'Phá Gạch Siêu Âm', 'Supersonic Brick Smash', '8-Bit Power', 140, 62, 'minor', 'square', 'retro', '#EF4444'],
  ['flappyeagle', 'Đôi Cánh Đại Bàng', 'Eagle Sky Glide', 'Uplifting Chip', 134, 64, 'lydian', 'triangle', 'breakbeat', '#38BDF8'],
  ['slitherbean', 'Rắn Hạt Săn Mồi', 'Serpent Bean Trail', 'Acid Electro', 138, 57, 'phrygian', 'sawtooth', 'four_floor', '#10B981'],
  ['knifehit', 'Phi Dao Chuẩn Xác', 'Precision Blade Strike', 'Dark Trap', 145, 55, 'harmonic', 'sawtooth', 'trap', '#F43F5E'],
  ['cutbean', 'Cắt Dây Rơi Hạt', 'Rope & Bean Physics', 'Playful Pluck', 122, 65, 'major', 'triangle', 'latin', '#A3E635'],
  ['roarzuma', 'Đền Cổ Zuma Hổ Phách', 'Amber Temple Zuma', 'Tribal Trance', 139, 58, 'phrygian', 'sawtooth', 'latin', '#D97706'],
  ['roarsurvivor', 'Chiến Binh Sinh Tồn', 'Arena Survivor Siege', 'Cyber Metal', 154, 55, 'harmonic', 'sawtooth', 'breakbeat', '#DC2626'],
  ['roarhelix', 'Xoáy Ốc Rơi Tự Do', 'Helix Gravity Drop', 'Bass House', 137, 60, 'minor', 'sawtooth', 'four_floor', '#06B6D4'],
  ['roarminer', 'Thợ Mỏ Vàng Tây Nguyên', 'Highland Gold Miner', 'Western Electro', 126, 62, 'mixolydian', 'triangle', 'march', '#F59E0B'],
  ['roararcher', 'Cung Thủ Thiện Xạ', 'Master Bow Resonance', 'Heroic Synth', 132, 59, 'dorian', 'triangle', 'march', '#10B981'],
  ['roarmahjong', 'Mạt Chược Phố Cổ', 'Imperial Mahjong Silk', 'Eastern Chill', 117, 64, 'pentatonic', 'sine', 'chill', '#EAB308'],
  ['roarmotor', 'Đua Xe Tăng Tốc', 'Turbo Highway Overdrive', 'Eurobeat Rush', 156, 57, 'minor', 'sawtooth', 'four_floor', '#EF4444'],
  ['roarchess', 'Cờ Vua Hoàng Gia', 'Grandmaster Gambit', 'Neo-Classical', 118, 58, 'harmonic', 'triangle', 'march', '#CBD5E1'],
  ['roarfish', 'Đại Dương Săn Cá', 'Deep Reef Hunter', 'Aqua Trance', 134, 62, 'lydian', 'sine', 'four_floor', '#0EA5E9'],
  ['roartower', 'Pháo Đài Phòng Thủ', 'Citadel Tower Defense', 'Epic Orchestral', 142, 56, 'minor', 'sawtooth', 'march', '#F97316'],
  ['roarbilliards', 'Bida Đèn Xanh Đêm', 'Velvet Pool Hall', 'Smooth Funk', 120, 61, 'dorian', 'sine', 'chill', '#22C55E'],
  ['roarangry', 'Phóng Ná Phá Thành', 'Slingshot Siege', 'Brass Bounce', 130, 65, 'major', 'square', 'march', '#EF4444'],
  ['roarsolitaire', 'Bài Tây Hoàng Hôn', 'Sunset Solitaire Lounge', 'Lounge Bossa', 116, 63, 'major', 'sine', 'chill', '#C6A667'],
  ['roarchessmaster', 'Kỳ Vương Chiến Thuật', 'Tactical Crown Duel', 'Dramatic Synth', 124, 57, 'harmonic', 'triangle', 'halftime', '#F59E0B'],
  ['roartetris', 'Xếp Gạch Huyền Thoại', 'Retro Tetromino Drive', 'Classic Chip', 144, 64, 'harmonic', 'square', 'retro', '#A855F7'],
  ['roardragonrun', 'Rồng Thăng Long Phi Hành', 'Imperial Dragon Sprint', 'Dragon Drum & Bass', 158, 60, 'pentatonic', 'sawtooth', 'breakbeat', '#F59E0B'],
  ['roartienlen', 'Tiến Lên Đỉnh Cao', 'Card Arena Groove', 'Saigon Electro', 128, 62, 'pentatonic', 'triangle', 'four_floor', '#EF4444'],
  ['roarxiangqi', 'Cờ Tướng Sở Hà Hán Giới', 'Xiangqi Battle Scroll', 'Guqin Synth', 120, 60, 'pentatonic', 'triangle', 'march', '#DC2626'],
  ['roarsudoku', 'Ma Trận Số Tinh Anh', 'Sudoku Logic Pulse', 'Ambient Tech', 116, 65, 'lydian', 'sine', 'chill', '#38BDF8'],
  ['roarmines', 'Gỡ Mìn Căng Não', 'Minesweeper Tension', 'Stealth Electro', 127, 56, 'phrygian', 'square', 'halftime', '#94A3B8'],
  ['roarairhockey', 'Khúc Côn Cầu Ánh Sáng', 'Laser Air Hockey', 'Neon Techno', 146, 62, 'minor', 'sawtooth', 'four_floor', '#06B6D4'],
  ['roarstackjump', 'Nhảy Tầng Đỉnh Mây', 'Skyward Stack Leap', 'Hyper Pop', 136, 67, 'major', 'triangle', 'four_floor', '#34D399'],
  ['roardrift', 'Đốt Lốp Drift Đêm', 'Midnight Drift Phonk', 'Drift Phonk', 152, 55, 'phrygian', 'sawtooth', 'trap', '#FB923C'],
  ['roargolf', 'Cú Đánh Golf Bình Minh', 'Sunrise Fairway Swing', 'Breezy Jazz', 118, 64, 'lydian', 'sine', 'chill', '#22C55E'],
  ['roarpiano', 'Phím Đàn Pha Lê', 'Crystal Piano Cascade', 'Melodic House', 132, 60, 'major', 'triangle', 'four_floor', '#E879F9'],
  ['roarbowling', 'Strike Sàn Gỗ Rực Lửa', 'Blazing Alley Strike', 'Retro Funk', 129, 65, 'mixolydian', 'square', 'four_floor', '#F59E0B'],
  ['roarmaze', 'Mê Cung Hổ Phách', 'Labyrinth Pulse', 'Dark Synthwave', 131, 58, 'dorian', 'sawtooth', 'breakbeat', '#8B5CF6'],
  ['roarbasket', 'Úp Rổ Bùng Nổ', 'Court Slam Jam', 'Hip-Hop Trap', 138, 57, 'minor', 'sawtooth', 'trap', '#F97316'],
  ['roarcyberbeat', 'Sóng Nhạc Cyber 2099', 'Cyberbeat 2099 Anthem', 'Future Hardwave', 155, 60, 'minor', 'sawtooth', 'four_floor', '#EC4899'],
  ['roarsmash', 'Đập Tan Áp Lực', 'Mega Smash Impact', 'Big Room EDM', 142, 56, 'phrygian', 'sawtooth', 'four_floor', '#EF4444'],
  ['roarhex', 'Lục Giác Kim Cương', 'Hexagon Prism Glide', 'Progressive House', 128, 63, 'lydian', 'triangle', 'four_floor', '#14B8A6'],
  ['roargalaxy', 'Chiến Hạm Ngân Hà', 'Galactic Starfighter', 'Space Synthwave', 150, 58, 'minor', 'sawtooth', 'breakbeat', '#6366F1'],
  ['roarsuika', 'Dưa Hấu Hợp Thể', 'Watermelon Drop Pop', 'Bouncy Kawaii', 124, 67, 'major', 'triangle', 'latin', '#4ADE80'],
  ['roarpenalty', 'Cú Sút Phạt Sân Cỏ', 'Stadium Penalty Roar', 'Samba Stadium', 140, 62, 'mixolydian', 'sawtooth', 'latin', '#10B981'],
  ['roarnutsort', 'Phân Loại Hạt Cao Nguyên', 'Gourmet Nut Rhythm', 'Acoustic Groove', 121, 64, 'pentatonic', 'triangle', 'chill', '#D97706'],
  ['roardarts', 'Phi Tiêu Hồng Tâm', 'Bullseye Dart Focus', 'Pub Rock Synth', 130, 59, 'mixolydian', 'square', 'four_floor', '#F43F5E'],
  ['roarrhythmchef', 'Bếp Trưởng Nhịp Điệu', 'Rhythm Chef Kitchen', 'Electro Swing', 144, 65, 'major', 'triangle', 'latin', '#F59E0B'],
  ['roaroanquan', 'Âm Vang Đá Bazan', 'Highland Mancala Chimes', 'Folk Pentatonic', 118, 62, 'pentatonic', 'triangle', 'chill', '#C6A667'],
  ['roarludo', 'Kỵ Sĩ Tứ Linh Hoàng Gia', 'Royal Mascots Ludo Fanfare', 'Festive Brass Pop', 134, 64, 'major', 'sawtooth', 'march', '#F59E0B'],
  ['roardripdraw', 'Giọt Phin Sáng Tạo', 'Golden Drip Physics Groove', 'Lo-Fi Bossa', 114, 60, 'lydian', 'sine', 'chill', '#10B981'],
  ['roarespressopipe', 'Áp Suất 9 Bar Đồng Thau', '9-Bar Copper Steam Groove', 'Steampunk Funk', 128, 58, 'dorian', 'square', 'four_floor', '#EA580C'],
  ['roarothello', 'Bàn Cờ Bazan Chiến Lược', 'Basalt Reversi Duel', 'Tactical Chillhop', 122, 57, 'harmonic', 'triangle', 'halftime', '#EAB308'],
];

export const GAME_THEME_CATALOG: Record<GameKey, GameThemeSpec> = RAW_GAME_THEMES.reduce(
  (acc, item, index) => {
    const [gameKey, titleVi, titleEn, genre, bpm, rootMidi, scale, leadWave, drumStyle, accent] = item;
    const patterns = buildSignaturePatterns(index + 11);
    acc[gameKey] = {
      gameKey,
      titleVi,
      titleEn,
      genre,
      bpm,
      rootMidi,
      scale,
      leadWave,
      drumStyle,
      accent,
      ...patterns,
    };
    return acc;
  },
  {} as Record<GameKey, GameThemeSpec>
);

export function getGameThemeSpec(gameKey: GameKey): GameThemeSpec {
  return GAME_THEME_CATALOG[gameKey] || GAME_THEME_CATALOG.wheel;
}

export interface ThemeIntensityOptions {
  difficultyBoost?: number; // 0..0.10 (e.g., 0, 0.03, 0.06, 0.10)
  bossMode?: boolean;
}

class RoarGameThemeMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private activeGameKey: GameKey | null = null;
  private running = false;
  private paused = false;
  private muted = false;
  private volume = 0.65;
  private step = 0;
  private intensity: ThemeIntensityOptions = { difficultyBoost: 0, bossMode: false };
  private energy = 0;
  private lastStepTime = 0;
  private onBeforeStartCallbacks: Array<() => void> = [];

  public onBeforeStart(cb: () => void): void {
    if (!this.onBeforeStartCallbacks.includes(cb)) {
      this.onBeforeStartCallbacks.push(cb);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    ensureLoudspeakerAudioSession();
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.48;
      try {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 14;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);
      } catch {
        this.masterGain.connect(this.ctx.destination);
      }
      registerLoudspeakerContext(this.ctx);
    }
    const state = this.ctx.state as AudioContextState | 'interrupted';
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isPlaying(): boolean {
    return this.running && !this.paused;
  }

  public isPaused(): boolean {
    return this.running && this.paused;
  }

  public getActiveGameKey(): GameKey | null {
    return this.activeGameKey;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume * 0.48, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.48, this.ctx.currentTime, 0.04);
    }
  }

  public setIntensity(opts: ThemeIntensityOptions): void {
    const prevBoost = this.intensity.difficultyBoost || 0;
    const prevBoss = !!this.intensity.bossMode;
    this.intensity = {
      difficultyBoost: Math.max(0, Math.min(0.12, opts.difficultyBoost ?? 0)),
      bossMode: !!opts.bossMode,
    };
    if (this.running && !this.paused && (prevBoost !== this.intensity.difficultyBoost || prevBoss !== this.intensity.bossMode)) {
      this.rescheduleLoop();
    }
  }

  public startTheme(gameKey: GameKey, opts?: ThemeIntensityOptions): void {
    if (opts) {
      this.intensity = {
        difficultyBoost: Math.max(0, Math.min(0.12, opts.difficultyBoost ?? 0)),
        bossMode: !!opts.bossMode,
      };
    }

    // Stop any competing BGM engines (shared DJ or stereoArcade) to guarantee zero overlap
    for (const cb of this.onBeforeStartCallbacks) {
      try {
        cb();
      } catch {
        // ignore
      }
    }

    const switching = this.activeGameKey !== gameKey;
    this.activeGameKey = gameKey;
    this.running = true;
    this.paused = false;
    if (switching) this.step = 0;

    ensureLoudspeakerAudioSession(true);
    this.ensureContext();
    this.rescheduleLoop();
  }

  public stopTheme(): void {
    this.running = false;
    this.paused = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.energy = 0;
  }

  public pauseTheme(): void {
    if (!this.running || this.paused) return;
    this.paused = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.energy = 0;
  }

  public resumeTheme(): void {
    if (!this.running || !this.paused || !this.activeGameKey) return;
    this.paused = false;
    this.ensureContext();
    this.rescheduleLoop();
  }

  public getAudioEnergy(): number {
    if (!this.running || this.paused || this.muted) return 0;
    const elapsed = (performance.now() - this.lastStepTime) / 1000;
    return Math.max(0, this.energy * Math.exp(-elapsed * 5.5));
  }

  private getEffectiveBpm(spec: GameThemeSpec): number {
    const boost = (this.intensity.difficultyBoost || 0) + (this.intensity.bossMode ? 0.04 : 0);
    return Math.round(spec.bpm * (1 + Math.min(0.12, boost)));
  }

  private rescheduleLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.running || this.paused || !this.activeGameKey) return;
    const spec = getGameThemeSpec(this.activeGameKey);
    const bpm = this.getEffectiveBpm(spec);
    const stepMs = Math.max(75, Math.round((60000 / bpm) / 4)); // 16th-note pulse
    this.timerId = window.setInterval(() => this.playStep(), stepMs);
  }

  private playStep(): void {
    if (!this.running || this.paused || this.muted || !this.activeGameKey) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const spec = getGameThemeSpec(this.activeGameKey);
    const intervals = SCALE_INTERVALS[spec.scale];
    const now = ctx.currentTime + 0.012;
    const stepInBar = this.step % 16;
    const sectionB = Math.floor(this.step / 32) % 2 === 1;
    const melody = sectionB ? spec.melodyB : spec.melodyA;
    const deg = melody[stepInBar];
    const bassDeg = spec.bass[stepInBar];

    // 1. Lead melody synth (2-part A/B)
    if (deg >= 0) {
      const midi = spec.rootMidi + intervals[deg % intervals.length] + (sectionB && stepInBar % 8 === 0 ? 12 : 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = spec.leadWave;
      osc.frequency.setValueAtTime(midiToFreq(midi), now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // 2. Bassline synth
    if (bassDeg >= 0) {
      const bassMidi = spec.rootMidi - 24 + intervals[bassDeg % intervals.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(bassMidi), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.intensity.bossMode ? 520 : 340, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    // 3. Chord pad stab on beat 1 of each bar
    if (stepInBar === 0) {
      const chordRoot = spec.chords[Math.floor(this.step / 16) % spec.chords.length];
      [0, 2, 4].forEach((offset) => {
        const midi = spec.rootMidi - 12 + intervals[(chordRoot + offset) % intervals.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(midi), now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now);
        osc.stop(now + 0.6);
      });
    }

    // 4. High-intensity / Boss arpeggio shimmer layer
    if ((this.intensity.bossMode || (this.intensity.difficultyBoost || 0) >= 0.05) && stepInBar % 2 === 1) {
      const arpNote = spec.rootMidi + 12 + intervals[(stepInBar + (this.intensity.bossMode ? 4 : 2)) % intervals.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.intensity.bossMode ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(midiToFreq(arpNote), now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.intensity.bossMode ? 0.14 : 0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // 5. Drum synthesis by style
    const kickHit =
      spec.drumStyle === 'four_floor'
        ? stepInBar % 4 === 0
        : spec.drumStyle === 'breakbeat'
        ? stepInBar === 0 || stepInBar === 6 || stepInBar === 10
        : spec.drumStyle === 'trap'
        ? stepInBar === 0 || stepInBar === 7 || stepInBar === 10
        : spec.drumStyle === 'latin'
        ? stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 11
        : spec.drumStyle === 'halftime'
        ? stepInBar === 0 || stepInBar === 10
        : stepInBar === 0 || stepInBar === 8;

    const snareHit =
      spec.drumStyle === 'halftime'
        ? stepInBar === 8
        : stepInBar === 4 || stepInBar === 12;

    if (kickHit) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.intensity.bossMode ? 155 : 132, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
      this.energy = Math.min(1, this.intensity.bossMode ? 0.96 : 0.78);
      this.lastStepTime = performance.now();
    } else if (snareHit) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
      this.energy = Math.max(this.energy, 0.56);
      this.lastStepTime = performance.now();
    } else if (stepInBar % 2 === 0) {
      // Crisp hi-hat tick
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(6800 + (stepInBar % 4) * 420, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    this.step = (this.step + 1) % 64;
  }
}

export const roarGameThemeMusic = new RoarGameThemeMusicEngine();
