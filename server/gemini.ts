import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface ProductTranslationRequest {
  name_vi?: string;
  subtitle_vi?: string;
  description_vi?: string;
  roast_profile_vi?: string;
  tasting_notes_vi?: string;
  blend_summary_vi?: string;
  gallery_captions_vi?: string[];
  variant_labels_vi?: string[];
}

export interface ProductTranslationResponse {
  name_en?: string;
  subtitle_en?: string;
  description_en?: string;
  roast_profile_en?: string;
  tasting_notes_en?: string;
  blend_summary_en?: string;
  gallery_captions_en?: string[];
  variant_labels_en?: string[];
}

export class GeminiTranslationError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiTranslationError(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ để tự động dịch AI.',
      503,
      'MISSING_API_KEY'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function translateProductViToEn(
  input: ProductTranslationRequest
): Promise<ProductTranslationResponse> {
  const payload: ProductTranslationRequest = {};
  if (input.name_vi?.trim()) payload.name_vi = input.name_vi.trim();
  if (input.subtitle_vi?.trim()) payload.subtitle_vi = input.subtitle_vi.trim();
  if (input.description_vi?.trim()) payload.description_vi = input.description_vi.trim();
  if (input.roast_profile_vi?.trim()) payload.roast_profile_vi = input.roast_profile_vi.trim();
  if (input.tasting_notes_vi?.trim()) payload.tasting_notes_vi = input.tasting_notes_vi.trim();
  if (input.blend_summary_vi?.trim()) payload.blend_summary_vi = input.blend_summary_vi.trim();
  if (Array.isArray(input.gallery_captions_vi) && input.gallery_captions_vi.length > 0) {
    payload.gallery_captions_vi = input.gallery_captions_vi.map((s) => String(s || '').trim());
  }
  if (Array.isArray(input.variant_labels_vi) && input.variant_labels_vi.length > 0) {
    payload.variant_labels_vi = input.variant_labels_vi.map((s) => String(s || '').trim());
  }

  if (Object.keys(payload).length === 0) {
    return {};
  }

  const ai = getGeminiClient();
  const maxAttempts = 3;
  let lastErr: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          'Translate the following Vietnamese ROAR COFFEE specialty coffee product fields into natural, accurate, premium English. ' +
          'Preserve brand names (ROAR COFFEE, Signature Reserve), SKUs, technical coffee grading terms (S14, S16, S18, Natural, Honey, CBU Washed, Arabica, Robusta, Phin, Espresso, Crema, COA, MOQ, HORECA), and exact array lengths/order for gallery_captions_vi and variant_labels_vi.\n\n' +
          JSON.stringify(payload, null, 2),
        config: {
          systemInstruction:
            'You are the senior bilingual specialty coffee copywriter for ROAR COFFEE Vietnam. ' +
            'Return ONLY valid JSON matching the schema. Only translate fields present in the input JSON. Keep empty arrays empty.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name_en: { type: Type.STRING, description: 'English translation of name_vi' },
              subtitle_en: { type: Type.STRING, description: 'English translation of subtitle_vi' },
              description_en: { type: Type.STRING, description: 'English translation of description_vi' },
              roast_profile_en: { type: Type.STRING, description: 'English translation of roast_profile_vi' },
              tasting_notes_en: { type: Type.STRING, description: 'English translation of tasting_notes_vi' },
              blend_summary_en: { type: Type.STRING, description: 'English translation of blend_summary_vi' },
              gallery_captions_en: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'English translations matching gallery_captions_vi in the same order',
              },
              variant_labels_en: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'English translations matching variant_labels_vi in the same order',
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as ProductTranslationResponse;
      return parsed;
    } catch (err: any) {
      lastErr = err;
      const status = typeof err?.status === 'number' ? err.status : 502;
      const isTransient = status === 503 || status === 429 || status === 500 || status === 502;
      if (isTransient && attempt < maxAttempts) {
        const delayMs = attempt === 1 ? 600 : 1600;
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      break;
    }
  }

  if (lastErr instanceof GeminiTranslationError) throw lastErr;
  const status = typeof lastErr?.status === 'number' ? lastErr.status : 502;
  let friendlyMsg = 'Không thể kết nối dịch vụ dịch tự động Gemini lúc này. Bạn có thể nhập/sửa Tiếng Anh thủ công.';
  if (status === 400 || status === 403) {
    friendlyMsg = 'API Key Gemini chưa hợp lệ hoặc chưa được cấp quyền (kiểm tra Settings > Secrets).';
  } else if (status === 503 || status === 429) {
    friendlyMsg = 'Hệ thống dịch AI đang tạm thời quá tải, vui lòng thử lại sau vài giây hoặc nhập Tiếng Anh thủ công.';
  }
  throw new GeminiTranslationError(friendlyMsg, status, 'UPSTREAM_ERROR');
}

