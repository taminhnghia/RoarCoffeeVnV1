// Smart Coffee & Wellness Reminder Scheduler + Web Speech Voice Synthesis Engine for ROAR COFFEE®

export type ReminderCategory =
  | 'morning_brew'
  | 'water'
  | 'afternoon_focus'
  | 'curfew'
  | 'restock'
  | 'custom';

export type ReminderActionType =
  | 'none'
  | 'brew_timer'
  | 'focus_lounge'
  | 'mood_picker'
  | 'shop';

export type VoiceTonePreset = 'warm_barista' | 'bright_morning' | 'calm_chill';

export interface SmartReminder {
  id: string;
  titleVi: string;
  titleEn: string;
  voiceScriptVi: string;
  voiceScriptEn: string;
  time: string; // "HH:MM" 24-hour
  days: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  category: ReminderCategory;
  enabled: boolean;
  voiceEnabled: boolean;
  chimeEnabled: boolean;
  action: ReminderActionType;
  lastTriggeredKey?: string; // "YYYY-MM-DD HH:MM"
  snoozeUntilMs?: number;
}

export interface VoiceSettings {
  masterEnabled: boolean;
  voiceUri: string; // '' = auto-select best Vietnamese/English voice
  tone: VoiceTonePreset;
  rate: number; // 0.75..1.3
  pitch: number; // 0.8..1.25
  volume: number; // 0.2..1
  chimeBeforeSpeech: boolean;
}

export interface SmartReminderStore {
  reminders: SmartReminder[];
  voice: VoiceSettings;
}

const STORAGE_KEY = 'roar_smart_voice_reminders_v1';
const SYNC_EVENT = 'roar-smart-reminders-sync';
export const TRIGGER_TEST_EVENT = 'roar-trigger-voice-reminder-test';

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  masterEnabled: true,
  voiceUri: '',
  tone: 'warm_barista',
  rate: 0.98,
  pitch: 1.0,
  volume: 0.95,
  chimeBeforeSpeech: true,
};

export const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];
export const WORK_DAYS = [1, 2, 3, 4, 5];

export const DEFAULT_REMINDERS: SmartReminder[] = [
  {
    id: 'roar-morning-cortisol',
    titleVi: 'Pha Ly Cà Phê Sáng Chuẩn Giờ Vàng',
    titleEn: 'Golden-Hour Morning Coffee Ritual',
    voiceScriptVi:
      'Chào buổi sáng cùng ROAR Coffee! Đây là giờ vàng sau khi thức dậy để pha một ly cà phê thơm đậm, giúp đầu óc tỉnh táo và sáng tạo suốt buổi sáng.',
    voiceScriptEn:
      'Good morning from ROAR Coffee! It is your golden window to brew a rich morning cup for clean, steady focus all morning.',
    time: '07:45',
    days: ALL_DAYS,
    category: 'morning_brew',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'brew_timer',
  },
  {
    id: 'roar-hydration-midmorning',
    titleVi: 'Nhắc Uống Nước Lọc Bù Khoáng',
    titleEn: 'Mid-Morning Hydration Reset',
    voiceScriptVi:
      'Nhắc nhẹ từ ROAR: Hãy uống một ly nước lọc mát để làm sạch vị giác và giữ cơ thể thật sảng khoái sau ly cà phê sáng nhé!',
    voiceScriptEn:
      'Gentle reminder from ROAR: Take a refreshing glass of water to reset your palate and keep your energy hydrated.',
    time: '10:30',
    days: WORK_DAYS,
    category: 'water',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'none',
  },
  {
    id: 'roar-afternoon-focus',
    titleVi: 'Khởi Động Phiên Deep Work Đầu Chiều',
    titleEn: 'Afternoon Deep Focus Sprint',
    voiceScriptVi:
      'Đã đến giờ bứt tốc buổi chiều rồi! Bật Phòng Tập Trung ROAR với nhạc quán chill và làm một ly nhẹ để xử lý gọn công việc nhé.',
    voiceScriptEn:
      'Time for your afternoon focus sprint! Open the ROAR Focus Lounge with café ambience and tackle your top priority.',
    time: '13:45',
    days: WORK_DAYS,
    category: 'afternoon_focus',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'focus_lounge',
  },
  {
    id: 'roar-caffeine-curfew',
    titleVi: 'Giờ Cắt Caffeine Bảo Vệ Giấc Ngủ Sâu',
    titleEn: 'Caffeine Curfew for Deep Sleep',
    voiceScriptVi:
      'Cảnh báo ngủ ngon từ ROAR Coffee: Từ lúc này bạn nên ngưng nạp thêm caffeine để tối nay có một giấc ngủ thật sâu và hồi phục trọn vẹn nhé.',
    voiceScriptEn:
      'ROAR sleep-safe alert: Pause caffeine from now on so you enjoy deep, restorative sleep tonight.',
    time: '15:30',
    days: ALL_DAYS,
    category: 'curfew',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'none',
  },
];

