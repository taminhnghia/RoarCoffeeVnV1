import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  BellRing,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Gamepad2,
  Gift,
  Headphones,
  LayoutGrid,
  Maximize2,
  MessageCircle,
  PackageSearch,
  PhoneCall,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { resolveMediaUrl } from '../lib/media';
import { getTierPriceRange, type VolumePriceTier } from '../lib/pricing';
import {
  claimDailyQuestReward,
  DAILY_QUEST_REWARD_CODE,
  DAILY_QUEST_STEPS,
  DAILY_QUEST_TARGET,
  getDailyQuestState,
  subscribeDailyQuest,
  type DailyQuestState,
} from '../lib/dailyQuestEngine';
import { prefetchRoute } from '../lib/routePrefetch';

interface RecommendedProductCard {
  id: number;
  slug: string;
  sku: string;
  sub_category?: string;
  category: string;
  name_vi: string;
  name_en: string;
  price_vnd: number;
  price_usd: number;
  image_key: string;
  tasting_notes_vi?: string;
  tasting_notes_en?: string;
  pricing_tiers?: VolumePriceTier[];
  variants?: Array<{ label: string; priceVnd: number; priceUsd: number }>;
  to: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProducts?: RecommendedProductCard[];
  quickLinks?: Array<{ label: string; to: string }>;
}