export interface BaristaChatResponse {
  reply: string;
  recommendedSlugs: string[];
  quickLinks: Array<{ label: string; to: string }>;
}

export async function chatWithRoarBarista(params: {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  lang?: 'vi' | 'en';
  catalogSummary?: string;
}): Promise<BaristaChatResponse> {
  const ai = getGeminiClient();
  const isEn = params.lang === 'en';
  const historyText = (params.history || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Customer' : 'ROAR Barista'}: ${m.text}`)
    .join('\n');

  const prompt = `${historyText ? `Previous conversation:\n${historyText}\n\n` : ''}Customer: ${params.message}`;

  const timeoutMs = 8000;
  const response = await Promise.race([
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          `You are ROAR COFFEE® Senior AI Barista & Sales Advisor in Vietnam. Reply warmly, accurately, and concisely in ${
            isEn ? 'English' : 'Vietnamese'
          }. ` +
          `You can answer ANY question about ROAR COFFEE: taste/gu uống recommendations, 8 Brand Personalities (Tiger/Hổ, Lion/Sư Tử, Fox/Cáo, Eagle/Đại Bàng, Owl/Cú Mèo, Wolf/Sói, Black Panther/Báo Đen Signature Reserve, and Dragon/Rồng Việt Nam), ` +
          `exact retail & 5-tier kg wholesale quotes (1kg, 5–19kg, 20–49kg, 50–99kg, ≥100kg) for the 6 Roasted Coffee Bean SKUs, 27 B2B Green Coffee SKUs (S14/S16/S18 Natural/Honey/CBU Washed), brewing methods, promotions/vouchers, shipping fees, and order tracking. ` +
          `Always calculate exact quotes when the customer mentions a kg quantity (e.g. 25kg × tier price/kg). ` +
          `Return JSON with: "reply" (your helpful answer), "recommendedSlugs" (1 to 3 exact product slugs from the catalog context that best match the customer's taste/question), and "quickLinks" (0 to 2 helpful site links such as /coffee/roasted-beans, /coffee/green-beans, /personalities, /gift, /brewing, /promotions, /orders/track, /partners).` +
          (params.catalogSummary ? `\n\nLive ROAR COFFEE Catalog & Pricing Context:\n${params.catalogSummary}` : ''),
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: 'Helpful barista response with exact pricing/taste advice' },
            recommendedSlugs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 3 exact product slugs from the provided catalog context',
            },
            quickLinks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  to: { type: Type.STRING },
                },
                required: ['label', 'to'],
              },
            },
          },
          required: ['reply'],
        },
      },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('GEMINI_CHAT_TIMEOUT')), timeoutMs)
    ),
  ]);

  const rawText = (response.text || '{}').trim();
  try {
    const parsed = JSON.parse(rawText);
    return {
      reply: String(parsed.reply || '').trim() || rawText,
      recommendedSlugs: Array.isArray(parsed.recommendedSlugs)
        ? parsed.recommendedSlugs.map((s: any) => String(s || '').trim()).filter(Boolean).slice(0, 3)
        : [],
      quickLinks: Array.isArray(parsed.quickLinks)
        ? parsed.quickLinks
            .filter((l: any) => l && typeof l.label === 'string' && typeof l.to === 'string' && l.to.startsWith('/'))
            .slice(0, 2)
        : [],
    };
  } catch {
    return { reply: rawText, recommendedSlugs: [], quickLinks: [] };
  }
}

export interface RoarGreetingAiRequest {
  occasionLabel: string;
  relationship: string;
  style: string;
  length: 'short' | 'medium' | 'long';
  language: 'vi' | 'en' | 'bilingual';
  personalityLabel?: string;
  personalitySpirit?: string;
  recipientFirstName?: string;
  senderFirstName?: string;
  existingDraft?: string;
  action?:
    | 'generate'
    | 'rewrite'
    | 'shorter'
    | 'emotional'
    | 'formal'
    | 'humorous'
    | 'translate_en'
    | 'bilingual'
    | 'personality';
}

