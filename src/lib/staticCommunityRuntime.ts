/**
 * Static runtime fallback for Community, Member Avatars, Daily Quests,
 * Cafe QR Arena, and Ops POS/Smart-Reorder routes so static deployments
 * (roarcoffee.vn on Vercel/Cloudflare/Netlify) work 100% identically to Express+SQLite.
 */

const COMMUNITY_STORAGE_KEY = 'roar_static_community_v1';

export interface StaticCommunityUser {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'b2b_partner' | 'admin';
  memberCode: string;
  tier: string;
  avatarUrl?: string;
  bio?: string;
  city?: string;
  points?: number;
  createdAt: string;
}

export interface StaticCommunityContext {
  pathname: string;
  method: string;
  searchParams: URLSearchParams;
  body: any;
  headers: Headers;
  state: any;
  snap: any;
  resolveTokenUser: () => StaticCommunityUser | null;
  writeState: () => void;
  jsonResponse: (data: any, status?: number) => Response;
  awardPoints: (user: StaticCommunityUser, points: number, descVi: string, descEn: string, source?: any) => void;
}

interface CommunityPostRec {
  id: number;
  userId: number | null;
  authorName: string;
  authorAvatarUrl: string;
  authorTier: string;
  authorRole: string;
  city: string;
  brewMethod: string;
  ratio: string;
  tempC: string;
  brewTime: string;
  captionVi: string;
  captionEn: string;
  imageUrl: string;
  productSlug: string;
  productNameVi: string;
  productNameEn: string;
  pairingSlug: string;
  pairingNameVi: string;
  pairingNameEn: string;
  hearts: number;
  createdAt: string;
}

interface CommunityCommentRec {
  id: number;
  post_id: number;
  user_id: number | null;
  author_name: string;
  author_avatar_url: string;
  author_role: string;
  author_tier: string;
  content: string;
  created_at: string;
}

interface QaAnswerRec {
  id: number;
  question_id: number;
  user_id: number | null;
  author_name: string;
  author_avatar_url: string;
  author_role: string;
  author_tier: string;
  is_official_roaster: number;
  body: string;
  helpful_count: number;
  created_at: string;
}

interface QaQuestionRec {
  id: number;
  user_id: number | null;
  product_slug: string;
  category: string;
  author_name: string;
  author_avatar_url: string;
  author_tier: string;
  title: string;
  body: string;
  created_at: string;
  answers: QaAnswerRec[];
}

interface CommunityEventRec {
  id: number;
  slug: string;
  title_vi: string;
  title_en: string;
  subtitle_vi: string;
  subtitle_en: string;
  event_type: string;
  city: string;
  venue_vi: string;
  venue_en: string;
  event_date: string;
  event_time: string;
  capacity: number;
  points_reward: number;
  image_url: string;
  rsvps: Array<{
    userId: number;
    fullName: string;
    ticketCode: string;
    guestsCount: number;
    note: string;
    createdAt: string;
  }>;
}

interface CommunityStore {
  posts: CommunityPostRec[];
  postLikes: Record<string, boolean>; // `${postId}:${userId}`
  comments: CommunityCommentRec[];
  questions: QaQuestionRec[];
  helpfulVotes: Record<string, boolean>; // `${answerId}:${userId}`
  follows: Record<string, boolean>; // `${followerId}:${followingId}`
  events: CommunityEventRec[];
  dailyPostRewards: Record<string, boolean>; // `${userId}:${YYYY-MM-DD}`
  quests: Record<string, { completedKeys: string[]; claimedAt?: string }>; // `${userId}:${YYYY-MM-DD}`
  arenaRooms: Array<{
    code: string;
    title: string;
    venueName: string;
    gameKey: string;
    hostName: string;
    hostUserId: number | null;
    prizeText: string;
    status: 'open' | 'closed';
    createdAt: string;
    entries: Array<{
      id: number;
      playerName: string;
      userId: number | null;
      score: number;
      updatedAt: string;
    }>;
  }>;
}

