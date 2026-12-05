/**
 * Static runtime fallback for ROAR Gift Ecosystem V2.0 (/api/gift/* and /api/admin/gift/*)
 * so static deployments on roarcoffee.vn work identically to the Express+SQLite backend.
 */
import {
  DEFAULT_GIFT_FEATURE_FLAGS,
  DEFAULT_GIFT_OCCASIONS,
  DEFAULT_GIFT_TEMPLATES,
  DEFAULT_GREETING_LIBRARY,
  DEFAULT_WAX_SEALS,
  ROAR_8_PERSONALITIES,
  type GiftFeatureFlags,
} from './roarGiftCatalog';

const GIFT_STORAGE_KEY = 'roar_static_gift_v2_store';

interface StaticGiftStore {
  occasions: any[];
  templates: any[];
  waxSeals: any[];
  greetingLibrary: any[];
  campaigns: any[];
  featureFlags: GiftFeatureFlags;
  cards: any[];
  events: any[];
  calendar: any[];
  auditLogs: any[];
  reports: any[];
}

function defaultGiftStore(): StaticGiftStore {
  return {
    occasions: DEFAULT_GIFT_OCCASIONS.map((o, idx) => ({ ...o, id: idx + 1, occasion_group: o.group, is_active: o.is_active ? 1 : 0 })),
    templates: DEFAULT_GIFT_TEMPLATES.map((t, idx) => ({ ...t, id: idx + 1 })),
    waxSeals: DEFAULT_WAX_SEALS.map((s, idx) => ({ ...s, id: idx + 1, is_active: s.is_active ? 1 : 0 })),
    greetingLibrary: DEFAULT_GREETING_LIBRARY.map((g) => ({ ...g, is_active: g.is_active ? 1 : 0 })),
    campaigns: [
      {
        id: 1,
        campaign_code: 'dragon-reserve-experience',
        name_vi: 'Dragon Reserve Experience · Hào Khí Rồng Việt',
        name_en: 'Dragon Reserve Experience · Beyond Limits',
        subtitle_vi: 'Bộ thiệp Rồng P08 mới nhất — Vượt giới hạn. Kiến tạo di sản.',
        subtitle_en: 'Signature Vietnamese Dragon P08 card edition — Beyond Limits. Create Your Legacy.',
        template_code: 'personality_dragon',
        seal_code: 'mascot_dragon',
        personality_id: 'P08',
        voucher_code: '',
        allow_no_voucher: 1,
        usage_count: 0,
        is_active: 1,
      },
      {
        id: 2,
        campaign_code: 'christmas-coffee-wishes',
        name_vi: 'Christmas Coffee Wishes · Giáng Sinh Ấm Hương',
        name_en: 'Christmas Coffee Wishes',
        subtitle_vi: 'Gửi hơi ấm cà phê Cao nguyên Việt Nam mùa lễ hội.',
        subtitle_en: 'Share freshly roasted highland warmth this holiday season.',
        template_code: 'christmas_edition',
        seal_code: 'snowflake',
        personality_id: 'P03',
        voucher_code: '',
        allow_no_voucher: 1,
        usage_count: 0,
        is_active: 1,
      },
      {
        id: 3,
        campaign_code: 'roar-lunar-new-year',
        name_vi: 'ROAR Tết Việt · Khai Xuân Đậm Bản Lĩnh',
        name_en: 'ROAR Lunar New Year · Prosperous Beginnings',
        subtitle_vi: 'Thiệp Đỏ Son & Hoa Mai Vàng chúc xuân an khang.',
        subtitle_en: 'Imperial Red & Apricot Blossom auspicious Lunar New Year cards.',
        template_code: 'lunar_new_year',
        seal_code: 'hoa_mai',
        personality_id: 'P08',
        voucher_code: '',
        allow_no_voucher: 1,
        usage_count: 0,
        is_active: 1,
      },
    ],
    featureFlags: { ...DEFAULT_GIFT_FEATURE_FLAGS },
    cards: [],
    events: [],
    calendar: [],
    auditLogs: [],
    reports: [],
  };
}