export interface RoarGreetingOption {
  title: string;
  message: string;
  signature: string;
  toneTag: string;
}

function stripSensitivePii(raw: string): string {
  return String(raw || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
    .replace(/\b(?:\+?84|0)\d{8,10}\b/g, '[redacted]')
    .replace(/\b\d{9,16}\b/g, '[redacted]')
    .trim();
}

export async function generateRoarGiftGreetings(
  params: RoarGreetingAiRequest
): Promise<RoarGreetingOption[]> {
  const ai = getGeminiClient();

  // Only send non-sensitive context (first name / occasion / tone / draft stripped of PII)
  const safeRecipient = stripSensitivePii(params.recipientFirstName || '').slice(0, 40);
  const safeSender = stripSensitivePii(params.senderFirstName || '').slice(0, 40);
  const safeDraft = stripSensitivePii(params.existingDraft || '').slice(0, 480);

  const lengthGuide =
    params.length === 'short'
      ? 'concise (25-45 words per message)'
      : params.length === 'long'
        ? 'rich & heartfelt (75-115 words per message)'
        : 'balanced (45-75 words per message)';

  const languageGuide =
    params.action === 'translate_en' || params.language === 'en'
      ? 'natural, refined English'
      : params.action === 'bilingual' || params.language === 'bilingual'
        ? 'bilingual Vietnamese followed by a refined English translation separated by a blank line'
        : 'natural, emotionally resonant Vietnamese (authentic modern Vietnamese, never stiff machine translation)';

  const actionGuideMap: Record<NonNullable<RoarGreetingAiRequest['action']>, string> = {
    generate: 'Create 3 distinct, fresh greeting card options.',
    rewrite: 'Rewrite the existing draft into 3 fresh, elevated variations preserving the core sentiment.',
    shorter: 'Condense and tighten the existing draft into 3 crisp, memorable shorter options.',
    emotional: 'Elevate the warmth and emotional depth of the existing draft into 3 touching options.',
    formal: 'Elevate the tone into 3 gracious, dignified, formal options suitable for VIPs, mentors, or partners.',
    humorous: 'Infuse tasteful, charming coffee-inspired wit into 3 warm humorous options.',
    translate_en: 'Translate and culturally adapt the existing draft into 3 natural English variations.',
    bilingual: 'Transform the greeting into 3 refined bilingual Vietnamese + English variations.',
    personality: `Infuse the distinct spirit of ROAR Personality (${params.personalityLabel || 'ROAR Spirit'}: ${params.personalitySpirit || 'Igniting Courage. Defining Character.'}) into 3 bespoke variations.`,
  };

  const userPrompt = [
    `Occasion: ${params.occasionLabel}`,
    `Relationship: ${params.relationship}`,
    `Style: ${params.style}`,
    `Length: ${lengthGuide}`,
    `Output language: ${languageGuide}`,
    params.personalityLabel ? `ROAR Personality inspiration: ${params.personalityLabel} (${params.personalitySpirit || ''})` : '',
    safeRecipient ? `Recipient display name: ${safeRecipient}` : '',
    safeSender ? `Sender display name: ${safeSender}` : '',
    safeDraft ? `Existing draft to refine:\n"${safeDraft}"` : '',
    `Task: ${actionGuideMap[params.action || 'generate']}`,
  ]
    .filter(Boolean)
    .join('\n');

  const timeoutMs = 11000;
  const response = await Promise.race([
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction:
          'You are ROAR Greeting AI for ROAR COFFEE® Vietnam ("Trao hương vị. Gửi tâm ý." / "Give Coffee. Share Meaning.", "Khơi bản lĩnh. Đậm chất riêng."). ' +
          'Craft tasteful, human, warm, non-cliché coffee gift greetings with Vietnamese hospitality and understated luxury. ' +
          'If THE DRAGON (Rồng) personality is referenced, evoke dignified Vietnamese Eastern heritage ("Vượt giới hạn. Kiến tạo di sản."), never Western fantasy dragons. ' +
          'Return EXACTLY 3 distinct options in strict JSON.',
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Short elegant card heading' },
                  message: { type: Type.STRING, description: 'Main greeting message body' },
                  signature: { type: Type.STRING, description: 'Warm closing sign-off line without sender name' },
                  toneTag: { type: Type.STRING, description: 'Short 2-3 word label describing this variation' },
                },
                required: ['title', 'message', 'signature', 'toneTag'],
              },
            },
          },
          required: ['options'],
        },
      },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('GEMINI_GREETING_TIMEOUT')), timeoutMs)
    ),
  ]);

  const rawText = (response.text || '{}').trim();
  const parsed = JSON.parse(rawText);
  const list = Array.isArray(parsed?.options) ? parsed.options : [];
  return list
    .slice(0, 3)
    .map((item: any) => ({
      title: String(item?.title || '').trim().slice(0, 120),
      message: String(item?.message || '').trim().slice(0, 800),
      signature: String(item?.signature || '').trim().slice(0, 80),
      toneTag: String(item?.toneTag || '').trim().slice(0, 40),
    }))
    .filter((o: RoarGreetingOption) => o.message.length > 0);
}