function nowSql(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultCommunityStore(): CommunityStore {
  return {
    posts: [
      {
        id: 101,
        userId: 2,
        authorName: 'Nguyễn Minh Quân',
        authorAvatarUrl: '',
        authorTier: 'ROAR Reserve',
        authorRole: 'customer',
        city: 'TP. Hồ Chí Minh',
        brewMethod: 'Phin',
        ratio: '25g / 90ml',
        tempC: '93°C',
        brewTime: '4:10',
        captionVi:
          'Sáng thứ Hai không thể thiếu một ly Phin Truyền Thống ủ nở 45 giây. Lớp crema sánh nâu cánh gián, hậu vị cacao kéo dài cùng vài hạt Macca Đắk Lắk rang mộc giòn tan!',
        captionEn:
          'Monday ritual with Traditional Phin and a 45s bloom. Thick mahogany body, dark cacao finish paired with crunchy Dak Lak Macadamia nuts!',
        imageUrl: '/assets/journal/journal_sua_da_culture.jpg',
        productSlug: 'roar-phin-traditional',
        productNameVi: 'ROAR Phin Truyền Thống (Sư Tử)',
        productNameEn: 'ROAR Traditional Phin (Lion)',
        pairingSlug: 'roar-macca-dak-lak',
        pairingNameVi: 'Hạt Macca Đắk Lắk Nứt Vỏ',
        pairingNameEn: 'Dak Lak Cracked Macadamia',
        hearts: 48,
        createdAt: '2026-12-03 07:45:00',
      },
      {
        id: 102,
        userId: 1,
        authorName: 'ROAR Head Roaster',
        authorAvatarUrl: '',
        authorTier: 'ROAR Reserve',
        authorRole: 'admin',
        city: 'Đà Lạt · Lâm Đồng',
        brewMethod: 'Pour-Over V60',
        ratio: '15g / 240ml',
        tempC: '92°C',
        brewTime: '2:45',
        captionVi:
          'Thử mẻ Cầu Đất Arabica rang sáng mới ra lò sáng nay: hương hoa nhài, cam vàng và mật ong rừng bung tỏa cực sạch ở nhiệt độ 92°C. Rót 3 nhịp 45ml - 105ml - 90ml nhé cả nhà!',
        captionEn:
          'Dialing in this morning’s fresh Cau Dat Arabica light roast: jasmine, sweet citrus, and wild honey shine at 92°C with a 3-pour 45ml-105ml-90ml recipe!',
        imageUrl: '/assets/journal/journal_pourover_craft.jpg',
        productSlug: 'roar-signature-reserve',
        productNameVi: 'ROAR Signature Reserve (Báo Đen)',
        productNameEn: 'ROAR Signature Reserve (Black Panther)',
        pairingSlug: 'roar-hat-dieu-rang-cui',
        pairingNameVi: 'Hạt Điều Bình Phước Rang Củi',
        pairingNameEn: 'Wood-Roasted Binh Phuoc Cashews',
        hearts: 63,
        createdAt: '2026-12-02 09:15:00',
      },
      {
        id: 103,
        userId: null,
        authorName: 'Trần Khánh Linh',
        authorAvatarUrl: '',
        authorTier: 'ROAR Gold',
        authorRole: 'customer',
        city: 'Hà Nội',
        brewMethod: 'Espresso',
        ratio: '18g / 36ml',
        tempC: '93°C',
        brewTime: '0:28',
        captionVi:
          'Chiết xuất double shot ROAR Espresso Gold ở 9 bar: lớp crema dày mượt màu hổ phách, pha Iced Latte không đường mà vẫn ngọt hậu caramel tự nhiên.',
        captionEn:
          'Pulling a 9-bar double shot of ROAR Espresso Gold: syrupy tiger-stripe crema that makes an unsweetened iced latte taste naturally caramel-sweet.',
        imageUrl: '/assets/journal/journal_espresso_crema.jpg',
        productSlug: 'roar-espresso-gold',
        productNameVi: 'ROAR Espresso Gold (Đại Bàng)',
        productNameEn: 'ROAR Espresso Gold (Eagle)',
        pairingSlug: 'roar-cacao-dak-lak',
        pairingNameVi: 'Bột Cacao Nguyên Chất Đắk Lắk',
        pairingNameEn: 'Pure Dak Lak Cacao Powder',
        hearts: 39,
        createdAt: '2026-12-01 08:20:00',
      },
      {
        id: 104,
        userId: null,
        authorName: 'Lê Hoàng Nam',
        authorAvatarUrl: '',
        authorTier: 'ROAR Gold',
        authorRole: 'customer',
        city: 'Đà Nẵng',
        brewMethod: 'Cold Brew',
        ratio: '65g / 650ml',
        tempC: '4°C',
        brewTime: '14:00h',
        captionVi:
          'Ủ lạnh 14 tiếng bằng bình thủy tinh, thêm 2 lát cam vàng sấy: uống cực êm bụng buổi chiều nắng, thơm mát không hề gắt vị.',
        captionEn:
          '14-hour glass carafe cold brew with two orange slices: super smooth afternoon refresher with zero bitterness.',
        imageUrl: '/assets/journal/journal_coldbrew_summer.jpg',
        productSlug: 'roar-espresso-fox',
        productNameVi: 'ROAR Espresso (Cáo)',
        productNameEn: 'ROAR Espresso (Fox)',
        pairingSlug: '',
        pairingNameVi: '',
        pairingNameEn: '',
        hearts: 27,
        createdAt: '2026-11-30 14:30:00',
      },
    ],
    postLikes: {},
    comments: [
      {
        id: 201,
        post_id: 101,
        user_id: 1,
        author_name: 'ROAR Head Roaster',
        author_avatar_url: '',
        author_role: 'admin',
        author_tier: 'ROAR Reserve',
        content: 'Tỷ lệ 25g/90ml với nhiệt 93°C là chuẩn vàng cho dòng Phin Sư Tử luôn anh Quân ơi! Ủ 45 giây giúp crema dày và hậu ngọt cacao rõ nhất.',
        created_at: '2026-12-03 08:05:00',
      },
    ],
    questions: [
      {
        id: 301,
        user_id: 2,
        product_slug: 'roar-phin-traditional',
        category: 'brewing',
        author_name: 'Nguyễn Minh Quân',
        author_avatar_url: '',
        author_tier: 'ROAR Reserve',
        title: 'Pha Phin Sư Tử để uống cà phê sữa đá nên chọn độ xay nào và ủ bao nhiêu giây?',
        body: 'Mình dùng phin nhôm 25g, muốn cà phê nhỏ giọt chậm vừa phải, đậm thơm socola nhưng không bị khét hay đắng gắt.',
        created_at: '2026-12-02 10:00:00',
        answers: [
          {
            id: 401,
            question_id: 301,
            user_id: 1,
            author_name: 'ROAR Head Roaster',
            author_avatar_url: '',
            author_role: 'admin',
            author_tier: 'ROAR Reserve',
            is_official_roaster: 1,
            body: 'Bạn chọn cỡ xay Phin (Medium-Coarse ~700–800µm), tráng phin nước nóng, rót 30ml nước 92–93°C ủ nở 45 giây rồi châm thêm 60ml. Tốc độ chuẩn khoảng 1 giọt/giây trong 4 phút là ra ly sữa đá sánh mịn, ngọt hậu cacao!',
            helpful_count: 19,
            created_at: '2026-12-02 10:25:00',
          },
        ],
      },
      {
        id: 302,
        user_id: null,
        product_slug: 'roar-espresso-gold',
        category: 'storage',
        author_name: 'Phạm Thu Hà',
        author_avatar_url: '',
        author_tier: 'ROAR Gold',
        title: 'Hạt ROAR Espresso Gold mới rang sau khi mở túi van một chiều bảo quản bao lâu ngon nhất?',
        body: 'Nhà mình uống khoảng 2 ly mỗi sáng, mua túi 500g không biết nên chia hũ kín hay để nguyên túi zip van một chiều?',
        created_at: '2026-12-01 15:10:00',
        answers: [
          {
            id: 402,
            question_id: 302,
            user_id: 1,
            author_name: 'ROAR Head Roaster',
            author_avatar_url: '',
            author_role: 'admin',
            author_tier: 'ROAR Reserve',
            is_official_roaster: 1,
            body: 'Cứ giữ nguyên trong túi van một chiều chính hãng ROAR, ép nhẹ hết không khí ra rồi kéo kín zip, để nơi khô thoáng tránh nắng. Hạt giữ đỉnh hương thơm trong 4–6 tuần sau khi mở túi (tuyệt đối không cất tủ lạnh để tránh hút ẩm và ám mùi).',
            helpful_count: 14,
            created_at: '2026-12-01 15:40:00',
          },
        ],
      },
    ],
    helpfulVotes: {},
    follows: {},
    events: [
      {
        id: 501,
        slug: 'cupping-cau-dat-harvest-2026',
        title_vi: 'Public Cupping · Thử Nếm Mùa Vụ Cầu Đất & Honey Đắk Lắk',
        title_en: 'Public Cupping · Cau Dat & Dak Lak Honey Harvest Tasting',
        subtitle_vi: 'Trải nghiệm thử nếm chuẩn SCA 6 dòng Specialty mới nhất trực tiếp cùng Head Roaster ROAR.',
        subtitle_en: 'Experience an SCA-protocol tasting of 6 freshly roasted specialty micro-lots with ROAR Head Roaster.',
        event_type: 'cupping',
        city: 'TP. Hồ Chí Minh',
        venue_vi: 'ROAR Flagship Tasting Lab · Quận 1, TP.HCM',
        venue_en: 'ROAR Flagship Tasting Lab · District 1, HCMC',
        event_date: '2026-12-19',
        event_time: '09:30 - 11:30',
        capacity: 24,
        points_reward: 50,
        image_url: '/assets/journal/journal_pourover_craft.jpg',
        rsvps: [
          { userId: 2, fullName: 'Nguyễn Minh Quân', ticketCode: 'ROAR-EVT-501882', guestsCount: 1, note: '', createdAt: '2026-12-01 10:00:00' },
        ],
      },
      {
        id: 502,
        slug: 'workshop-phin-latte-art',
        title_vi: 'Workshop Pha Phin Đậm Vị & Sữa Đá Chuẩn Quán Tại Nhà',
        title_en: 'Home Phin Brewing & Barista Iced Milk Coffee Workshop',
        subtitle_vi: 'Học cách canh nhiệt độ, tỉ lệ ủ nở và đánh bọt cà phê muối mịn chuẩn ROAR Lounge.',
        subtitle_en: 'Master water temperature, bloom timing, and silky salted-cream foam at home.',
        event_type: 'workshop',
        city: 'Hà Nội',
        venue_vi: 'ROAR Tasting Corner · Hoàn Kiếm, Hà Nội',
        venue_en: 'ROAR Tasting Corner · Hoan Kiem, Hanoi',
        event_date: '2026-12-26',
        event_time: '14:30 - 16:30',
        capacity: 20,
        points_reward: 40,
        image_url: '/assets/journal/journal_sua_da_culture.jpg',
        rsvps: [],
      },
      {
        id: 503,
        slug: 'roar-online-brew-live-session',
        title_vi: 'Livestream Hỏi Đáp Rang Xay & Bốc Thăm Quà Tặng Hội Viên',
        title_en: 'Live Roaster Q&A & Member Giveaway Stream',
        subtitle_vi: 'Giao lưu trực tuyến cách chỉnh máy pha Espresso tại nhà + săn mã giảm giá độc quyền.',
        subtitle_en: 'Interactive live session on home Espresso dial-in plus exclusive member vouchers.',
        event_type: 'livestream',
        city: 'Online Toàn Quốc',
        venue_vi: 'Trực tuyến trên ROAR Community & Fanpage',
        venue_en: 'Online via ROAR Community & Official Stream',
        event_date: '2027-01-03',
        event_time: '20:00 - 21:15',
        capacity: 200,
        points_reward: 25,
        image_url: '/assets/journal/journal_espresso_crema.jpg',
        rsvps: [],
      },
      {
        id: 504,
        slug: 'roastery-open-day-dak-lak',
        title_vi: 'Roastery Open Day · Tham Quan Xưởng Rang & Hạt Dinh Dưỡng',
        title_en: 'Roastery Open Day · Drum Roaster & Highland Nuts Tour',
        subtitle_vi: 'Trực tiếp xem quy trình rang Hot-Air, tách vỏ Macca và thưởng thức Cold Brew miễn phí.',
        subtitle_en: 'Watch live drum roasting, Macadamia sorting, and enjoy complimentary Cold Brew flights.',
        event_type: 'meetup',
        city: 'Đắk Lắk',
        venue_vi: 'Xưởng Rang ROAR COFFEE® · Buôn Ma Thuột',
        venue_en: 'ROAR COFFEE® Roastery · Buon Ma Thuot',
        event_date: '2027-01-10',
        event_time: '08:30 - 11:30',
        capacity: 30,
        points_reward: 80,
        image_url: '/assets/journal/journal_coldbrew_summer.jpg',
        rsvps: [],
      },
    ],
    dailyPostRewards: {},
    quests: {},
    arenaRooms: [
      {
        code: 'ROARQ1',
        title: 'Đấu Trường Cà Phê Sáng Quận 1',
        venueName: 'ROAR Flagship Café · TP.HCM',
        gameKey: 'roar_suika_drop',
        hostName: 'ROAR Barista',
        hostUserId: 1,
        prizeText: 'Top 1 tặng 1 Ly Cold Brew Cam Sả + 100 điểm ROAR',
        status: 'open',
        createdAt: '2026-12-03 08:00:00',
        entries: [
          { id: 1, playerName: 'Minh Quân', userId: 2, score: 1840, updatedAt: '2026-12-03 08:30:00' },
          { id: 2, playerName: 'Khánh Linh', userId: null, score: 1520, updatedAt: '2026-12-03 08:42:00' },
        ],
      },
    ],
  };
}

function readCommunityStore(): CommunityStore {
  try {
    const raw = window.localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const defaults = getDefaultCommunityStore();
      return {
        posts: Array.isArray(parsed.posts) && parsed.posts.length > 0 ? parsed.posts : defaults.posts,
        postLikes: parsed.postLikes && typeof parsed.postLikes === 'object' ? parsed.postLikes : {},
        comments: Array.isArray(parsed.comments) ? parsed.comments : defaults.comments,
        questions: Array.isArray(parsed.questions) && parsed.questions.length > 0 ? parsed.questions : defaults.questions,
        helpfulVotes: parsed.helpfulVotes && typeof parsed.helpfulVotes === 'object' ? parsed.helpfulVotes : {},
        follows: parsed.follows && typeof parsed.follows === 'object' ? parsed.follows : {},
        events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : defaults.events,
        dailyPostRewards: parsed.dailyPostRewards && typeof parsed.dailyPostRewards === 'object' ? parsed.dailyPostRewards : {},
        quests: parsed.quests && typeof parsed.quests === 'object' ? parsed.quests : {},
        arenaRooms: Array.isArray(parsed.arenaRooms) && parsed.arenaRooms.length > 0 ? parsed.arenaRooms : defaults.arenaRooms,
      };
    }
  } catch {
    // fallback to defaults
  }
  return getDefaultCommunityStore();
}

