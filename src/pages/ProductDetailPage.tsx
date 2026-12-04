import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Expand, Flame, Gamepad2, Gift, Heart, HelpCircle, Link2, RefreshCw, Share2, ShieldAlert, ShoppingBag, Star, Tag, X } from 'lucide-react';
import { B2BInquiryModal } from '../components/B2BInquiryModal';
import { CafeMarginCalculator } from '../components/CafeMarginCalculator';
import { CoffeeCompareButton } from '../components/CoffeeCompareBar';
import { GiftVoucherModal } from '../components/GiftVoucherModal';
import { RecentlyViewedStrip, recordRecentlyViewed } from '../components/RecentlyViewedStrip';
import { MediaImage } from '../components/MediaImage';
import { ScrollReveal } from '../components/ScrollReveal';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { getProductGallery } from '../lib/media';
import { localizeBrewingMethod, localizeCoffeeType, localizeJournalCategory, localizeVariantLabel } from '../lib/i18nHelpers';
import { resolveVolumeTier } from '../lib/pricing';
import { updateCustomSeoHead, upsertJsonLd } from '../lib/routeSeo';
import { fetchJournalWithFallback, fetchProductBySlugWithFallback, fetchProductsWithFallback } from '../lib/staticFallback';
import { getArticlesForProduct } from '../lib/journalEcosystem';
import { buildCanonicalShareUrl } from '../lib/socialShare';
import { SocialShareBar } from '../components/SocialShareBar';
import { ProductRichDetailSection } from '../components/ProductRichDetailSection';
import { RoastedGuidelineTastingCard } from '../components/RoastedGuidelineTastingCard';
import {
  isGiftOrVoucherOrMerchProduct,
  isGiftVoucherProduct,
  isMerchandiseProduct,
} from '../lib/dossiers/merchandiseDossiers';
import { getProductRichDossier } from '../lib/productRichDetails';
import { matchVariantIndexByTasteDna, readTasteDna } from '../lib/memberPreferences';
import { createWaxSealGiftCard } from '../lib/growthCloudService';
import {
  getDefaultVariantIndex,
  getProductSellablePriceSummary,
  getVariantAvailabilityMeta,
  isVariantBuyable,
  NUTS_SNACKS_GROUPS,
} from '../../shared/nutsSnacksCatalog';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { lang, t, localePath } = useI18n();
  const {
    formatPrice,
    addToCart,
    wishlist,
    toggleWishlist,
    trackRecentlyViewed,
    user,
    apiFetch,
    showToast,
    setCustomBreadcrumb,
    activeGameClaims,
    pendingVoucherCode,
    setPendingVoucherCode,
    cartOpen,
    refreshUser,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [crossSell, setCrossSell] = useState<Product[]>([]);
  const [crossSellVariantMap, setCrossSellVariantMap] = useState<Record<number, number>>({});
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [sendingWaxGift, setSendingWaxGift] = useState(false);
  const [autoMatchedGrind, setAutoMatchedGrind] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBrewMethod, setReviewBrewMethod] = useState('Phin Truyền Thống');
  const [scoreBody, setScoreBody] = useState(4);
  const [scoreAcidity, setScoreAcidity] = useState(3);
  const [scoreAroma, setScoreAroma] = useState(5);
  const [scoreSweetness, setScoreSweetness] = useState(4);
  const [reviewPhotoDataUrl, setReviewPhotoDataUrl] = useState<string>('');
  const [reviewPhotoPreview, setReviewPhotoPreview] = useState<string>('');
  const [reviewLightboxImg, setReviewLightboxImg] = useState<string | null>(null);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'photo' | 'verified' | 'five'>('all');
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('roar_helpful_reviews_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [latestBatch, setLatestBatch] = useState<any | null>(null);
  const [b2bOpen, setB2bOpen] = useState(false);
  const [b2bType, setB2bType] = useState<'sample_request' | 'green_quotation' | 'wholesale_partner'>('wholesale_partner');
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftModalMode, setGiftModalMode] = useState<'self' | 'gift'>('gift');
  const [voucherCatalog, setVoucherCatalog] = useState<Product[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const buyBoxRef = useRef<HTMLDivElement | null>(null);
  const [journalArticles, setJournalArticles] = useState<any[]>([]);

  useEffect(() => {
    fetchJournalWithFallback()
      .then((list) => setJournalArticles(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  const matchedJournalArticles = useMemo(
    () => (product ? getArticlesForProduct(product, journalArticles) : []),
    [product, journalArticles]
  );

  const fetchProduct = () => {
    if (!slug) return;
    setLoading(true);
    fetchProductBySlugWithFallback(slug)
      .then((d) => {
        if (!d) {
          setProduct(null);
          return;
        }
        setProduct(d.product);
        if (d.product.category === 'instant') {
          setReviewBrewMethod('Pha Đá (Hòa Tan)');
        }
        recordRecentlyViewed(d.product);
        setReviews(d.reviews || []);
        setRelated(d.related || []);
        setCrossSell(Array.isArray(d.crossSell) ? d.crossSell : []);
        const dnaMatchIdx =
          d.product.category === 'nuts_snacks_cacao'
            ? -1
            : matchVariantIndexByTasteDna(d.product.variants, readTasteDna(user?.id));
        if (dnaMatchIdx >= 0) {
          setSelectedVariantIdx(dnaMatchIdx);
          setAutoMatchedGrind(true);
        } else {
          setSelectedVariantIdx(getDefaultVariantIndex(d.product.variants, d.product.status));
          setAutoMatchedGrind(false);
        }
        setQuantity(1);
        setActiveImageIdx(0);
        trackRecentlyViewed(d.product.slug);
        try {
          const prevSlugs: string[] = JSON.parse(localStorage.getItem('roar_recent_viewed_slugs') || '[]');
          const nextSlugs = [d.product.slug, ...(Array.isArray(prevSlugs) ? prevSlugs : []).filter((s) => s !== d.product.slug)].slice(0, 8);
          localStorage.setItem('roar_recent_viewed_slugs', JSON.stringify(nextSlugs));
        } catch {
          // ignore storage quota errors
        }
        document.title = `${lang === 'vi' ? d.product.name_vi : d.product.name_en} | ROAR COFFEE®`;
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const checkSticky = () => {
      if (buyBoxRef.current) {
        const rect = buyBoxRef.current.getBoundingClientRect();
        // Show floating purchase bar once hero buy box bottom passes near top or user scrolls down into details
        setShowStickyBuy(rect.bottom < 120 || window.scrollY > 420);
      } else {
        setShowStickyBuy(window.scrollY > 360);
      }
    };
    window.addEventListener('scroll', checkSticky, { passive: true });
    window.addEventListener('resize', checkSticky, { passive: true });
    checkSticky();
    return () => {
      window.removeEventListener('scroll', checkSticky);
      window.removeEventListener('resize', checkSticky);
    };
  }, [product?.id]);

  useEffect(() => {
    fetchProduct();
    setLatestBatch(null);
    if (slug) {
      apiFetch(`/api/roast-batches/by-product/${encodeURIComponent(slug)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.batch) setLatestBatch(d.batch);
        })
        .catch(() => {});
    }
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    const catNode =
      isGiftVoucherProduct(product) || isMerchandiseProduct(product)
        ? { labelVi: 'Quà Tặng & Merchandise', labelEn: 'Gifts & Merchandise', to: '/shop?category=gift_voucher' }
        : product.category === 'green_bean'
          ? { labelVi: 'Cà phê Nhân xanh B2B', labelEn: 'Green Coffee Matrix', to: '/coffee/green-beans' }
          : product.category === 'roasted_beans'
            ? { labelVi: 'Cà phê Hạt rang', labelEn: 'Roasted Coffee Beans', to: '/coffee/roasted-beans' }
            : product.category === 'drip_bag'
              ? { labelVi: 'Cà phê phin giấy', labelEn: 'Drip Bag Coffee', to: '/coffee/ca-phe-phin-giay' }
              : product.category === 'instant'
                ? { labelVi: 'Cà phê Hòa tan', labelEn: 'Instant Coffee', to: '/coffee/instant' }
                : product.category === 'pepper'
                  ? { labelVi: 'Tiêu Tây Nguyên', labelEn: 'Highland Pepper', to: '/coffee/pepper' }
                  : product.category === 'nuts_snacks_cacao'
                    ? { labelVi: 'Hạt, Đồ ăn nhẹ & Cacao', labelEn: 'Nuts, Snacks & Cacao', to: '/coffee/hat-do-an-nhe-cacao' }
                    : { labelVi: 'Cà phê Rang xay', labelEn: 'Roasted Coffee', to: '/coffee/roasted' };
    setCustomBreadcrumb([
      { labelVi: 'Cửa hàng', labelEn: 'Shop', to: '/shop' },
      catNode,
      { labelVi: product.name_vi, labelEn: product.name_en },
    ]);

    const pTitle = `${lang === 'vi' ? product.name_vi : product.name_en} (${product.sku}) | ROAR COFFEE®`;
    const pDesc =
      (lang === 'vi' ? product.description_vi : product.description_en)?.slice(0, 155) ||
      (product.category === 'nuts_snacks_cacao'
        ? lang === 'vi'
          ? `${product.name_vi} — danh mục Hạt, Đồ ăn nhẹ & Cacao tại ROAR COFFEE®.`
          : `${product.name_en} — Nuts, Snacks & Cacao collection at ROAR COFFEE®.`
        : lang === 'vi'
          ? `${product.name_vi} chính hãng ROAR COFFEE® — rang mộc chuẩn COA, giao hàng toàn quốc.`
          : `${product.name_en} by ROAR COFFEE® — fresh Vietnamese roast & verified COA standards.`);
    updateCustomSeoHead({
      title: pTitle,
      description: pDesc,
      pathname: typeof window !== 'undefined' ? window.location.pathname : `/product/${product.slug}`,
      type: 'product',
    });

    const isGreenItem = product.category === 'green_bean';
    const isVoucherItem = product.sub_category === 'Gift Voucher' || product.slug.startsWith('gift-voucher-');
    const richDossier = getProductRichDossier(product);
    const faqItems =
      richDossier && richDossier.faqs.length > 0
        ? richDossier.faqs.map((f) => ({
            q: lang === 'vi' ? f.qVi : f.qEn,
            a: lang === 'vi' ? f.aVi : f.aEn,
          }))
        : isGreenItem
      ? [
          {
            q: t('Ký hiệu CBU và Culi trong thông số lô hàng có nghĩa là gì?', 'What do CBU and Culi mean in lot specifications?'),
            a: t(
              'CBU là ký hiệu thương mại chính thức của ROAR COFFEE cho phương pháp chế biến ướt (Washed Process). Culi dùng để chỉ phân loại hình thái học hạt tròn đơn nhân (Peaberry), không phải loài thực vật riêng.',
              'CBU is ROAR COFFEE’s official commercial designation for Washed Process. Culi denotes single-seed peaberry morphology rather than a separate botanical species.'
            ),
          },
          {
            q: t('ROAR COFFEE có hỗ trợ gửi mẫu thử và cung cấp COA theo lô không?', 'Do you provide green sample lots and COA reports?'),
            a: t(
              'Có. Đối tác rang xay có thể nhấn "Yêu cầu mẫu thử" ngay trên trang để nhận mẫu test ẩm (≤12.5%), tỷ trọng, cỡ sàng và phiếu COA theo mùa vụ.',
              'Yes. Roasters may click Request Sample on this page to evaluate moisture (≤12.5%), screen distribution, density and verified COA paperwork.'
            ),
          },
          {
            q: t('Quy cách đóng bao thương mại và điều kiện xuất khẩu áp dụng thế nào?', 'What packaging weights and commercial Incoterms are supported?'),
            a: t(
              'Chúng tôi đóng bao đay / GrainPro 30kg, 60kg, 69kg hoặc bao jumbo 1,000kg theo điều kiện EXW, FOB hoặc CIF thỏa thuận trong hợp đồng.',
              'Standard commercial lots ship in 30kg, 60kg, 69kg jute/GrainPro bags or 1,000kg jumbo totes under EXW, FOB or CIF Incoterms.'
            ),
          },
        ]
      : isVoucherItem
        ? [
            {
              q: t('Gift E-Voucher ROAR được gửi tới người nhận bằng cách nào?', 'How is a ROAR Gift E-Voucher delivered?'),
              a: t(
                'Sau khi thanh toán xác nhận, mã ROAR-GIFT-... được kích hoạt ngay để gửi qua Email hoặc SMS/Zalo kèm lời chúc riêng của bạn.',
                'Once payment settles, the unique ROAR-GIFT-... voucher code activates for instant delivery via Email or SMS/Zalo.'
              ),
            },
            {
              q: t('Cách sử dụng mã Gift E-Voucher khi mua hàng?', 'How do recipients redeem their Gift E-Voucher?'),
              a: t(
                'Người nhận chỉ cần nhập mã ROAR-GIFT-... vào ô "Áp dụng Voucher" tại bước Thanh toán để trừ trực tiếp đúng mệnh giá vào đơn hàng.',
                'Enter the ROAR-GIFT-... code in the Checkout Promo Code field to deduct its full face value directly from the order.'
              ),
            },
          ]
        : product.category === 'pepper'
          ? [
              {
                q: t('Tiêu Đen và Tiêu Sọ Tây Nguyên có nguyên chất 100% không?', 'Are ROAR Central Highlands Black & White Peppers 100% pure?'),
                a: t(
                  'Cam kết 100% hạt tiêu thu hái chín chọn lọc từ Đắk Lắk – Gia Lai, không pha tạp, không phẩm màu, giữ trọn vị cay nồng và tinh dầu tự nhiên.',
                  '100% pure selected peppercorns harvested from Dak Lak and Gia Lai with zero fillers or artificial colors, preserving natural piperine heat and aroma.'
                ),
              },
              {
                q: t('Hạn sử dụng và cách bảo quản hũ tiêu & cối xay 70g?', 'How should glass pepper jars and 70g grinders be stored?'),
                a: t(
                  'Đóng nắp kín ngay sau khi sử dụng, đặt ở nơi khô ráo, thoáng mát, tránh hơi ẩm trực tiếp từ bếp đun. Hạn sử dụng 24 tháng.',
                  'Keep the lid tightly sealed in a cool, dry pantry away from cooking steam. Best aroma within 24 months.'
                ),
              },
            ]
        : product.category === 'nuts_snacks_cacao'
          ? [
              {
                q: t('Tôi có thể mua nhiều quy cách của cùng một sản phẩm trong một đơn hàng không?', 'Can I purchase multiple pack sizes of the same product in one order?'),
                a: t(
                  'Có. Mỗi quy cách có mã SKU, khối lượng và tồn kho độc lập. Khi thêm hai quy cách khác nhau vào giỏ hàng, hệ thống tách thành hai dòng riêng biệt để bạn dễ kiểm tra số lượng và tổng tiền.',
                  'Yes. Each pack size has its own SKU, weight, and stock count. Adding two variants of the same product creates two separate lines in your cart.'
                ),
              },
              {
                q: t('Khối lượng sản phẩm còn vỏ và tách vỏ được hiển thị như thế nào?', 'How are in-shell vs. kernel weights displayed?'),
                a: t(
                  'Các sản phẩm bán nguyên vỏ (như mắc ca nứt vỏ, hạnh nhân rang bơ còn vỏ, óc chó nguyên vỏ, hạt dẻ cười còn vỏ) đều được ghi rõ "Khối lượng gồm vỏ". Riêng điều rang muối vỏ lụa ghi rõ "Còn vỏ lụa" trên trang sản phẩm.',
                  'Products sold in-shell clearly display "Weight includes shell", while salted skin-on cashews note "Skin-on" directly on the product page.'
                ),
              },
            ]
        : product.category === 'drip_bag'
          ? [
              {
                q: t('Cách pha cà phê phin giấy ROAR Coffee chuẩn vị?', 'How do I brew ROAR Drip Bag Coffee?'),
                a: t(
                  'Xé theo đường đánh dấu trên miệng phin giấy, mở hai quai gài lên thành ly. Rót khoảng 20–30 ml nước nóng (90–94°C) ủ nở 20 giây, sau đó rót tiếp 80–120 ml tùy gu đậm hay thanh. Có thể uống đen nóng, đen đá hoặc thêm sữa đặc.',
                  'Tear open the top of the drip bag, hook the paper ears onto your cup, pour 20–30 ml of hot water (90–94°C) to bloom for 20 seconds, then slowly pour 80–120 ml more to taste. Enjoy black hot, iced, or with condensed milk.'
                ),
              },
              {
                q: t('Hộp 10 phin và túi zip 30 phin khác nhau thế nào?', 'What is the difference between the box of 10 and the zip pouch of 30?'),
                a: t(
                  'Cả hai quy cách đều chứa phin giấy 10 g được bọc kín riêng từng phin để giữ trọn hương thơm. Hộp 10 phin (100 g) gọn nhẹ để thử gu hoặc mang đi; túi zip 30 phin (300 g) tiết kiệm hơn cho nhu cầu pha hằng ngày.',
                  'Both formats contain individually sealed 10 g drip bags to lock in aroma. The box of 10 (100 g) is ideal for discovering your favorite flavor, while the zip pouch of 30 (300 g) offers better value for everyday brewing.'
                ),
              },
            ]
        : [
            {
              q: t('Nên chọn Cà phê Nguyên hạt (Whole Bean) hay Xay sẵn cho Phin / Espresso?', 'Should I choose Whole Bean or pre-ground for Phin / Espresso?'),
              a: t(
                'Nếu có máy xay tại nhà hoặc quán, hãy chọn Nguyên hạt để giữ tối đa hương thơm lâu hơn. Nếu pha ngay, bạn có thể chọn sẵn cỡ xay Phin (vừa-thô) hoặc Espresso (mịn) ngay trong tùy chọn.',
                'Choose Whole Bean if you grind fresh on demand. Otherwise, select our calibrated Phin (medium-coarse) or Espresso (fine) grind option above.'
              ),
            },
            {
              q: t('Cà phê ROAR rang mộc bảo quản được bao lâu để giữ trọn hương vị?', 'How should ROAR fresh-roasted coffee be stored and what is its shelf life?'),
              a: t(
                'Cà phê được đóng túi van một chiều chống oxy hóa, hạn sử dụng 12 tháng kể từ ngày rang. Hương vị đạt đỉnh trong 1–8 tuần đầu ở nơi khô ráo, tránh ánh nắng trực tiếp.',
                'Packed in one-way degassing valve bags with a 12-month shelf life. Peak aromatics shine within weeks 1–8 when kept sealed in a cool, dark cupboard.'
              ),
            },
            {
              q: t('Mua số lượng lớn theo kg cho quán/văn phòng có được chiết khấu tự động không?', 'Do bulk kg orders for cafes and offices receive automatic tier discounts?'),
              a: t(
                'Với dòng Cà phê Hạt rang theo kg, hệ thống tự động áp dụng bảng giá 5 nấc sản lượng (1kg, 5–19kg, 20–49kg, 50–99kg và ≥100kg) ngay khi tăng số lượng hoặc trong giỏ hàng.',
                'Yes. All roasted-bean kg SKUs automatically calculate 5 volume pricing tiers (1kg, 5–19kg, 20–49kg, 50–99kg and ≥100kg) in real time.'
              ),
            },
          ];

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1))
        : null;

    upsertJsonLd('roar-product-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: lang === 'vi' ? product.name_vi : product.name_en,
      sku: product.sku,
      description: pDesc,
      brand: { '@type': 'Brand', name: 'ROAR COFFEE' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'VND',
        price: String(product.price_vnd || 0),
        availability: 'https://schema.org/InStock',
      },
      ...(avgRating
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: String(avgRating),
              reviewCount: String(reviews.length),
            },
          }
        : {}),
    });

    upsertJsonLd('roar-faq-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });

    return () => {
      setCustomBreadcrumb(null);
      upsertJsonLd('roar-product-jsonld', null);
      upsertJsonLd('roar-faq-jsonld', null);
    };
  }, [product, lang, reviews, setCustomBreadcrumb, t]);

  if (loading) {
    return <div className="max-w-[1280px] mx-auto px-6 py-20 text-center text-sm">{t('Đang tải sản phẩm...', 'Loading product...')}</div>;
  }

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-lg font-semibold">{t('Không tìm thấy sản phẩm.', 'Product not found.')}</p>
        <Link to={localePath('/shop')} className="inline-block px-5 py-2.5 bg-[#00552B] text-white text-sm rounded">
          {t('Quay lại cửa hàng', 'Back to Catalog')}
        </Link>
      </div>
    );
  }

  const hasVolumeTiers =
    Array.isArray(product.pricing_tiers) && product.pricing_tiers.length > 0;
  const activeTier = hasVolumeTiers ? resolveVolumeTier(product.pricing_tiers, quantity) : null;

  const activeVariant = product.variants[selectedVariantIdx] || {
    label: 'Standard',
    priceVnd: product.price_vnd,
    priceUsd: product.price_usd,
  };
  const effectiveSku = activeVariant.sku || product.sku;
  const effectiveImageKey = activeVariant.imageKey || product.image_key;
  const effectiveUnitVnd = activeTier ? activeTier.priceVnd : activeVariant.priceVnd;
  const effectiveUnitUsd = activeTier ? activeTier.priceUsd : activeVariant.priceUsd;
  const wished = wishlist.includes(product.slug);
  const isGreen = product.category === 'green_bean';
  const isNutsSnacks = product.category === 'nuts_snacks_cacao';
  const isGiftVoucher = isGiftVoucherProduct(product);
  const isMerchandise = isMerchandiseProduct(product);
  const isGiftOrMerch = isGiftOrVoucherOrMerchProduct(product);
  const variantBuyable = hasVolumeTiers ? true : isVariantBuyable(activeVariant, product.status);
  const variantAvail = getVariantAvailabilityMeta(activeVariant, product.status);
  const hasAnyBuyableSibling = product.variants.some((v, idx) => idx !== selectedVariantIdx && isVariantBuyable(v, product.status));
  const nutsGroupMeta = isNutsSnacks
    ? NUTS_SNACKS_GROUPS.find((g) => g.subCategoryVi === product.sub_category || g.key === product.sub_category)
    : undefined;
  const activeVariantDisplayLabel =
    lang === 'en' && activeVariant.labelEn
      ? activeVariant.labelEn
      : localizeVariantLabel(activeVariant.label, lang);

  const handleAdd = (goCheckout = false) => {
    if (!variantBuyable) {
      showToast(
        lang === 'vi'
          ? `${variantAvail.labelVi} — vui lòng chọn quy cách còn hàng.`
          : `${variantAvail.labelEn} — please choose an available pack size.`
      );
      return;
    }
    if (
      typeof activeVariant.inventory === 'number' &&
      Number.isFinite(activeVariant.inventory) &&
      activeVariant.inventory > 0 &&
      quantity > activeVariant.inventory
    ) {
      showToast(
        lang === 'vi'
          ? `Quy cách này chỉ còn ${activeVariant.inventory} sản phẩm trong kho.`
          : `Only ${activeVariant.inventory} units left for this variant.`
      );
      return;
    }
    addToCart({
      productId: product.id,
      slug: product.slug,
      sku: effectiveSku,
      variantId: activeVariant.id,
      nameVi: product.name_vi,
      nameEn: product.name_en,
      variantLabel: hasVolumeTiers
        ? `${quantity} kg · ${activeTier ? activeTier.labelVi : '1 kg'}`
        : activeVariant.label,
      unitPriceVnd: effectiveUnitVnd,
      unitPriceUsd: effectiveUnitUsd,
      quantity,
      imageKey: effectiveImageKey,
      unit: hasVolumeTiers ? 'kg' : 'unit',
      pricingTiers: hasVolumeTiers ? product.pricing_tiers : undefined,
    });
    showToast(t('Đã thêm sản phẩm vào giỏ hàng', 'Added to shopping bag'));
    if (goCheckout) navigate(localePath('/checkout'));
  };

  const handleReviewPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast(t('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.', 'Only JPG, PNG, or WebP images are supported.'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast(t('Ảnh gốc quá lớn (tối đa 12MB).', 'Original photo must be under 12MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      // Auto-compress large mobile camera photos to crisp <= 1024px JPEG
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1024;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.82);
            setReviewPhotoDataUrl(compressed);
            setReviewPhotoPreview(compressed);
            return;
          }
        } catch {
          // fallback to raw
        }
        setReviewPhotoDataUrl(rawUrl);
        setReviewPhotoPreview(rawUrl);
      };
      img.onerror = () => {
        setReviewPhotoDataUrl(rawUrl);
        setReviewPhotoPreview(rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const toggleReviewHelpful = (revId: string | number) => {
    const key = String(revId);
    setHelpfulReviewIds((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem('roar_helpful_reviews_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch(`/api/products/${product.slug}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: reviewRating,
        comment: reviewComment,
        brewMethod: reviewBrewMethod,
        scoreBody,
        scoreAcidity,
        scoreAroma,
        scoreSweetness,
        photoDataUrl: reviewPhotoDataUrl || undefined,
      }),
    });
    const d = await res.json().catch(() => null);
    if (res.ok) {
      setReviewComment('');
      setReviewPhotoDataUrl('');
      setReviewPhotoPreview('');
      const pts = Number(d?.pointsAwarded || 0);
      showToast(
        pts > 0
          ? t(`Cảm ơn đánh giá kèm ảnh thực tế! Bạn nhận ngay +${pts} điểm ROAR.`, `Thank you for your photo review! You earned +${pts} ROAR points.`)
          : t('Cảm ơn đánh giá của bạn!', 'Thank you for your review!')
      );
      fetchProduct();
      if (pts > 0) refreshUser();
      setReviewFormOpen(false);
    } else {
      showToast(d?.error || t('Vui lòng đăng nhập để gửi đánh giá.', 'Please sign in to submit a review.'));
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-3 sm:pt-6 pb-16 sm:pb-20 space-y-4 sm:space-y-6">
      <Link
        to={localePath(
          isGiftVoucher || isMerchandise
            ? '/shop?category=gift_voucher'
            : isGreen
              ? '/coffee/green-beans'
              : product.category === 'roasted_beans'
                ? '/coffee/roasted-beans'
                : product.category === 'drip_bag'
                  ? '/coffee/ca-phe-phin-giay'
                  : product.category === 'instant'
                    ? '/coffee/instant'
                    : product.category === 'pepper'
                      ? '/coffee/pepper'
                      : isNutsSnacks
                        ? '/coffee/hat-do-an-nhe-cacao'
                        : '/shop'
        )}
        className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#00552B] dark:hover:text-[#C6A667]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>
          {isGiftVoucher || isMerchandise
            ? t('Quay lại Quà Tặng & Merchandise', 'Back to Gifts & Merchandise')
            : isGreen
              ? t('Quay lại Ma trận Nhân xanh', 'Back to Green Coffee Matrix')
              : product.category === 'roasted_beans'
                ? t('Quay lại Cà phê Hạt rang', 'Back to Roasted Coffee Beans')
                : product.category === 'drip_bag'
                  ? t('Quay lại Cà phê phin giấy', 'Back to Drip Bag Coffee')
                  : product.category === 'instant'
                    ? t('Quay lại Cà phê Hòa tan', 'Back to Instant Coffee')
                    : product.category === 'pepper'
                      ? t('Quay lại Tiêu Tây Nguyên', 'Back to Highland Pepper')
                      : isNutsSnacks
                        ? t('Quay lại Hạt, Đồ ăn nhẹ & Cacao', 'Back to Nuts, Snacks & Cacao')
                        : t('Quay lại danh mục', 'Back to Shop')}
        </span>
      </Link>

      {/* Main Contiguous Purchase / Spec Module with Multi-Image Gallery */}
      {(() => {
        const gallery = getProductGallery({ ...product, image_key: effectiveImageKey });
        const safeIdx = activeImageIdx < gallery.length ? activeImageIdx : 0;
        const currentSlide = gallery[safeIdx];
        const otherSlides = gallery
          .map((slide, idx) => ({ slide, idx }))
          .filter(({ idx }) => idx !== safeIdx);
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-6 space-y-2 sm:space-y-2.5 max-w-[520px] w-full mx-auto">
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 group">
                <MediaImage
                  imageKey={currentSlide.imageKey}
                  alt={lang === 'vi' ? `${product.name_vi} — ${currentSlide.captionVi}` : `${product.name_en} — ${currentSlide.captionEn}`}
                  brandMark="top-left"
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    currentSlide.imageClassName || 'group-hover:scale-[1.02]'
                  }`}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2 flex items-end justify-between gap-2">
                  <p className="text-[11px] sm:text-xs text-white/95 font-medium truncate">
                    {lang === 'vi' ? currentSlide.captionVi : currentSlide.captionEn}
                  </p>
                  <span className="font-mono text-[10px] sm:text-[11px] text-[#C6A667] shrink-0 tabular-nums">
                    {safeIdx + 1} / {gallery.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                  aria-label="Previous product image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                  aria-label="Next product image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Expand gallery image"
                  className="absolute top-2.5 right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Expand className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>

              {/* Single-Row Thumbnail Strip: excludes the active image shown above (4-col row or horizontal 1-row carousel) */}
              {otherSlides.length > 0 && (
                <div
                  className={
                    otherSlides.length === 2
                      ? 'grid grid-cols-2 gap-2'
                      : otherSlides.length === 3
                        ? 'grid grid-cols-3 gap-2'
                        : otherSlides.length <= 4
                          ? 'grid grid-cols-4 gap-2'
                          : 'flex flex-nowrap gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5'
                  }
                >
                  {otherSlides.map(({ slide, idx }) => (
                    <button
                      key={`${slide.imageKey}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={lang === 'vi' ? slide.captionVi : slide.captionEn}
                      className={`${
                        otherSlides.length <= 4 ? 'w-full' : 'w-[23.5%] shrink-0 snap-start'
                      } aspect-[4/5] rounded-lg overflow-hidden border border-[#202020]/10 dark:border-white/10 opacity-85 hover:opacity-100 hover:border-[#00552B] dark:hover:border-[#C6A667] transition-all cursor-pointer`}
                    >
                      <MediaImage
                        imageKey={slide.imageKey}
                        alt={lang === 'vi' ? slide.captionVi : slide.captionEn}
                        className={`w-full h-full object-cover ${slide.imageClassName || ''}`}
                      />
                    </button>
                  ))}
                </div>
              )}

              {product.is_demo_data === 1 && (
                <div className="flex items-start gap-2 p-2.5 sm:p-3.5 rounded-lg bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 text-[11px] sm:text-xs text-[#202020]/75 dark:text-[#F1EFEA]/75">
                  <ShieldAlert className="w-4 h-4 text-[#C6A667] shrink-0 mt-0.5" />
                  <span>
                    {t(
                      'Lưu ý minh bạch dữ liệu: Giá bán và tồn kho hiển thị là dữ liệu cấu hình phát triển; thông số kiểm định lô hàng (độ ẩm, tỷ trọng, lỗi, niên vụ) chỉ được công bố chính thức khi có chứng thư COA xác thực.',
                      'Data transparency notice: Pricing and stock reflect configurable development values; technical lot data (moisture, density, defects, harvest year) is published strictly upon verified COA.'
                    )}
                  </span>
                </div>
              )}

              {lightboxOpen && (
                <div
                  className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 sm:p-8"
                  onClick={() => setLightboxOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    aria-label="Close lightbox"
                    className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="max-w-lg w-full space-y-3 mx-auto" onClick={(e) => e.stopPropagation()}>
                    <div className="aspect-[4/5] rounded-xl overflow-hidden bg-black">
                      <MediaImage
                        imageKey={currentSlide.imageKey}
                        alt={lang === 'vi' ? currentSlide.captionVi : currentSlide.captionEn}
                        brandMark="top-left"
                        className={`w-full h-full ${
                          currentSlide.imageClassName
                            ? `object-cover ${currentSlide.imageClassName}`
                            : 'object-contain'
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-white/85">
                      <span>{lang === 'vi' ? currentSlide.captionVi : currentSlide.captionEn}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                          className="px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                        >
                          ← {t('Trước', 'Prev')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                          className="px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                        >
                          {t('Tiếp', 'Next')} →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

        <div
          ref={buyBoxRef}
          className="lg:col-span-6 bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-3.5 sm:p-6 lg:p-7 space-y-3.5 sm:space-y-5"
        >
          <div className="space-y-1 sm:space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs text-[#00552B] dark:text-[#C6A667] font-mono">
              <span>
                {t('Mã SP:', 'SKU:')} {effectiveSku}
                {product.sub_category && hasVolumeTiers ? ` (${product.sub_category})` : ''}
                {product.barcode ? ` · Barcode: ${product.barcode}` : ''}
                {isNutsSnacks ? (
                  <>
                    {nutsGroupMeta ? ` · ${lang === 'vi' ? nutsGroupMeta.labelVi : nutsGroupMeta.labelEn}` : ''}
                    {product.grading_spec ? ` · ${product.grading_spec}` : ''}
                  </>
                ) : (
                  <>
                    {' · '}
                    {localizeCoffeeType(product.coffee_type, lang)}
                  </>
                )}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {!isNutsSnacks && <CoffeeCompareButton product={product} compact />}
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.slug)}
                  className="inline-flex items-center gap-1 text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                >
                  <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wished ? 'fill-[#00552B] dark:fill-[#C6A667] text-[#00552B] dark:text-[#C6A667]' : ''}`} />
                  <span>{wished ? t('Đã lưu', 'Saved') : t('Lưu lại', 'Wishlist')}</span>
                </button>
              </div>
            </div>
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold leading-snug text-[#202020] dark:text-[#F1EFEA]">
              {lang === 'vi' ? product.name_vi : product.name_en}
            </h1>
            {(lang === 'vi' ? product.subtitle_vi : product.subtitle_en) && (
              <p className="text-xs sm:text-sm text-[#00552B] dark:text-[#C6A667] font-medium leading-snug">
                {lang === 'vi' ? product.subtitle_vi : product.subtitle_en}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 border-y border-[#202020]/10 dark:border-white/10 py-2.5 sm:py-3.5">
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] tabular-nums leading-tight">
                {formatPrice(effectiveUnitVnd, effectiveUnitUsd)}
                {hasVolumeTiers && <span className="text-sm font-medium opacity-75"> / kg</span>}
              </div>
              {activeTier && (
                <div className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
                  {t('Mức áp dụng:', 'Active Tier:')} {lang === 'vi' ? activeTier.labelVi : activeTier.labelEn}
                </div>
              )}
              {isNutsSnacks && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#202020]/70 dark:text-[#F1EFEA]/75 tabular-nums">
                  <span className="font-semibold text-[#00552B] dark:text-[#C6A667]">{activeVariantDisplayLabel}</span>
                  {activeVariant.packCount && activeVariant.unitWeightGrams ? (
                    <span>
                      · {activeVariant.packCount} {t('gói', 'packs')} × {activeVariant.unitWeightGrams} g ({t('tịnh', 'net')} {activeVariant.weightGrams || activeVariant.packCount * activeVariant.unitWeightGrams} g)
                    </span>
                  ) : activeVariant.weightGrams ? (
                    <span>· {t('Khối lượng:', 'Weight:')} {activeVariant.weightGrams} g</span>
                  ) : null}
                  {(activeVariant.grossWeightNoteVi || activeVariant.grossWeightNoteEn) && (
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      · {lang === 'vi' ? activeVariant.grossWeightNoteVi : activeVariant.grossWeightNoteEn}
                    </span>
                  )}
                </div>
              )}
              {!isGreen && !isGiftOrMerch && !isNutsSnacks && product.category !== 'pepper' && (() => {
                let estCups = 0;
                if (hasVolumeTiers) {
                  estCups = 50; // 1kg / 20g
                } else if (product.category === 'drip_bag') {
                  if (activeVariant.packCount && activeVariant.packCount > 0) {
                    estCups = activeVariant.packCount;
                  } else {
                    const m = activeVariant.label.match(/(\d+)\s*(phin|bag|of)/i);
                    estCups = m ? Math.max(1, Number(m[1])) : 10;
                  }
                } else if (product.category === 'instant') {
                  const m = activeVariant.label.match(/(\d+)\s*(gói|stick|sachet|hộp|túi|x)/i);
                  estCups = m ? Math.max(1, Number(m[1])) : 10;
                } else {
                  const kgMatch = activeVariant.label.match(/(\d+(?:\.\d+)?)\s*kg/i);
                  const gMatch = activeVariant.label.match(/(\d+(?:\.\d+)?)\s*g/i);
                  const grams = kgMatch ? Number(kgMatch[1]) * 1000 : gMatch ? Number(gMatch[1]) : 250;
                  estCups = Math.max(1, Math.round(grams / 20));
                }
                const perCupVnd = Math.round(effectiveUnitVnd / estCups);
                const perCupUsd = Number((effectiveUnitUsd / estCups).toFixed(2));
                return (
                  <div className="flex items-center gap-1.5 text-xs text-[#00552B] dark:text-[#C6A667] font-medium pt-0.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {t(
                        `Chi phí thực tế: ~${estCups} ly chuẩn · ${formatPrice(perCupVnd, perCupUsd)}/ly`,
                        `Est. Yield: ~${estCups} cups · ${formatPrice(perCupVnd, perCupUsd)}/cup`
                      )}
                    </span>
                  </div>
                );
              })()}
            </div>
            {isNutsSnacks ? (
              <span
                className={`text-xs font-semibold tabular-nums ${
                  variantAvail.code === 'in_stock'
                    ? 'text-[#00552B] dark:text-[#6EE7A8]'
                    : variantAvail.code === 'pending_stock'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-red-600 dark:text-red-400'
                }`}
              >
                {lang === 'vi' ? variantAvail.labelVi : variantAvail.labelEn}
              </span>
            ) : (
              <span className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65 tabular-nums">
                {product.inventory > 0
                  ? t(`Tồn kho tham chiếu: ${product.inventory}${hasVolumeTiers ? ' kg' : ''}`, `Ref. Stock: ${product.inventory}${hasVolumeTiers ? ' kg' : ''}`)
                  : t('Cấu hình theo đơn đặt hàng', 'Configurable on Request')}
              </span>
            )}
          </div>

          <p className="text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed">
            {lang === 'vi' ? product.description_vi : product.description_en}
          </p>

          {/* 5-Tier Kg Volume Pricing Table OR Standard Variants */}
          {hasVolumeTiers && product.pricing_tiers ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-[#F1EFEA]/70">
                  {t('Bảng Giá 5 Mức Theo Số Lượng (kg)', '5-Tier Volume Pricing (per kg)')}
                </label>
                <span className="text-[11px] text-[#00552B] dark:text-[#C6A667]">
                  {t('Nhấp để chọn nhanh mức kg', 'Click any tier to apply')}
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#202020]/12 dark:border-white/15">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/70 dark:text-[#F1EFEA]/70 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">{t('Mức số lượng', 'Quantity Tier')}</th>
                      <th className="py-2.5 px-3 font-semibold text-right">{t('Đơn giá / kg', 'Price / kg')}</th>
                      <th className="py-2.5 px-3 font-semibold text-right">{t('Trạng thái', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202020]/8 dark:divide-white/10">
                    {product.pricing_tiers.map((tier) => {
                      const isCurrent = activeTier?.minKg === tier.minKg;
                      return (
                        <tr
                          key={tier.minKg}
                          onClick={() => setQuantity(tier.minKg)}
                          className={`cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-[#00552B]/10 dark:bg-[#00552B]/35 text-[#003D25] dark:text-[#C6A667] font-semibold'
                              : 'hover:bg-[#F8F5EF]/70 dark:hover:bg-white/5 text-[#202020]/85 dark:text-[#F1EFEA]/85'
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono">{lang === 'vi' ? tier.labelVi : tier.labelEn}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                            {formatPrice(tier.priceVnd, tier.priceUsd)}/kg
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {isCurrent ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00552B] text-white text-[10px] font-semibold">
                                <Check className="w-3 h-3" /> {t('Đang áp dụng', 'Active')}
                              </span>
                            ) : (
                              <span className="text-[11px] opacity-60">{t('Chọn mức này', 'Select')}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            product.variants.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                    {t('Quy cách & Biến thể', 'Select Packaging / Variant')}
                  </label>
                  {autoMatchedGrind && (
                    <span className="text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667]">
                      {t('✓ Tự chọn theo Hồ sơ Khẩu vị của bạn', '✓ Pre-selected from your Taste DNA')}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {product.variants.map((v, idx) => {
                    const vBuyable = isVariantBuyable(v, product.status);
                    const vAvail = getVariantAvailabilityMeta(v, product.status);
                    return (
                      <button
                        key={v.id || v.sku || v.label}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIdx(idx);
                          setAutoMatchedGrind(false);
                          setQuantity(1);
                          if (v.imageKey) setActiveImageIdx(0);
                        }}
                        className={`min-h-[58px] px-3.5 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          idx === selectedVariantIdx
                            ? vBuyable
                              ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/6 dark:bg-[#00552B]/30 text-[#003D25] dark:text-[#C6A667] font-semibold'
                              : 'border-amber-600/60 dark:border-amber-400/60 bg-amber-50/70 dark:bg-amber-950/30 text-[#202020] dark:text-[#F1EFEA] font-semibold'
                            : 'border-[#202020]/15 dark:border-white/15 text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:border-[#00552B]/40'
                        } ${!vBuyable ? 'opacity-80' : ''}`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            {lang === 'en' && v.labelEn ? v.labelEn : localizeVariantLabel(v.label, lang)}
                          </span>
                          {!vBuyable && (
                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                              {lang === 'vi' ? vAvail.labelVi : vAvail.labelEn}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center justify-between gap-2 font-mono text-[11px] opacity-85 tabular-nums mt-0.5">
                          <span>{formatPrice(v.priceVnd, v.priceUsd)}</span>
                          {v.sku && <span className="text-[10px] opacity-75">{v.sku}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {!variantBuyable && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-700/50 rounded-lg px-3 py-2">
                    {lang === 'vi'
                      ? `Quy cách "${activeVariantDisplayLabel}" hiện ${variantAvail.labelVi.toLowerCase()}. ${
                          hasAnyBuyableSibling
                            ? 'Bạn có thể chọn quy cách còn hàng ngay phía trên để đặt mua.'
                            : 'Sản phẩm vẫn mở xem thông tin và sẽ mở bán ngay khi có tồn kho.'
                        }`
                      : `"${activeVariantDisplayLabel}" is currently ${variantAvail.labelEn.toLowerCase()}. ${
                          hasAnyBuyableSibling
                            ? 'You can select the available pack size above to order.'
                            : 'Purchasing opens as soon as warehouse stock is updated.'
                        }`}
                  </p>
                )}
              </div>
            )
          )}

          {/* Purchase / B2B Actions */}
          {isGreen ? (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setB2bType('sample_request');
                    setB2bOpen(true);
                  }}
                  className="py-3 px-4 bg-[#00552B] text-white text-sm font-semibold rounded hover:bg-[#003D25] cursor-pointer"
                >
                  {t('YÊU CẦU MẪU THỬ', 'REQUEST A SAMPLE')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setB2bType('green_quotation');
                    setB2bOpen(true);
                  }}
                  className="py-3 px-4 border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-sm font-semibold rounded hover:bg-[#00552B]/5 cursor-pointer"
                >
                  {t('YÊU CẦU BÁO GIÁ', 'REQUEST A QUOTATION')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleAdd(false)}
                className="w-full py-2.5 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 text-xs font-medium text-[#202020] dark:text-[#F1EFEA] rounded hover:bg-[#ece7dd] dark:hover:bg-white/10 cursor-pointer"
              >
                {t('Thêm mẫu / quy cách đã chọn vào giỏ B2B', 'Add Selected Variant to Order Cart')}
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {hasVolumeTiers && (
                <div className="p-4 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#00552B]/15 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#202020] dark:text-[#F1EFEA]">
                      {t('Chọn nhanh số lượng kg:', 'Quick select kg:')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[1, 5, 20, 50, 100].map((presetKg) => (
                        <button
                          key={presetKg}
                          type="button"
                          onClick={() => setQuantity(presetKg)}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border cursor-pointer transition-colors ${
                            quantity === presetKg
                              ? 'bg-[#00552B] text-white border-[#00552B]'
                              : 'bg-white dark:bg-[#16221C] border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]'
                          }`}
                        >
                          {presetKg} kg
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#202020]/10 dark:border-white/10 text-xs">
                    <div>
                      <span className="text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                        {t('Đơn giá áp dụng', 'Applied Unit Price')} ({activeTier ? (lang === 'vi' ? activeTier.labelVi : activeTier.labelEn) : '1 kg'})
                      </span>
                      <span className="font-mono font-bold text-sm text-[#00552B] dark:text-[#C6A667] tabular-nums">
                        {formatPrice(effectiveUnitVnd, effectiveUnitUsd)}/kg
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                        {t(`Tổng giá trị (${quantity} kg)`, `Order Total (${quantity} kg)`)}
                      </span>
                      <span className="font-mono font-bold text-base text-[#202020] dark:text-[#F1EFEA] tabular-nums">
                        {formatPrice(effectiveUnitVnd * quantity, effectiveUnitUsd * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {isGiftVoucher && (
                <div className="p-4 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#00552B]/25 dark:border-[#C6A667]/35 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
                      <Gift className="w-4 h-4" />
                      {t('Tặng Voucher điện tử qua SMS / Zalo / Email', 'Instant E-Voucher Gifting via SMS / Zalo / Email')}
                    </span>
                    <span className="text-[11px] font-mono text-[#202020]/60 dark:text-[#F1EFEA]/60">
                      {t('Phí dịch vụ: Miễn phí', 'Service Fee: Free')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGiftModalMode('gift');
                        setGiftModalOpen(true);
                        if (voucherCatalog.length === 0) {
                          const p = new URLSearchParams({ category: 'gift_voucher' });
                          fetchProductsWithFallback(p).then(setVoucherCatalog).catch(() => {});
                        }
                      }}
                      className="py-3 px-4 bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Gift className="w-4 h-4" />
                      <span>{t('Tặng Voucher cho bạn bè', 'Send as a Gift')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGiftModalMode('self');
                        setGiftModalOpen(true);
                        if (voucherCatalog.length === 0) {
                          const p = new URLSearchParams({ category: 'gift_voucher' });
                          fetchProductsWithFallback(p).then(setVoucherCatalog).catch(() => {});
                        }
                      }}
                      className="py-3 px-4 border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#00552B]/8 cursor-pointer transition-colors"
                    >
                      {t('Mua E-Voucher cho tôi', 'Buy E-Voucher for Myself')}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded bg-white dark:bg-[#0E1512]">
                  <button
                    type="button"
                    disabled={!variantBuyable}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={typeof activeVariant.inventory === 'number' && activeVariant.inventory > 0 ? activeVariant.inventory : 100000}
                    disabled={!variantBuyable}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                    aria-label={t('Số lượng', 'Quantity')}
                    className="w-16 h-10 text-center text-sm font-semibold bg-transparent focus:outline-none tabular-nums disabled:opacity-40"
                  />
                  {hasVolumeTiers && <span className="pr-2.5 text-xs font-mono opacity-60">kg</span>}
                  <button
                    type="button"
                    disabled={!variantBuyable}
                    onClick={() =>
                      setQuantity((q) =>
                        typeof activeVariant.inventory === 'number' && activeVariant.inventory > 0
                          ? Math.min(activeVariant.inventory, q + 1)
                          : q + 1
                      )
                    }
                    className="w-10 h-10 text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!variantBuyable}
                  onClick={() => handleAdd(false)}
                  className={`flex-1 py-3 text-sm font-semibold rounded transition-colors ${
                    variantBuyable
                      ? 'bg-[#00552B] text-white hover:bg-[#003D25] cursor-pointer'
                      : 'bg-[#202020]/12 dark:bg-white/10 text-[#202020]/50 dark:text-[#F1EFEA]/50 cursor-not-allowed'
                  }`}
                >
                  {!variantBuyable
                    ? lang === 'vi'
                      ? variantAvail.labelVi
                      : variantAvail.labelEn
                    : hasVolumeTiers
                      ? t(`Thêm ${quantity} kg vào giỏ`, `Add ${quantity} kg to Cart`)
                      : t('Thêm vào giỏ hàng', 'Add to Cart')}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!variantBuyable}
                  onClick={() => handleAdd(true)}
                  className={`py-2.5 text-xs font-semibold rounded ${
                    variantBuyable
                      ? 'bg-[#202020] dark:bg-[#C6A667] text-white dark:text-[#111111] hover:bg-black dark:hover:bg-[#d4b67a] cursor-pointer'
                      : 'bg-[#202020]/10 dark:bg-white/10 text-[#202020]/45 dark:text-[#F1EFEA]/45 cursor-not-allowed'
                  }`}
                >
                  {variantBuyable ? t('Mua ngay', 'Buy Now') : t('Chưa mở bán', 'Unavailable')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setB2bType('wholesale_partner');
                    setB2bOpen(true);
                  }}
                  className="py-2.5 border border-[#202020]/20 dark:border-white/20 text-[#202020] dark:text-[#F1EFEA] text-xs font-medium rounded hover:bg-[#F8F5EF] dark:hover:bg-white/10 cursor-pointer"
                >
                  {t('Yêu cầu giá sỉ / HORECA', 'Wholesale Inquiry')}
                </button>
              </div>

              {/* 1-Tap Wax-Seal Digital Coffee Invite */}
              {!isGreen && !isNutsSnacks && (
                <button
                  type="button"
                  disabled={sendingWaxGift}
                  onClick={async () => {
                    if (!product) return;
                    setSendingWaxGift(true);
                    try {
                      const prodTitle = lang === 'vi' ? product.name_vi : product.name_en;
                      const created = await createWaxSealGiftCard({
                        senderName: user?.fullName || t('Người bạn ROAR', 'ROAR Friend'),
                        recipientName: t('Người bạn thân mến', 'Dear Friend'),
                        message: t(
                          `Mời bạn thưởng thức ${prodTitle} từ ROAR COFFEE® — kèm mã ưu đãi để trải nghiệm hương vị chuẩn gu Tây Nguyên nhé!`,
                          `Treating you to ${prodTitle} by ROAR COFFEE® — unwrap this golden wax seal for your personal tasting code!`
                        ),
                        cardTheme: 'gold',
                        voucherCode: 'ROARWELCOME',
                        giftSummaryVi: `Thiệp mời thưởng thức ${product.name_vi} · Mã ROARWELCOME`,
                        giftSummaryEn: `Tasting invite for ${product.name_en} · Code ROARWELCOME`,
                        productSlugs: [product.slug],
                        audioMood: 'highland',
                      });
                      const giftPath = localePath(`/gift/${created.card.giftToken}`);
                      const fullUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.origin}${giftPath}`
                          : `https://roarcoffee.vn${giftPath}`;
                      try {
                        await navigator.clipboard.writeText(fullUrl);
                        showToast(t('Đã tạo & chép link Thiệp Sáp Vàng mời bạn 1 ly này!', 'Golden Wax-Seal gift link copied!'));
                      } catch {
                        showToast(t('Đã tạo Thiệp Sáp Vàng — đang mở thiệp...', 'Wax-Seal gift card created!'));
                      }
                      navigate(giftPath);
                    } finally {
                      setSendingWaxGift(false);
                    }
                  }}
                  className="w-full py-2.5 px-3.5 rounded-lg border border-[#C6A667]/50 bg-[#C6A667]/12 hover:bg-[#C6A667]/22 text-[#6E5118] dark:text-[#E5C989] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {sendingWaxGift
                      ? t('Đang niêm phong Thiệp Sáp Vàng...', 'Sealing Golden Wax Card...')
                      : t('Mời bạn 1 ly này (Tạo Thiệp Sáp Vàng 1 chạm)', 'Treat a Friend to This Cup (1-Tap Wax Seal)')}
                  </span>
                </button>
              )}

              {/* Subscription & Live Roast Batch Traceability Cards */}
              {!isGreen && !isGiftVoucher && !isNutsSnacks && (
                <div className="space-y-2.5">
                  <Link
                    to={localePath(`/subscriptions?product=${product.slug}`)}
                    className="w-full py-2.5 px-3.5 rounded-xl border border-[#00552B]/35 dark:border-[#C6A667]/40 bg-[#00552B]/5 dark:bg-[#C6A667]/10 flex items-center justify-between gap-2 text-xs hover:bg-[#00552B]/10 transition"
                  >
                    <span className="flex items-center gap-2 font-semibold text-[#00552B] dark:text-[#C6A667]">
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      {t('Giao định kỳ 14–45 ngày · Giảm ngay đến 15% + Freeship', 'Subscribe every 14–45 days · Save up to 15% + Free Shipping')}
                    </span>
                    <span className="font-mono text-[11px] shrink-0 text-[#00552B] dark:text-[#C6A667]">→</span>
                  </Link>

                  {latestBatch && (
                    <Link
                      to={localePath(`/trace/${latestBatch.batch_code}`)}
                      className="w-full py-2.5 px-3.5 rounded-xl border border-[#202020]/12 dark:border-white/12 bg-white dark:bg-[#131D19] flex items-center justify-between gap-2 text-xs hover:border-[#00552B] transition"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {t('Mẻ rang mới nhất:', 'Latest Roast Lot:')} #{latestBatch.batch_code} ({latestBatch.roast_date})
                          </span>
                        </p>
                        <p className="text-[11px] text-[#202020]/70 dark:text-white/70 truncate mt-0.5">
                          {lang === 'vi' ? latestBatch.freshnessLabelVi : latestBatch.freshnessLabelEn} · SCA {Number(latestBatch.cupping_score || 85).toFixed(1)}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667] shrink-0">
                        {t('Xem biểu đồ →', 'Roast curve →')}
                      </span>
                    </Link>
                  )}
                </div>
              )}

              {/* Game-to-Order Voucher & Bonus Play Perk */}
              {(() => {
                const claim = activeGameClaims.find((c) => c.promo_code);
                return (
                  <div className="rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#00552B]/15 dark:border-[#C6A667]/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {claim ? (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          <Tag className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                          <span className="truncate text-[#202020] dark:text-[#F1EFEA]">
                            {t('Có sẵn mã Game:', 'Game Voucher:')}{' '}
                            <strong className="font-mono text-[#00552B] dark:text-[#C6A667]">{claim.promo_code}</strong>{' '}
                            <span className="opacity-70">({lang === 'en' ? claim.reward_label_en : claim.reward_label_vi})</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingVoucherCode(claim.promo_code);
                            showToast(t(`Đã gắn mã ${claim.promo_code} vào giỏ hàng`, `Queued ${claim.promo_code} for cart`));
                          }}
                          className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                            pendingVoucherCode === claim.promo_code
                              ? 'bg-[#00552B] text-white'
                              : 'bg-[#00552B]/12 dark:bg-[#C6A667]/20 text-[#00552B] dark:text-[#C6A667]'
                          }`}
                        >
                          {pendingVoucherCode === claim.promo_code ? t('Đã gắn mã', 'Applied') : t('Dùng mã này', 'Use Code')}
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-[#202020]/75 dark:text-[#F1EFEA]/75 min-w-0 truncate">
                          <Gamepad2 className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                          <span className="truncate">
                            {t('Đặt đơn từ 100k nhận +40 điểm ROAR (+2 lượt chơi Mini-Game)', 'Orders 100k+ earn +40 Play Points (+2 Mini-Game plays)')}
                          </span>
                        </span>
                        <Link
                          to={localePath('/play')}
                          className="font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline whitespace-nowrap shrink-0"
                        >
                          {t('Săn mã →', 'Win Code →')}
                        </Link>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Share Product Links (Mobile & Desktop Responsive) */}
          {(() => {
            const productUrl = buildCanonicalShareUrl(localePath(`/product/${product.slug}`));
            const productName = lang === 'vi' ? product.name_vi : product.name_en;
            const productPriceLabel = formatPrice(effectiveUnitVnd, effectiveUnitUsd);
            const sharePayload = {
              url: productUrl,
              title: `${productName} — ROAR COFFEE®`,
              text:
                lang === 'vi'
                  ? `Khám phá ${productName} (${productPriceLabel}) tại ROAR COFFEE®`
                  : `Discover ${productName} (${productPriceLabel}) at ROAR COFFEE®`,
              hashtags: ['ROARCOFFEE', 'CaPheVietNam', 'SpecialtyCoffee'],
            };

            return (
              <div className="pt-3 border-t border-[#202020]/10 dark:border-white/10">
                <SocialShareBar
                  lang={lang}
                  label={t('Chia sẻ sản phẩm', 'Share Product')}
                  payload={sharePayload}
                  onNotify={(msg) => {
                    setLinkCopied(true);
                    showToast(msg);
                    window.setTimeout(() => setLinkCopied(false), 2500);
                  }}
                />
                {linkCopied && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667]">
                    {t('Đã sao chép nội dung chia sẻ!', 'Share info copied!')}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Technical / Spec Details */}
          <div className="pt-4 border-t border-[#202020]/10 dark:border-white/10 space-y-2.5 text-xs">
            {isNutsSnacks ? (
              <>
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Mã biến thể (SKU)', 'Variant SKU')}</span>
                  <span className="font-mono font-semibold text-right text-[#00552B] dark:text-[#C6A667]">{effectiveSku}</span>
                </div>
                {nutsGroupMeta && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Nhóm sản phẩm', 'Product Group')}</span>
                    <span className="font-medium text-right">{lang === 'vi' ? nutsGroupMeta.labelVi : nutsGroupMeta.labelEn}</span>
                  </div>
                )}
                {product.grading_spec && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Phân hạng kích cỡ', 'Size Grade')}</span>
                    <span className="font-semibold text-right">{product.grading_spec}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Quy cách đóng gói', 'Packaging')}</span>
                  <span className="font-medium text-right">
                    {lang === 'vi'
                      ? activeVariant.packagingLabelVi || activeVariant.label
                      : activeVariant.packagingLabelEn || activeVariant.labelEn || activeVariant.label}
                  </span>
                </div>
                {activeVariant.weightGrams && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Khối lượng tịnh', 'Net Weight')}</span>
                    <span className="font-medium text-right tabular-nums">
                      {activeVariant.packCount && activeVariant.unitWeightGrams
                        ? `${activeVariant.weightGrams} g (${activeVariant.packCount} ${t('gói', 'packs')} × ${activeVariant.unitWeightGrams} g)`
                        : `${activeVariant.weightGrams} g`}
                    </span>
                  </div>
                )}
                {(activeVariant.grossWeightNoteVi || activeVariant.grossWeightNoteEn) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Đặc điểm vỏ', 'Shell Note')}</span>
                    <span className="font-semibold text-right text-amber-800 dark:text-amber-300">
                      {lang === 'vi' ? activeVariant.grossWeightNoteVi : activeVariant.grossWeightNoteEn}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Tình trạng kho', 'Stock Status')}</span>
                  <span className="font-medium text-right">{lang === 'vi' ? variantAvail.labelVi : variantAvail.labelEn}</span>
                </div>
              </>
            ) : (
              <>
                {product.barcode && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Mã vạch (Barcode EAN-13)', 'Barcode (EAN-13)')}</span>
                    <span className="font-mono font-semibold text-right text-[#00552B] dark:text-[#C6A667]">{product.barcode}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">
                    {isMerchandise
                      ? t('Chất liệu & Hoàn thiện', 'Material & Finish')
                      : isGiftVoucher
                        ? t('Phạm vi áp dụng', 'Redemption Scope')
                        : t('Thông tin phối trộn', 'Blend Information')}
                  </span>
                  <span className="font-medium text-right">{lang === 'vi' ? product.blend_summary_vi : product.blend_summary_en}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">
                    {isMerchandise
                      ? t('Thông số & Quy cách', 'Specs & Sizing')
                      : isGiftVoucher
                        ? t('Hình thức phát hành', 'Delivery Format')
                        : t('Hồ sơ rang / Chế biến', 'Roast / Process')}
                  </span>
                  <span className="font-medium text-right">{lang === 'vi' ? product.roast_profile_vi : product.roast_profile_en}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">
                    {isMerchandise
                      ? t('Điểm nổi bật & Ứng dụng', 'Highlights & Use')
                      : isGiftVoucher
                        ? t('Ưu điểm quà tặng', 'Gifting Highlights')
                        : t('Ghi chú thử nếm', 'Tasting Notes')}
                  </span>
                  <span className="font-medium text-right">{lang === 'vi' ? product.tasting_notes_vi : product.tasting_notes_en}</span>
                </div>
                {isMerchandise ? (
                  <div className="flex justify-between gap-4 items-center">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">
                      {t('Thương hiệu & Bảo hành', 'Brand & Warranty')}
                    </span>
                    <span className="font-medium text-right text-[#00552B] dark:text-[#C6A667]">
                      {t('ROAR COFFEE® Chính Hãng · Đổi mới 7 ngày lỗi NSX', 'Official ROAR COFFEE® · 7-Day Replacement')}
                    </span>
                  </div>
                ) : !isGiftVoucher ? (
                  <div className="flex justify-between gap-4 items-center">
                    <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Phương pháp pha gợi ý', 'Recommended Brewing')}</span>
                    <span className="font-medium text-right flex flex-wrap items-center justify-end gap-2">
                      <span>{product.brewing_methods.map((m) => localizeBrewingMethod(m, lang)).join(' · ')}</span>
                      {!isGreen && product.category !== 'pepper' && (
                        <Link
                          to={localePath('/brewing-handbook')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline"
                        >
                          <Clock className="w-3 h-3" />
                          <span>{t('Mở đồng hồ pha', 'Brew Timer →')}</span>
                        </Link>
                      )}
                    </span>
                  </div>
                ) : null}
                {(isGreen || hasVolumeTiers) && (
                  <>
                    {product.screen_size && (
                      <div className="flex justify-between gap-4">
                        <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Kích thước sàng / Phẩm cấp', 'Screen Size / Grade')}</span>
                        <span className="font-medium text-right">{product.screen_size}{product.sub_category ? ` · ${product.sub_category}` : ''}</span>
                      </div>
                    )}
                    {product.origin_region && (
                      <div className="flex justify-between gap-4">
                        <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Vùng trồng', 'Origin Region')}</span>
                        <span className="font-medium text-right">{product.origin_region}</span>
                      </div>
                    )}
                    {isGreen && (
                      <>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Niên vụ', 'Harvest Year')}</span>
                          <span className="font-medium text-right">{product.harvest_year}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Độ ẩm / Tỷ trọng / Lỗi', 'Moisture / Density / Defects')}</span>
                          <span className="font-medium text-right">{product.moisture_content} · {product.density}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between gap-4">
                      <span className="text-[#202020]/60 dark:text-[#F1EFEA]/60">{t('Số lượng đặt tối thiểu (MOQ)', 'Minimum Order Quantity')}</span>
                      <span className="font-medium text-right">{product.moq}</span>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
        );
      })()}

      {!isGiftOrMerch &&
        !isNutsSnacks &&
        (product.category === 'roasted_beans' ||
          product.category === 'roasted' ||
          String(product.category) === 'signature_reserve' ||
          product.slug.includes('espresso') ||
          hasVolumeTiers) && (
          <CafeMarginCalculator product={product} />
        )}

      {/* Dedicated Brewing Guideline & Tasting Notes for Roasted Coffee Lines */}
      {!isNutsSnacks && <RoastedGuidelineTastingCard product={product} />}

      {/* Rich Brand-Grade Product Dossier (Story, Sensory Profile, Ingredients, Nutrition, Brewing & Specs) */}
      <ProductRichDetailSection product={product} />

      {/* Customer Reviews with Real Photos & 4-Axis Sensory Profile (Compact) */}
      <section className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
        <ScrollReveal variant="header" className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA] leading-snug">
              {t('Đánh giá thực tế & Cảm quan 4 trục từ Khách hàng', 'Verified Photo Reviews & 4-Axis Sensory Profile')}
            </h2>
            <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65 mt-0.5">
              {t(
                'Đính kèm ảnh tách cà phê thật bạn tự pha để nhận ngay +30 điểm ROAR.',
                'Attach a real photo of your brew to earn +30 ROAR Loyalty Points.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {reviews.length > 0 && (
              <div className="text-right font-mono tabular-nums">
                <p className="text-lg font-bold text-[#00552B] dark:text-[#C6A667] leading-none">
                  {(reviews.reduce((s, r) => s + Number(r.rating || 5), 0) / reviews.length).toFixed(1)} ★
                </p>
                <p className="text-[11px] text-[#202020]/60 dark:text-white/60 mt-0.5">
                  {reviews.length} {t('đánh giá', 'reviews')}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setReviewFormOpen((prev) => !prev)}
              aria-expanded={reviewFormOpen}
              className="px-3.5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {reviewFormOpen
                  ? t('Đóng biểu mẫu', 'Hide Form')
                  : t('Viết đánh giá (+30 điểm)', 'Write Review (+30 pts)')}
              </span>
            </button>
          </div>
        </ScrollReveal>

        {/* Aggregate Community 4-Axis Sensory Bars & Photo Strip */}
        {reviews.length > 0 && (() => {
          const avg = (key: string) =>
            reviews.reduce((sum, r) => sum + Number(r[key] || 4), 0) / reviews.length;
          const photos = reviews.filter((r) => typeof r.photo_url === 'string' && r.photo_url.length > 0);
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-3 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10">
              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: t('Độ đậm (Body)', 'Body'), val: avg('score_body') },
                  { label: t('Chua thanh', 'Acidity'), val: avg('score_acidity') },
                  { label: t('Hương thơm', 'Aroma'), val: avg('score_aroma') },
                  { label: t('Hậu ngọt', 'Sweetness'), val: avg('score_sweetness') },
                ].map((axis) => (
                  <div key={axis.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#202020]/80 dark:text-white/80">{axis.label}</span>
                      <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                        {axis.val.toFixed(1)}/5
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#00552B] dark:bg-[#C6A667] rounded-full"
                        style={{ width: `${Math.min(100, Math.round((axis.val / 5) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {photos.length > 0 && (
                <div className="md:col-span-5 flex items-center gap-2 overflow-x-auto">
                  {photos.slice(0, 6).map((rev) => (
                    <button
                      type="button"
                      key={`thumb-${rev.id}`}
                      onClick={() => setReviewLightboxImg(rev.photo_url)}
                      className="w-12 h-12 rounded-lg overflow-hidden border border-[#202020]/15 dark:border-white/15 shrink-0 cursor-pointer hover:opacity-90"
                    >
                      <img src={rev.photo_url} alt={rev.author_name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Compact Collapsible 2-Column Review Form */}
        {reviewFormOpen && (
          <form onSubmit={submitReview} className="bg-[#F8F5EF] dark:bg-[#0E1512] p-3.5 sm:p-4 rounded-xl border border-[#202020]/10 dark:border-white/10 space-y-3">
            {!user && (
              <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70">
                {t('Vui lòng ', 'Please ')}
                <Link to={localePath('/account')} className="text-[#00552B] dark:text-[#C6A667] underline font-medium">
                  {t('đăng nhập tài khoản thành viên', 'sign in')}
                </Link>
                {t(' để gửi đánh giá & nhận +30 điểm.', ' to submit a review & earn +30 pts.')}
              </p>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              <div className="lg:col-span-6 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="space-y-1">
                    <span className="text-[#202020]/70 dark:text-white/70 block text-[11px]">{t('Chấm sao thực tế', 'Your Star Rating')}</span>
                    <div className="flex items-center gap-1 py-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewRating(starVal)}
                          aria-label={`${starVal} stars`}
                          className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              starVal <= reviewRating
                                ? 'text-[#C6A667] fill-[#C6A667]'
                                : 'text-[#202020]/20 dark:text-white/20'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-1.5 font-mono text-xs font-bold text-[#00552B] dark:text-[#C6A667]">
                        {reviewRating}.0
                      </span>
                    </div>
                  </div>
                  <label className="space-y-1">
                    <span className="text-[#202020]/70 dark:text-white/70 block text-[11px]">{t('Cách pha của bạn', 'Brew Method')}</span>
                    <select
                      value={reviewBrewMethod}
                      onChange={(e) => setReviewBrewMethod(e.target.value)}
                      className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2 py-1.5 text-xs"
                    >
                      <option value="Pha Nóng (Hòa Tan)">{t('Pha Nóng (Hòa Tan)', 'Hot Instant Brew')}</option>
                      <option value="Pha Đá (Hòa Tan)">{t('Pha Đá (Hòa Tan)', 'Iced Instant Brew')}</option>
                      <option value="Phin Truyền Thống">Phin Truyền Thống</option>
                      <option value="Espresso Máy">Espresso Máy</option>
                      <option value="Pour-Over / V60">Pour-Over / V60</option>
                      <option value="Cold Brew">Cold Brew</option>
                      <option value="Moka Pot / Pha Sữa">Moka Pot / Pha Sữa</option>
                    </select>
                  </label>
                </div>

                {/* 4-Axis Sensory Sliders */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  {[
                    { label: t('Độ đậm (Body)', 'Body'), value: scoreBody, set: setScoreBody },
                    { label: t('Chua thanh', 'Acidity'), value: scoreAcidity, set: setScoreAcidity },
                    { label: t('Hương thơm', 'Aroma'), value: scoreAroma, set: setScoreAroma },
                    { label: t('Hậu ngọt', 'Sweetness'), value: scoreSweetness, set: setScoreSweetness },
                  ].map((s) => (
                    <label key={s.label} className="space-y-0.5">
                      <div className="flex justify-between">
                        <span className="text-[#202020]/75 dark:text-white/75">{s.label}</span>
                        <span className="font-mono font-semibold text-[#00552B] dark:text-[#C6A667] tabular-nums">{s.value}/5</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={s.value}
                        onChange={(e) => s.set(Number(e.target.value))}
                        className="w-full accent-[#00552B] h-1.5"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2.5">
                <textarea
                  required
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={t('Chia sẻ cảm nhận hương vị, độ tươi hạt và tỷ lệ pha của bạn...', 'Share your tasting notes, bean freshness, and brew ratio...')}
                  className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex-1 min-w-[180px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-[#00552B]/35 dark:border-[#C6A667]/40 bg-white dark:bg-[#16221C] text-xs cursor-pointer hover:border-[#00552B]">
                    <Camera className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                    <span className="text-[#00552B] dark:text-[#C6A667] font-medium truncate">
                      {reviewPhotoPreview
                        ? t('Đổi ảnh đã chọn', 'Change photo')
                        : t('Đính kèm ảnh (+30 điểm)', 'Attach photo (+30 pts)')}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleReviewPhotoChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!user}
                    className="px-4 py-2 bg-[#00552B] text-white text-xs font-semibold rounded-lg hover:bg-[#003D25] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {t('Gửi đánh giá', 'Submit Review')}
                  </button>
                </div>

                {reviewPhotoPreview && (
                  <div className="relative inline-block">
                    <img
                      src={reviewPhotoPreview}
                      alt="Preview"
                      className="w-14 h-14 rounded-lg object-cover border border-[#202020]/15 dark:border-white/15"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setReviewPhotoDataUrl('');
                        setReviewPhotoPreview('');
                      }}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        )}

        {/* Compact Reviews List or Sleek Empty Row */}
        {reviews.length === 0 ? (
          !reviewFormOpen && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70">
              <span>
                {t(
                  'Chưa có đánh giá nào cho sản phẩm này. Chia sẻ ảnh tách cà phê đầu tiên để nhận +30 điểm ROAR!',
                  'No reviews yet for this product. Share the first brew photo to earn +30 ROAR points!'
                )}
              </span>
              <button
                type="button"
                onClick={() => setReviewFormOpen(true)}
                className="font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline cursor-pointer whitespace-nowrap"
              >
                {t('Đánh giá ngay →', 'Review now →')}
              </button>
            </div>
          )
        ) : (() => {
          const filteredReviews = reviews.filter((rev) => {
            if (reviewFilter === 'photo') return typeof rev.photo_url === 'string' && rev.photo_url.length > 0;
            if (reviewFilter === 'verified') return Number(rev.verified_purchase) === 1;
            if (reviewFilter === 'five') return Number(rev.rating || 5) === 5;
            return true;
          });
          const photoCount = reviews.filter((r) => typeof r.photo_url === 'string' && r.photo_url.length > 0).length;
          const verifiedCount = reviews.filter((r) => Number(r.verified_purchase) === 1).length;
          return (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `${t('Tất cả', 'All')} (${reviews.length})` },
                  { id: 'photo', label: `${t('Có ảnh thật', 'With Photos')} (${photoCount})` },
                  { id: 'verified', label: `${t('Đã mua xác thực', 'Verified')} (${verifiedCount})` },
                  { id: 'five', label: '5 ★' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReviewFilter(tab.id as 'all' | 'photo' | 'verified' | 'five')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      reviewFilter === tab.id
                        ? 'bg-[#00552B] text-white'
                        : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:text-[#00552B] dark:hover:text-[#C6A667]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredReviews.length === 0 ? (
                <p className="text-xs text-[#202020]/60 dark:text-white/60 py-3">
                  {t('Chưa có đánh giá nào khớp bộ lọc này.', 'No reviews match this filter yet.')}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredReviews.map((rev) => {
                    const isHelpful = Boolean(helpfulReviewIds[String(rev.id)]);
                    return (
                      <div key={rev.id} className="p-3.5 rounded-lg bg-[#FAF7F0] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">{rev.author_name}</span>
                            {rev.brew_method && (
                              <span className="text-[11px] font-mono text-[#00552B] dark:text-[#C6A667] truncate">
                                · {rev.brew_method}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#202020]/50 dark:text-[#F1EFEA]/50 font-mono tabular-nums shrink-0">
                            {String(rev.created_at || '').slice(0, 10)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[#C6A667]">
                          {Array.from({ length: Number(rev.rating || 5) }).map((_, idx) => (
                            <Star key={idx} className="w-3 h-3 fill-[#C6A667]" />
                          ))}
                          {rev.verified_purchase === 1 && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-[#00552B] dark:text-[#C6A667] font-medium">
                              <Check className="w-3 h-3" /> {t('Đã mua hàng', 'Verified Purchase')}
                            </span>
                          )}
                          {Number(rev.points_awarded || 0) > 0 && (
                            <span className="ml-1.5 text-[10px] font-mono text-[#00552B] dark:text-[#7CE0A8]">
                              +{rev.points_awarded} pts
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#202020]/85 dark:text-[#F1EFEA]/85 leading-relaxed">{rev.comment}</p>
                        {(rev.score_body || rev.score_aroma) && (
                          <div className="flex flex-wrap gap-2.5 text-[10px] font-mono text-[#202020]/60 dark:text-white/60 tabular-nums">
                            <span>{t('Đậm', 'Body')}: {rev.score_body || 4}/5</span>
                            <span>{t('Chua', 'Acid')}: {rev.score_acidity || 3}/5</span>
                            <span>{t('Thơm', 'Aroma')}: {rev.score_aroma || 4}/5</span>
                            <span>{t('Ngọt', 'Sweet')}: {rev.score_sweetness || 4}/5</span>
                          </div>
                        )}
                        <div className="flex items-end justify-between gap-2 pt-1">
                          {rev.photo_url ? (
                            <button
                              type="button"
                              onClick={() => setReviewLightboxImg(rev.photo_url)}
                              className="block w-20 h-20 rounded-lg overflow-hidden border border-[#202020]/15 dark:border-white/15 cursor-pointer"
                            >
                              <img src={rev.photo_url} alt="Customer coffee brew" className="w-full h-full object-cover" />
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() => toggleReviewHelpful(rev.id)}
                            className={`text-[11px] font-medium px-2.5 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              isHelpful
                                ? 'border-[#00552B] bg-[#00552B]/10 text-[#00552B] dark:border-[#C6A667] dark:bg-[#C6A667]/15 dark:text-[#C6A667]'
                                : 'border-[#202020]/12 dark:border-white/12 text-[#202020]/65 dark:text-white/65 hover:border-[#00552B]'
                            }`}
                          >
                            {t('Hữu ích', 'Helpful')} {isHelpful ? '(1)' : ''}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {reviewLightboxImg && (
          <div
            className="fixed inset-0 z-[85] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setReviewLightboxImg(null)}
          >
            <img
              src={reviewLightboxImg}
              alt="Customer review photo"
              className="max-w-full max-h-[85vh] rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </section>

      {/* Product & Coffee Knowledge FAQ Accordion */}
      {(() => {
        const isGreenItem = product.category === 'green_bean';
        const isVoucherItem = product.sub_category === 'Gift Voucher' || product.slug.startsWith('gift-voucher-');
        const richDossier = getProductRichDossier(product);
        const faqList =
          richDossier && richDossier.faqs.length > 0
            ? richDossier.faqs.map((f) => ({
                q: lang === 'vi' ? f.qVi : f.qEn,
                a: lang === 'vi' ? f.aVi : f.aEn,
              }))
            : isGreenItem
          ? [
              {
                q: t('Ký hiệu CBU và Culi trong thông số lô hàng có nghĩa là gì?', 'What do CBU and Culi mean in lot specifications?'),
                a: t(
                  'CBU là ký hiệu thương mại chính thức của ROAR COFFEE cho phương pháp chế biến ướt (Washed Process). Culi dùng để chỉ phân loại hình thái học hạt tròn đơn nhân (Peaberry), không phải loài thực vật riêng.',
                  'CBU is ROAR COFFEE’s official commercial designation for Washed Process. Culi denotes single-seed peaberry morphology rather than a separate botanical species.'
                ),
              },
              {
                q: t('ROAR COFFEE có hỗ trợ gửi mẫu thử và cung cấp COA theo lô không?', 'Do you provide green sample lots and COA reports?'),
                a: t(
                  'Có. Đối tác rang xay có thể nhấn "Yêu cầu mẫu thử" ngay trên trang để nhận mẫu test ẩm (≤12.5%), tỷ trọng, cỡ sàng và phiếu COA theo mùa vụ.',
                  'Yes. Roasters may click Request Sample on this page to evaluate moisture (≤12.5%), screen distribution, density and verified COA paperwork.'
                ),
              },
              {
                q: t('Quy cách đóng bao thương mại và điều kiện xuất khẩu áp dụng thế nào?', 'What packaging weights and commercial Incoterms are supported?'),
                a: t(
                  'Chúng tôi đóng bao đay / GrainPro 30kg, 60kg, 69kg hoặc bao jumbo 1,000kg theo điều kiện EXW, FOB hoặc CIF thỏa thuận trong hợp đồng.',
                  'Standard commercial lots ship in 30kg, 60kg, 69kg jute/GrainPro bags or 1,000kg jumbo totes under EXW, FOB or CIF Incoterms.'
                ),
              },
            ]
          : isVoucherItem
            ? [
                {
                  q: t('Gift E-Voucher ROAR được gửi tới người nhận bằng cách nào?', 'How is a ROAR Gift E-Voucher delivered?'),
                  a: t(
                    'Sau khi thanh toán xác nhận, mã ROAR-GIFT-... được kích hoạt ngay để gửi qua Email hoặc SMS/Zalo kèm lời chúc riêng của bạn.',
                    'Once payment settles, the unique ROAR-GIFT-... voucher code activates for instant delivery via Email or SMS/Zalo.'
                  ),
                },
                {
                  q: t('Cách sử dụng mã Gift E-Voucher khi mua hàng?', 'How do recipients redeem their Gift E-Voucher?'),
                  a: t(
                    'Người nhận chỉ cần nhập mã ROAR-GIFT-... vào ô "Áp dụng Voucher" tại bước Thanh toán để trừ trực tiếp đúng mệnh giá vào đơn hàng.',
                    'Enter the ROAR-GIFT-... code in the Checkout Promo Code field to deduct its full face value directly from the order.'
                  ),
                },
              ]
            : product.category === 'pepper'
              ? [
                  {
                    q: t('Tiêu Đen và Tiêu Sọ Tây Nguyên có nguyên chất 100% không?', 'Are ROAR Central Highlands Black & White Peppers 100% pure?'),
                    a: t(
                      'Cam kết 100% hạt tiêu thu hái chín chọn lọc từ Đắk Lắk – Gia Lai, không pha tạp, không phẩm màu, giữ trọn vị cay nồng và tinh dầu tự nhiên.',
                      '100% pure selected peppercorns harvested from Dak Lak and Gia Lai with zero fillers or artificial colors, preserving natural piperine heat and aroma.'
                    ),
                  },
                  {
                    q: t('Hạn sử dụng và cách bảo quản hũ tiêu & cối xay 70g?', 'How should glass pepper jars and 70g grinders be stored?'),
                    a: t(
                      'Đóng nắp kín ngay sau khi sử dụng, đặt ở nơi khô ráo, thoáng mát, tránh hơi ẩm trực tiếp từ bếp đun. Hạn sử dụng 24 tháng.',
                      'Keep the lid tightly sealed in a cool, dry pantry away from cooking steam. Best aroma within 24 months.'
                    ),
                  },
                ]
            : product.category === 'nuts_snacks_cacao'
              ? [
                  {
                    q: t('Tôi có thể mua nhiều quy cách của cùng một sản phẩm trong một đơn hàng không?', 'Can I purchase multiple pack sizes of the same product in one order?'),
                    a: t(
                      'Có. Mỗi quy cách có mã SKU, khối lượng và tồn kho độc lập. Khi thêm hai quy cách khác nhau vào giỏ hàng, hệ thống tách thành hai dòng riêng biệt để bạn dễ kiểm tra số lượng và tổng tiền.',
                      'Yes. Each pack size has its own SKU, weight, and stock count. Adding two variants of the same product creates two separate lines in your cart.'
                    ),
                  },
                  {
                    q: t('Khối lượng sản phẩm còn vỏ và tách vỏ được hiển thị như thế nào?', 'How are in-shell vs. kernel weights displayed?'),
                    a: t(
                      'Các sản phẩm bán nguyên vỏ (như mắc ca nứt vỏ, hạnh nhân rang bơ còn vỏ, óc chó nguyên vỏ, hạt dẻ cười còn vỏ) đều được ghi rõ "Khối lượng gồm vỏ". Riêng điều rang muối vỏ lụa ghi rõ "Còn vỏ lụa" trên trang sản phẩm.',
                      'Products sold in-shell clearly display "Weight includes shell", while salted skin-on cashews note "Skin-on" directly on the product page.'
                    ),
                  },
                ]
            : [
                {
                  q: t('Nên chọn Cà phê Nguyên hạt (Whole Bean) hay Xay sẵn cho Phin / Espresso?', 'Should I choose Whole Bean or pre-ground for Phin / Espresso?'),
                  a: t(
                    'Nếu có máy xay tại nhà hoặc quán, hãy chọn Nguyên hạt để giữ tối đa hương thơm lâu hơn. Nếu pha ngay, bạn có thể chọn sẵn cỡ xay Phin (vừa-thô) hoặc Espresso (mịn) ngay trong tùy chọn.',
                    'Choose Whole Bean if you grind fresh on demand. Otherwise, select our calibrated Phin (medium-coarse) or Espresso (fine) grind option above.'
                  ),
                },
                {
                  q: t('Cà phê ROAR rang mộc bảo quản được bao lâu để giữ trọn hương vị?', 'How should ROAR fresh-roasted coffee be stored and what is its shelf life?'),
                  a: t(
                    'Cà phê được đóng túi van một chiều chống oxy hóa, hạn sử dụng 12 tháng kể từ ngày rang. Hương vị đạt đỉnh trong 1–8 tuần đầu ở nơi khô ráo, tránh ánh nắng trực tiếp.',
                    'Packed in one-way degassing valve bags with a 12-month shelf life. Peak aromatics shine within weeks 1–8 when kept sealed in a cool, dark cupboard.'
                  ),
                },
                {
                  q: t('Mua số lượng lớn theo kg cho quán/văn phòng có được chiết khấu tự động không?', 'Do bulk kg orders for cafes and offices receive automatic tier discounts?'),
                  a: t(
                    'Với dòng Cà phê Hạt rang theo kg, hệ thống tự động áp dụng bảng giá 5 nấc sản lượng (1kg, 5–19kg, 20–49kg, 50–99kg và ≥100kg) ngay khi tăng số lượng hoặc trong giỏ hàng.',
                    'Yes. All roasted-bean kg SKUs automatically calculate 5 volume pricing tiers (1kg, 5–19kg, 20–49kg, 50–99kg and ≥100kg) in real time.'
                  ),
                },
              ];

        return (
          <section className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
            <ScrollReveal variant="header" className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
              <h2 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA]">
                {t('Câu hỏi Thường gặp Về Sản phẩm', 'Product & Brewing FAQ')}
              </h2>
            </ScrollReveal>
            <div className="divide-y divide-[#202020]/10 dark:divide-white/10">
              {faqList.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className="py-2.5 first:pt-0.5 last:pb-0.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#00552B] dark:text-[#C6A667]' : ''}`} />
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 text-xs sm:text-sm text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Deepen Your Knowledge — Bidirectional Journal Discovery */}
      {matchedJournalArticles.length > 0 && (
        <section className="space-y-3.5">
          <ScrollReveal variant="header" className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#00552B] dark:text-[#C6A667] font-semibold flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                ROAR COFFEE JOURNAL
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA] mt-0.5">
                {t('Tìm hiểu thêm về cà phê này', 'Deepen Your Knowledge')}
              </h2>
            </div>
            <Link
              to={localePath('/journal')}
              className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline whitespace-nowrap"
            >
              {t('Khám phá thư viện kiến thức B001–B050 →', 'Explore B001–B050 Journal →')}
            </Link>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {matchedJournalArticles.map((art, idx) => (
              <ScrollReveal key={art.slug} variant="card" staggerIndex={idx} columns={4} className="h-full">
                <Link
                  to={localePath(`/journal/${art.slug}`)}
                  className="group h-full bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-4 flex flex-col justify-between gap-2.5 hover:border-[#00552B]/40 dark:hover:border-[#C6A667]/40 hover:-translate-y-0.5 transition-all"
                >
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[#202020]/55 dark:text-[#F1EFEA]/55">
                      <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667]">
                        {art.nodeMeta?.code || 'JOURNAL'}
                      </span>
                      {' · '}
                      <span>{localizeJournalCategory(art.category, lang)}</span>
                      {art.reading_time ? ` · ${art.reading_time}` : ''}
                    </p>
                    <h3 className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA] leading-snug line-clamp-2 group-hover:text-[#00552B] dark:group-hover:text-[#C6A667] transition-colors">
                      {lang === 'vi' ? art.title_vi : art.title_en}
                    </h3>
                    <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65 leading-relaxed line-clamp-2">
                      {lang === 'vi' ? art.excerpt_vi : art.excerpt_en}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1 pt-0.5">
                    {t('Đọc bài phân tích', 'Read Analysis')} →
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Cross-sell "Mua kèm" on Coffee Product Pages */}
      {crossSell.length > 0 && !isNutsSnacks && (
        <section className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-4 sm:p-5 space-y-4">
          <ScrollReveal variant="header" className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#00552B] dark:text-[#C6A667] font-semibold">
                {t('MUA KÈM CÙNG CÀ PHÊ', 'PAIR WITH YOUR COFFEE')}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA] mt-0.5">
                {t('Gợi ý Hạt & Đồ ăn nhẹ dùng kèm', 'Suggested Nuts & Snacks Pairing')}
              </h2>
            </div>
            <Link
              to={localePath('/coffee/hat-do-an-nhe-cacao')}
              className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline whitespace-nowrap"
            >
              {t('Xem tất cả 22 sản phẩm Hạt & Cacao →', 'Browse all 22 Nuts & Cacao items →')}
            </Link>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {crossSell.map((cs) => {
              const csDefaultIdx = getDefaultVariantIndex(cs.variants, cs.status);
              const csIdx = crossSellVariantMap[cs.id] ?? csDefaultIdx;
              const csVariant = cs.variants[csIdx] || cs.variants[0];
              const csBuyable = csVariant ? isVariantBuyable(csVariant, cs.status) : cs.status === 'active' && cs.inventory > 0;
              const csAvail = csVariant ? getVariantAvailabilityMeta(csVariant, cs.status) : null;
              return (
                <div
                  key={cs.id}
                  className="rounded-xl border border-[#202020]/10 dark:border-white/10 bg-[#FAF7F0]/60 dark:bg-[#0E1512] p-3 flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3">
                    <Link
                      to={localePath(`/product/${cs.slug}`)}
                      className="w-20 h-24 rounded-lg overflow-hidden bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 shrink-0"
                    >
                      <MediaImage
                        imageKey={csVariant?.imageKey || cs.image_key}
                        alt={lang === 'vi' ? cs.name_vi : cs.name_en}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[10px] font-mono text-[#00552B] dark:text-[#C6A667] block truncate">
                        {csVariant?.sku || cs.sku}
                      </span>
                      <Link
                        to={localePath(`/product/${cs.slug}`)}
                        className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] line-clamp-2 leading-snug block"
                      >
                        {lang === 'vi' ? cs.name_vi : cs.name_en}
                      </Link>
                      <p className="text-sm font-bold text-[#00552B] dark:text-[#C6A667] font-mono tabular-nums">
                        {formatPrice(csVariant?.priceVnd ?? cs.price_vnd, csVariant?.priceUsd ?? cs.price_usd)}
                      </p>
                    </div>
                  </div>

                  {cs.variants.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {cs.variants.map((v, vIdx) => (
                        <button
                          key={v.id || v.sku || v.label}
                          type="button"
                          onClick={() => setCrossSellVariantMap((prev) => ({ ...prev, [cs.id]: vIdx }))}
                          className={`px-2 py-1 rounded border text-[11px] font-medium truncate cursor-pointer transition-colors ${
                            vIdx === csIdx
                              ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/10 dark:bg-[#C6A667]/20 text-[#003D25] dark:text-[#C6A667] font-semibold'
                              : 'border-[#202020]/15 dark:border-white/15 text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:border-[#00552B]/40'
                          }`}
                        >
                          {lang === 'en' && v.labelEn ? v.labelEn : localizeVariantLabel(v.label, lang)}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!csBuyable}
                    onClick={() => {
                      if (!csBuyable || !csVariant) return;
                      addToCart({
                        productId: cs.id,
                        slug: cs.slug,
                        sku: csVariant.sku || cs.sku,
                        variantId: csVariant.id,
                        nameVi: cs.name_vi,
                        nameEn: cs.name_en,
                        variantLabel: csVariant.label,
                        unitPriceVnd: csVariant.priceVnd,
                        unitPriceUsd: csVariant.priceUsd,
                        quantity: 1,
                        imageKey: csVariant.imageKey || cs.image_key,
                        unit: 'unit',
                      });
                      showToast(
                        t(
                          `Đã thêm ${cs.name_vi} (${csVariant.label}) vào giỏ hàng`,
                          `Added ${cs.name_en} (${csVariant.labelEn || csVariant.label}) to cart`
                        )
                      );
                    }}
                    className={`w-full py-2 rounded-lg text-xs font-semibold transition-colors ${
                      csBuyable
                        ? 'bg-[#00552B] hover:bg-[#003D25] text-white cursor-pointer'
                        : 'bg-[#202020]/12 dark:bg-white/10 text-[#202020]/50 dark:text-[#F1EFEA]/50 cursor-not-allowed'
                    }`}
                  >
                    {csBuyable
                      ? t('+ Thêm vào giỏ mua kèm', '+ Add Pairing to Cart')
                      : csAvail
                        ? lang === 'vi'
                          ? csAvail.labelVi
                          : csAvail.labelEn
                        : t('Tạm hết hàng', 'Out of stock')}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-3.5">
          <ScrollReveal variant="header">
            <h2 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA]">{t('Sản phẩm liên quan', 'Related Products')}</h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((r, idx) => {
              const rPrice = getProductSellablePriceSummary(r);
              return (
                <ScrollReveal key={r.id} variant="card" staggerIndex={idx} columns={4} className="h-full">
                  <Link
                    to={localePath(`/product/${r.slug}`)}
                    className="block h-full bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 overflow-hidden hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="aspect-[4/5] bg-[#F8F5EF] dark:bg-[#0E1512]">
                      <MediaImage imageKey={r.image_key} alt={lang === 'vi' ? r.name_vi : r.name_en} brandMark="bottom-left" className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 space-y-1">
                      <span className="text-[11px] font-mono text-[#00552B] dark:text-[#C6A667]">{r.sku}</span>
                      <h3 className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA] line-clamp-1">{lang === 'vi' ? r.name_vi : r.name_en}</h3>
                      <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] tabular-nums block">
                        {rPrice.hasDifferentPrices ? `${t('Từ', 'From')} ` : ''}
                        {formatPrice(rPrice.minVnd, rPrice.minUsd)}
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      )}

      <RecentlyViewedStrip excludeSlug={product.slug} />

      <B2BInquiryModal
        open={b2bOpen}
        onClose={() => setB2bOpen(false)}
        defaultType={b2bType}
        productSku={effectiveSku}
        productTitle={lang === 'vi' ? product.name_vi : product.name_en}
      />

      <GiftVoucherModal
        isOpen={giftModalOpen}
        initialProduct={product}
        allVoucherProducts={voucherCatalog.length > 0 ? voucherCatalog : [product, ...related.filter((r) => r.sub_category === 'Gift Voucher' || r.slug.startsWith('gift-voucher-'))]}
        initialMode={giftModalMode}
        onClose={() => setGiftModalOpen(false)}
      />

      {/* Floating Sticky Bottom Buy Bar — Desktop & Mobile (stimulates purchase while scrolling details) */}
      {showStickyBuy && !cartOpen && !giftModalOpen && !b2bOpen && !lightboxOpen && (
        <div
          role="region"
          aria-label={t('Thanh mua nhanh sản phẩm', 'Quick purchase bar')}
          className="fixed bottom-[calc(56px+env(safe-area-inset-bottom,0px))] lg:bottom-0 inset-x-0 z-[46] bg-white/98 dark:bg-[#131F19]/98 backdrop-blur-md border-t border-[#00552B]/25 dark:border-[#C6A667]/35 border-b border-b-[#202020]/10 dark:border-b-white/10 lg:border-b-0 shadow-[0_-8px_28px_rgba(0,0,0,0.18)]"
        >
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-[60px] lg:h-[68px] flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Product Summary */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="hidden sm:block w-11 h-11 rounded-lg overflow-hidden border border-[#202020]/10 dark:border-white/10 bg-[#F8F5EF] dark:bg-[#0E1512] shrink-0">
                <MediaImage
                  imageKey={effectiveImageKey}
                  alt={lang === 'vi' ? product.name_vi : product.name_en}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] sm:text-sm font-bold text-[#202020] dark:text-[#F1EFEA] truncate">
                  {lang === 'vi' ? product.name_vi : product.name_en}
                </p>
                <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm truncate">
                  <span className="font-mono font-extrabold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                    {isGreen
                      ? t('Giá sỉ theo lô B2B', 'B2B Lot Pricing')
                      : formatPrice(effectiveUnitVnd * quantity, effectiveUnitUsd * quantity)}
                  </span>
                  {!isGreen && (
                    <span className="text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/65 truncate">
                      · {hasVolumeTiers ? `${quantity} kg` : activeVariantDisplayLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Controls: Stepper (Desktop) + Conversion CTAs */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {!isGreen && !isGiftVoucher && variantBuyable && (
                <div className="hidden md:flex items-center border border-[#202020]/15 dark:border-white/15 rounded-lg bg-[#F8F5EF] dark:bg-[#0E1512]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={t('Giảm số lượng', 'Decrease quantity')}
                    className="px-2.5 py-1.5 text-sm font-bold hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-xs font-mono font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) =>
                        typeof activeVariant.inventory === 'number' && activeVariant.inventory > 0
                          ? Math.min(activeVariant.inventory, q + 1)
                          : q + 1
                      )
                    }
                    aria-label={t('Tăng số lượng', 'Increase quantity')}
                    className="px-2.5 py-1.5 text-sm font-bold hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              )}

              {isGreen ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setB2bType('sample_request');
                      setB2bOpen(true);
                    }}
                    className="px-3 sm:px-4 py-2 rounded-lg border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-xs font-semibold cursor-pointer whitespace-nowrap hover:bg-[#00552B]/5"
                  >
                    {t('Mẫu thử', 'Sample')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setB2bType('green_quotation');
                      setB2bOpen(true);
                    }}
                    className="px-3.5 sm:px-5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    {t('Nhận báo giá sỉ', 'Request Quote')}
                  </button>
                </>
              ) : isGiftVoucher ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGiftModalMode('self');
                      setGiftModalOpen(true);
                    }}
                    className="px-3 sm:px-4 py-2 rounded-lg border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-xs font-semibold cursor-pointer whitespace-nowrap hover:bg-[#00552B]/5"
                  >
                    {t('Mua dùng', 'For Me')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGiftModalMode('gift');
                      setGiftModalOpen(true);
                    }}
                    className="px-3.5 sm:px-5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>{t('Gửi tặng ngay', 'Send Gift Now')}</span>
                  </button>
                </>
              ) : !variantBuyable ? (
                <button
                  type="button"
                  disabled
                  className="px-4 sm:px-6 py-2 rounded-lg bg-[#202020]/12 dark:bg-white/10 text-[#202020]/55 dark:text-[#F1EFEA]/55 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-not-allowed"
                >
                  {lang === 'vi' ? variantAvail.labelVi : variantAvail.labelEn}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleAdd(false)}
                    className="px-3 sm:px-4 py-2 rounded-lg border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:bg-[#00552B]/5 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="sm:hidden">{t('+ Giỏ', '+ Cart')}</span>
                    <span className="hidden sm:inline">{t('Thêm vào giỏ', 'Add to Cart')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdd(true)}
                    className="px-4 sm:px-6 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-sm transition-colors"
                  >
                    {t('Mua ngay', 'Buy Now')}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