const RecommendedProductStrip: React.FC<{
  products: RecommendedProductCard[];
  lang: 'vi' | 'en';
  t: (vi: string, en: string) => string;
  localePath: (p: string) => string;
  formatPrice: (vnd: number, usd?: number) => string;
  onAdd: (p: RecommendedProductCard) => void;
  onNavigate: () => void;
}> = ({ products, lang, t, localePath, formatPrice, onAdd, onNavigate }) => {
  const stripRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (delta: number) => {
    stripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="w-full space-y-1">
      {products.length > 1 && (
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-semibold text-[#202020]/55 dark:text-[#F1EFEA]/55">
            {t(`Gợi ý (${products.length} sản phẩm)`, `Suggested (${products.length})`)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByAmount(-220)}
              aria-label={t('Sản phẩm trước', 'Previous product')}
              className="w-5 h-5 rounded-full bg-white dark:bg-[#16221C] border border-[#00552B]/25 dark:border-[#C6A667]/30 text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(220)}
              aria-label={t('Sản phẩm tiếp theo', 'Next product')}
              className="w-5 h-5 rounded-full bg-white dark:bg-[#16221C] border border-[#00552B]/25 dark:border-[#C6A667]/30 text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
      <div
        ref={stripRef}
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && stripRef.current) {
            stripRef.current.scrollLeft += e.deltaY;
          }
        }}
        className="w-full flex items-stretch gap-1.5 overflow-x-auto pb-1 scroll-smooth select-none"
      >
        {products.map((p) => {
          const range = getTierPriceRange(p.pricing_tiers);
          return (
            <div
              key={p.slug}
              className="w-[215px] shrink-0 bg-white dark:bg-[#16221C] border border-[#00552B]/20 dark:border-[#C6A667]/25 rounded-lg p-1.5 flex items-center gap-2 shadow-2xs"
            >
              <Link to={localePath(p.to)} onClick={onNavigate} className="shrink-0">
                <img
                  src={resolveMediaUrl(p.image_key)}
                  alt={p.name_vi}
                  className="w-9 h-9 rounded-md object-cover border border-[#202020]/10"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={localePath(p.to)}
                  onClick={onNavigate}
                  className="block text-[11px] font-bold leading-tight text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] truncate"
                  title={lang === 'en' ? p.name_en : p.name_vi}
                >
                  {lang === 'en' ? p.name_en : p.name_vi}
                </Link>
                <p className="text-[10px] font-mono text-[#00552B] dark:text-[#C6A667] font-semibold tabular-nums truncate mt-0.5">
                  {range
                    ? `${t('Từ', 'From')} ${formatPrice(range.minVnd, range.minUsd)}/kg`
                    : formatPrice(p.price_vnd, p.price_usd)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAdd(p)}
                title={t('Thêm vào giỏ hàng', 'Add to cart')}
                className="px-2 py-1.5 rounded-md bg-[#00552B] hover:bg-[#003D25] text-white font-semibold text-[10px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" />
                <span>{t('Mua', 'Add')}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const FloatingAssistDock: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { apiFetch, settings, formatPrice, addToCart, showToast, setPendingVoucherCode } = useStore();
  const { pathname } = useLocation();

  const [showScrollTop, setShowScrollTop] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [hubTab, setHubTab] = useState<'tools' | 'quest'>('tools');
  const [scrollingDown, setScrollingDown] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [quest, setQuest] = useState<DailyQuestState>(() => getDailyQuestState());
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'en'
          ? 'Hello! I am ROAR COFFEE® AI Barista. Ask me about our 7 Brand Personalities, Roasted Coffee Beans (5-tier kg pricing), 27 B2B Green Coffee SKUs, or brewing tips!'
          : 'Xin chào! Mình là Trợ lý AI Barista của ROAR COFFEE®. Bạn cần tư vấn chọn cà phê theo gu, bảng giá Cà phê Hạt rang theo kg, Nhân xanh B2B hay cách pha Phin / Espresso ạ?',
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const unsub = subscribeDailyQuest((st) => setQuest(st));
    return unsub;
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowScrollTop(y > 260);
      if (y > lastScrollYRef.current + 18 && y > 120) {
        setScrollingDown(true);
        setHubOpen(false);
      } else if (y < lastScrollYRef.current - 12 || y <= 80) {
        setScrollingDown(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (chatOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatOpen]);

  // Hide floating dock inside Admin CMS
  if (pathname.includes('/admin')) return null;

  const hotlineRaw = (settings.hotline || settings.contact_phone || '0904313192').replace(/\s+/g, '');
  const zaloPhone = (settings.zalo_phone || hotlineRaw).replace(/\D/g, '') || '0904313192';

  const quickPrompts =
    lang === 'en'
      ? [
          'Recommend a coffee for Vietnamese Phin',
          'Roasted coffee beans 5-tier kg pricing',
          'Tell me about Signature Reserve',
          'B2B green coffee S18 CBU inquiry',
        ]
      : [
          'Tư vấn cà phê pha Phin đậm đà',
          'Bảng giá Cà phê Hạt rang 5 mức kg',
          'Giới thiệu dòng Signature Reserve',
          'Báo giá Nhân xanh B2B S18 CBU',
        ];

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setInput('');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          lang,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      window.clearTimeout(timer);
      const d = await res.json().catch(() => ({}));
      const reply =
        d.reply ||
        t(
          'Xin lỗi, hệ thống AI đang bận. Bạn có thể liên hệ trực tiếp qua Zalo hoặc Hotline nhé!',
          'Sorry, AI Barista is briefly busy. Feel free to reach us via Zalo or Hotline!'
        );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply,
          recommendedProducts: Array.isArray(d.recommendedProducts) ? d.recommendedProducts : [],
          quickLinks: Array.isArray(d.quickLinks) ? d.quickLinks : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: t('Không thể kết nối AI lúc này. Vui lòng thử lại sau giây lát.', 'Unable to reach AI right now. Please try again.'),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* AI Chat Panel */}
      {chatOpen && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[370px] max-h-[72vh] bg-white dark:bg-[#131F19] border border-[#00552B]/25 dark:border-[#C6A667]/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-[#003D25] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#C6A667] text-[#111111] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">ROAR AI Barista</p>
                <p className="text-[10px] text-[#C6A667] truncate">
                  {t('Tư vấn cà phê & báo giá 24/7', '24/7 Coffee & Pricing Advisor')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              aria-label={t('Đóng khung chat AI', 'Close AI chat')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs bg-[#F8F5EF]/60 dark:bg-[#0E1512]">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} gap-2`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-[#00552B] text-white rounded-br-sm'
                      : 'bg-white dark:bg-[#16221C] text-[#202020] dark:text-[#F1EFEA] border border-[#202020]/10 dark:border-white/10 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>

                {/* Compact Horizontal Product Recommendation Strip */}
                {m.role === 'assistant' && m.recommendedProducts && m.recommendedProducts.length > 0 && (
                  <RecommendedProductStrip
                    products={m.recommendedProducts}
                    lang={lang}
                    t={t}
                    localePath={localePath}
                    formatPrice={formatPrice}
                    onNavigate={() => setChatOpen(false)}
                    onAdd={(p) => {
                      const isKg = (p.pricing_tiers?.length || 0) > 0;
                      const firstVar = p.variants?.[0];
                      addToCart({
                        productId: p.id,
                        slug: p.slug,
                        sku: p.sku,
                        nameVi: p.name_vi,
                        nameEn: p.name_en,
                        variantLabel: isKg ? '1 kg' : firstVar?.label || 'Standard',
                        unitPriceVnd: isKg ? p.pricing_tiers?.[0]?.priceVnd || p.price_vnd : firstVar?.priceVnd || p.price_vnd,
                        unitPriceUsd: isKg ? p.pricing_tiers?.[0]?.priceUsd || p.price_usd : firstVar?.priceUsd || p.price_usd,
                        quantity: 1,
                        imageKey: p.image_key,
                        unit: isKg ? 'kg' : 'unit',
                        pricingTiers: isKg ? p.pricing_tiers : undefined,
                      });
                      showToast(t(`Đã thêm ${p.name_vi} vào giỏ`, `Added ${p.name_en} to cart`));
                    }}
                  />
                )}

                {/* Quick Navigation Links */}
                {m.role === 'assistant' && m.quickLinks && m.quickLinks.length > 0 && (
                  <div className="flex flex-wrap gap-1 max-w-[94%]">
                    {m.quickLinks.map((ql) => (
                      <Link
                        key={ql.to}
                        to={localePath(ql.to)}
                        onClick={() => setChatOpen(false)}
                        className="px-2 py-0.5 rounded-md bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#C6A667] font-semibold text-[10px] inline-flex items-center gap-1 hover:underline"
                      >
                        <span>{ql.label}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 rounded-2xl rounded-bl-sm px-3.5 py-2 text-[#202020]/60 dark:text-[#F1EFEA]/60 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C6A667] animate-spin" />
                  <span>{t('ROAR AI đang trả lời...', 'ROAR AI is typing...')}</span>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-white dark:bg-[#131F19] border-t border-[#202020]/10 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(qp)}
                className="px-2.5 py-1 rounded-full bg-[#F8F5EF] dark:bg-white/10 hover:bg-[#00552B]/10 text-[#00552B] dark:text-[#C6A667] border border-[#00552B]/15 dark:border-[#C6A667]/25 text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white dark:bg-[#131F19] border-t border-[#202020]/10 dark:border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('Hỏi về cà phê, giá sỉ kg, cách pha...', 'Ask about coffee, kg pricing, brewing...')}
              className="flex-1 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-[#202020] dark:text-[#F1EFEA] focus:outline-none focus:border-[#00552B]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="w-9 h-9 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
              aria-label={t('Gửi tin nhắn', 'Send message')}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Unified ROAR Utility Dock (Desktop + Mobile — Zero Clutter) */}
      {!(pathname.includes('/play') || pathname.includes('/games') || pathname.includes('/roar-play')) && (() => {
        const completedCount = quest.completed.length;
        const cappedCount = Math.min(DAILY_QUEST_TARGET, completedCount);
        const readyToClaim = completedCount >= DAILY_QUEST_TARGET && !quest.claimed;
        const pct = Math.min(100, Math.round((cappedCount / DAILY_QUEST_TARGET) * 100));

        const handleClaimQuest = () => {
          const updated = claimDailyQuestReward();
          setQuest(updated);
          setPendingVoucherCode(DAILY_QUEST_REWARD_CODE);
          navigator.clipboard?.writeText(DAILY_QUEST_REWARD_CODE).catch(() => {});
          showToast(
            t(
              `🎉 Đã mở khóa & áp sẵn mã ${DAILY_QUEST_REWARD_CODE} (-10%) vào Giỏ hàng!`,
              `🎉 Unlocked & pre-applied ${DAILY_QUEST_REWARD_CODE} (-10%) in your Cart!`
            )
          );
        };

        return (
          <div
            className={`fixed ${
              pathname.includes('/product/')
                ? 'bottom-[calc(134px+env(safe-area-inset-bottom,0px))]'
                : 'bottom-[calc(74px+env(safe-area-inset-bottom,0px))]'
            } lg:bottom-6 right-3.5 lg:right-5 z-40 flex flex-col items-end gap-2 transition-all duration-200 ${
              scrollingDown && !hubOpen && !chatOpen ? 'opacity-70 lg:opacity-90' : 'opacity-100'
            }`}
          >
            {/* Unified Command Hub Popover */}
            {hubOpen && (
              <div
                role="dialog"
                aria-label={t('Trung tâm Tiện ích & Nhiệm vụ ROAR', 'ROAR Utility & Daily Quest Hub')}
                className="mb-1.5 w-[min(calc(100vw-1.5rem),320px)] max-h-[min(70dvh,520px)] overflow-y-auto rounded-2xl bg-white/98 dark:bg-[#131F19]/98 backdrop-blur-md border border-[#202020]/12 dark:border-[#C6A667]/35 shadow-2xl text-xs"
              >
                {/* Segmented Header Tabs */}
                <div className="sticky top-0 z-10 p-2 bg-[#003D25] text-white flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHubTab('tools')}
                    className={`flex-1 min-h-[36px] py-1.5 px-2.5 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      hubTab === 'tools'
                        ? 'bg-[#C6A667] text-[#111111]'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{t('Tiện ích', 'Utilities')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHubTab('quest')}
                    className={`flex-1 min-h-[36px] py-1.5 px-2.5 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      hubTab === 'quest'
                        ? 'bg-[#C6A667] text-[#111111]'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>
                      {t('Nhiệm vụ', 'Quest')} ({cappedCount}/{DAILY_QUEST_TARGET})
                    </span>
                    {readyToClaim && (
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                    )}
                  </button>
                </div>

                {hubTab === 'tools' ? (
                  <div className="p-2.5 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setHubOpen(false);
                        setChatOpen(true);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-[#C6A667] shrink-0" />
                        <span>{t('Chat AI Barista 24/7', 'AI Barista Chat 24/7')}</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#C6A667] text-[#111111] text-[9px] font-extrabold">
                        AI
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setHubOpen(false);
                        window.dispatchEvent(new CustomEvent('roar-open-search'));
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Search className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        <span>{t('Tìm kiếm thông minh', 'Smart Instant Search')}</span>
                      </span>
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-[#202020]/15 dark:border-white/15 opacity-60">
                        Ctrl+K
                      </kbd>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setHubOpen(false);
                        window.dispatchEvent(new CustomEvent('roar-open-chill-player'));
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <Headphones className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                      <span>{t('Nhạc Quán ROAR Chill (14 bản)', 'ROAR Chill Audio (14 tracks)')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setHubOpen(false);
                        window.dispatchEvent(new CustomEvent('roar-open-focus-lounge'));
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Maximize2 className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        <span>{t('Phòng Tập Trung Sáng ROAR', 'ROAR Morning Focus Lounge')}</span>
                      </span>
                      <span className="text-[9px] font-mono font-bold uppercase text-[#00552B] dark:text-[#C6A667]">
                        25/50m
                      </span>
                    </button>

                    <Link
                      to={localePath('/lich-nhac-giong-noi')}
                      onMouseEnter={() => prefetchRoute('/lich-nhac-giong-noi')}
                      onClick={() => setHubOpen(false)}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <BellRing className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        <span>{t('Lịch Nhắc & Giọng Nói ROAR', 'Smart Voice Reminders')}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-45" />
                    </Link>

                    <Link
                      to={localePath('/play')}
                      onMouseEnter={() => prefetchRoute('/play')}
                      onClick={() => setHubOpen(false)}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Gamepad2 className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        <span>{t('Sảnh 69 Mini-Game Săn Quà', '69 Mini-Games Arena')}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-45" />
                    </Link>

                    <Link
                      to={localePath('/tra-cuu-don-hang')}
                      onMouseEnter={() => prefetchRoute('/tra-cuu-don-hang')}
                      onClick={() => setHubOpen(false)}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F8F5EF] dark:hover:bg-white/10 text-[#202020] dark:text-[#F1EFEA] font-medium flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <PackageSearch className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        <span>{t('Tra cứu đơn hàng nhanh', 'Track Your Order')}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-45" />
                    </Link>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#202020]/8 dark:border-white/10">
                      <a
                        href={`https://zalo.me/${zaloPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setHubOpen(false)}
                        className="px-2.5 py-2 rounded-xl bg-[#0068FF]/10 hover:bg-[#0068FF]/18 text-[#0068FF] dark:text-[#66A8FF] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>Chat Zalo</span>
                      </a>
                      <a
                        href={`tel:${hotlineRaw}`}
                        onClick={() => setHubOpen(false)}
                        className="px-2.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/18 text-red-600 dark:text-red-400 font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{t('Gọi ngay', 'Hotline')}</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 space-y-2.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[#003D25] dark:text-[#C6A667]">
                          {t('Hoàn thành 3 bước nhận Voucher -10%', 'Complete 3 steps for 10% Voucher')}
                        </span>
                        <span className="font-mono tabular-nums text-[#00552B] dark:text-[#C6A667]">
                          {cappedCount}/{DAILY_QUEST_TARGET}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#00552B] to-[#C6A667] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {DAILY_QUEST_STEPS.map((st) => {
                        const done = quest.completed.includes(st.id);
                        return (
                          <Link
                            key={st.id}
                            to={localePath(st.path)}
                            onMouseEnter={() => prefetchRoute(st.path)}
                            onClick={() => setHubOpen(false)}
                            className={`flex items-start gap-2 p-2 rounded-xl border transition-colors ${
                              done
                                ? 'bg-[#00552B]/8 dark:bg-[#00552B]/25 border-[#00552B]/25 dark:border-[#C6A667]/35'
                                : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/10 dark:border-white/10 hover:border-[#00552B]'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-[#00552B] dark:text-[#6EE7A8] shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-4 h-4 text-[#202020]/30 dark:text-white/30 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p
                                className={`font-semibold leading-tight ${
                                  done
                                    ? 'text-[#003D25] dark:text-[#C6A667] line-through opacity-80'
                                    : 'text-[#202020] dark:text-[#F1EFEA]'
                                }`}
                              >
                                {lang === 'vi' ? st.titleVi : st.titleEn}
                              </p>
                              <p className="text-[10px] text-[#202020]/60 dark:text-[#F1EFEA]/60 mt-0.5 leading-snug">
                                {lang === 'vi' ? st.hintVi : st.hintEn}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {readyToClaim ? (
                      <button
                        type="button"
                        onClick={handleClaimQuest}
                        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#00552B] to-[#003D25] hover:opacity-95 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Gift className="w-4 h-4 text-[#C6A667]" />
                        <span>{t('Nhận mã giảm 10% ngay!', 'Claim 10% Voucher Now!')}</span>
                      </button>
                    ) : quest.claimed ? (
                      <div className="px-3 py-2 rounded-xl bg-[#C6A667]/15 border border-[#C6A667]/40 text-center font-semibold text-[#003D25] dark:text-[#F3D79B]">
                        ✓ {t(`Đã nhận mã ${DAILY_QUEST_REWARD_CODE} (Áp sẵn trong Giỏ)`, `Claimed ${DAILY_QUEST_REWARD_CODE} (Ready in Cart)`)}
                      </div>
                    ) : (
                      <p className="text-[10px] text-center text-[#202020]/55 dark:text-[#F1EFEA]/55">
                        {t(
                          `Còn ${DAILY_QUEST_TARGET - cappedCount} bước nữa để mở khóa mã giảm 10% hôm nay.`,
                          `${DAILY_QUEST_TARGET - cappedCount} more step(s) to unlock today's 10% reward.`
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Minimal Bottom-Right Action Row: Subtle ScrollTop + Single ROAR Hub Pill */}
            <div className="flex items-center gap-2">
              {showScrollTop && !hubOpen && !chatOpen && (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label={t('Lên đầu trang', 'Scroll back to top')}
                  title={t('Lên đầu trang', 'Scroll to top')}
                  className="w-10 h-10 rounded-full bg-white/92 dark:bg-[#16221C]/92 backdrop-blur-sm text-[#00552B] dark:text-[#C6A667] border border-[#00552B]/25 dark:border-[#C6A667]/35 shadow-md hover:bg-[#00552B] hover:text-white transition-all flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (chatOpen) {
                    setChatOpen(false);
                  } else {
                    setHubOpen((o) => !o);
                  }
                }}
                aria-expanded={hubOpen}
                aria-label={t('Mở Trung tâm Tiện ích & Nhiệm vụ ROAR', 'Open ROAR Utility & Quest Hub')}
                className="relative h-10 sm:h-11 px-3 sm:px-3.5 rounded-full bg-[#003D25] hover:bg-[#00552B] text-[#F8F5EF] border border-[#C6A667]/70 shadow-xl inline-flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                {hubOpen || chatOpen ? (
                  <X className="w-4 h-4 text-[#C6A667]" />
                ) : (
                  <LayoutGrid className="w-4 h-4 text-[#C6A667]" />
                )}
                <span className="hidden sm:inline text-xs font-bold tracking-tight whitespace-nowrap">
                  {hubOpen || chatOpen
                    ? t('Đóng', 'Close')
                    : readyToClaim
                    ? t('Nhận Quà Quest!', 'Claim Quest!')
                    : t('ROAR Hub', 'ROAR Hub')}
                </span>
                {!hubOpen && !chatOpen && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold leading-none tabular-nums ${
                      readyToClaim
                        ? 'bg-red-500 text-white'
                        : 'bg-[#C6A667] text-[#111111]'
                    }`}
                  >
                    {readyToClaim ? '🎁' : `${cappedCount}/${DAILY_QUEST_TARGET}`}
                  </span>
                )}
              </button>
            </div>
          </div>
        );
      })()}
    </>
  );
};