export const ROUTINE_PACKS: Array<{
  id: string;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  reminders: Omit<SmartReminder, 'id'>[];
}> = [
  {
    id: 'office_pro',
    nameVi: 'Dân Văn Phòng (8h–17h)',
    nameEn: 'Office Pro (8AM–5PM)',
    descVi: 'Phin sáng 07:45 · Nước 10:30 · Deep Work 13:45 · Cắt caffeine 15:30',
    descEn: '07:45 Brew · 10:30 Water · 13:45 Focus · 15:30 Curfew',
    reminders: DEFAULT_REMINDERS.map(({ id: _id, ...rest }) => rest),
  },
  {
    id: 'early_wellness',
    nameVi: 'Sống Khỏe Ngủ Sớm (22h)',
    nameEn: 'Early Bird Wellness (10PM Bed)',
    descVi: 'Pha sáng 07:00 · Bù nước 10:00 · Cắt caffeine sớm 13:30 · Thư giãn tối 21:00',
    descEn: '07:00 Brew · 10:00 Water · 13:30 Early Curfew · 21:00 Wind-down',
    reminders: [
      {
        titleVi: 'Nghi Thức Cà Phê Sáng Sớm',
        titleEn: 'Early Morning Brew Ritual',
        voiceScriptVi:
          'Chào ngày mới tràn đầy năng lượng! Đã 7 giờ sáng, mời bạn pha một ly ROAR Arabica hoặc Phin thanh nhẹ để khởi đầu thật êm ái.',
        voiceScriptEn:
          'Rise and shine! It is 7 AM — time to brew a clean, bright ROAR morning cup.',
        time: '07:00',
        days: ALL_DAYS,
        category: 'morning_brew',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'brew_timer',
      },
      {
        titleVi: 'Bù Nước & Nghỉ Mắt 5 Phút',
        titleEn: 'Hydrate & 5-Min Eye Break',
        voiceScriptVi:
          'Hãy đứng dậy vươn vai và uống một ly nước ấm để duy trì sự tập trung khỏe mạnh nhé.',
        voiceScriptEn: 'Stretch your shoulders and enjoy a glass of water for healthy focus.',
        time: '10:00',
        days: ALL_DAYS,
        category: 'water',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'none',
      },
      {
        titleVi: 'Giờ Cắt Caffeine Sớm (Ngủ 22h)',
        titleEn: 'Early Caffeine Curfew (10PM Sleep)',
        voiceScriptVi:
          'Đã 13 giờ 30 rồi! Hãy ngừng dùng cà phê từ giờ để đảm bảo 10 giờ tối bạn dễ dàng chìm vào giấc ngủ sâu nhé.',
        voiceScriptEn:
          'It is 1:30 PM — cut off caffeine now to protect your 10 PM deep sleep.',
        time: '13:30',
        days: ALL_DAYS,
        category: 'curfew',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'none',
      },
      {
        titleVi: 'Kiểm Tra Hạt Rang & Thư Giãn Nhạc Chill',
        titleEn: 'Evening Wind-Down & Bean Check',
        voiceScriptVi:
          'Buổi tối bình yên nhé! Nếu hũ cà phê ROAR sắp hết, bạn nhớ đặt rang mới trước để sáng mai luôn có hạt thơm.',
        voiceScriptEn:
          'Have a peaceful evening! Check your ROAR coffee jar if you need a fresh roast delivered.',
        time: '20:30',
        days: [0, 3, 5],
        category: 'restock',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'shop',
      },
    ],
  },
  {
    id: 'home_barista',
    nameVi: 'Barista Tại Gia & Sáng Tạo',
    nameEn: 'Home Barista & Creative',
    descVi: 'Pha V60 08:30 · Chọn Mood 14:00 · Phòng Tập Trung 15:00 · Vệ sinh dụng cụ 18:00',
    descEn: '08:30 V60 · 14:00 Mood Pick · 15:00 Focus Lounge · 18:00 Gear Rinse',
    reminders: [
      {
        titleVi: 'Pha Pour-Over V60 Thưởng Hương',
        titleEn: 'Aromatic V60 Pour-Over Ritual',
        voiceScriptVi:
          'Đến giờ thưởng hương rồi Barista ơi! Chuẩn bị nước 91 độ và mở Đồng Hồ Pha Chế ROAR để chiết xuất một ly V60 hoàn hảo nhé.',
        voiceScriptEn:
          'Brew time, Barista! Heat water to 91 degrees and launch the ROAR Brew Timer for a clean V60.',
        time: '08:30',
        days: ALL_DAYS,
        category: 'morning_brew',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'brew_timer',
      },
      {
        titleVi: 'Hôm Nay Uống Gì? Phối Món Chiều',
        titleEn: 'Afternoon Mood & Food Pairing',
        voiceScriptVi:
          'Buổi chiều thích uống gì nào? Mở Trợ lý Phối Món ROAR để chọn công thức hợp tâm trạng và bánh ăn kèm hôm nay nhé.',
        voiceScriptEn:
          'What fits your afternoon mood? Open ROAR Mood Pairing for your ideal afternoon recipe.',
        time: '14:00',
        days: ALL_DAYS,
        category: 'afternoon_focus',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'mood_picker',
      },
      {
        titleVi: 'Vào Phòng Tập Trung 50 Phút',
        titleEn: '50-Minute Deep Creative Session',
        voiceScriptVi:
          'Bắt đầu phiên Deep Work 50 phút cùng nhạc Jazz và tiếng mưa cao nguyên tại Phòng Tập Trung ROAR nhé!',
        voiceScriptEn:
          'Starting your 50-minute deep creative flow inside ROAR Morning Focus Lounge!',
        time: '15:00',
        days: WORK_DAYS,
        category: 'afternoon_focus',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'focus_lounge',
      },
      {
        titleVi: 'Vệ Sinh Phin / Máy Pha & Kiểm Tra Hạt',
        titleEn: 'Clean Brew Gear & Check Beans',
        voiceScriptVi:
          'Nhắc nhỏ cuối ngày: Hãy tráng sạch phin hoặc họng máy pha cà phê để hương vị ngày mai luôn tinh khiết chuẩn quán nhé!',
        voiceScriptEn:
          'End-of-day barista tip: Rinse your phin or espresso basket so tomorrow’s cup tastes spotless.',
        time: '18:00',
        days: [0, 2, 4, 6],
        category: 'restock',
        enabled: true,
        voiceEnabled: true,
        chimeEnabled: true,
        action: 'shop',
      },
    ],
  },
];