function writeCommunityStore(store: CommunityStore): boolean {
  try {
    window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    // QuotaExceededError protection: trim oldest embedded base64 images on older posts and retry
    try {
      const trimmed: CommunityStore = {
        ...store,
        posts: store.posts.slice(0, 35).map((p, idx) =>
          idx >= 12 && p.imageUrl.startsWith('data:image/')
            ? { ...p, imageUrl: '/assets/journal/journal_sua_da_culture.jpg' }
            : p
        ),
      };
      window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(trimmed));
      return true;
    } catch {
      return false;
    }
  }
}

function sanitizeImageDataUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) {
    // Limit static data URL size (~1.5MB base64)
    if (s.length <= 2_100_000) return s;
  }
  return '';
}

function buildProductLookup(state: any, snap: any): Map<string, any> {
  const map = new Map<string, any>();
  const baseProducts = Array.isArray(snap?.tables?.products) ? snap.tables.products : [];
  const created = Array.isArray(state?.createdProducts) ? state.createdProducts : [];
  const all = [...baseProducts, ...created];
  for (const p of all) {
    if (!p?.slug) continue;
    const overlay = state?.productsOverlay?.[p.id] || {};
    const merged = { ...p, ...overlay };
    let variants: any[] = [];
    try {
      variants = Array.isArray(merged.variants)
        ? merged.variants
        : JSON.parse(merged.variants_json || '[]');
    } catch {
      variants = [];
    }
    const v0 = variants[0] || {};
    map.set(String(merged.slug), {
      productId: Number(merged.id || 0),
      slug: String(merged.slug),
      sku: String(merged.sku || ''),
      nameVi: String(merged.name_vi || merged.slug),
      nameEn: String(merged.name_en || merged.name_vi || merged.slug),
      variantLabel: String(v0.label_vi || v0.label || '250g'),
      priceVnd: Number(v0.price_vnd || merged.base_price_vnd || 195000),
      priceUsd: Number(v0.price_usd || merged.base_price_usd || 9),
      imageKey: String(merged.image_key || merged.image_url || ''),
      category: merged.category || 'roasted_ground',
    });
  }
  return map;
}