function readGiftStore(): StaticGiftStore {
  try {
    const raw = window.localStorage.getItem(GIFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const def = defaultGiftStore();
      return {
        occasions: Array.isArray(parsed.occasions) && parsed.occasions.length ? parsed.occasions : def.occasions,
        templates: Array.isArray(parsed.templates) && parsed.templates.length ? parsed.templates : def.templates,
        waxSeals: Array.isArray(parsed.waxSeals) && parsed.waxSeals.length ? parsed.waxSeals : def.waxSeals,
        greetingLibrary: Array.isArray(parsed.greetingLibrary) && parsed.greetingLibrary.length ? parsed.greetingLibrary : def.greetingLibrary,
        campaigns: Array.isArray(parsed.campaigns) && parsed.campaigns.length ? parsed.campaigns : def.campaigns,
        featureFlags: { ...def.featureFlags, ...(parsed.featureFlags || {}) },
        cards: Array.isArray(parsed.cards) ? parsed.cards : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
        calendar: Array.isArray(parsed.calendar) ? parsed.calendar : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      };
    }
  } catch {
    // ignore
  }
  return defaultGiftStore();
}

function writeGiftStore(store: StaticGiftStore): void {
  try {
    window.localStorage.setItem(GIFT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Trim heavy media on older cards if quota tight
    try {
      const trimmed: StaticGiftStore = {
        ...store,
        cards: store.cards.slice(0, 40).map((c, idx) =>
          idx >= 8 ? { ...c, attachmentImageUrl: '', attachmentAudioUrl: '' } : c
        ),
        events: store.events.slice(-200),
      };
      window.localStorage.setItem(GIFT_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // non-fatal
    }
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function randomGiftId(): string {
  const arr = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  return `roar-g-${hex}`;
}

function hydrateProducts(slugs: string[], snap: any, state: any) {
  if (!slugs.length) return [];
  const base = Array.isArray(snap?.tables?.products) ? snap.tables.products : [];
  const created = Array.isArray(state?.createdProducts) ? state.createdProducts : [];
  const all = [...base, ...created];
  return slugs
    .map((s) => all.find((p: any) => p.slug === s && p.status !== 'draft'))
    .filter(Boolean)
    .map((p: any) => {
      let variants: any[] = [];
      try {
        variants = Array.isArray(p.variants) ? p.variants : JSON.parse(p.variants_json || '[]');
      } catch {
        variants = [];
      }
      return {
        id: p.id,
        slug: p.slug,
        sku: p.sku,
        name_vi: p.name_vi,
        name_en: p.name_en,
        subtitle_vi: p.subtitle_vi || '',
        subtitle_en: p.subtitle_en || '',
        price_vnd: p.price_vnd,
        price_usd: p.price_usd,
        image_key: p.image_key,
        stock_qty: Number(p.stock_qty ?? 50),
        status: p.status || 'active',
        category: p.category,
        variants,
      };
    });
}

function resolveStaticVouchers(snap: any) {
  const promos = Array.isArray(snap?.tables?.promotions) ? snap.tables.promotions : [];
  const now = Date.now();
  return promos
    .filter((p: any) => Number(p.active ?? p.is_active ?? 1) === 1)
    .filter((p: any) => !p.valid_until || new Date(p.valid_until).getTime() >= now)
    .map((p: any) => ({
      code: String(p.code),
      titleVi: String(p.title_vi || p.code),
      titleEn: String(p.title_en || p.title_vi || p.code),
      discountType: String(p.discount_type || 'percent'),
      discountValue: Number(p.discount_value || 0),
      minOrderValue: Number(p.min_order_value || 0),
      validUntil: p.valid_until || null,
      isValid: true,
    }));
}

export function handleStaticGiftFallback(ctx: {
  pathname: string;
  method: string;
  body: any;
  state: any;
  snap: any;
  resolveTokenUser: () => any | null;
  jsonResponse: (data: any, status?: number) => Response;
}): Response | null {
  const { pathname, method, body, state, snap, resolveTokenUser, jsonResponse } = ctx;
  if (!pathname.startsWith('/api/gift') && !pathname.startsWith('/api/admin/gift')) return null;

  const store = readGiftStore();

  // 1. GET /api/gift/config
  if (pathname === '/api/gift/config' && method === 'GET') {
    return jsonResponse({
      occasions: store.occasions
        .filter((o) => o.is_active === 1 || o.is_active === true)
        .map((o) => ({ ...o, group: o.occasion_group || o.group || 'celebration', is_active: true })),
      templates: store.templates.filter((t) => t.is_active === 1 || t.is_active === true),
      waxSeals: store.waxSeals.filter((s) => s.is_active === 1 || s.is_active === true),
      personalities: ROAR_8_PERSONALITIES,
      greetingLibrary: store.greetingLibrary.filter((g) => g.is_active === 1 || g.is_active === true),
      activeVouchers: resolveStaticVouchers(snap),
      campaigns: store.campaigns.filter((c) => c.is_active === 1 || c.is_active === true),
      featureFlags: store.featureFlags,
      aiConfigured: false,
    });
  }

  // 2. POST /api/gift/ai-greetings (Static host fallback -> Curated CMS Greeting Library with personalization!)
  if (pathname === '/api/gift/ai-greetings' && method === 'POST') {
    const occasionCode = String(body?.occasionCode || 'just_because');
    const style = String(body?.style || 'warm');
    const personalityId = String(body?.personalityId || '');
    const language = String(body?.language || 'vi');
    const action = String(body?.action || 'generate');
    const pers = ROAR_8_PERSONALITIES.find((p) => p.id === personalityId);

    const scored = [...store.greetingLibrary]
      .filter((g) => g.is_active === 1 || g.is_active === true)
      .map((g) => {
        let s = 0;
        if (g.occasion_code === occasionCode) s += 6;
        if (personalityId && g.personality_id === personalityId) s += 4;
        if (g.style === style) s += 3;
        return { g, s };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);

    const options = scored.map(({ g }, idx) => {
      const useEn = action === 'translate_en' || language === 'en';
      const useBi = action === 'bilingual' || language === 'bilingual';
      let msgVi = g.message_vi;
      let msgEn = g.message_en;
      if (idx === 0 && pers && (action === 'personality' || style === 'roar_brand')) {
        msgVi = pers.sample_greeting_vi;
        msgEn = pers.sample_greeting_en;
      }
      if (action === 'shorter') {
        msgVi = msgVi.split(/[.!]/)[0].trim() + '!';
        msgEn = msgEn.split(/[.!]/)[0].trim() + '!';
      }
      if (useEn) return { title: g.title_en, message: msgEn, signature: g.signature_en, toneTag: 'ROAR CMS · EN' };
      if (useBi) return { title: `${g.title_vi} · ${g.title_en}`, message: `${msgVi}\n\n${msgEn}`, signature: `${g.signature_vi} / ${g.signature_en}`, toneTag: 'ROAR CMS · VI–EN' };
      return { title: g.title_vi, message: msgVi, signature: g.signature_vi, toneTag: 'Thư viện ROAR CMS' };
    });

    store.events.push({ event_name: 'gift_ai_greeting_generated', occasion_code: occasionCode, created_at: nowIso() });
    writeGiftStore(store);

    return jsonResponse({
      source: 'cms_library',
      options,
      noticeVi: 'Gợi ý thông minh từ Thư viện Lời Chúc ROAR CMS.',
      noticeEn: 'Curated suggestions from ROAR CMS Library.',
    });
  }

  // 3. POST /api/gift/cards
  if (pathname === '/api/gift/cards' && method === 'POST') {
    const u = resolveTokenUser();
    const recipientName = String(body?.recipientName || '').trim().slice(0, 80);
    const message = String(body?.message || '').trim().slice(0, 1200);
    if (!recipientName || message.length < 4) {
      return jsonResponse({ error: 'Vui lòng nhập tên người nhận và lời chúc tối thiểu 4 ký tự.' }, 400);
    }
    const giftId = randomGiftId();
    const rawPin = String(body?.pin || '').trim();
    if (rawPin && !/^[0-9]{4,8}$/.test(rawPin)) {
      return jsonResponse({ error: 'Mã PIN thiệp riêng tư cần từ 4 đến 8 chữ số.' }, 400);
    }
    const rec = {
      giftId,
      senderUserId: u?.id || null,
      senderName: String(body?.senderName || u?.fullName || 'Người bạn từ ROAR COFFEE').trim().slice(0, 80),
      senderIdentityMode: ['visible', 'anonymous', 'reveal_after_open'].includes(body?.senderIdentityMode)
        ? body.senderIdentityMode
        : 'visible',
      recipientName,
      occasionCode: String(body?.occasionCode || 'just_because'),
      customOccasion: String(body?.customOccasion || '').slice(0, 80),
      templateCode: String(body?.templateCode || 'black_gold'),
      personalityId: body?.personalityId || null,
      sealCode: String(body?.sealCode || 'roar_logo'),
      sealFinish: String(body?.sealFinish || 'gold'),
      sealMonogram: String(body?.sealMonogram || '').slice(0, 18),
      sealEffect3d: body?.sealEffect3d !== false,
      cardTitle: String(body?.cardTitle || '').slice(0, 120),
      message,
      signature: String(body?.signature || '').slice(0, 80),
      secretMessage: String(body?.secretMessage || '').slice(0, 500),
      language: body?.language || 'vi',
      sendDate: body?.sendDate || null,
      openAt: body?.openAt || null,
      timezone: body?.timezone || 'Asia/Ho_Chi_Minh',
      pin: rawPin,
      attachmentImageUrl: String(body?.attachmentImageUrl || ''),
      attachmentAudioUrl: String(body?.attachmentAudioUrl || ''),
      attachmentVideoUrl: String(body?.attachmentVideoUrl || ''),
      audioMood: String(body?.audioMood || 'chime_warm'),
      giftMode: String(body?.giftMode || 'card_only'),
      voucherCode: String(body?.voucherCode || '').toUpperCase().slice(0, 32),
      productSlugs: Array.isArray(body?.productSlugs) ? body.productSlugs.slice(0, 4) : [],
      budgetVnd: body?.budgetVnd || null,
      parentGiftId: body?.parentGiftId || null,
      campaignId: body?.campaignId || null,
      status: 'active',
      openedCount: 0,
      sealBrokenCount: 0,
      scratchCompletedCount: 0,
      claimedAt: null,
      createdAt: nowIso(),
    };
    store.cards.unshift(rec);
    store.events.push({ gift_id: giftId, event_name: 'gift_created', occasion_code: rec.occasionCode, template_code: rec.templateCode, personality_id: rec.personalityId || '', created_at: nowIso() });
    if (rec.parentGiftId) {
      store.events.push({ gift_id: giftId, event_name: 'gift_thank_you_created', created_at: nowIso() });
    }
    writeGiftStore(store);
    return jsonResponse({ ok: true, giftId, sharePath: `/gift/${giftId}` }, 201);
  }

  // 4. GET /api/gift/mine
  if (pathname === '/api/gift/mine' && method === 'GET') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const mine = store.cards.filter((c) => Number(c.senderUserId) === Number(u.id));
    return jsonResponse({
      cards: mine.map((c) => ({
        ...c,
        hasPin: Boolean(c.pin),
        messagePreview: String(c.message || '').slice(0, 120),
        pin: undefined,
      })),
      unlockedSeals: Array.from(new Set(mine.map((c) => c.sealCode).filter(Boolean))),
      unlockedPersonalities: Array.from(new Set(mine.map((c) => c.personalityId).filter(Boolean))),
    });
  }

  // 5. Card by ID routes (/api/gift/cards/:giftId...)
  const cardMatch = pathname.match(/^\/api\/gift\/cards\/([^/]+)(?:\/(verify-pin|event|claim|report))?$/);
  if (cardMatch) {
    const giftId = decodeURIComponent(cardMatch[1]);
    const sub = cardMatch[2];

    if (sub === 'event' && method === 'POST') {
      const card = store.cards.find((c) => c.giftId === giftId);
      if (card) {
        if (body?.eventName === 'gift_seal_broken') card.sealBrokenCount = Number(card.sealBrokenCount || 0) + 1;
        if (body?.eventName === 'gift_scratch_completed') card.scratchCompletedCount = Number(card.scratchCompletedCount || 0) + 1;
      }
      store.events.push({ gift_id: giftId, event_name: String(body?.eventName || 'event'), created_at: nowIso() });
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }

    if (sub === 'report' && method === 'POST') {
      store.reports.unshift({ id: Date.now(), gift_id: giftId, reason: String(body?.reason || 'inappropriate'), details: String(body?.details || ''), status: 'open', created_at: nowIso() });
      writeGiftStore(store);
      return jsonResponse({ ok: true }, 201);
    }

    const card = store.cards.find((c) => c.giftId === giftId);
    const formatPublic = (c: any, pinVerified: boolean) => {
      const isTimeLocked = Boolean(c.openAt && new Date(c.openAt).getTime() > Date.now());
      const hasPin = Boolean(c.pin);
      const isPinLocked = hasPin && !pinVerified;
      const locked = isTimeLocked || isPinLocked;
      const vouchers = resolveStaticVouchers(snap);
      const vMeta = !locked && c.voucherCode ? vouchers.find((v: any) => v.code.toUpperCase() === c.voucherCode.toUpperCase()) || null : null;
      return {
        ...c,
        pin: undefined,
        senderName: c.senderIdentityMode === 'anonymous' ? 'Người gửi ẩn danh · Secret Admirer' : c.senderName,
        revealSenderName: c.senderIdentityMode === 'reveal_after_open' ? c.senderName : undefined,
        cardTitle: locked ? '' : c.cardTitle,
        message: locked ? '' : c.message,
        signature: locked ? '' : c.signature,
        secretMessage: locked ? '' : c.secretMessage,
        hasSecretMessage: Boolean(c.secretMessage),
        hasPin,
        isPinLocked,
        isTimeLocked,
        attachmentImageUrl: locked ? '' : c.attachmentImageUrl,
        attachmentAudioUrl: locked ? '' : c.attachmentAudioUrl,
        attachmentVideoUrl: locked ? '' : c.attachmentVideoUrl,
        voucherCode: locked ? '' : c.voucherCode,
        voucherMeta: vMeta,
        products: locked ? [] : hydrateProducts(c.productSlugs || [], snap, state),
      };
    };

    if (!sub && method === 'GET') {
      if (!card) return jsonResponse({ error: 'Không tìm thấy thiệp quà tặng này.' }, 404);
      if (card.status !== 'active') return jsonResponse({ error: 'Thiệp quà tặng này đã bị người gửi thu hồi quyền truy cập.', status: card.status }, 410);
      card.openedCount = Number(card.openedCount || 0) + 1;
      store.events.push({ gift_id: giftId, event_name: 'gift_opened', created_at: nowIso() });
      writeGiftStore(store);
      return jsonResponse({ gift: formatPublic(card, false) });
    }

    if (sub === 'verify-pin' && method === 'POST') {
      if (!card || card.status !== 'active') return jsonResponse({ error: 'Thiệp không tồn tại.' }, 404);
      if (!card.pin || String(body?.pin || '').trim() !== card.pin) {
        return jsonResponse({ error: 'Mã PIN không chính xác.' }, 403);
      }
      return jsonResponse({ ok: true, gift: formatPublic(card, true) });
    }

    if (sub === 'claim' && method === 'POST') {
      if (!card) return jsonResponse({ ok: true, hasVoucher: true, voucherCode: 'ROARCOMBO12' });
      card.claimedAt = card.claimedAt || nowIso();
      writeGiftStore(store);
      return jsonResponse({ ok: true, hasVoucher: Boolean(card.voucherCode), voucherCode: card.voucherCode || '' });
    }

    if (!sub && method === 'PATCH') {
      const u = resolveTokenUser();
      if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
      if (!card) return jsonResponse({ error: 'Not found' }, 404);
      if (Number(card.senderUserId) !== Number(u.id) && u.role !== 'admin') return jsonResponse({ error: 'Forbidden' }, 403);
      if (body?.status) card.status = body.status;
      if (body?.clearPin) card.pin = '';
      if (body?.pin) card.pin = String(body.pin).trim();
      writeGiftStore(store);
      return jsonResponse({ ok: true, status: card.status, hasPin: Boolean(card.pin) });
    }

    if (!sub && method === 'DELETE') {
      const u = resolveTokenUser();
      if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
      if (!card) return jsonResponse({ error: 'Not found' }, 404);
      card.status = 'archived';
      card.message = '';
      card.secretMessage = '';
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 6. GIFT CALENDAR
  if (pathname === '/api/gift/calendar' && method === 'GET') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    return jsonResponse({ events: store.calendar.filter((e) => Number(e.user_id) === Number(u.id)) });
  }
  if (pathname === '/api/gift/calendar' && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const ev = {
      id: Date.now(),
      user_id: u.id,
      recipient_name: String(body?.recipientName || '').trim(),
      occasion_code: String(body?.occasionCode || 'birthday'),
      event_title: String(body?.eventTitle || '').trim(),
      event_date: String(body?.eventDate || ''),
      remind_days_before: Number(body?.remindDaysBefore || 7),
      channel: String(body?.channel || 'in_app'),
      reminders_enabled: 1,
      notes: String(body?.notes || ''),
      linked_gift_id: String(body?.linkedGiftId || ''),
      created_at: nowIso(),
    };
    store.calendar.push(ev);
    writeGiftStore(store);
    return jsonResponse({ ok: true, event: ev }, 201);
  }
  const calMatch = pathname.match(/^\/api\/gift\/calendar\/(\d+)$/);
  if (calMatch) {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const id = Number(calMatch[1]);
    if (method === 'PATCH') {
      const ev = store.calendar.find((e) => e.id === id && Number(e.user_id) === Number(u.id));
      if (ev && body?.remindersEnabled !== undefined) ev.reminders_enabled = body.remindersEnabled ? 1 : 0;
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }
    if (method === 'DELETE') {
      store.calendar = store.calendar.filter((e) => !(e.id === id && Number(e.user_id) === Number(u.id)));
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }
  }

  // 7. ADMIN GIFT CENTER FALLBACK
  if (pathname.startsWith('/api/admin/gift')) {
    const u = resolveTokenUser();
    if (!u || u.role !== 'admin') return jsonResponse({ error: 'Forbidden' }, 403);

    if (pathname === '/api/admin/gift/dashboard' && method === 'GET') {
      const totalV2 = store.cards.length;
      const openedCards = store.cards.filter((c) => Number(c.openedCount || 0) > 0).length;
      const totalOpens = store.cards.reduce((a, c) => a + Number(c.openedCount || 0), 0);
      const uniqueSenders = new Set(store.cards.map((c) => c.senderUserId || c.senderName)).size;
      const thankYouCards = store.cards.filter((c) => Boolean(c.parentGiftId)).length;
      return jsonResponse({
        kpis: {
          totalCreated: totalV2,
          totalV2,
          totalLegacy: 0,
          uniqueSenders,
          openedCards,
          totalOpens,
          openRatePct: totalV2 > 0 ? Math.round((openedCards / totalV2) * 1000) / 10 : 0,
          sealBrokenCards: store.cards.filter((c) => Number(c.sealBrokenCount || 0) > 0).length,
          scratchCards: store.cards.filter((c) => Number(c.scratchCompletedCount || 0) > 0).length,
          claimedCards: store.cards.filter((c) => Boolean(c.claimedAt)).length,
          thankYouCards,
          viralKFactor: uniqueSenders > 0 ? Math.round((thankYouCards / uniqueSenders) * 100) / 100 : 0,
          shareClicks: store.events.filter((e) => e.event_name === 'gift_share_clicked').length,
          qrDownloads: store.events.filter((e) => e.event_name === 'gift_qr_downloaded').length,
          aiGenerations: store.events.filter((e) => e.event_name === 'gift_ai_greeting_generated').length,
          productClicks: store.events.filter((e) => e.event_name === 'gift_product_clicked').length,
          addToCartCount: store.events.filter((e) => e.event_name === 'gift_add_to_cart').length,
        },
        byOccasion: [],
        byTemplate: [],
        byPersonality: [],
        recentCards: store.cards.slice(0, 60).map((c) => ({
          gift_id: c.giftId,
          sender_name: c.senderName,
          recipient_name: c.recipientName,
          occasion_code: c.occasionCode,
          template_code: c.templateCode,
          personality_id: c.personalityId,
          seal_code: c.sealCode,
          gift_mode: c.giftMode,
          voucher_code: c.voucherCode,
          status: c.status,
          opened_count: c.openedCount,
          seal_broken_count: c.sealBrokenCount,
          claimed_at: c.claimedAt,
          created_at: c.createdAt,
        })),
        occasions: store.occasions,
        templates: store.templates,
        waxSeals: store.waxSeals,
        greetingLibrary: store.greetingLibrary,
        campaigns: store.campaigns,
        featureFlags: Object.entries(store.featureFlags).map(([flag_key, enabled]) => ({
          flag_key,
          enabled: enabled ? 1 : 0,
          description_vi: flag_key,
          description_en: flag_key,
        })),
        auditLogs: store.auditLogs,
        reports: store.reports,
      });
    }

    const flagMatch = pathname.match(/^\/api\/admin\/gift\/feature-flags\/([^/]+)$/);
    if (flagMatch && method === 'PATCH') {
      const key = flagMatch[1] as keyof GiftFeatureFlags;
      (store.featureFlags as any)[key] = Boolean(body?.enabled);
      store.auditLogs.unshift({ id: Date.now(), actor_email: u.email, module_code: 'G22', action: 'toggle_feature_flag', target_id: key, created_at: nowIso() });
      writeGiftStore(store);
      return jsonResponse({ ok: true, flag_key: key, enabled: Boolean(body?.enabled) });
    }

    const occMatch = pathname.match(/^\/api\/admin\/gift\/occasions(?:\/([^/]+))?$/);
    if (occMatch) {
      if (method === 'POST') {
        const code = String(body?.code || '').toLowerCase().replace(/[^a-z0-9_]/g, '_');
        store.occasions.push({ id: Date.now(), code, name_vi: body?.name_vi, name_en: body?.name_en || body?.name_vi, occasion_group: body?.occasion_group || 'celebration', default_template_code: 'black_gold', default_seal_code: 'roar_logo', sort_order: Number(body?.sort_order || 50), is_active: 1 });
        writeGiftStore(store);
        return jsonResponse({ ok: true, code }, 201);
      }
      if (method === 'PATCH' && occMatch[1]) {
        const item = store.occasions.find((o) => o.code === occMatch[1]);
        if (item && body?.is_active !== undefined) item.is_active = body.is_active ? 1 : 0;
        writeGiftStore(store);
        return jsonResponse({ ok: true });
      }
    }

    const tplMatch = pathname.match(/^\/api\/admin\/gift\/templates\/([^/]+)$/);
    if (tplMatch && method === 'PATCH') {
      const item = store.templates.find((t) => t.code === tplMatch[1]);
      if (item) {
        if (body?.is_active !== undefined) item.is_active = Boolean(body.is_active);
        if (body?.is_special !== undefined) item.is_special = Boolean(body.is_special);
      }
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }

    const sealMatch = pathname.match(/^\/api\/admin\/gift\/wax-seals\/([^/]+)$/);
    if (sealMatch && method === 'PATCH') {
      const item = store.waxSeals.find((s) => s.code === sealMatch[1]);
      if (item && body?.is_active !== undefined) item.is_active = body.is_active ? 1 : 0;
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }

    if (pathname === '/api/admin/gift/greetings' && method === 'POST') {
      store.greetingLibrary.unshift({ id: Date.now(), ...body, is_active: 1 });
      writeGiftStore(store);
      return jsonResponse({ ok: true }, 201);
    }

    const greetDelMatch = pathname.match(/^\/api\/admin\/gift\/greetings\/(\d+)$/);
    if (greetDelMatch && method === 'DELETE') {
      store.greetingLibrary = store.greetingLibrary.filter((g) => g.id !== Number(greetDelMatch[1]));
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }

    const campMatch = pathname.match(/^\/api\/admin\/gift\/campaigns(?:\/([^/]+))?$/);
    if (campMatch) {
      if (method === 'POST') {
        store.campaigns.unshift({ id: Date.now(), ...body, usage_count: 0, is_active: 1 });
        writeGiftStore(store);
        return jsonResponse({ ok: true }, 201);
      }
      if (method === 'PATCH' && campMatch[1]) {
        const c = store.campaigns.find((x) => x.campaign_code === campMatch[1]);
        if (c && body?.is_active !== undefined) c.is_active = body.is_active ? 1 : 0;
        writeGiftStore(store);
        return jsonResponse({ ok: true });
      }
    }

    const modCardMatch = pathname.match(/^\/api\/admin\/gift\/cards\/([^/]+)$/);
    if (modCardMatch && method === 'PATCH') {
      const c = store.cards.find((x) => x.giftId === modCardMatch[1]);
      if (c && body?.status) c.status = body.status;
      writeGiftStore(store);
      return jsonResponse({ ok: true });
    }
  }

  return null;
}