export function loadSmartReminderStore(): SmartReminderStore {
  if (typeof window === 'undefined') {
    return { reminders: DEFAULT_REMINDERS, voice: DEFAULT_VOICE_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { reminders: DEFAULT_REMINDERS, voice: DEFAULT_VOICE_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<SmartReminderStore>;
    const reminders = Array.isArray(parsed.reminders) ? parsed.reminders : DEFAULT_REMINDERS;
    const voice: VoiceSettings = {
      ...DEFAULT_VOICE_SETTINGS,
      ...(parsed.voice || {}),
    };
    return { reminders, voice };
  } catch {
    return { reminders: DEFAULT_REMINDERS, voice: DEFAULT_VOICE_SETTINGS };
  }
}

export function saveSmartReminderStore(next: SmartReminderStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
}

export function subscribeSmartReminders(listener: (store: SmartReminderStore) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(loadSmartReminderStore());
  window.addEventListener(SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function applySmartRemindersFromCaffeinePlan(
  cups: Array<{ time: string; labelVi: string; labelEn: string; productNameVi: string; productNameEn: string }>,
  curfewTime: string
): SmartReminderStore {
  const current = loadSmartReminderStore();
  // Remove previous auto-synced caffeine plan entries while preserving custom ones
  const kept = current.reminders.filter((r) => !r.id.startsWith('caff-sync-'));
  const generated: SmartReminder[] = cups.map((cup, idx) => ({
    id: `caff-sync-cup-${idx + 1}`,
    titleVi: `${cup.labelVi} (${cup.productNameVi})`,
    titleEn: `${cup.labelEn} (${cup.productNameEn})`,
    voiceScriptVi: `Đến giờ ${cup.labelVi} rồi! ROAR gợi ý bạn thưởng thức ${cup.productNameVi} ngay lúc này để đạt đỉnh tỉnh táo tự nhiên nhé.`,
    voiceScriptEn: `Time for ${cup.labelEn}! ROAR recommends brewing ${cup.productNameEn} right now for peak focus.`,
    time: cup.time,
    days: ALL_DAYS,
    category: idx === 0 ? 'morning_brew' : 'afternoon_focus',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'brew_timer',
  }));

  generated.push({
    id: 'caff-sync-curfew',
    titleVi: 'Giờ Cắt Caffeine Ngủ Ngon (Theo Biểu Đồ)',
    titleEn: 'Personalized Caffeine Curfew (From Chart)',
    voiceScriptVi: `Đã đến mốc ${curfewTime.replace(':', ' giờ ')} — giờ cắt caffeine cá nhân hóa của bạn. Ngừng uống cà phê từ lúc này để tối nay ngủ thật sâu nhé!`,
    voiceScriptEn: `It is ${curfewTime}, your personalized caffeine cutoff. Switch to water or herbal tea now for deep sleep tonight.`,
    time: curfewTime,
    days: ALL_DAYS,
    category: 'curfew',
    enabled: true,
    voiceEnabled: true,
    chimeEnabled: true,
    action: 'none',
  });

  const next: SmartReminderStore = {
    ...current,
    reminders: [...generated, ...kept],
  };
  saveSmartReminderStore(next);
  return next;
}

export function playReminderChime(tone: VoiceTonePreset = 'warm_barista'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs =
      tone === 'bright_morning'
        ? [523.25, 659.25, 783.99, 1046.5]
        : tone === 'calm_chill'
          ? [392.0, 493.88, 587.33]
          : [440.0, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone === 'calm_chill' ? 'sine' : 'triangle';
      const start = now + idx * 0.13;
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // ignore Web Audio restrictions
  }
}

export function getAvailableSpeechVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  // Sort Vietnamese voices first, then English, then others
  return [...voices].sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) => {
      const l = (v.lang || '').toLowerCase();
      if (l.startsWith('vi')) return 0;
      if (l.startsWith('en')) return 1;
      return 2;
    };
    const diff = score(a) - score(b);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
}

export function stopSpeakingReminder(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

const VIETNAMESE_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

export function resolveSpeechLanguage(text: string, fallbackLang: 'vi' | 'en'): 'vi' | 'en' {
  if (VIETNAMESE_DIACRITIC_RE.test(text)) return 'vi';
  return fallbackLang;
}

export function pickVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  targetLang: 'vi' | 'en',
  preferredVoiceUri?: string
): SpeechSynthesisVoice | undefined {
  const isTargetVoice = (v: SpeechSynthesisVoice) => {
    const code = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    if (targetLang === 'vi') {
      return code.startsWith('vi') || code.includes('-vn') || name.includes('vietnam') || name.includes('hoaimy') || name.includes('namminh') || name.includes('linh');
    }
    return code.startsWith('en');
  };

  if (preferredVoiceUri) {
    const preferred = voices.find((v) => v.voiceURI === preferredVoiceUri && isTargetVoice(v));
    if (preferred) return preferred;
  }

  const matching = voices.filter(isTargetVoice);
  if (matching.length === 0) return undefined;

  if (targetLang === 'vi') {
    return (
      matching.find((v) => /google|hoaimy|namminh|linh|natural|an\b/i.test(v.name)) ||
      matching.find((v) => v.lang.toLowerCase() === 'vi-vn') ||
      matching[0]
    );
  }

  return (
    matching.find((v) => /google us english|samantha|aria|jenny|natural|daniel/i.test(v.name)) ||
    matching.find((v) => v.lang.toLowerCase() === 'en-us') ||
    matching[0]
  );
}

export function speakReminderText(
  text: string,
  lang: 'vi' | 'en',
  settings: VoiceSettings,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): boolean {
  if (typeof window === 'undefined') return false;
  if (settings.chimeBeforeSpeech) {
    playReminderChime(settings.tone);
  }
  if (!('speechSynthesis' in window)) {
    callbacks?.onEnd?.();
    return false;
  }

  const effectiveLang = resolveSpeechLanguage(text, lang);

  const runSpeak = () => {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = getAvailableSpeechVoices();
      const chosen = pickVoiceForLanguage(voices, effectiveLang, settings.voiceUri);

      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang || (effectiveLang === 'vi' ? 'vi-VN' : 'en-US');
      } else {
        // Strictly set BCP-47 language tag without binding a mismatched voice
        utter.lang = effectiveLang === 'vi' ? 'vi-VN' : 'en-US';
      }

      const toneRateBias =
        settings.tone === 'bright_morning' ? 0.05 : settings.tone === 'calm_chill' ? -0.07 : 0;
      const tonePitchBias =
        settings.tone === 'bright_morning' ? 0.06 : settings.tone === 'calm_chill' ? -0.06 : 0;

      utter.rate = Math.max(0.65, Math.min(1.4, settings.rate + toneRateBias));
      utter.pitch = Math.max(0.6, Math.min(1.4, settings.pitch + tonePitchBias));
      utter.volume = Math.max(0.1, Math.min(1, settings.volume));

      utter.onstart = () => callbacks?.onStart?.();
      utter.onend = () => callbacks?.onEnd?.();
      utter.onerror = () => callbacks?.onEnd?.();

      window.speechSynthesis.speak(utter);
    } catch {
      callbacks?.onEnd?.();
    }
  };

  try {
    const speakDelay = settings.chimeBeforeSpeech ? 380 : 0;
    const voicesNow = getAvailableSpeechVoices();
    if (voicesNow.length === 0) {
      let triggered = false;
      const triggerOnce = () => {
        if (triggered) return;
        triggered = true;
        window.setTimeout(runSpeak, speakDelay);
      };
      window.speechSynthesis.addEventListener('voiceschanged', triggerOnce, { once: true });
      window.setTimeout(triggerOnce, 350);
    } else {
      window.setTimeout(runSpeak, speakDelay);
    }
    return true;
  } catch {
    callbacks?.onEnd?.();
    return false;
  }
}

