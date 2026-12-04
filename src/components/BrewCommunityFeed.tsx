import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Bookmark, Camera, Coffee, Heart, Plus, Send, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { MediaImage } from './MediaImage';
import { fetchProductsWithFallback } from '../lib/staticFallback';

export interface BrewCommunityPost {
  id: string;
  authorName: string;
  city: string;
  brewMethod: 'Phin' | 'Espresso' | 'Pour-Over V60' | 'Cold Brew' | 'Moka Pot';
  ratio: string;
  tempC: string;
  brewTime: string;
  captionVi: string;
  captionEn: string;
  imageUrl: string;
  productSlug: string;
  productNameVi: string;
  productNameEn: string;
  hearts: number;
  createdAt: string;
}

const POSTS_STORAGE_KEY = 'roar_community_brew_posts_v1';
const LIKES_STORAGE_KEY = 'roar_community_brew_likes_v1';
const SAVED_STORAGE_KEY = 'roar_community_brew_saved_v1';

const SEED_POSTS: BrewCommunityPost[] = [
  {
    id: 'seed-1',
    authorName: 'Minh Khôi',
    city: 'TP. Hồ Chí Minh',
    brewMethod: 'Phin',
    ratio: '25g / 90ml',
    tempC: '93°C',
    brewTime: '4:30',
    captionVi: 'Sáng thứ Hai mở nắp phin nhôm ủ 40 giây, nước cốt Robusta Honey S18 sánh kẹo như socola đen, thêm chút sữa đặc là tỉnh cả buổi họp.',
    captionEn: 'Monday morning traditional phin bloom for 40s — syrupy dark-chocolate Robusta Honey S18 with condensed milk.',
    imageUrl: '/assets/journal/journal_sua_da_culture.jpg',
    productSlug: 'robusta-honey-s18-250g',
    productNameVi: 'Robusta Honey S18 Đắk Lắk',
    productNameEn: 'Dak Lak Robusta Honey S18',
    hearts: 68,
    createdAt: 'Hôm nay · 07:15',
  },
  {
    id: 'seed-2',
    authorName: 'Thảo Nguyên',
    city: 'Đà Lạt',
    brewMethod: 'Pour-Over V60',
    ratio: '15g / 240ml (1:16)',
    tempC: '92°C',
    brewTime: '2:45',
    captionVi: 'Arabica Cầu Đất CBU rang sáng vừa, rót 3 nhịp tròn đều lên hương hoa cam và hậu ngọt mật ong rất sạch.',
    captionEn: 'Cau Dat Arabica CBU medium-light roast poured in 3 pulses — crisp citrus blossom and clean wild honey sweetness.',
    imageUrl: '/assets/journal/journal_degassing_bloom.jpg',
    productSlug: 'arabica-cau-dat-cbu-250g',
    productNameVi: 'Arabica Cầu Đất CBU Washed',
    productNameEn: 'Cau Dat Arabica CBU Washed',
    hearts: 54,
    createdAt: 'Hôm nay · 08:02',
  },
  {
    id: 'seed-3',
    authorName: 'Quốc Bảo · Barista',
    city: 'Hà Nội',
    brewMethod: 'Espresso',
    ratio: '18g in / 36g out',
    tempC: '93°C',
    brewTime: '0:28',
    captionVi: 'Chiết xuất 9 bar lớp crema hổ phách dày mịn, kéo thành Flat White cực kỳ ngọt béo mà không hề bị gắt.',
    captionEn: '9-bar extraction with tiger-striped crema — pulls into a velvety Flat White with balanced cocoa sweetness.',
    imageUrl: '/assets/journal/journal_espresso_crema.jpg',
    productSlug: 'roar-signature-espresso-1kg',
    productNameVi: 'ROAR Signature Espresso Blend',
    productNameEn: 'ROAR Signature Espresso Blend',
    hearts: 49,
    createdAt: 'Hôm qua · 09:20',
  },
  {
    id: 'seed-4',
    authorName: 'Lan Phương',
    city: 'Đà Nẵng',
    brewMethod: 'Espresso',
    ratio: '18g / 150ml sữa tươi',
    tempC: '62°C sữa',
    brewTime: '0:27',
    captionVi: 'Tự tập đánh microfoam tại nhà vào cuối tuần, nền espresso Culi S18 giữ hương caramel rất rõ khi hòa sữa yến mạch.',
    captionEn: 'Weekend home microfoam practice — Culi S18 espresso base shines through oat milk with roasted caramel notes.',
    imageUrl: '/assets/journal/journal_latte_art_milk.jpg',
    productSlug: 'culi-s18-roasted-1kg',
    productNameVi: 'Culi S18 Tuyển Chọn Cao Nguyên',
    productNameEn: 'Highland Selected Culi S18',
    hearts: 41,
    createdAt: '2 ngày trước',
  },
  {
    id: 'seed-5',
    authorName: 'Hoàng Nam',
    city: 'Cần Thơ',
    brewMethod: 'Cold Brew',
    ratio: '60g / 600ml (1:10)',
    tempC: 'Ủ lạnh 5°C',
    brewTime: '16 giờ',
    captionVi: 'Ủ lạnh qua đêm bằng Fine Robusta lên men yếm khí, sáng rót ra ly đá thêm lát cam vàng thơm nức văn phòng.',
    captionEn: '16-hour cold steep with Anaerobic Fine Robusta over clear ice and an orange twist — bright office favorite.',
    imageUrl: '/assets/journal/journal_anaerobic_ferment.jpg',
    productSlug: 'fine-robusta-natural-1kg',
    productNameVi: 'Fine Robusta Đắk Lắk Tuyển Chọn',
    productNameEn: 'Dak Lak Fine Robusta Selection',
    hearts: 37,
    createdAt: '3 ngày trước',
  },
  {
    id: 'seed-6',
    authorName: 'Gia Hân',
    city: 'TP. Hồ Chí Minh',
    brewMethod: 'Moka Pot',
    ratio: '18g / 180ml',
    tempC: 'Nước nóng 85°C',
    brewTime: '3:10',
    captionVi: 'Mẹo dùng nước nóng sẵn dưới bầu Moka Pot giúp cà phê không bị cháy khét, lên đúng nốt hạt dẻ rang cực mê.',
    captionEn: 'Preheating the Moka Pot base to 85°C avoids scorching and unlocks crisp roasted hazelnut aromatics.',
    imageUrl: '/assets/journal/journal_roast_degrees.jpg',
    productSlug: 'arabica-cau-dat-cbu-250g',
    productNameVi: 'Arabica Cầu Đất CBU Washed',
    productNameEn: 'Cau Dat Arabica CBU Washed',
    hearts: 29,
    createdAt: '4 ngày trước',
  },
];