export function handleStaticCommunityFallback(ctx: StaticCommunityContext): Response | null {
  const { pathname, method, searchParams, body, state, snap, resolveTokenUser, writeState, jsonResponse, awardPoints } = ctx;

  // 1. Account Avatar Upload & Remove
  if (pathname === '/api/account/avatar' && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Vui lòng đăng nhập để cập nhật ảnh đại diện.' }, 401);
    const cleanDataUrl = sanitizeImageDataUrl(body?.imageDataUrl);
    if (!cleanDataUrl) {
      return jsonResponse({ error: 'Định dạng ảnh không hợp lệ hoặc vượt dung lượng cho phép.' }, 400);
    }
    u.avatarUrl = cleanDataUrl;
    writeState();

    // Propagate avatar into user's existing community posts/comments/Q&A
    const cStore = readCommunityStore();
    cStore.posts = cStore.posts.map((p) => (p.userId === u.id ? { ...p, authorAvatarUrl: cleanDataUrl } : p));
    cStore.comments = cStore.comments.map((c) => (c.user_id === u.id ? { ...c, author_avatar_url: cleanDataUrl } : c));
    cStore.questions = cStore.questions.map((q) => ({
      ...q,
      author_avatar_url: q.user_id === u.id ? cleanDataUrl : q.author_avatar_url,
      answers: q.answers.map((a) => (a.user_id === u.id ? { ...a, author_avatar_url: cleanDataUrl } : a)),
    }));
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, avatarUrl: cleanDataUrl });
  }

  if (pathname === '/api/account/avatar' && method === 'DELETE') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    u.avatarUrl = '';
    writeState();
    const cStore = readCommunityStore();
    cStore.posts = cStore.posts.map((p) => (p.userId === u.id ? { ...p, authorAvatarUrl: '' } : p));
    cStore.comments = cStore.comments.map((c) => (c.user_id === u.id ? { ...c, author_avatar_url: '' } : c));
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, avatarUrl: '' });
  }

  // 2. Community Brew Posts Feed
  if (pathname === '/api/community/posts' && method === 'GET') {
    const me = resolveTokenUser();
    const cStore = readCommunityStore();
    const prodMap = buildProductLookup(state, snap);
    const limit = Math.min(60, Math.max(1, Number(searchParams.get('limit') || 40)));
    const methodFilter = String(searchParams.get('method') || '').trim();

    const usersById = new Map<number, StaticCommunityUser>();
    for (const usr of state.users || []) usersById.set(usr.id, usr);

    const hydrated = cStore.posts
      .filter((p) => !methodFilter || methodFilter === 'all' || p.brewMethod === methodFilter)
      .slice(0, limit)
      .map((p) => {
        const owner = p.userId ? usersById.get(p.userId) : undefined;
        const commentsCount = cStore.comments.filter((c) => c.post_id === p.id).length;
        const likedByMe = me ? Boolean(cStore.postLikes[`${p.id}:${me.id}`]) : false;
        return {
          ...p,
          authorAvatarUrl: owner?.avatarUrl || p.authorAvatarUrl || '',
          productShop: p.productSlug ? prodMap.get(p.productSlug) || null : null,
          pairingShop: p.pairingSlug ? prodMap.get(p.pairingSlug) || null : null,
          likedByMe,
          commentsCount,
        };
      });

    return jsonResponse({ posts: hydrated });
  }

  if (pathname === '/api/community/posts' && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Vui lòng đăng nhập tài khoản ROAR để đăng bài.' }, 401);

    const caption = String(body?.caption || '').trim().slice(0, 800);
    if (caption.length < 5) {
      return jsonResponse({ error: 'Vui lòng nhập cảm nhận tối thiểu 5 ký tự.' }, 400);
    }
    const prodMap = buildProductLookup(state, snap);
    const productSlug = String(body?.productSlug || '').trim();
    const pairingSlug = String(body?.pairingSlug || '').trim();
    const mainProd = productSlug ? prodMap.get(productSlug) : null;
    const pairProd = pairingSlug ? prodMap.get(pairingSlug) : null;

    const uploadedDataUrl = sanitizeImageDataUrl(body?.photoDataUrl);
    const fallbackImg = String(body?.fallbackImageUrl || '').trim();
    const safeFallback =
      fallbackImg.startsWith('/') || fallbackImg.startsWith('data:image/')
        ? fallbackImg
        : '/assets/journal/journal_sua_da_culture.jpg';
    const finalImageUrl = uploadedDataUrl || safeFallback;

    const cStore = readCommunityStore();
    const nextId = Math.max(200, ...cStore.posts.map((p) => p.id)) + 1;
    const newPost: CommunityPostRec = {
      id: nextId,
      userId: u.id,
      authorName: u.fullName || 'ROAR Member',
      authorAvatarUrl: u.avatarUrl || '',
      authorTier: u.tier || 'ROAR Member',
      authorRole: u.role || 'customer',
      city: String(body?.city || u.city || 'TP. Hồ Chí Minh').trim().slice(0, 80) || 'TP. Hồ Chí Minh',
      brewMethod: String(body?.brewMethod || 'Phin').trim().slice(0, 40) || 'Phin',
      ratio: String(body?.ratio || '25g / 90ml').trim().slice(0, 40) || '25g / 90ml',
      tempC: String(body?.tempC || '93°C').trim().slice(0, 20) || '93°C',
      brewTime: String(body?.brewTime || '4:00').trim().slice(0, 20) || '4:00',
      captionVi: caption,
      captionEn: caption,
      imageUrl: finalImageUrl,
      productSlug: mainProd?.slug || productSlug,
      productNameVi: mainProd?.nameVi || '',
      productNameEn: mainProd?.nameEn || '',
      pairingSlug: pairProd?.slug || pairingSlug,
      pairingNameVi: pairProd?.nameVi || '',
      pairingNameEn: pairProd?.nameEn || '',
      hearts: 1,
      createdAt: nowSql(),
    };

    cStore.posts.unshift(newPost);
    cStore.postLikes[`${nextId}:${u.id}`] = true;

    const rewardKey = `${u.id}:${todayKey()}`;
    let pointsAwarded = 0;
    if (!cStore.dailyPostRewards[rewardKey]) {
      cStore.dailyPostRewards[rewardKey] = true;
      pointsAwarded = 30;
      awardPoints(
        u,
        30,
        'Thưởng đăng bài Khoe Ly Sáng Cộng Đồng ROAR',
        'Daily ROAR Community Morning Brew Post Bonus',
        'community'
      );
      writeState();
    }

    const saved = writeCommunityStore(cStore);
    if (!saved) {
      return jsonResponse({ error: 'Bộ nhớ trình duyệt đã đầy, hãy chọn ảnh nhỏ hơn một chút nhé.' }, 400);
    }

    return jsonResponse(
      {
        ok: true,
        post: {
          ...newPost,
          productShop: mainProd || null,
          pairingShop: pairProd || null,
          likedByMe: true,
          commentsCount: 0,
        },
        pointsAwarded,
      },
      201
    );
  }

  // 3. Like Post
  const likeMatch = pathname.match(/^\/api\/community\/posts\/(\d+)\/like$/);
  if (likeMatch && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const postId = Number(likeMatch[1]);
    const cStore = readCommunityStore();
    const post = cStore.posts.find((p) => p.id === postId);
    if (!post) return jsonResponse({ error: 'Post not found' }, 404);
    const key = `${postId}:${u.id}`;
    if (cStore.postLikes[key]) {
      delete cStore.postLikes[key];
      post.hearts = Math.max(0, post.hearts - 1);
      writeCommunityStore(cStore);
      return jsonResponse({ ok: true, liked: false, hearts: post.hearts });
    }
    cStore.postLikes[key] = true;
    post.hearts += 1;
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, liked: true, hearts: post.hearts });
  }

  // 4. Post Comments GET / POST
  const commentMatch = pathname.match(/^\/api\/community\/posts\/(\d+)\/comments$/);
  if (commentMatch && method === 'GET') {
    const postId = Number(commentMatch[1]);
    const cStore = readCommunityStore();
    const comments = cStore.comments.filter((c) => c.post_id === postId);
    return jsonResponse({ comments });
  }

  if (commentMatch && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const postId = Number(commentMatch[1]);
    const content = String(body?.content || '').trim().slice(0, 500);
    if (content.length < 2) return jsonResponse({ error: 'Nội dung bình luận quá ngắn.' }, 400);
    const cStore = readCommunityStore();
    const newComment: CommunityCommentRec = {
      id: Date.now(),
      post_id: postId,
      user_id: u.id,
      author_name: u.fullName || 'ROAR Member',
      author_avatar_url: u.avatarUrl || '',
      author_role: u.role || 'customer',
      author_tier: u.tier || 'ROAR Member',
      content,
      created_at: nowSql(),
    };
    cStore.comments.push(newComment);
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, comment: newComment }, 201);
  }

  // 5. Q&A Hub GET / POST
  if (pathname === '/api/community/qa' && method === 'GET') {
    const me = resolveTokenUser();
    const cStore = readCommunityStore();
    const productSlug = String(searchParams.get('productSlug') || '').trim();
    const category = String(searchParams.get('category') || '').trim();

    const filtered = cStore.questions
      .filter((q) => (!productSlug || q.product_slug === productSlug) && (!category || category === 'all' || q.category === category))
      .map((q) => ({
        ...q,
        answers: q.answers.map((a) => ({
          ...a,
          votedHelpful: me ? Boolean(cStore.helpfulVotes[`${a.id}:${me.id}`]) : false,
        })),
      }));
    return jsonResponse({ questions: filtered });
  }

  if (pathname === '/api/community/qa' && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Vui lòng đăng nhập để đặt câu hỏi.' }, 401);
    const title = String(body?.title || '').trim().slice(0, 220);
    const qBody = String(body?.body || '').trim().slice(0, 1200);
    if (title.length < 6) return jsonResponse({ error: 'Tiêu đề câu hỏi cần ít nhất 6 ký tự.' }, 400);
    const cStore = readCommunityStore();
    const nextId = Math.max(400, ...cStore.questions.map((q) => q.id)) + 1;
    const question: QaQuestionRec = {
      id: nextId,
      user_id: u.id,
      product_slug: String(body?.productSlug || '').trim(),
      category: String(body?.category || 'brewing').trim(),
      author_name: u.fullName || 'ROAR Member',
      author_avatar_url: u.avatarUrl || '',
      author_tier: u.tier || 'ROAR Member',
      title,
      body: qBody,
      created_at: nowSql(),
      answers: [],
    };
    cStore.questions.unshift(question);
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, question }, 201);
  }

  const qaAnsMatch = pathname.match(/^\/api\/community\/qa\/(\d+)\/answers$/);
  if (qaAnsMatch && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Vui lòng đăng nhập để trả lời.' }, 401);
    const qId = Number(qaAnsMatch[1]);
    const ansBody = String(body?.body || '').trim().slice(0, 1200);
    if (ansBody.length < 4) return jsonResponse({ error: 'Câu trả lời quá ngắn.' }, 400);
    const cStore = readCommunityStore();
    const q = cStore.questions.find((item) => item.id === qId);
    if (!q) return jsonResponse({ error: 'Question not found' }, 404);
    const answer: QaAnswerRec = {
      id: Date.now(),
      question_id: qId,
      user_id: u.id,
      author_name: u.fullName || 'ROAR Member',
      author_avatar_url: u.avatarUrl || '',
      author_role: u.role || 'customer',
      author_tier: u.tier || 'ROAR Member',
      is_official_roaster: u.role === 'admin' ? 1 : 0,
      body: ansBody,
      helpful_count: 0,
      created_at: nowSql(),
    };
    q.answers.push(answer);
    awardPoints(u, 10, 'Thưởng đóng góp câu trả lời cộng đồng ROAR', 'ROAR Community Q&A Answer Bonus', 'community');
    writeState();
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, answer, pointsAwarded: 10 }, 201);
  }

  const qaHelpfulMatch = pathname.match(/^\/api\/community\/qa\/answers\/(\d+)\/helpful$/);
  if (qaHelpfulMatch && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Unauthorized' }, 401);
    const ansId = Number(qaHelpfulMatch[1]);
    const cStore = readCommunityStore();
    let targetAns: QaAnswerRec | null = null;
    for (const q of cStore.questions) {
      const found = q.answers.find((a) => a.id === ansId);
      if (found) {
        targetAns = found;
        break;
      }
    }
    if (!targetAns) return jsonResponse({ error: 'Answer not found' }, 404);
    const key = `${ansId}:${u.id}`;
    if (cStore.helpfulVotes[key]) {
      delete cStore.helpfulVotes[key];
      targetAns.helpful_count = Math.max(0, targetAns.helpful_count - 1);
      writeCommunityStore(cStore);
      return jsonResponse({ ok: true, voted: false, helpfulCount: targetAns.helpful_count });
    }
    cStore.helpfulVotes[key] = true;
    targetAns.helpful_count += 1;
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, voted: true, helpfulCount: targetAns.helpful_count });
  }

  // 6. Public Member Profile (Strictly NO PII!) & Follow
  const memberMatch = pathname.match(/^\/api\/community\/members\/(\d+)$/);
  if (memberMatch && method === 'GET') {
    const memberId = Number(memberMatch[1]);
    const me = resolveTokenUser();
    const target = (state.users || []).find((x: StaticCommunityUser) => x.id === memberId);
    if (!target) return jsonResponse({ error: 'Member not found' }, 404);
    const cStore = readCommunityStore();
    const memberPosts = cStore.posts.filter((p) => p.userId === memberId);
    const totalHearts = memberPosts.reduce((s, p) => s + Number(p.hearts || 0), 0);
    const followersCount = Object.keys(cStore.follows).filter((k) => k.endsWith(`:${memberId}`)).length;
    const followingCount = Object.keys(cStore.follows).filter((k) => k.startsWith(`${memberId}:`)).length;
    const isFollowing = me ? Boolean(cStore.follows[`${me.id}:${memberId}`]) : false;

    return jsonResponse({
      member: {
        id: target.id,
        fullName: target.fullName,
        avatarUrl: target.avatarUrl || '',
        tier: target.tier || 'ROAR Member',
        role: target.role || 'customer',
        bio: target.bio || '',
        city: target.city || 'Việt Nam',
        joinedAt: target.createdAt,
        postsCount: memberPosts.length,
        totalHearts,
        followersCount,
        followingCount,
        isFollowing,
      },
      recentPosts: memberPosts.slice(0, 6),
    });
  }

  const followMatch = pathname.match(/^\/api\/community\/members\/(\d+)\/follow$/);
  if (followMatch && method === 'POST') {
    const me = resolveTokenUser();
    if (!me) return jsonResponse({ error: 'Unauthorized' }, 401);
    const targetId = Number(followMatch[1]);
    if (targetId === me.id) return jsonResponse({ error: 'Cannot follow yourself' }, 400);
    const cStore = readCommunityStore();
    const key = `${me.id}:${targetId}`;
    let following = false;
    if (cStore.follows[key]) {
      delete cStore.follows[key];
      following = false;
    } else {
      cStore.follows[key] = true;
      following = true;
    }
    writeCommunityStore(cStore);
    const followersCount = Object.keys(cStore.follows).filter((k) => k.endsWith(`:${targetId}`)).length;
    return jsonResponse({ ok: true, following, followersCount });
  }

  // 7. Community Leaderboard
  if (pathname === '/api/community/leaderboard' && method === 'GET') {
    const cStore = readCommunityStore();
    const byUser = new Map<number, { userId: number; fullName: string; avatarUrl: string; tier: string; postsCount: number; totalHearts: number; answersCount: number }>();
    for (const u of (state.users || []) as StaticCommunityUser[]) {
      byUser.set(u.id, {
        userId: u.id,
        fullName: u.fullName,
        avatarUrl: u.avatarUrl || '',
        tier: u.tier || 'ROAR Member',
        postsCount: 0,
        totalHearts: 0,
        answersCount: 0,
      });
    }
    for (const p of cStore.posts) {
      if (p.userId && byUser.has(p.userId)) {
        const rec = byUser.get(p.userId)!;
        rec.postsCount += 1;
        rec.totalHearts += p.hearts;
      }
    }
    for (const q of cStore.questions) {
      for (const a of q.answers) {
        if (a.user_id && byUser.has(a.user_id)) {
          byUser.get(a.user_id)!.answersCount += 1;
        }
      }
    }
    const leaders = Array.from(byUser.values())
      .map((r) => ({ ...r, score: r.postsCount * 30 + r.totalHearts * 2 + r.answersCount * 15 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    return jsonResponse({ leaders });
  }

  // 8. Community Events & RSVP
  if (pathname === '/api/community/events' && method === 'GET') {
    const me = resolveTokenUser();
    const cStore = readCommunityStore();
    const events = cStore.events.map((ev) => {
      const myRsvp = me ? ev.rsvps.find((r) => r.userId === me.id) : null;
      const registeredCount = ev.rsvps.reduce((s, r) => s + Math.max(1, r.guestsCount || 1), 0);
      return {
        id: ev.id,
        slug: ev.slug,
        title_vi: ev.title_vi,
        title_en: ev.title_en,
        subtitle_vi: ev.subtitle_vi,
        subtitle_en: ev.subtitle_en,
        event_type: ev.event_type,
        city: ev.city,
        venue_vi: ev.venue_vi,
        venue_en: ev.venue_en,
        event_date: ev.event_date,
        event_time: ev.event_time,
        capacity: ev.capacity,
        points_reward: ev.points_reward,
        image_url: ev.image_url,
        registeredCount,
        myRsvp: myRsvp ? { ticketCode: myRsvp.ticketCode, guestsCount: myRsvp.guestsCount } : null,
      };
    });
    return jsonResponse({ events });
  }

  const rsvpMatch = pathname.match(/^\/api\/community\/events\/(\d+)\/rsvp$/);
  if (rsvpMatch && method === 'POST') {
    const me = resolveTokenUser();
    if (!me) return jsonResponse({ error: 'Vui lòng đăng nhập để giữ chỗ sự kiện ROAR.' }, 401);
    const evId = Number(rsvpMatch[1]);
    const cStore = readCommunityStore();
    const ev = cStore.events.find((x) => x.id === evId);
    if (!ev) return jsonResponse({ error: 'Event not found' }, 404);
    const existing = ev.rsvps.find((r) => r.userId === me.id);
    if (existing) {
      return jsonResponse({ ok: true, ticketCode: existing.ticketCode, pointsAwarded: 0 });
    }
    const guestsCount = Math.min(4, Math.max(1, Number(body?.guestsCount || 1)));
    const ticketCode = `ROAR-EVT-${Math.floor(100000 + Math.random() * 900000)}`;
    ev.rsvps.push({
      userId: me.id,
      fullName: me.fullName,
      ticketCode,
      guestsCount,
      note: String(body?.note || '').trim().slice(0, 200),
      createdAt: nowSql(),
    });
    if (ev.points_reward > 0) {
      awardPoints(me, ev.points_reward, `Đăng ký tham dự ${ev.title_vi}`, `RSVP for ${ev.title_en}`, 'community');
      writeState();
    }
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, ticketCode, pointsAwarded: ev.points_reward }, 201);
  }

  if (rsvpMatch && method === 'DELETE') {
    const me = resolveTokenUser();
    if (!me) return jsonResponse({ error: 'Unauthorized' }, 401);
    const evId = Number(rsvpMatch[1]);
    const cStore = readCommunityStore();
    const ev = cStore.events.find((x) => x.id === evId);
    if (ev) {
      ev.rsvps = ev.rsvps.filter((r) => r.userId !== me.id);
      writeCommunityStore(cStore);
    }
    return jsonResponse({ ok: true });
  }

  // 9. Photo Reviews Wall & Community Pulse
  if (pathname === '/api/community/photo-reviews' && method === 'GET') {
    const prodMap = buildProductLookup(state, snap);
    const reviewsMap = state?.productReviews || {};
    const collected: any[] = [];
    for (const [slug, list] of Object.entries(reviewsMap)) {
      if (!Array.isArray(list)) continue;
      const prod = prodMap.get(slug);
      for (const rev of list as any[]) {
        collected.push({
          id: rev.id || Date.now() + collected.length,
          productSlug: slug,
          productNameVi: prod?.nameVi || slug,
          productNameEn: prod?.nameEn || slug,
          productShop: prod || null,
          authorName: rev.author_name || rev.authorName || 'ROAR Member',
          authorAvatarUrl: rev.author_avatar_url || '',
          rating: Number(rev.rating || 5),
          comment: rev.comment || '',
          photoUrl: rev.photo_url || rev.photoUrl || prod?.imageKey || '/assets/journal/journal_espresso_crema.jpg',
          verifiedPurchase: Boolean(rev.verified_purchase ?? true),
          createdAt: rev.created_at || nowSql(),
        });
      }
    }
    // Seed rich verified reviews if empty
    if (collected.length === 0) {
      const seeds = [
        {
          id: 9101,
          productSlug: 'roar-phin-traditional',
          authorName: 'Nguyễn Minh Quân',
          rating: 5,
          comment: 'Hạt rang mộc đều tăm tắp, pha phin chảy sánh kẹo, thơm mùi socola đen và caramel cực kỳ nịnh mũi!',
          photoUrl: '/assets/journal/journal_sua_da_culture.jpg',
          verifiedPurchase: true,
          createdAt: '2026-12-01 09:00:00',
        },
        {
          id: 9102,
          productSlug: 'roar-espresso-gold',
          authorName: 'Trần Khánh Linh',
          rating: 5,
          comment: 'Đặt hộp 500g cho máy pha văn phòng, ai uống cũng khen lớp crema dày đẹp và hậu vị ngọt sâu.',
          photoUrl: '/assets/journal/journal_espresso_crema.jpg',
          verifiedPurchase: true,
          createdAt: '2026-11-29 14:15:00',
        },
        {
          id: 9103,
          productSlug: 'roar-signature-reserve',
          authorName: 'Phạm Hoàng Gia',
          rating: 5,
          comment: 'Hộp thiếc đen ép vàng cực kỳ sang trọng, mua biếu sếp đối tác ai cũng ấn tượng. Pha V60 ngọt thanh hương hoa.',
          photoUrl: '/assets/journal/journal_pourover_craft.jpg',
          verifiedPurchase: true,
          createdAt: '2026-11-28 11:20:00',
        },
      ];
      for (const s of seeds) {
        const prod = prodMap.get(s.productSlug);
        collected.push({
          ...s,
          authorAvatarUrl: '',
          productNameVi: prod?.nameVi || 'ROAR Coffee',
          productNameEn: prod?.nameEn || 'ROAR Coffee',
          productShop: prod || null,
        });
      }
    }
    return jsonResponse({ reviews: collected.slice(0, 30) });
  }

  if (pathname === '/api/community/pulse' && method === 'GET') {
    const cStore = readCommunityStore();
    const totalComments = cStore.comments.length;
    const totalAnswers = cStore.questions.reduce((s, q) => s + q.answers.length, 0);
    const totalRsvps = cStore.events.reduce((s, e) => s + e.rsvps.length, 0);
    return jsonResponse({
      postsCount: cStore.posts.length,
      questionsCount: cStore.questions.length,
      answersCount: totalAnswers,
      eventsCount: cStore.events.length,
      rsvpsCount: totalRsvps,
      commentsCount: totalComments,
      membersCount: Math.max(128, (state.users || []).length * 42),
    });
  }

  // 10. Daily Quests Passport Fallback
  if (pathname === '/api/quests/status' && method === 'GET') {
    const u = resolveTokenUser();
    const cStore = readCommunityStore();
    const qKey = `${u?.id || 0}:${todayKey()}`;
    const rec = cStore.quests[qKey] || { completedKeys: [] };
    return jsonResponse({
      date: todayKey(),
      completedKeys: rec.completedKeys,
      passportClaimed: Boolean(rec.claimedAt),
      signedIn: Boolean(u),
    });
  }

  if (pathname === '/api/quests/complete' && method === 'POST') {
    const u = resolveTokenUser();
    const questKey = String(body?.questKey || '').trim();
    if (!questKey) return jsonResponse({ error: 'Missing questKey' }, 400);
    const cStore = readCommunityStore();
    const qKey = `${u?.id || 0}:${todayKey()}`;
    const rec = cStore.quests[qKey] || { completedKeys: [] };
    let pointsAwarded = 0;
    if (!rec.completedKeys.includes(questKey)) {
      rec.completedKeys.push(questKey);
      if (u) {
        pointsAwarded = 15;
        awardPoints(u, 15, `Hoàn thành nhiệm vụ ngày (${questKey})`, `Completed daily quest (${questKey})`, 'game');
        writeState();
      }
    }
    cStore.quests[qKey] = rec;
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, completedKeys: rec.completedKeys, pointsAwarded });
  }

  if (pathname === '/api/quests/claim-passport' && method === 'POST') {
    const u = resolveTokenUser();
    if (!u) return jsonResponse({ error: 'Vui lòng đăng nhập để nhận thưởng Hộ Chiếu.' }, 401);
    const cStore = readCommunityStore();
    const qKey = `${u.id}:${todayKey()}`;
    const rec = cStore.quests[qKey] || { completedKeys: [] };
    if (rec.claimedAt) return jsonResponse({ ok: true, alreadyClaimed: true, pointsAwarded: 0 });
    rec.claimedAt = nowSql();
    cStore.quests[qKey] = rec;
    awardPoints(u, 60, 'Hoàn tất Hộ Chiếu Nhiệm Vụ Ngày ROAR', 'Completed ROAR Daily Quest Passport', 'game');
    writeState();
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, pointsAwarded: 60, passportClaimed: true });
  }

  // 11. Cafe QR Arena Fallback
  if (pathname === '/api/cafe-arena/rooms' && method === 'GET') {
    const cStore = readCommunityStore();
    return jsonResponse({ rooms: cStore.arenaRooms });
  }

  if (pathname === '/api/cafe-arena/rooms' && method === 'POST') {
    const u = resolveTokenUser();
    const cStore = readCommunityStore();
    const code = `R${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const room = {
      code,
      title: String(body?.title || 'Phòng Đấu Quán ROAR').trim().slice(0, 120),
      venueName: String(body?.venueName || 'ROAR Coffee Partner').trim().slice(0, 120),
      gameKey: String(body?.gameKey || 'roar_suika_drop').trim(),
      hostName: u?.fullName || String(body?.hostName || 'Chủ Quán ROAR').trim(),
      hostUserId: u?.id || null,
      prizeText: String(body?.prizeText || 'Top 1 tặng 1 ly cà phê ROAR').trim().slice(0, 180),
      status: 'open' as const,
      createdAt: nowSql(),
      entries: [],
    };
    cStore.arenaRooms.unshift(room);
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, room }, 201);
  }

  const arenaRoomMatch = pathname.match(/^\/api\/cafe-arena\/rooms\/([A-Za-z0-9_-]+)$/);
  if (arenaRoomMatch && method === 'GET') {
    const code = arenaRoomMatch[1].toUpperCase();
    const cStore = readCommunityStore();
    const room = cStore.arenaRooms.find((r) => r.code.toUpperCase() === code);
    if (!room) return jsonResponse({ error: 'Không tìm thấy phòng đấu này.' }, 404);
    return jsonResponse({ room });
  }

  const arenaSubmitMatch = pathname.match(/^\/api\/cafe-arena\/rooms\/([A-Za-z0-9_-]+)\/submit$/);
  if (arenaSubmitMatch && method === 'POST') {
    const code = arenaSubmitMatch[1].toUpperCase();
    const u = resolveTokenUser();
    const cStore = readCommunityStore();
    const room = cStore.arenaRooms.find((r) => r.code.toUpperCase() === code);
    if (!room) return jsonResponse({ error: 'Room not found' }, 404);
    const playerName = String(body?.playerName || u?.fullName || 'Khách ROAR').trim().slice(0, 60);
    const score = Math.max(0, Math.round(Number(body?.score || 0)));
    const existing = room.entries.find(
      (e) => (u && e.userId === u.id) || e.playerName.toLowerCase() === playerName.toLowerCase()
    );
    if (existing) {
      if (score > existing.score) {
        existing.score = score;
        existing.updatedAt = nowSql();
      }
    } else {
      room.entries.push({ id: Date.now(), playerName, userId: u?.id || null, score, updatedAt: nowSql() });
    }
    room.entries.sort((a, b) => b.score - a.score);
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, room });
  }

  const arenaCloseMatch = pathname.match(/^\/api\/cafe-arena\/rooms\/([A-Za-z0-9_-]+)\/close$/);
  if (arenaCloseMatch && method === 'POST') {
    const code = arenaCloseMatch[1].toUpperCase();
    const cStore = readCommunityStore();
    const room = cStore.arenaRooms.find((r) => r.code.toUpperCase() === code);
    if (!room) return jsonResponse({ error: 'Room not found' }, 404);
    room.status = 'closed';
    writeCommunityStore(cStore);
    return jsonResponse({ ok: true, room });
  }

  // 12. Admin POS Recent & Smart Reorder Static Fallback
  if (pathname === '/api/admin/pos/recent' && method === 'GET') {
    const u = resolveTokenUser();
    if (!u || u.role !== 'admin') return jsonResponse({ error: 'Admin access required' }, 403);
    const recent = (state.orders || [])
      .filter((o: any) => String(o.order_number || '').startsWith('POS-'))
      .slice(0, 20);
    return jsonResponse({ orders: recent });
  }

  if (pathname === '/api/admin/ops/smart-reorder' && method === 'GET') {
    const u = resolveTokenUser();
    if (!u || u.role !== 'admin') return jsonResponse({ error: 'Admin access required' }, 403);
    const baseProducts = Array.isArray(snap?.tables?.products) ? snap.tables.products : [];
    const alerts = baseProducts
      .map((p: any) => {
        const stock = Number(state?.productsOverlay?.[p.id]?.stock_qty ?? p.stock_qty ?? 45);
        return {
          productId: p.id,
          sku: p.sku,
          nameVi: p.name_vi,
          nameEn: p.name_en,
          stockQty: stock,
          dailyVelocity: 3.5,
          daysOfCover: Math.round((stock / 3.5) * 10) / 10,
          suggestedRestockQty: stock < 30 ? 60 : 25,
          urgency: stock <= 15 ? 'critical' : stock <= 35 ? 'warning' : 'healthy',
        };
      })
      .sort((a: any, b: any) => a.daysOfCover - b.daysOfCover)
      .slice(0, 12);
    return jsonResponse({ alerts });
  }

  return null;
}