export function getNextUpcomingReminder(
  reminders: SmartReminder[],
  now: Date = new Date()
): { reminder: SmartReminder; minutesUntil: number } | null {
  const active = reminders.filter((r) => r.enabled && r.days.length > 0);
  if (active.length === 0) return null;

  let best: { reminder: SmartReminder; minutesUntil: number } | null = null;
  const nowDay = now.getDay();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  for (const r of active) {
    const [hh, mm] = r.time.split(':').map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
    const targetMins = hh * 60 + mm;

    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const checkDay = (nowDay + dayOffset) % 7;
      if (!r.days.includes(checkDay)) continue;
      const diffMins = dayOffset * 1440 + (targetMins - nowMins);
      if (diffMins > 0) {
        if (!best || diffMins < best.minutesUntil) {
          best = { reminder: r, minutesUntil: diffMins };
        }
        break;
      }
    }
  }

  return best;
}

export function downloadRemindersIcs(reminders: SmartReminder[], lang: 'vi' | 'en'): void {
  const active = reminders.filter((r) => r.enabled);
  if (active.length === 0 || typeof window === 'undefined') return;
  const dayMap = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const stamp = `${y}${m}${d}T000000Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ROAR COFFEE//Smart Voice Reminders//VI',
    'CALSCALE:GREGORIAN',
  ];

  active.forEach((r) => {
    const [hh, mm] = r.time.split(':');
    const byDay = (r.days.length > 0 ? r.days : ALL_DAYS).map((day) => dayMap[day]).join(',');
    const summary = (lang === 'vi' ? r.titleVi : r.titleEn).replace(/[\r\n]/g, ' ');
    const desc = (lang === 'vi' ? r.voiceScriptVi : r.voiceScriptEn).replace(/[\r\n]/g, ' ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.id}@roarcoffee.vn`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${y}${m}${d}T${hh || '08'}${mm || '00'}00`,
      `DURATION:PT10M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:ROAR COFFEE - ${summary}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'roar-smart-coffee-reminders.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