// ============================================================================
// Studio Neural Text-to-Speech (Gemini 3.8 Flash Lite TTS — v1beta)
// ============================================================================

export type StudioTtsVoiceId =
  | 'kore_north'
  | 'zephyr_south'
  | 'charon_warm'
  | 'charon_south'
  | 'puck_bright'
  | 'fenrir_deep';

interface StudioTtsVoiceSpec {
  prebuiltVoice: 'Kore' | 'Zephyr' | 'Charon' | 'Puck' | 'Fenrir';
  styleVi: string;
  styleEn: string;
}

export const STUDIO_TTS_VOICES: Record<StudioTtsVoiceId, StudioTtsVoiceSpec> = {
  kore_north: {
    prebuiltVoice: 'Kore',
    styleVi:
      'Warm, smooth, articulate Vietnamese female editorial news anchor speaking natural standard Northern Vietnamese with gentle breathing, fluid phrasing, and calm radio studio clarity',
    styleEn:
      'Warm, smooth, articulate female editorial news anchor with natural conversational phrasing, gentle breathing, and refined studio broadcast clarity',
  },
  zephyr_south: {
    prebuiltVoice: 'Zephyr',
    styleVi:
      'Gentle, expressive, melodic Vietnamese female coffee podcast narrator with warm Southern Saigon tone, natural pauses, and intimate studio microphone presence',
    styleEn:
      'Gentle, melodic, expressive female lifestyle and coffee podcast narrator with effortless natural cadence and warm studio presence',
  },
  charon_warm: {
    prebuiltVoice: 'Charon',
    styleVi:
      'Deep, calm, dignified Vietnamese male news broadcaster speaking natural standard Northern Vietnamese with rich studio warmth, steady unhurried cadence, and crystal-clear pronunciation',
    styleEn:
      'Deep, calm, authoritative male editorial narrator with rich documentary warmth, balanced pacing, and effortless studio diction',
  },
  charon_south: {
    prebuiltVoice: 'Charon',
    styleVi:
      'Warm, friendly, mellow Vietnamese male coffee podcast host speaking natural Southern Saigon Vietnamese with relaxed breathing, gentle warmth, and clear studio resonance',
    styleEn:
      'Warm, friendly, relaxed male coffee podcast host with inviting acoustic warmth and natural studio phrasing',
  },
  puck_bright: {
    prebuiltVoice: 'Puck',
    styleVi:
      'Clear, engaging, natural Vietnamese male storyteller and cultural host speaking fluently with lively warmth and smooth transitions',
    styleEn:
      'Clear, engaging, conversational male documentary host with crisp articulation, lively warmth, and natural storytelling flow',
  },
  fenrir_deep: {
    prebuiltVoice: 'Fenrir',
    styleVi:
      'Rich, resonant, relaxing late-night Vietnamese male storytelling voice, unhurried, soothing, and deeply natural like an audio book studio recording',
    styleEn:
      'Rich, resonant, relaxing male audiobook narrator, unhurried and velvety with natural studio intimacy',
  },
};

let cachedTtsClient: GoogleGenAI | null = null;
let cachedTtsKey = '';

