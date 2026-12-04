import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Gift,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { type Product, useStore } from '../context/StoreContext';
import { useI18n } from '../i18n/I18nContext';
import { fetchProductsWithFallback } from '../lib/staticFallback';
import {
  createWaxSealGiftCard,
  loadWaxSealGiftCard,
  markWaxSealGiftClaimed,
  type CloudGiftCardRecord,
} from '../lib/growthCloudService';

interface GiftProductItem {
  id: number;
  slug: string;
  sku: string;
  name_vi: string;
  name_en: string;
  subtitle_vi: string;
  subtitle_en: string;
  price_vnd: number;
  price_usd: number;
  image_key: string;
  variants: Array<{ label: string; priceVnd: number; priceUsd: number }>;
}

interface GiftUnboxingData extends CloudGiftCardRecord {
  products: GiftProductItem[];
}

function playWarmUnboxingChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77]; // G4 B4 D5 G5 B5 warm chord
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.085;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  } catch {
    // ignore Web Audio block
  }
}

function toGiftProductItem(p: Product): GiftProductItem {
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
    variants: Array.isArray(p.variants) ? p.variants : [],
  };
}

const ScratchVoucherCard: React.FC<{
  voucherCode: string;
  soundEnabled: boolean;
  onRevealed: () => void;
  onCopy: () => void;
  copied: boolean;
}> = ({ voucherCode, soundEnabled, onRevealed, onCopy, copied }) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
    strokesRef.current = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#E3C482');
    grad.addColorStop(0.35, '#C6A667');
    grad.addColorStop(0.65, '#B28C43');
    grad.addColorStop(1, '#DFC07A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic brushed grain lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let y = 4; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#1E1608';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('✦ CÀO NHŨ VÀNG NHẬN MÃ QUÀ ✦', '✦ SCRATCH GOLD FOIL TO REVEAL ✦'), w / 2, h / 2);
  }, [voucherCode, t]);

  const finishReveal = () => {
    if (revealed) return;
    setRevealed(true);
    if (soundEnabled) playWarmUnboxingChime();
    onRevealed();
  };

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current % 8 === 0) {
      try {
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        const total = pixels.length / 4;
        for (let i = 3; i < pixels.length; i += 16) {
          if (pixels[i] === 0) cleared += 4;
        }
        if (cleared / total >= 0.42) {
          finishReveal();
        }
      } catch {
        if (strokesRef.current >= 28) finishReveal();
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-mono uppercase tracking-widest opacity-75">
          {revealed
            ? t('Mã đặc quyền đã mở khóa', 'Exclusive Gift Voucher Unlocked')
            : t('Cào lớp nhũ vàng bên dưới để mở mã quà', 'Scratch the gold foil to unveil your code')}
        </p>
        {!revealed && (
          <button
            type="button"
            onClick={finishReveal}
            className="text-[11px] font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
          >
            {t('Lật nhanh', 'Reveal now')}
          </button>
        )}
      </div>

      <div className="relative w-full max-w-[320px] h-[64px] rounded-xl overflow-hidden border border-[#C6A667]/60 bg-black/20 select-none touch-none">
        {/* Revealed code layer */}
        <div className="absolute inset-0 flex items-center justify-between px-4">
          <span className="text-xl font-mono font-bold tracking-wider text-[#E6CC93]">
            {voucherCode}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="px-2.5 py-1.5 rounded-lg border border-white/25 hover:border-[#C6A667] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer text-white"
            aria-label="Copy voucher"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#7CE0A8]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t('Đã chép', 'Copied') : t('Chép', 'Copy')}</span>
          </button>
        </div>

        {/* Interactive gold foil scratch canvas */}
        {!revealed && (
          <canvas
            ref={canvasRef}
            width={320}
            height={64}
            onPointerDown={(e) => {
              drawingRef.current = true;
              (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 w-full h-full cursor-crosshair"
          />
        )}
      </div>
    </div>
  );
};

export const GiftUnboxingPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang, t, localePath } = useI18n();
  const { apiFetch, addToCart, formatPrice, setPendingVoucherCode, showToast, user } = useStore();

  const effectiveToken = token || 'roar-reserve-gift-demo';
  const encodedQuery = searchParams.get('g');

  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [gift, setGift] = useState<GiftUnboxingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [stage, setStage] = useState<'sealed' | 'breaking' | 'opened'>('sealed');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [claimed, setClaimed] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  // Inline Wax-Seal Gift Card Creator Modal
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [senderInput, setSenderInput] = useState(user?.fullName || '');
  const [recipientInput, setRecipientInput] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [themeInput, setThemeInput] = useState<'gold' | 'emerald' | 'cream'>('gold');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(['signature-reserve', 'arabica-selection']);
  const [creating, setCreating] = useState(false);
  const [createdShareUrl, setCreatedShareUrl] = useState('');
  const [createdSharePath, setCreatedSharePath] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (user?.fullName && !senderInput) {
      setSenderInput(user.fullName);
    }
  }, [user?.fullName, senderInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');
    setStage('sealed');
    setClaimed(false);

    Promise.all([
      loadWaxSealGiftCard(effectiveToken, encodedQuery),
      fetchProductsWithFallback().catch(() => [] as Product[]),
    ])
      .then(async ([cloudCard, allProducts]) => {
        if (!active) return;
        const retailList = allProducts.filter(
          (p) => p.status !== 'draft' && p.category !== 'green_bean' && !p.slug.startsWith('gift-voucher-')
        );
        setCatalogProducts(retailList);

        let resolvedCard = cloudCard;
        let apiProducts: GiftProductItem[] | null = null;

        // Also check backend /api/gifts/unboxing/:token if local/cloud didn't find it
        if (!resolvedCard) {
          try {
            const res = await apiFetch(
              `/api/gifts/unboxing/${encodeURIComponent(effectiveToken)}${
                encodedQuery ? `?g=${encodeURIComponent(encodedQuery)}` : ''
              }`
            );
            const data = await res.json().catch(() => null);
            if (res.ok && data?.gift) {
              resolvedCard = data.gift as CloudGiftCardRecord;
              if (Array.isArray(data.gift.products)) {
                apiProducts = data.gift.products as GiftProductItem[];
              }
            }
          } catch {
            // fallback handled below
          }
        }

        if (!active) return;

        if (!resolvedCard) {
          setErrorMsg(
            t(
              'Thiệp quà tặng không tồn tại hoặc đã hết hạn. Bạn có thể mở thiệp mẫu hoặc tự tạo thiệp mới ngay!',
              'Gift card not found or expired. You can open the sample card or create your own!'
            )
          );
          setGift(null);
          return;
        }

        let matchedProducts: GiftProductItem[] = apiProducts || [];
        if (matchedProducts.length === 0 && retailList.length > 0) {
          const slugs = resolvedCard.productSlugs || [];
          matchedProducts = slugs
            .map((s) => retailList.find((p) => p.slug === s))
            .filter((x): x is Product => Boolean(x))
            .map(toGiftProductItem);
          if (matchedProducts.length === 0) {
            matchedProducts = retailList.slice(0, 2).map(toGiftProductItem);
          }
        }

        setGift({
          ...resolvedCard,
          products: matchedProducts,
        });
        if (resolvedCard.claimedAt) setClaimed(true);
      })
      .catch(() => {
        if (active) setErrorMsg(t('Không thể tải thiệp quà tặng.', 'Unable to load gift card.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [effectiveToken, encodedQuery, apiFetch]);

  const selectableProducts = useMemo(() => catalogProducts.slice(0, 8), [catalogProducts]);

  const handleBreakSeal = () => {
    if (stage !== 'sealed') return;
    if (soundEnabled) playWarmUnboxingChime();
    setStage('breaking');
    window.setTimeout(() => {
      setStage('opened');
    }, 620);
  };

  const handleClaimGift = async (alsoAddProducts: boolean) => {
    if (!gift) return;
    try {
      await markWaxSealGiftClaimed(gift.giftToken);
      apiFetch(`/api/gifts/unboxing/${encodeURIComponent(gift.giftToken)}/claim`, {
        method: 'POST',
      }).catch(() => {});

      const code = gift.voucherCode || 'ROARCOMBO12';
      setPendingVoucherCode(code);
      setClaimed(true);
      if (alsoAddProducts && gift.products.length > 0) {
        gift.products.forEach((p) => {
          const firstVar = p.variants?.[0];
          addToCart({
            productId: p.id,
            slug: p.slug,
            sku: p.sku,
            nameVi: p.name_vi,
            nameEn: p.name_en,
            variantLabel: firstVar?.label || '250g',
            unitPriceVnd: firstVar?.priceVnd || p.price_vnd,
            unitPriceUsd: firstVar?.priceUsd || p.price_usd,
            quantity: 1,
            imageKey: p.image_key,
          });
        });
      }
      showToast(
        t(
          `Đã nhận quà & tự động áp dụng mã ưu đãi ${code}!`,
          `Gift claimed & voucher ${code} applied automatically!`
        )
      );
    } catch {
      showToast(t('Có lỗi khi nhận quà, vui lòng thử lại.', 'Could not claim gift right now.'));
    }
  };

  const handleCopyVoucher = () => {
    if (!gift?.voucherCode) return;
    navigator.clipboard?.writeText(gift.voucherCode).catch(() => {});
    setCopiedVoucher(true);
    setTimeout(() => setCopiedVoucher(false), 1800);
  };

  const toggleProductSlug = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 2) return [prev[1], slug];
      return [...prev, slug];
    });
  };

  const handleCreateCustomGift = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const cleanSender = senderInput.trim() || user?.fullName || t('Người bạn từ ROAR COFFEE', 'Your ROAR COFFEE Friend');
      const cleanRecipient = recipientInput.trim() || t('Người bạn trân quý', 'Someone Special');
      const cleanMessage =
        messageInput.trim() ||
        t(
          'Chúc bạn mỗi buổi sáng thật tỉnh táo, bản lĩnh và trọn vị với hương cà phê Cao nguyên Việt Nam!',
          'Wishing you bold, energized mornings with authentic Vietnamese Highland coffee!'
        );
      const slugs = selectedSlugs.length > 0 ? selectedSlugs : selectableProducts.slice(0, 2).map((p) => p.slug);

      const created = await createWaxSealGiftCard({
        senderName: cleanSender,
        recipientName: cleanRecipient,
        message: cleanMessage,
        cardTheme: themeInput,
        voucherCode: 'ROARCOMBO12',
        giftSummaryVi: 'Thiệp Sáp Vàng Cá Nhân Hóa · ROAR COFFEE',
        giftSummaryEn: 'Personalized Wax-Seal Gift Card · ROAR COFFEE',
        productSlugs: slugs,
        audioMood: 'cafe',
      });

      const fullUrl = `${window.location.origin}${localePath(created.sharePath)}`;
      setCreatedSharePath(created.sharePath);
      setCreatedShareUrl(fullUrl);
      navigator.clipboard?.writeText(fullUrl).catch(() => {});
      showToast(
        t(
          'Đã đóng dấu sáp vàng & sao chép link gửi bạn bè!',
          'Wax-seal gift card created & link copied!'
        )
      );
    } finally {
      setCreating(false);
    }
  };

  const themeClasses =
    gift?.cardTheme === 'emerald'
      ? {
          bg: 'bg-[#003D25] text-[#F8F5EF] border-[#C6A667]/45',
          accent: 'text-[#C6A667]',
          sub: 'text-white/75',
        }
      : gift?.cardTheme === 'cream'
      ? {
          bg: 'bg-[#FBF8F1] text-[#202020] border-[#C6A667]/60',
          accent: 'text-[#00552B]',
          sub: 'text-[#202020]/70',
        }
      : {
          bg: 'bg-gradient-to-br from-[#121A16] via-[#0B1410] to-[#1A160D] text-[#F8F5EF] border-[#C6A667]/60',
          accent: 'text-[#D8BA7D]',
          sub: 'text-white/75',
        };

  return (
    <div className="min-h-screen bg-[#0B120F] text-[#F8F5EF] py-10 sm:py-16 px-4 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Ambient subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(198,166,103,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0,85,43,0.32), transparent 50%)',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#C6A667]">
            ROAR COFFEE · {t('THIỆP MỞ QUÀ SÁP VÀNG', 'BESPOKE WAX-SEAL GIFT')}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreatedShareUrl('');
                setCreatorOpen(true);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold bg-[#C6A667]/15 hover:bg-[#C6A667]/25 text-[#E6CC93] border border-[#C6A667]/40 px-3 py-1.5 rounded-lg cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('Tạo thiệp gửi bạn bè', 'Create Gift Card')}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="flex items-center gap-1.5 text-xs text-white/75 hover:text-[#C6A667] border border-white/15 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {soundEnabled ? t('Âm thanh: Bật', 'Chime: On') : t('Âm thanh: Tắt', 'Chime: Off')}
              </span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center text-sm text-white/70">
            {t('Đang chuẩn bị phong thư sáp vàng...', 'Preparing your wax-sealed gift envelope...')}
          </div>
        ) : errorMsg || !gift ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center space-y-4">
            <Gift className="w-10 h-10 text-[#C6A667] mx-auto" />
            <p className="text-base font-medium text-white">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={localePath('/gift/roar-reserve-gift-demo')}
                className="inline-block px-5 py-2.5 rounded-xl bg-[#C6A667] text-[#0E1512] text-sm font-semibold"
              >
                {t('Mở thiệp sáp vàng mẫu', 'Open Sample Wax-Seal Card')}
              </Link>
              <button
                type="button"
                onClick={() => setCreatorOpen(true)}
                className="px-5 py-2.5 rounded-xl border border-[#C6A667]/50 text-[#E6CC93] text-sm font-semibold cursor-pointer"
              >
                {t('Tự tạo thiệp mới', 'Create Your Own Card')}
              </button>
            </div>
          </div>
        ) : stage !== 'opened' ? (
          /* STAGE 1: WAX-SEALED ENVELOPE */
          <div className="relative rounded-2xl border border-[#C6A667]/45 bg-gradient-to-b from-[#0E241A] to-[#08150F] p-8 sm:p-12 shadow-2xl text-center overflow-hidden">
            {/* Decorative diagonal envelope fold lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 320"
              className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-500 ${
                stage === 'breaking' ? 'opacity-10' : 'opacity-30'
              }`}
              preserveAspectRatio="none"
            >
              <path d="M0,0 L300,175 L600,0" fill="none" stroke="#C6A667" strokeWidth="1.2" />
              <path d="M0,320 L220,165 M600,320 L380,165" fill="none" stroke="#C6A667" strokeWidth="0.9" strokeOpacity="0.6" />
            </svg>

            <div className="relative z-10 space-y-6">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#C6A667]">
                  {t('Bạn vừa nhận được một hộp quà từ', 'You have received a private coffee gift from')}
                </p>
                <p className="mt-2 text-2xl sm:text-3xl font-serif font-semibold text-white">{gift.senderName}</p>
                <p className="mt-2 text-sm text-white/70">
                  {t('Gửi riêng đến', 'Exclusively addressed to')}{' '}
                  <span className="text-[#E6CC93] font-semibold">{gift.recipientName}</span>
                </p>
              </div>

              {/* Interactive Wax Seal */}
              <div className="py-4 flex justify-center">
                <button
                  type="button"
                  onClick={handleBreakSeal}
                  className={`group relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-500 cursor-pointer ${
                    stage === 'breaking' ? 'scale-125 opacity-0 rotate-12' : 'hover:scale-105'
                  }`}
                  style={{
                    background: 'radial-gradient(circle at 35% 30%, #E7C986, #B68F44 65%, #7A5A1E 100%)',
                    boxShadow: '0 0 0 6px rgba(198,166,103,0.18), 0 14px 36px rgba(0,0,0,0.55)',
                  }}
                >
                  <span className="font-serif text-lg font-bold tracking-[0.18em] text-[#1A1408]">ROAR</span>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-[#1A1408]/80 mt-0.5">
                    {t('Chạm để mở', 'Tap to open')}
                  </span>
                </button>
              </div>

              <p className="text-xs text-white/60">
                {t(
                  'Chạm vào con dấu sáp vàng để bóc thiệp chúc mừng & nhận đặc quyền cà phê đặc sản.',
                  'Tap the embossed gold wax seal to unveil your greeting card & claim your specialty coffee gift.'
                )}
              </p>
            </div>
          </div>
        ) : (
          /* STAGE 2: REVEALED LUXURY CARD & GIFT BOX */
          <div className="space-y-6 animate-fadeIn">
            <div className={`rounded-2xl border p-7 sm:p-10 shadow-2xl ${themeClasses.bg}`}>
              <div className="flex items-center justify-between border-b border-current/15 pb-4">
                <span className={`text-[11px] font-mono uppercase tracking-[0.22em] ${themeClasses.accent}`}>
                  {lang === 'vi' ? gift.giftSummaryVi : gift.giftSummaryEn}
                </span>
                <Sparkles className={`w-4 h-4 ${themeClasses.accent}`} />
              </div>

              <div className="mt-6 space-y-4">
                <p className={`text-sm font-mono uppercase tracking-wider ${themeClasses.sub}`}>
                  {t('Thân gửi', 'Dear')} {gift.recipientName},
                </p>
                <blockquote className="text-lg sm:text-2xl font-serif leading-relaxed whitespace-pre-line">
                  “{gift.message}”
                </blockquote>
                <p className={`pt-2 text-sm font-medium ${themeClasses.accent}`}>
                  — {gift.senderName}
                </p>
              </div>

              {/* Interactive Gold-Foil Scratch Voucher Box */}
              <div className="mt-8 pt-6 border-t border-current/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <ScratchVoucherCard
                    voucherCode={gift.voucherCode}
                    soundEnabled={soundEnabled}
                    copied={copiedVoucher}
                    onCopy={handleCopyVoucher}
                    onRevealed={() => {
                      setPendingVoucherCode(gift.voucherCode || 'ROARCOMBO12');
                      showToast(
                        t(
                          `Chúc mừng! Đã mở khóa mã quà tặng ${gift.voucherCode}`,
                          `Congrats! Unlocked gift code ${gift.voucherCode}`
                        )
                      );
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleClaimGift(gift.products.length > 0)}
                    className="px-5 py-3 rounded-xl bg-[#C6A667] hover:bg-[#b59454] text-[#0E1512] font-semibold text-sm flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {claimed
                      ? t('Đã áp dụng mã · Thêm giỏ hàng', 'Voucher Applied · Add Set to Cart')
                      : t('Nhận quà & Áp dụng mã ưu đãi', 'Claim Gift & Apply Voucher')}
                  </button>
                </div>
              </div>
            </div>

            {/* Included Coffee Set */}
            {gift.products.length > 0 && (
              <div className="bg-white/5 border border-white/12 rounded-2xl p-6 space-y-4">
                <p className="text-xs font-mono uppercase tracking-widest text-[#C6A667]">
                  {t('Tuyển phẩm cà phê trong hộp quà', 'Curated Coffee Inside This Gift')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gift.products.map((p) => (
                    <Link
                      key={p.slug}
                      to={localePath(`/product/${p.slug}`)}
                      className="flex items-center gap-3.5 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-[#C6A667]/50 transition"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-black/30 shrink-0">
                        <MediaImage imageKey={p.image_key} alt={p.name_vi} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {lang === 'vi' ? p.name_vi : p.name_en}
                        </p>
                        <p className="text-xs text-white/65 truncate mt-0.5">
                          {lang === 'vi' ? p.subtitle_vi : p.subtitle_en}
                        </p>
                        <p className="text-xs font-mono font-semibold text-[#C6A667] mt-1 tabular-nums">
                          {formatPrice(p.price_vnd, p.price_usd)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
              <Link to={localePath('/checkout')} className="text-[#C6A667] hover:underline font-medium">
                {t('Đi tới thanh toán với mã quà tặng →', 'Proceed to checkout with gift voucher →')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCreatedShareUrl('');
                  setCreatorOpen(true);
                }}
                className="text-white/80 hover:text-[#C6A667] transition cursor-pointer font-medium"
              >
                {t('Tự tạo thiệp mở quà sáp vàng gửi bạn bè →', 'Create your own wax-seal gift card →')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inline Custom Wax-Seal Gift Card Creator Modal */}
      {creatorOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#111B16] border border-[#C6A667]/45 text-[#F8F5EF] p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#C6A667]">
                  ROAR WAX-SEAL STUDIO
                </p>
                <h2 className="text-lg font-bold text-white">
                  {t('Tạo Thiệp Mở Quà Sáp Vàng', 'Create Wax-Seal Gift Card')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdShareUrl ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#003D25]/60 border border-[#C6A667]/40 p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#E6CC93]">
                    {t('Phong thư sáp vàng đã sẵn sàng gửi tặng!', 'Your wax-seal envelope is ready to share!')}
                  </p>
                  <p className="text-xs font-mono text-white/80 break-all bg-black/30 p-2.5 rounded-lg">
                    {createdShareUrl}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdShareUrl).catch(() => {});
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#C6A667] hover:bg-[#b59454] text-[#0E1512] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                    <span>{copiedLink ? t('Đã sao chép link!', 'Link Copied!') : t('Sao chép link gửi bạn bè', 'Copy Share Link')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatorOpen(false);
                      navigate(localePath(createdSharePath));
                    }}
                    className="py-2.5 px-4 rounded-xl border border-white/20 hover:border-[#C6A667] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t('Mở thử ngay →', 'Preview Now →')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateCustomGift} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-white/70 font-medium">{t('Tên người gửi', 'From')}</span>
                    <input
                      type="text"
                      value={senderInput}
                      onChange={(e) => setSenderInput(e.target.value)}
                      placeholder={t('VD: Minh Nghĩa', 'e.g. Alex')}
                      className="w-full bg-black/35 border border-white/15 rounded-lg px-3 py-2 text-white focus:border-[#C6A667] outline-none"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-white/70 font-medium">{t('Tên người nhận', 'To')}</span>
                    <input
                      type="text"
                      value={recipientInput}
                      onChange={(e) => setRecipientInput(e.target.value)}
                      placeholder={t('VD: Team Marketing / Anh Tuấn', 'e.g. Sarah')}
                      className="w-full bg-black/35 border border-white/15 rounded-lg px-3 py-2 text-white focus:border-[#C6A667] outline-none"
                    />
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-white/70 font-medium">{t('Lời chúc in lên thiệp', 'Greeting Message')}</span>
                  <textarea
                    rows={3}
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder={t('Gửi tặng bạn chút hương cà phê Cao nguyên cho ngày mới đầy năng lượng...', 'Write a warm coffee note...')}
                    className="w-full bg-black/35 border border-white/15 rounded-lg px-3 py-2 text-white focus:border-[#C6A667] outline-none resize-none"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-white/70 font-medium block">{t('Chất liệu thiệp', 'Card Theme')}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'gold', vi: 'Vàng Kim Đen', en: 'Obsidian Gold' },
                        { id: 'emerald', vi: 'Xanh Rừng', en: 'Forest Emerald' },
                        { id: 'cream', vi: 'Kem Mộc', en: 'Warm Ivory' },
                      ] as const
                    ).map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => setThemeInput(th.id)}
                        className={`py-2 px-2 rounded-lg border font-semibold cursor-pointer transition ${
                          themeInput === th.id
                            ? 'border-[#C6A667] bg-[#C6A667]/20 text-[#E6CC93]'
                            : 'border-white/15 text-white/65 hover:border-white/30'
                        }`}
                      >
                        {t(th.vi, th.en)}
                      </button>
                    ))}
                  </div>
                </div>

                {selectableProducts.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-white/70 font-medium block">
                      {t('Gợi ý tối đa 2 dòng cà phê kèm thiệp', 'Include up to 2 coffee pairings')}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                      {selectableProducts.map((p) => {
                        const checked = selectedSlugs.includes(p.slug);
                        return (
                          <button
                            key={p.slug}
                            type="button"
                            onClick={() => toggleProductSlug(p.slug)}
                            className={`text-left px-2.5 py-2 rounded-lg border transition cursor-pointer truncate ${
                              checked
                                ? 'border-[#C6A667] bg-[#C6A667]/15 text-[#E6CC93]'
                                : 'border-white/10 text-white/70 hover:border-white/25'
                            }`}
                          >
                            {lang === 'vi' ? p.name_vi : p.name_en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-3 rounded-xl bg-[#C6A667] hover:bg-[#b59454] text-[#0E1512] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {creating
                      ? t('Đang đóng dấu sáp vàng...', 'Sealing Envelope...')
                      : t('Đóng Dấu Sáp Vàng & Lấy Link Chia Sẻ', 'Seal Envelope & Get Share Link')}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