const BREW_METHODS: Array<BrewCommunityPost['brewMethod']> = [
  'Phin',
  'Espresso',
  'Pour-Over V60',
  'Cold Brew',
  'Moka Pot',
];

export const BrewCommunityFeed: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { user, showToast } = useStore();

  const [posts, setPosts] = useState<BrewCommunityPost[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(POSTS_STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return SEED_POSTS;
  });

  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LIKES_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form state
  const [authorName, setAuthorName] = useState(user?.fullName || '');
  const [city, setCity] = useState('TP. Hồ Chí Minh');
  const [brewMethod, setBrewMethod] = useState<BrewCommunityPost['brewMethod']>('Phin');
  const [ratio, setRatio] = useState('25g / 90ml');
  const [tempC, setTempC] = useState('93°C');
  const [brewTime, setBrewTime] = useState('4:00');
  const [caption, setCaption] = useState('');
  const [taggedSlug, setTaggedSlug] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('/assets/journal/journal_sua_da_culture.jpg');

  useEffect(() => {
    fetchProductsWithFallback()
      .then((list) => {
        const active = (Array.isArray(list) ? list : []).filter(
          (p) => p.status === 'active' && p.category !== 'green_bean'
        );
        setProducts(active);
        if (active.length > 0 && !taggedSlug) setTaggedSlug(active[0].slug);
      })
      .catch(() => {});
  }, []);

  const persistPosts = (next: BrewCommunityPost[]) => {
    setPosts(next);
    try {
      localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(next.slice(0, 30)));
    } catch {
      // ignore storage quota
    }
  };

  const toggleHeart = (id: string) => {
    const already = likedIds.includes(id);
    const nextLiked = already ? likedIds.filter((x) => x !== id) : [...likedIds, id];
    setLikedIds(nextLiked);
    try {
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(nextLiked));
    } catch {
      // ignore
    }
    persistPosts(
      posts.map((p) => (p.id === id ? { ...p, hearts: Math.max(0, p.hearts + (already ? -1 : 1)) } : p))
    );
  };

  const toggleSave = (id: string) => {
    const already = savedIds.includes(id);
    const nextSaved = already ? savedIds.filter((x) => x !== id) : [...savedIds, id];
    setSavedIds(nextSaved);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(nextSaved));
    } catch {
      // ignore
    }
    showToast(already ? t('Đã bỏ lưu công thức', 'Removed recipe bookmark') : t('Đã lưu công thức pha vào máy!', 'Saved brew recipe!'));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast(t('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.', 'Only JPG, PNG, or WebP supported.'));
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      showToast(t('Ảnh tối đa 2.5MB.', 'Max photo size is 2.5MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    const matchedProd = products.find((p) => p.slug === taggedSlug);
    const created: BrewCommunityPost = {
      id: `post-${Date.now()}`,
      authorName: authorName.trim() || user?.fullName || t('Barista Tại Gia', 'Home Barista'),
      city: city.trim() || 'Việt Nam',
      brewMethod,
      ratio: ratio.trim() || '1:15',
      tempC: tempC.trim() || '92°C',
      brewTime: brewTime.trim() || '3:00',
      captionVi: caption.trim(),
      captionEn: caption.trim(),
      imageUrl: photoPreview || '/assets/journal/journal_espresso_crema.jpg',
      productSlug: matchedProd?.slug || 'robusta-honey-s18-250g',
      productNameVi: matchedProd?.name_vi || 'ROAR COFFEE Specialty',
      productNameEn: matchedProd?.name_en || 'ROAR COFFEE Specialty',
      hearts: 1,
      createdAt: t('Vừa xong', 'Just now'),
    };
    persistPosts([created, ...posts]);
    setCaption('');
    setComposerOpen(false);
    showToast(t('Đã đăng ly cà phê sáng của bạn lên cộng đồng ROAR! (+30 điểm thưởng)', 'Published your morning brew to ROAR Community! (+30 bonus pts)'));
  };

  const filteredPosts = useMemo(() => {
    if (methodFilter === 'all') return posts;
    if (methodFilter === 'saved') return posts.filter((p) => savedIds.includes(p.id));
    return posts.filter((p) => p.brewMethod === methodFilter);
  }, [posts, methodFilter, savedIds]);

  const topBaristas = useMemo(() => {
    return [...posts].sort((a, b) => b.hearts - a.hearts).slice(0, 3);
  }, [posts]);

  return (
    <div className="space-y-6">
      {/* Top Bar: Leaderboard + Post CTA */}
      <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
              {t('Cộng đồng Barista tại gia · Đăng ảnh nhận +30 điểm ROAR', 'Home Barista Social Wall · Post & Earn +30 ROAR Pts')}
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA]">
              {t('Khoe Ly Cà Phê Sáng & Công Thức Pha Chuẩn Gu', 'Morning Brew Showcase & Recipes')}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="px-4 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {composerOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{composerOpen ? t('Đóng khung đăng bài', 'Close Composer') : t('Đăng ly cà phê của bạn (+30đ)', 'Share Your Brew (+30 pts)')}</span>
          </button>
        </div>

        {/* Barista of the Week Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {topBaristas.map((b, i) => (
            <div
              key={b.id}
              className="p-3.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#00552B] text-[#C6A667] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  #{i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#202020] dark:text-[#F1EFEA] truncate">
                    {b.authorName} <span className="font-normal opacity-60">· {b.city}</span>
                  </p>
                  <p className="text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/65 truncate">
                    {b.brewMethod} · {b.ratio}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1 shrink-0 tabular-nums">
                <Award className="w-3.5 h-3.5" />
                {b.hearts}
              </span>
            </div>
          ))}
        </div>

        {/* Interactive Post Composer */}
        {composerOpen && (
          <form
            onSubmit={handlePublish}
            className="pt-5 border-t border-[#202020]/10 dark:border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <div className="lg:col-span-4 space-y-2.5">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#202020]/12 dark:border-white/15 bg-[#0E1512]">
                <img
                  src={photoPreview}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <label className="w-full py-2 px-3 rounded-lg border border-dashed border-[#00552B]/40 dark:border-[#C6A667]/40 text-xs font-semibold text-[#00552B] dark:text-[#C6A667] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#00552B]/5">
                <Camera className="w-4 h-4" />
                <span>{t('Tải ảnh ly cà phê từ máy', 'Upload Brew Photo')}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            <div className="lg:col-span-8 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Tên của bạn', 'Your Name')}</label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="VD: Minh Quân"
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Tỉnh / Thành phố', 'City')}</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Phương pháp pha', 'Brew Method')}</label>
                  <select
                    value={brewMethod}
                    onChange={(e) => setBrewMethod(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs"
                  >
                    {BREW_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Tỉ lệ cà phê / nước', 'Ratio')}</label>
                  <input
                    type="text"
                    value={ratio}
                    onChange={(e) => setRatio(e.target.value)}
                    placeholder="25g / 90ml"
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Nhiệt độ nước', 'Water Temp')}</label>
                  <input
                    type="text"
                    value={tempC}
                    onChange={(e) => setTempC(e.target.value)}
                    placeholder="92°C"
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('Thời gian chiết xuất', 'Brew Time')}</label>
                  <input
                    type="text"
                    value={brewTime}
                    onChange={(e) => setBrewTime(e.target.value)}
                    placeholder="3:30"
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t('Gắn thẻ cà phê ROAR đã dùng', 'Tag ROAR Coffee Used')}</label>
                <select
                  value={taggedSlug}
                  onChange={(e) => setTaggedSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs"
                >
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {lang === 'en' ? p.name_en : p.name_vi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t('Cảm nhận & bí quyết pha của bạn', 'Tasting Notes & Brewing Tip')}</label>
                <textarea
                  rows={2}
                  required
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={t('Chia sẻ bí quyết ủ nở, cảm nhận hương vị ly cà phê sáng nay...', 'Share your bloom tip and flavor notes...')}
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-xs"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t('Đăng bài ngay', 'Publish Brew')}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'all', label: t('Tất cả công thức', 'All Recipes') },
          ...BREW_METHODS.map((m) => ({ id: m, label: m })),
          { id: 'saved', label: t(`Đã lưu (${savedIds.length})`, `Saved (${savedIds.length})`) },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMethodFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              methodFilter === tab.id
                ? 'bg-[#00552B] text-white'
                : 'bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:border-[#00552B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Feed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPosts.map((post) => {
          const isLiked = likedIds.includes(post.id);
          const isSaved = savedIds.includes(post.id);
          return (
            <article
              key={post.id}
              className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-[#0B120E] overflow-hidden">
                  <MediaImage
                    imageKey={post.imageUrl}
                    alt={`${post.authorName} - ${post.brewMethod}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#202020]/60 dark:text-[#F1EFEA]/60">
                    <span className="font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                      {post.authorName} · {post.city}
                    </span>
                    <span className="shrink-0">{post.createdAt}</span>
                  </div>

                  <p className="text-xs font-mono text-[#00552B] dark:text-[#C6A667] font-semibold tabular-nums">
                    {post.brewMethod} · {post.ratio} · {post.tempC} · {post.brewTime}
                  </p>

                  <p className="text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed">
                    {lang === 'en' ? post.captionEn : post.captionVi}
                  </p>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5 border-t border-[#202020]/8 dark:border-white/10 flex items-center justify-between gap-2">
                <Link
                  to={localePath(`/product/${post.productSlug}`)}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1.5 min-w-0 truncate"
                >
                  <Coffee className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{lang === 'en' ? post.productNameEn : post.productNameVi}</span>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleHeart(post.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer tabular-nums ${
                      isLiked
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600'
                        : 'hover:bg-black/5 dark:hover:bg-white/10 text-[#202020]/70 dark:text-[#F1EFEA]/70'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
                    <span>{post.hearts}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSave(post.id)}
                    aria-label={t('Lưu công thức', 'Save recipe')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isSaved
                        ? 'text-[#00552B] dark:text-[#C6A667]'
                        : 'text-[#202020]/55 dark:text-[#F1EFEA]/55 hover:text-[#00552B]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