function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) {
    throw new GeminiTranslationError(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ để tạo giọng đọc studio AI.',
      503,
      'MISSING_API_KEY'
    );
  }
  if (!cachedTtsClient || cachedTtsKey !== apiKey) {
    // Dedicated v1beta client required for speechMetadata & speechConfig in @google/genai 3.x
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsKey = apiKey;
  }
  return cachedTtsClient;
}

const TTS_CACHE_MAX_ITEMS = 120;
const TTS_DISK_CACHE_MAX_FILES = 250;
const TTS_DISK_CACHE_DIR = path.resolve(process.cwd(), 'data', 'tts-cache');
const HEX_SHA256_RE = /^[a-f0-9]{64}$/;

const ttsWavCache = new Map<string, Buffer>();
const ttsInFlight = new Map<string, Promise<Buffer>>();

// Serialized upstream pacing queue so parallel prefetch/skip bursts never trip Gemini TTS RPM limits
let ttsQueueTail: Promise<void> = Promise.resolve();
let lastUpstreamTtsCallAt = 0;
const TTS_MIN_GAP_MS = 380;

function enqueueUpstreamTts<T>(task: () => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const waitMs = Math.max(0, lastUpstreamTtsCallAt + TTS_MIN_GAP_MS - Date.now());
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    lastUpstreamTtsCallAt = Date.now();
    try {
      return await task();
    } finally {
      lastUpstreamTtsCallAt = Date.now();
    }
  };
  const next = ttsQueueTail.then(run, run);
  ttsQueueTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function getSafeDiskCachePath(cacheKey: string): string | null {
  if (!HEX_SHA256_RE.test(cacheKey)) return null;
  const targetPath = path.resolve(TTS_DISK_CACHE_DIR, `${cacheKey}.wav`);
  if (!targetPath.startsWith(TTS_DISK_CACHE_DIR + path.sep)) return null;
  return targetPath;
}

function readDiskCachedWav(cacheKey: string): Buffer | null {
  try {
    const filePath = getSafeDiskCachePath(cacheKey);
    if (!filePath || !fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    if (buf.length < 44) return null;
    // Touch mtime for LRU tracking
    const now = new Date();
    fs.utimesSync(filePath, now, now);
    return buf;
  } catch {
    return null;
  }
}

function writeDiskCachedWav(cacheKey: string, wav: Buffer): void {
  try {
    const filePath = getSafeDiskCachePath(cacheKey);
    if (!filePath || wav.length < 44) return;
    fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
    fs.writeFileSync(filePath, wav);

    // Bounded disk cache eviction (keep newest TTS_DISK_CACHE_MAX_FILES WAV files)
    const entries = fs
      .readdirSync(TTS_DISK_CACHE_DIR)
      .filter((name) => name.endsWith('.wav'));
    if (entries.length > TTS_DISK_CACHE_MAX_FILES) {
      const stats = entries
        .map((name) => {
          const full = path.resolve(TTS_DISK_CACHE_DIR, name);
          if (!full.startsWith(TTS_DISK_CACHE_DIR + path.sep)) return null;
          try {
            return { full, mtimeMs: fs.statSync(full).mtimeMs };
          } catch {
            return null;
          }
        })
        .filter((x): x is { full: string; mtimeMs: number } => Boolean(x))
        .sort((a, b) => a.mtimeMs - b.mtimeMs);
      const excess = stats.length - TTS_DISK_CACHE_MAX_FILES;
      for (let i = 0; i < excess; i += 1) {
        try {
          fs.unlinkSync(stats[i].full);
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // Disk cache is best-effort; memory cache still works
  }
}

function setCachedWav(key: string, wav: Buffer): void {
  if (ttsWavCache.has(key)) {
    ttsWavCache.delete(key);
  }
  ttsWavCache.set(key, wav);
  while (ttsWavCache.size > TTS_CACHE_MAX_ITEMS) {
    const oldestKey = ttsWavCache.keys().next().value;
    if (!oldestKey) break;
    ttsWavCache.delete(oldestKey);
  }
  writeDiskCachedWav(key, wav);
}

function extractGeminiStatus(err: any): number {
  if (typeof err?.status === 'number') return err.status;
  if (typeof err?.statusCode === 'number') return err.statusCode;
  const msg = String(err?.message || '');
  if (/429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg)) return 429;
  if (/503|UNAVAILABLE|overloaded/i.test(msg)) return 503;
  if (/403|PERMISSION_DENIED/i.test(msg)) return 403;
  if (/400|INVALID_ARGUMENT/i.test(msg)) return 400;
  if (/GEMINI_TTS_TIMEOUT|ETIMEDOUT|timeout/i.test(msg)) return 504;
  return 502;
}

export async function synthesizeArticleSpeech(params: {
  text: string;
  voiceId: StudioTtsVoiceId;
  lang: 'vi' | 'en';
  cacheKey: string;
}): Promise<{ wavBuffer: Buffer; cacheHit: boolean }> {
  const cached = ttsWavCache.get(params.cacheKey);
  if (cached) {
    ttsWavCache.delete(params.cacheKey);
    ttsWavCache.set(params.cacheKey, cached);
    return { wavBuffer: cached, cacheHit: true };
  }

  const diskCached = readDiskCachedWav(params.cacheKey);
  if (diskCached) {
    ttsWavCache.set(params.cacheKey, diskCached);
    return { wavBuffer: diskCached, cacheHit: true };
  }

  const existingPromise = ttsInFlight.get(params.cacheKey);
  if (existingPromise) {
    const wavBuffer = await existingPromise;
    return { wavBuffer, cacheHit: true };
  }

  const voiceSpec = STUDIO_TTS_VOICES[params.voiceId] || STUDIO_TTS_VOICES.kore_north;
  const ttsAi = getTtsGeminiClient();

  // Primary lite TTS model, automatically falling back to standard Flash TTS quota pool on 429/503
  const modelPlan = [
    { model: 'gemini-3.8-flash-lite-tts', backoffMs: 0 },
    { model: 'gemini-3.8-flash-tts', backoffMs: 950 },
    { model: 'gemini-3.8-flash-lite-tts', backoffMs: 2200 },
  ] as const;

  const runPromise = (async (): Promise<Buffer> => {
    let lastErr: any = null;

    for (let i = 0; i < modelPlan.length; i += 1) {
      const step = modelPlan[i];
      if (step.backoffMs > 0) {
        const jitter = Math.floor(Math.random() * 350);
        await new Promise((r) => setTimeout(r, step.backoffMs + jitter));
      }

      try {
        const wavBuffer = await enqueueUpstreamTts(async () => {
          const response = await Promise.race([
            ttsAi.models.generateContent({
              model: step.model,
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: params.text,
                      speechMetadata: {
                        style: params.lang === 'en' ? voiceSpec.styleEn : voiceSpec.styleVi,
                      },
                    } as any,
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: voiceSpec.prebuiltVoice,
                    },
                  },
                },
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('GEMINI_TTS_TIMEOUT')), 25000)
            ),
          ]);

          const base64Audio =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) {
            throw new GeminiTranslationError(
              'Không nhận được dữ liệu âm thanh từ máy chủ giọng đọc AI.',
              502,
              'EMPTY_AUDIO'
            );
          }

          // Unary Gemini 3.8 TTS returns a complete 24kHz 16-bit mono WAV buffer directly
          return Buffer.from(base64Audio, 'base64');
        });

        setCachedWav(params.cacheKey, wavBuffer);
        return wavBuffer;
      } catch (err: any) {
        lastErr = err;
        const status = extractGeminiStatus(err);
        const isTransient =
          status === 429 || status === 503 || status === 500 || status === 502 || status === 504;
        if (isTransient && i < modelPlan.length - 1) {
          continue;
        }
        break;
      }
    }

    if (lastErr instanceof GeminiTranslationError) throw lastErr;
    const status = extractGeminiStatus(lastErr);
    let msg = 'Dịch vụ giọng đọc studio AI tạm thời bận, vui lòng thử lại sau vài giây.';
    if (status === 400 || status === 403) {
      msg = 'API Key Gemini chưa hợp lệ hoặc chưa cấp quyền tạo giọng nói (kiểm tra Settings > Secrets).';
    } else if (status === 429 || status === 503) {
      msg = 'Hệ thống tạo giọng đọc AI đang có nhiều lượt yêu cầu, vui lòng thử lại sau ít giây.';
    }
    throw new GeminiTranslationError(msg, status, 'TTS_UPSTREAM_ERROR');
  })();

  ttsInFlight.set(params.cacheKey, runPromise);
  try {
    const wavBuffer = await runPromise;
    return { wavBuffer, cacheHit: false };
  } finally {
    ttsInFlight.delete(params.cacheKey);
  }
}




