import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Compass, Eye, Gamepad2, Gift, Heart, Printer, Scale, ScanBarcode, Search, Sparkles, Table2, Tag, X } from 'lucide-react';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { GiftVoucherModal } from '../components/GiftVoucherModal';
import { MediaImage } from '../components/MediaImage';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { RoastedCatalogGuideSection } from '../components/RoastedCatalogGuideSection';
import { RoarCubePromoSection } from '../components/roarcube/RoarCubePromoSection';
import { SmartBaristaStrip } from '../components/SmartBaristaStrip';
import { ScrollReveal } from '../components/ScrollReveal';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { parseCategoryBanners } from '../lib/categoryBanners';
import { useCompareProducts } from '../lib/compareStore';
import { localizeCoffeeType, localizeVariantLabel } from '../lib/i18nHelpers';
import { isProductTasteMatch, readTasteDna } from '../lib/memberPreferences';
import { getTierPriceRange, resolveVolumeTier } from '../lib/pricing';
import { printB2BQuoteSheet, printBrandCatalogue } from '../lib/printDocuments';
import { fetchProductsWithFallback } from '../lib/staticFallback';
import { TOTAL_GAMES_COUNT } from '../lib/gamesCatalog';
import { prefetchRoute } from '../lib/routePrefetch';
import { isGiftOrVoucherOrMerchProduct } from '../lib/dossiers/merchandiseDossiers';
import {
  NUTS_SNACKS_CATEGORY_KEY,
  NUTS_SNACKS_GROUPS,
  getDefaultVariantIndex,
  getProductSellablePriceSummary,
  getVariantAvailabilityMeta,
  isVariantBuyable,
  normalizeCategoryParam as normalizeSharedCategoryParam,
} from '../../shared/nutsSnacksCatalog';

function deriveMiniSensory(p: Product): { body: number; aroma: number; sweet: number } {
  const txt = `${p.name_vi} ${p.coffee_type} ${p.roast_profile_vi} ${p.tasting_notes_vi} ${p.processing_method}`.toLowerCase();
  const isRobusta = txt.includes('robusta') || txt.includes('culi') || txt.includes('phin') || txt.includes('đậm');
  const isArabica = txt.includes('arabica') || txt.includes('cầu đất') || txt.includes('hoa');
  const isHoney = txt.includes('honey') || txt.includes('mật ong') || txt.includes('sữa') || txt.includes('caramel');
  return {
    body: isRobusta ? 92 : isArabica ? 62 : 78,
    aroma: isArabica ? 92 : isHoney ? 86 : 80,
    sweet: isHoney ? 90 : isArabica ? 84 : 74,
  };
}

interface ShopPageProps {
  defaultCategory?:
    | 'all'
    | 'roasted'
    | 'roasted_beans'
    | 'drip_bag'
    | 'instant'
    | 'pepper'
    | 'nuts_snacks_cacao'
    | 'green_bean'
    | 'gift_voucher';
}

function normalizeCategoryParam(cat: string | null | undefined): string | null {
  if (!cat) return null;
  const normalized = normalizeSharedCategoryParam(cat);
  return normalized || null;
}

export const ShopPage: React.FC<ShopPageProps> = ({ defaultCategory = 'all' }) => {
  const { lang, t, localePath } = useI18n();
  const { user, settings, formatPrice, currency, setCurrency, addToCart, wishlist, toggleWishlist, showToast, activeGameClaims, pendingVoucherCode, setPendingVoucherCode } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlCat = normalizeCategoryParam(searchParams.get('category'));
  const [category, setCategory] = useState<string>(urlCat || defaultCategory);
  const [search, setSearch] = useState<string>(searchParams.get('q') || '');
  const [mascotFilter, setMascotFilter] = useState<string>('');
  const [gcTypeFilter, setGcTypeFilter] = useState<string>(searchParams.get('type') || 'all');
  const [gcScreenFilter, setGcScreenFilter] = useState<string>(searchParams.get('screen') || 'all');
  const [gcProcFilter, setGcProcFilter] = useState<string>(searchParams.get('proc') || 'all');
  const [nutsGroupFilter, setNutsGroupFilter] = useState<string>(searchParams.get('group') || 'all');
  const [kgByProduct, setKgByProduct] = useState<Record<number, number>>({});
  const [variantByProduct, setVariantByProduct] = useState<Record<number, number>>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [giftModalProduct, setGiftModalProduct] = useState<Product | null>(null);
  const [giftModalMode, setGiftModalMode] = useState<'self' | 'gift'>('gift');
  const [catBannerIdx, setCatBannerIdx] = useState(0);
  const { isCompared, toggle: toggleCompareItem } = useCompareProducts();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [qvVariantIdx, setQvVariantIdx] = useState(0);
  const [qvQty, setQvQty] = useState(1);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [tasteMatchOnly, setTasteMatchOnly] = useState(false);
  const [tasteDna, setTasteDna] = useState(() => readTasteDna(user?.id));

  useEffect(() => {
    setTasteDna(readTasteDna(user?.id));
    const onDnaUpdate = () => setTasteDna(readTasteDna(user?.id));
    window.addEventListener('roar:taste-dna-updated', onDnaUpdate);
    return () => window.removeEventListener('roar:taste-dna-updated', onDnaUpdate);
  }, [user?.id]);

  const displayedProducts = useMemo(() => {
    if (!tasteMatchOnly || !tasteDna) return products;
    return products.filter((p) => isProductTasteMatch(p, tasteDna));
  }, [products, tasteMatchOnly, tasteDna]);

  const handleToggleCompare = (product: Product) => {
    const res = toggleCompareItem(product);
    if (res.full) {
      showToast(t('Chỉ so sánh tối đa 3 sản phẩm cùng lúc', 'Compare up to 3 products at once'));
    } else if (res.added) {
      showToast(t('Đã thêm vào bảng so sánh cà phê', 'Added to coffee comparison'));
    }
  };

  const matchingCategoryBanners = useMemo(
    () =>
      parseCategoryBanners(settings?.cms_category_banners_json).filter(
        (b) => b.categoryKey === category && b.visible
      ),
    [settings?.cms_category_banners_json, category]
  );

  useEffect(() => {
    setCategory(urlCat || defaultCategory);
    setCatBannerIdx(0);
    if ((urlCat || defaultCategory) !== NUTS_SNACKS_CATEGORY_KEY) {
      setNutsGroupFilter('all');
    }
  }, [defaultCategory, urlCat]);

  useEffect(() => {
    if (matchingCategoryBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setCatBannerIdx((prev) => (prev + 1) % matchingCategoryBanners.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [matchingCategoryBanners.length]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
    setGcTypeFilter(searchParams.get('type') || 'all');
    setGcScreenFilter(searchParams.get('screen') || 'all');
    setGcProcFilter(searchParams.get('proc') || 'all');
    const groupParam = searchParams.get('group');
    if (groupParam) setNutsGroupFilter(groupParam);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (mascotFilter && category !== NUTS_SNACKS_CATEGORY_KEY) params.set('mascot', mascotFilter);
    if (category === 'green_bean') {
      if (gcTypeFilter !== 'all') params.set('coffee_type', gcTypeFilter);
      if (gcScreenFilter !== 'all') params.set('screen', gcScreenFilter);
      if (gcProcFilter !== 'all') params.set('processing', gcProcFilter);
    }
    if (category === NUTS_SNACKS_CATEGORY_KEY && nutsGroupFilter !== 'all') {
      params.set('sub_category', nutsGroupFilter);
    }

    fetchProductsWithFallback(params)
      .then((list) => setProducts(list))
      .finally(() => setLoading(false));
  }, [category, search, mascotFilter, gcTypeFilter, gcScreenFilter, gcProcFilter, nutsGroupFilter]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 sm:py-5 space-y-2.5 sm:space-y-3.5">
      <ScrollReveal variant="header" className="border-b border-[#202020]/10 dark:border-white/10 pb-2.5 sm:pb-3.5 space-y-2.5">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667]">
              {t('Danh mục Sản phẩm Chính thức', 'Official ROAR COFFEE Catalog')}
            </p>
            <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-[#202020] dark:text-[#F1EFEA] leading-tight">
              {category === 'roasted'
                ? t('Cà Phê Rang Xay', 'Roasted Coffee Collections')
                : category === 'roasted_beans'
                ? t('Cà Phê Hạt Rang (Giá Theo Kg)', 'Roasted Coffee Beans (Volume Tiers)')
                : category === 'drip_bag'
                ? t('Cà phê phin giấy', 'Drip Bag Coffee')
                : category === 'instant'
                ? t('Cà Phê Hòa Tan Silver & Gold', 'Instant Coffee — Silver & Gold')
                : category === 'pepper'
                ? t('Tiêu Đen & Tiêu Sọ Tây Nguyên', 'Highland Black & White Pepper')
                : category === NUTS_SNACKS_CATEGORY_KEY
                ? t('Hạt, Đồ ăn nhẹ & Cacao', 'Nuts, Snacks & Cacao')
                : category === 'green_bean'
                ? t('Cà Phê Nhân Xanh (Giá Theo Kg)', 'Green Coffee Beans (Per Kg Catalog)')
                : category === 'gift_voucher'
                ? t('Quà Tặng Merchandise & Gift Voucher', 'ROAR Merchandise & Gift Vouchers')
                : t('Tất Cả Sản Phẩm Cà Phê', 'All Coffee Products')}
            </h1>
          </div>

          <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded-md overflow-hidden text-[11px] sm:text-xs font-mono shrink-0">
            <button
              type="button"
              onClick={() => setCurrency('VND')}
              className={`px-2.5 py-1.5 cursor-pointer ${currency === 'VND' ? 'bg-[#00552B] text-white' : 'bg-white dark:bg-[#16221C] text-[#202020] dark:text-[#F1EFEA]'}`}
            >
              VND (₫)
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`px-2.5 py-1.5 cursor-pointer ${currency === 'USD' ? 'bg-[#00552B] text-white' : 'bg-white dark:bg-[#16221C] text-[#202020] dark:text-[#F1EFEA]'}`}
            >
              USD ($)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-0.5 sm:pb-0">
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (category === 'roasted_beans') {
                    printB2BQuoteSheet({
                      titleVi: 'Bảng Báo Giá Cà Phê Hạt Rang 5 Mức Sản Lượng (kg)',
                      titleEn: 'Roasted Coffee Beans — 5-Tier Volume Quotation (kg)',
                      subtitleVi: 'Áp dụng cho Quán Cà Phê, HORECA, Văn Phòng & Khách Sỉ ROAR COFFEE',
                      subtitleEn: 'Commercial wholesale schedule for Cafes, HORECA & Offices',
                      products: products.filter((p) => (p.pricing_tiers?.length || 0) > 0),
                      lang,
                      mode: 'roasted_beans',
                      formatPrice,
                      companySettings: settings,
                    });
                    return;
                  }
                  printBrandCatalogue({
                    products,
                    lang,
                    formatPrice,
                    companySettings: settings,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] text-[11px] sm:text-xs font-semibold rounded hover:bg-[#00552B]/8 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  {category === 'roasted_beans'
                    ? t('In Báo Giá Kg (PDF)', 'Export Kg Quote')
                    : t('Xuất Catalogue PDF', 'Export Catalogue PDF')}
                </span>
              </button>
            )}

            <Link
              to={localePath('/dat-nhanh')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#00552B]/25 dark:border-[#C6A667]/30 bg-white dark:bg-[#16221C] text-[#00552B] dark:text-[#C6A667] text-[11px] sm:text-xs font-semibold rounded hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>{t('Đặt nhanh 1 trang', 'Quick Order')}</span>
            </Link>

            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] text-[#202020] dark:text-[#F1EFEA] text-[11px] sm:text-xs font-semibold rounded hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ScanBarcode className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
              <span>{t('Quét mã bao bì', 'Scan Bag')}</span>
            </button>

            {category !== 'green_bean' && (
              tasteDna ? (
                <button
                  type="button"
                  onClick={() => setTasteMatchOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    tasteMatchOnly
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-white dark:bg-[#16221C] border-[#00552B]/30 dark:border-[#C6A667]/35 text-[#00552B] dark:text-[#C6A667]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('Hợp gu của tôi', 'My Taste DNA')}</span>
                </button>
              ) : (
                <Link
                  to={localePath('/account')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] text-[11px] sm:text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C6A667]" />
                  <span>{t('Lưu gu của bạn', 'Set Taste DNA')}</span>
                </Link>
              )
            )}

            <Link
              to={localePath('/coffee-lab?tab=quiz')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#00552B]/25 dark:border-[#C6A667]/30 bg-white dark:bg-[#16221C] text-[#00552B] dark:text-[#C6A667] text-xs font-semibold rounded hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('Tìm gu 30s', '30s Taste Quiz')}</span>
            </Link>

            <Link
              to={localePath('/coffee-lab?tab=wheel')}
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] text-[#202020] dark:text-[#F1EFEA] text-xs font-semibold rounded hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
              <span>{t('Bánh xe hương vị', 'Flavor Wheel')}</span>
            </Link>

            <Link
              to={localePath('/coffee/green-beans')}
              className="px-3 py-1.5 bg-[#003D25] text-[#C6A667] text-[11px] sm:text-xs font-semibold rounded hover:bg-[#00552B] transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">{t('Ma trận 27 SKUs →', '27-SKU Matrix →')}</span>
              <span className="hidden sm:inline">{t('Mở Ma Trận Nhân Xanh (27 SKUs) →', 'B2B Green Beans Matrix →')}</span>
            </Link>
        </div>

        {category === 'drip_bag' && (
          <p className="text-xs sm:text-sm text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-snug max-w-3xl">
            {t(
              'Cà phê rang xay trong phin giấy có quai gài miệng ly. Mỗi phin được bọc kín riêng. Chọn hộp 10 phin để thử gu hoặc túi zip 30 phin để pha hằng ngày.',
              'Ground coffee in a paper filter that hooks onto your cup. Each drip bag is individually sealed. Choose a box of 10 to find your favorite or a zip pouch of 30 for everyday brewing.'
            )}
          </p>
        )}
        {category === NUTS_SNACKS_CATEGORY_KEY && (
          <p className="text-xs sm:text-sm text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-snug max-w-3xl">
            {t(
              '22 sản phẩm gồm Hạt, Trái cây sấy, Granola & Bánh hạt và Cacao pha chế. Chọn quy cách túi hoặc hộp trực tiếp trên thẻ hoặc trang chi tiết sản phẩm.',
              '22 curated products across Nuts, Dried Fruit, Granola & Nut Snacks, and Cacao Powder. Select pack size directly on the card or product detail page.'
            )}
          </p>
        )}
      </ScrollReveal>

      {/* Filters Bar */}
      <div className="flex flex-col xl:flex-row gap-2 items-stretch xl:items-center justify-between">
        <div className="flex items-center flex-wrap gap-1 p-1 bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 rounded-lg min-w-0">
          {[
            { id: 'all', vi: 'Tất cả', en: 'All', to: '/shop' },
            { id: 'roasted', vi: 'Cà phê Rang Xay', en: 'Roasted Coffee', to: '/coffee/roasted' },
            { id: 'roasted_beans', vi: 'Cà phê Hạt Rang (kg)', en: 'Roasted Beans (kg)', to: '/coffee/roasted-beans' },
            { id: 'drip_bag', vi: 'Cà phê phin giấy', en: 'Drip Bag Coffee', to: '/coffee/ca-phe-phin-giay' },
            { id: 'green_bean', vi: 'Cà phê Nhân Xanh', en: 'Green Coffee', to: '/coffee/green-coffee' },
            { id: 'instant', vi: 'Cà phê Hòa Tan', en: 'Instant Coffee', to: '/coffee/instant' },
            { id: 'pepper', vi: 'Tiêu Tây Nguyên', en: 'Highland Pepper', to: '/coffee/pepper' },
            { id: NUTS_SNACKS_CATEGORY_KEY, vi: 'Hạt, Đồ ăn nhẹ & Cacao', en: 'Nuts, Snacks & Cacao', to: '/coffee/hat-do-an-nhe-cacao' },
            { id: 'gift_voucher', vi: 'Quà tặng & Voucher', en: 'Gifts & Vouchers', to: '/coffee/gift-vouchers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                if (tab.id !== NUTS_SNACKS_CATEGORY_KEY) setNutsGroupFilter('all');
                navigate(localePath(tab.to));
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === tab.id
                  ? 'bg-[#00552B] text-white shadow-xs'
                  : 'text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:bg-[#F8F5EF] dark:hover:bg-white/5 hover:text-[#202020] dark:hover:text-white'
              }`}
            >
              {t(tab.vi, tab.en)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {category !== 'green_bean' && category !== NUTS_SNACKS_CATEGORY_KEY && (
            <select
              value={mascotFilter}
              onChange={(e) => setMascotFilter(e.target.value)}
              aria-label={t('Lọc theo cá tính', 'Filter by personality')}
              className="bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] xl:text-xs text-[#202020] dark:text-[#F1EFEA] w-[132px] xl:w-[140px] shrink-0"
            >
              <option value="">{t('Tất cả Cá tính (8 Linh Vật)', 'All 8 Personalities')}</option>
              <option value="tiger">{t('Hổ (Vị đậm bản lĩnh)', 'Tiger (Bold)')}</option>
              <option value="lion">{t('Sư tử (Chuẩn Phin)', 'Lion (Phin)')}</option>
              <option value="fox">{t('Cáo (Espresso)', 'Fox (Espresso)')}</option>
              <option value="eagle">{t('Đại bàng (Espresso Gold)', 'Eagle (Espresso Gold)')}</option>
              <option value="wolf">{t('Sói (Rang xay Bền bỉ)', 'Wolf (Endurance)')}</option>
              <option value="owl">{t('Cú Mèo (Pour-Over & Cold Brew)', 'Owl (Filter & Cold Brew)')}</option>
              <option value="black-panther">{t('Báo đen (Signature Reserve)', 'Black Panther (Reserve)')}</option>
              <option value="dragon">{t('Rồng Thăng Long (Tuyển Chọn)', 'Imperial Dragon (Heritage)')}</option>
            </select>
          )}

          <div className="relative flex-1 min-w-0 xl:flex-none xl:w-[190px]">
            <Search className="w-3.5 h-3.5 text-[#202020]/45 dark:text-[#F1EFEA]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Tìm tên sản phẩm, mã SKU...', 'Search product or SKU...')}
              className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] xl:text-xs text-[#202020] dark:text-[#F1EFEA] focus:outline-none focus:border-[#00552B] dark:focus:border-[#C6A667]"
            />
          </div>
        </div>
      </div>

      {/* 4 Sub-group Filters for Hạt, Đồ ăn nhẹ & Cacao (Desktop & Mobile) */}
      {category === NUTS_SNACKS_CATEGORY_KEY && (
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap"
          role="tablist"
          aria-label={t('Nhóm sản phẩm Hạt, Đồ ăn nhẹ & Cacao', 'Nuts, Snacks & Cacao Groups')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={nutsGroupFilter === 'all'}
            onClick={() => setNutsGroupFilter('all')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              nutsGroupFilter === 'all'
                ? 'bg-[#00552B] text-white border-[#00552B]'
                : 'bg-white dark:bg-[#16221C] border-[#202020]/15 dark:border-white/15 text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:border-[#00552B]'
            }`}
          >
            {t('Tất cả (22)', 'All (22)')}
          </button>
          {NUTS_SNACKS_GROUPS.map((grp) => {
            const active = nutsGroupFilter === grp.subCategoryVi;
            return (
              <button
                key={grp.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setNutsGroupFilter(grp.subCategoryVi)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#00552B] text-white border-[#00552B]'
                    : 'bg-white dark:bg-[#16221C] border-[#202020]/15 dark:border-white/15 text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:border-[#00552B]'
                }`}
              >
                {lang === 'en' ? grp.labelEn : grp.labelVi}
              </button>
            );
          })}
        </div>
      )}

      {/* ROAR Cube 3D Daily Voucher Banner */}
      <RoarCubePromoSection compact />

      {/* Game-to-Order Bridge Strip */}
      {(() => {
        const usableClaim = activeGameClaims.find((c) => c.promo_code);
        return (
          <div className="rounded-xl border border-[#00552B]/15 dark:border-[#C6A667]/25 bg-white dark:bg-[#16221C] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            {usableClaim ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                  <p className="text-[#202020] dark:text-[#F1EFEA] truncate">
                    {t('Bạn đang có mã từ Mini-Game:', 'Active Mini-Game Reward:')}{' '}
                    <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667]">{usableClaim.promo_code}</span>{' '}
                    <span className="opacity-70">({lang === 'en' ? usableClaim.reward_label_en : usableClaim.reward_label_vi})</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingVoucherCode(usableClaim.promo_code);
                    showToast(t(`Đã chọn mã ${usableClaim.promo_code} cho giỏ hàng!`, `Queued ${usableClaim.promo_code} for checkout!`));
                  }}
                  className={`px-3 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    pendingVoucherCode === usableClaim.promo_code
                      ? 'bg-[#00552B] text-white'
                      : 'bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B] hover:text-white'
                  }`}
                >
                  {pendingVoucherCode === usableClaim.promo_code
                    ? t('Đang áp dụng ở giỏ hàng', 'Queued for Cart')
                    : t('Gắn mã vào giỏ hàng', 'Apply to Cart')}
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <Gamepad2 className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                  <p className="text-[#202020]/80 dark:text-[#F1EFEA]/80 truncate">
                    {t(
                      `Mỗi đơn từ 100k tặng ngay +40 điểm ROAR (+2 lượt chơi ${TOTAL_GAMES_COUNT} Mini-Game săn quà & voucher giảm giá).`,
                      `Every order from 100k VND earns +40 instant ROAR points (+2 plays across ${TOTAL_GAMES_COUNT} Mini-Games for gifts & vouchers).`
                    )}
                  </p>
                </div>
                <Link
                  to={localePath('/play')}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline whitespace-nowrap shrink-0"
                >
                  {t(`Chơi ${TOTAL_GAMES_COUNT} Mini-Game săn mã →`, `Play ${TOTAL_GAMES_COUNT} Mini-Games →`)}
                </Link>
              </>
            )}
          </div>
        );
      })()}

      {/* Category Showcase Banner (Managed via Admin CMS -> Banner Danh Mục Sản Phẩm) */}
      {(() => {
        if (matchingCategoryBanners.length === 0) return null;
        const safeIdx = catBannerIdx % matchingCategoryBanners.length;
        const activeBanner = matchingCategoryBanners[safeIdx];
        const eyebrow = lang === 'en' ? activeBanner.eyebrowEn : activeBanner.eyebrowVi;
        const title = lang === 'en' ? activeBanner.titleEn : activeBanner.titleVi;
        const subtitle = lang === 'en' ? activeBanner.subtitleEn : activeBanner.subtitleVi;
        const ctaLabel = lang === 'en' ? activeBanner.ctaLabelEn : activeBanner.ctaLabelVi;

        return (
          <section className="relative rounded-xl overflow-hidden bg-[#0D1B14] border border-[#00552B]/25 dark:border-[#C6A667]/25 shadow-sm grid grid-cols-12 items-stretch min-h-[96px] sm:h-[112px] lg:h-[118px]">
            <div className="col-span-8 lg:col-span-8 px-3.5 py-2.5 sm:px-5 sm:py-3 lg:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 min-w-0">
              <div className="min-w-0 space-y-0.5 sm:space-y-1">
                {eyebrow && (
                  <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C6A667] truncate">
                    {eyebrow}
                  </p>
                )}
                <h2 className="text-[13px] sm:text-base lg:text-lg font-bold text-white leading-snug line-clamp-1">
                  {title}
                </h2>
                {subtitle && (
                  <p className="hidden md:block text-xs text-[#F1EFEA]/75 leading-snug line-clamp-1 max-w-2xl">
                    {subtitle}
                  </p>
                )}
              </div>

              {ctaLabel && activeBanner.ctaPath && (
                <div className="shrink-0 flex items-center gap-2">
                  <Link
                    to={localePath(activeBanner.ctaPath)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-[#C6A667] hover:bg-[#d5b578] text-[#111111] text-[10px] sm:text-xs font-bold rounded transition-colors whitespace-nowrap"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            <div className="col-span-4 lg:col-span-4 relative bg-[#09120D] overflow-hidden">
              <MediaImage
                imageKey={activeBanner.imageUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B14] via-[#0D1B14]/30 to-transparent pointer-events-none" />
              {matchingCategoryBanners.length > 1 && (
                <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1 bg-black/55 border border-white/20 rounded-full px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCatBannerIdx((prev) => (prev - 1 + matchingCategoryBanners.length) % matchingCategoryBanners.length)
                    }
                    aria-label={t('Banner trước', 'Previous banner')}
                    className="p-0.5 text-white hover:text-[#C6A667] cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[10px] text-white/90 px-1 tabular-nums">
                    {safeIdx + 1}/{matchingCategoryBanners.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCatBannerIdx((prev) => (prev + 1) % matchingCategoryBanners.length)}
                    aria-label={t('Banner tiếp', 'Next banner')}
                    className="p-0.5 text-white hover:text-[#C6A667] cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Smart Time-of-Day Barista Recommender + Restock 1-Tap + Wax-Seal Coffee Invite */}
      {products.length > 0 && category !== 'green_bean' && (
        <SmartBaristaStrip
          products={products}
          onQuickCategory={(cat) => {
            setCategory(cat);
            setMascotFilter('');
          }}
        />
      )}

      {/* Inline Green Coffee Technical Sub-Filters (compact 3-col dropdowns on mobile; quick buttons on md+) */}
      {category === 'green_bean' && (
        <>
          <div className="grid grid-cols-3 gap-1.5 md:hidden">
            <select
              value={gcTypeFilter}
              onChange={(e) => setGcTypeFilter(e.target.value)}
              aria-label={t('Dòng hạt', 'Bean Type')}
              className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#202020] dark:text-[#F1EFEA]"
            >
              <option value="all">{t('Hạt: Tất cả', 'Type: All')}</option>
              <option value="Robusta">Robusta</option>
              <option value="Arabica">Arabica</option>
              <option value="Culi">Culi</option>
            </select>

            <select
              value={gcScreenFilter}
              onChange={(e) => setGcScreenFilter(e.target.value)}
              aria-label={t('Cỡ sàng', 'Screen Size')}
              className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#202020] dark:text-[#F1EFEA]"
            >
              <option value="all">{t('Sàng: Tất cả', 'Screen: All')}</option>
              <option value="S14">S14</option>
              <option value="S16">S16</option>
              <option value="S18">S18</option>
            </select>

            <select
              value={gcProcFilter}
              onChange={(e) => setGcProcFilter(e.target.value)}
              aria-label={t('Chế biến', 'Processing')}
              className="w-full bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#202020] dark:text-[#F1EFEA]"
            >
              <option value="all">{t('Chế biến: Tất cả', 'Proc: All')}</option>
              <option value="NAT">Natural (NAT)</option>
              <option value="HON">Honey (HON)</option>
              <option value="CBU">Washed (CBU)</option>
            </select>
          </div>

          <div className="hidden md:flex bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 px-3 py-2 items-center justify-between gap-3 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-3 text-[11px] shrink-0">
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/65 mr-0.5">{t('Hạt:', 'Type:')}</span>
                {[
                  { id: 'all', label: t('Tất cả', 'All') },
                  { id: 'Robusta', label: 'Robusta' },
                  { id: 'Arabica', label: 'Arabica' },
                  { id: 'Culi', label: 'Culi' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGcTypeFilter(opt.id)}
                    className={`px-2 py-1 rounded border cursor-pointer transition-colors whitespace-nowrap ${
                      gcTypeFilter === opt.id
                        ? 'bg-[#00552B] text-white border-[#00552B] font-semibold'
                        : 'border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/65 mr-0.5">{t('Sàng:', 'Screen:')}</span>
                {['all', 'S14', 'S16', 'S18'].map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setGcScreenFilter(sc)}
                    className={`px-2 py-1 rounded border cursor-pointer transition-colors whitespace-nowrap ${
                      gcScreenFilter === sc
                        ? 'bg-[#00552B] text-white border-[#00552B] font-semibold'
                        : 'border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]'
                    }`}
                  >
                    {sc === 'all' ? t('Tất cả', 'All') : sc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/65 mr-0.5">{t('Sơ chế:', 'Proc:')}</span>
                {[
                  { id: 'all', label: t('Tất cả', 'All') },
                  { id: 'NAT', label: 'Natural' },
                  { id: 'HON', label: 'Honey' },
                  { id: 'CBU', label: 'Washed' },
                ].map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => setGcProcFilter(pr.id)}
                    className={`px-2 py-1 rounded border cursor-pointer transition-colors whitespace-nowrap ${
                      gcProcFilter === pr.id
                        ? 'bg-[#00552B] text-white border-[#00552B] font-semibold'
                        : 'border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]'
                    }`}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            <Link
              to={localePath('/coffee/green-beans')}
              className="text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline whitespace-nowrap shrink-0"
            >
              {t('Chuyển sang Bảng Ma trận 27 SKU →', 'Switch to 27-SKU Matrix View →')}
            </Link>
          </div>
        </>
      )}

      {/* Product Grid */}
      {(() => {
        const isAllGrid = category === 'all';
        const gridClass = isAllGrid
          ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4'
          : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

        if (loading) {
          return (
            <div className={gridClass}>
              {(isAllGrid ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 2, 3, 4, 5, 6]).map((n) => (
                <div key={n} className="h-80 rounded-xl bg-white/70 dark:bg-[#16221C]/70 animate-pulse border border-[#202020]/5 dark:border-white/10" />
              ))}
            </div>
          );
        }

        if (displayedProducts.length === 0) {
          return (
            <div className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-12 text-center space-y-3">
              <p className="text-base font-medium text-[#202020] dark:text-[#F1EFEA]">
                {t('Không tìm thấy sản phẩm phù hợp với bộ lọc.', 'No products matched your current filter.')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSearch('');
                  setMascotFilter('');
                  setTasteMatchOnly(false);
                  setGcTypeFilter('all');
                  setGcScreenFilter('all');
                  setGcProcFilter('all');
                  setNutsGroupFilter('all');
                }}
                className="px-4 py-2 bg-[#00552B] text-white text-xs font-medium rounded cursor-pointer"
              >
                {t('Xóa bộ lọc', 'Reset Filters')}
              </button>
            </div>
          );
        }

        return (
          <div className={gridClass}>
            {displayedProducts.map((p, idx) => {
              const wished = wishlist.includes(p.slug);
              const tasteMatched = isProductTasteMatch(p, tasteDna);
              const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
              const isDripBag = p.category === 'drip_bag' && hasVariants;
              const isNutsSnacks = p.category === NUTS_SNACKS_CATEGORY_KEY && hasVariants;
              const defaultVarIdx = hasVariants ? getDefaultVariantIndex(p.variants, p.status) : 0;
              const selectedVarIdx = hasVariants
                ? Math.min(variantByProduct[p.id] ?? defaultVarIdx, p.variants.length - 1)
                : 0;
              const selectedDripIdx = isDripBag ? selectedVarIdx : 0;
              const activeVar = hasVariants ? p.variants[selectedVarIdx] : null;
              const activeDripVar = isDripBag ? activeVar : null;
              const cardImageKey = activeVar?.imageKey || p.image_key;
              const cardSku = activeVar?.sku || p.sku;
              const showSensoryMini =
                !isAllGrid &&
                p.category !== 'green_bean' &&
                p.category !== 'pepper' &&
                p.category !== 'instant' &&
                p.category !== NUTS_SNACKS_CATEGORY_KEY &&
                !isGiftOrVoucherOrMerchProduct(p);
              const miniSensory = showSensoryMini ? deriveMiniSensory(p) : null;
              return (
                <ScrollReveal key={p.id} variant="card" staggerIndex={idx} columns={isAllGrid ? 5 : 3} className="h-full">
                <div
                  onMouseEnter={() => prefetchRoute(`/product/${p.slug}`)}
                  className="h-full bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/8 dark:border-white/10 overflow-hidden flex flex-col group hover:-translate-y-0.5 hover:shadow-lg hover:border-[#00552B]/25 dark:hover:border-[#C6A667]/30 transition-all duration-200"
                >
                  <div className="flex-1 flex flex-col">
                    <div className="relative aspect-[1/1] bg-[#F8F5EF] dark:bg-[#0E1512] overflow-hidden">
                      <Link to={localePath(`/product/${p.slug}`)} className="block w-full h-full">
                        <MediaImage
                          imageKey={cardImageKey}
                          alt={lang === 'vi' ? p.name_vi : p.name_en}
                          brandMark="bottom-left"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </Link>
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewProduct(p);
                            setQvVariantIdx(selectedDripIdx);
                            setQvQty(1);
                          }}
                          aria-label={t('Xem nhanh', 'Quick View')}
                          title={t('Xem nhanh & chọn quy cách', 'Quick View')}
                          className="w-8 h-8 rounded-full bg-white/90 dark:bg-[#16221C]/90 flex items-center justify-center text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(p)}
                          aria-label={t('So sánh sản phẩm', 'Compare product')}
                          title={t('So sánh (tối đa 3)', 'Compare (up to 3)')}
                          className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shadow-sm transition-colors ${
                            isCompared(p.slug)
                              ? 'bg-[#00552B] text-white'
                              : 'bg-white/90 dark:bg-[#16221C]/90 text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667]'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.slug)}
                        aria-label={t('Yêu thích', 'Toggle wishlist')}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 dark:bg-[#16221C]/90 flex items-center justify-center text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer shadow-sm"
                      >
                        <Heart className={`w-4 h-4 ${wished ? 'fill-[#00552B] dark:fill-[#C6A667] text-[#00552B] dark:text-[#C6A667]' : ''}`} />
                      </button>
                    </div>

                    <div className={isAllGrid ? 'p-3 space-y-1 flex-1' : 'p-3.5 sm:p-4 space-y-1 flex-1'}>
                      <div className={`flex flex-wrap items-center gap-1 text-[#202020]/60 dark:text-[#F1EFEA]/60 font-mono ${isAllGrid ? 'text-[10px]' : 'text-[11px]'}`}>
                        <span className="text-[#00552B] dark:text-[#C6A667] font-semibold truncate">
                          {p.category === 'roasted_beans' && p.pricing_tiers && p.pricing_tiers.length > 0 && p.sub_category ? p.sub_category : cardSku}
                        </span>
                        <span>·</span>
                        <span className="truncate">{localizeCoffeeType(p.coffee_type, lang)}</span>
                        {tasteMatched && (
                          <span className="ml-auto text-[10px] font-sans font-bold text-[#00552B] dark:text-[#C6A667]">
                            ★ {t('Chuẩn gu', 'Match')}
                          </span>
                        )}
                        {!isAllGrid && p.status === 'configurable_on_request' && (
                          <>
                            <span>·</span>
                            <span>{t('Cấu hình theo đơn', 'Configurable')}</span>
                          </>
                        )}
                      </div>
                      <Link
                        to={localePath(`/product/${p.slug}`)}
                        className={`block font-bold text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] leading-snug ${
                          isAllGrid ? 'text-sm line-clamp-2' : 'text-[15px] line-clamp-2'
                        }`}
                      >
                        {lang === 'vi' ? p.name_vi : p.name_en}
                      </Link>
                      <p className={`text-[#202020]/70 dark:text-[#F1EFEA]/70 line-clamp-2 leading-snug ${isAllGrid ? 'text-[11px]' : 'text-xs'}`}>
                        {isDripBag
                          ? (lang === 'vi' ? p.description_vi : p.description_en)
                          : (lang === 'vi' ? p.subtitle_vi : p.subtitle_en)}
                      </p>
                      {!isDripBag && p.barcode && (
                        <p className="text-[10px] font-mono text-[#202020]/45 dark:text-[#F1EFEA]/45 truncate">
                          EAN-13: {p.barcode}
                        </p>
                      )}
                      {miniSensory && (
                        <div className="pt-1 grid grid-cols-3 gap-2">
                          {[
                            { label: t('Đậm', 'Body'), val: miniSensory.body },
                            { label: t('Hương', 'Aroma'), val: miniSensory.aroma },
                            { label: t('Ngọt', 'Sweet'), val: miniSensory.sweet },
                          ].map((bar) => (
                            <div key={bar.label} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[9px] font-mono text-[#202020]/55 dark:text-[#F1EFEA]/55">
                                <span>{bar.label}</span>
                                <span className="tabular-nums">{Math.round(bar.val / 10)}</span>
                              </div>
                              <div className="h-1 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#00552B] to-[#C6A667]"
                                  style={{ width: `${bar.val}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {p.category === 'roasted_beans' && p.pricing_tiers && p.pricing_tiers.length > 0 ? (
                    (() => {
                      const selectedKg = Math.max(1, kgByProduct[p.id] ?? 1);
                      const activeTier = resolveVolumeTier(p.pricing_tiers, selectedKg);
                      const range = getTierPriceRange(p.pricing_tiers);
                      const unitVnd = activeTier ? activeTier.priceVnd : p.price_vnd;
                      const unitUsd = activeTier ? activeTier.priceUsd : p.price_usd;
                      return (
                        <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                          <div className="flex items-baseline justify-between gap-1.5">
                            <div className="min-w-0">
                              <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums`}>
                                {formatPrice(unitVnd, unitUsd)}
                                <span className="text-[11px] font-normal opacity-75">/kg</span>
                              </span>
                              {!isAllGrid && range && (
                                <span className="text-[10px] text-[#202020]/55 dark:text-[#F1EFEA]/55 block tabular-nums">
                                  {t(
                                    `5 mức giá: ${formatPrice(range.minVnd, range.minUsd)} – ${formatPrice(range.maxVnd, range.maxUsd)}/kg`,
                                    `5 tiers: ${formatPrice(range.minVnd, range.minUsd)} – ${formatPrice(range.maxVnd, range.maxUsd)}/kg`
                                  )}
                                </span>
                              )}
                            </div>
                            {activeTier && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00552B]/10 dark:bg-[#C6A667]/20 text-[#00552B] dark:text-[#C6A667] font-semibold shrink-0">
                                {lang === 'vi' ? activeTier.labelVi : activeTier.labelEn}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded bg-[#F8F5EF] dark:bg-[#0E1512] shrink-0">
                              <input
                                type="number"
                                min={1}
                                max={50000}
                                value={selectedKg}
                                onChange={(e) =>
                                  setKgByProduct((prev) => ({
                                    ...prev,
                                    [p.id]: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                                  }))
                                }
                                aria-label={t('Số lượng (kg)', 'Quantity (kg)')}
                                className={`${isAllGrid ? 'w-11 px-1 py-1 text-[11px]' : 'w-16 px-2 py-1.5 text-xs'} font-semibold text-center bg-transparent focus:outline-none tabular-nums`}
                              />
                              <span className="pr-1.5 text-[10px] font-mono opacity-60">kg</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                addToCart({
                                  productId: p.id,
                                  slug: p.slug,
                                  sku: p.sku,
                                  nameVi: p.name_vi,
                                  nameEn: p.name_en,
                                  variantLabel: activeTier ? `${selectedKg} kg · ${activeTier.labelVi}` : `${selectedKg} kg`,
                                  unitPriceVnd: unitVnd,
                                  unitPriceUsd: unitUsd,
                                  quantity: selectedKg,
                                  imageKey: p.image_key,
                                  unit: 'kg',
                                  pricingTiers: p.pricing_tiers,
                                });
                                showToast(
                                  t(
                                    `Đã thêm ${selectedKg} kg (${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}) vào giỏ`,
                                    `Added ${selectedKg} kg to cart`
                                  )
                                );
                              }}
                              className={`flex-1 min-w-0 truncate bg-[#00552B] text-white font-semibold rounded hover:bg-[#003D25] cursor-pointer text-center ${
                                isAllGrid ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
                              }`}
                            >
                              {isAllGrid
                                ? t('Thêm', 'Add')
                                : t(
                                    `Thêm · ${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}`,
                                    `Add · ${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}`
                                  )}
                            </button>
                          </div>

                          <Link
                            to={localePath(`/product/${p.slug}`)}
                            className="block text-center text-[11px] font-medium text-[#00552B] dark:text-[#C6A667] hover:underline truncate"
                          >
                            {isAllGrid ? t('Bảng giá 5 mức →', '5-tier pricing →') : t('Xem bảng giá 5 mức chi tiết →', 'View full 5-tier price table →')}
                          </Link>
                        </div>
                      );
                    })()
                  ) : p.category === 'green_bean' ? (
                    (() => {
                      const selectedKg = Math.max(1, kgByProduct[p.id] ?? 1);
                      const unitVnd = p.price_vnd;
                      const unitUsd = p.price_usd;
                      return (
                        <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                          <div className="flex items-baseline justify-between gap-1.5">
                            <div className="min-w-0">
                              <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums`}>
                                {formatPrice(unitVnd, unitUsd)}
                                <span className="text-[11px] font-normal opacity-75">/kg</span>
                              </span>
                              {!isAllGrid && (
                                <span className="text-[10px] text-[#202020]/55 dark:text-[#F1EFEA]/55 block">
                                  {t(
                                    'Quy cách: Mẫu 1kg · Bao 30 / 60 / 69 / 1.000kg',
                                    'Pack: Sample 1kg · Bags 30 / 60 / 69 / 1,000kg'
                                  )}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00552B]/10 dark:bg-[#C6A667]/20 text-[#00552B] dark:text-[#C6A667] font-semibold shrink-0">
                              {p.screen_size} · {p.processing_method}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded bg-[#F8F5EF] dark:bg-[#0E1512] shrink-0">
                              <input
                                type="number"
                                min={1}
                                max={50000}
                                value={selectedKg}
                                onChange={(e) =>
                                  setKgByProduct((prev) => ({
                                    ...prev,
                                    [p.id]: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                                  }))
                                }
                                aria-label={t('Số lượng (kg)', 'Quantity (kg)')}
                                className={`${isAllGrid ? 'w-11 px-1 py-1 text-[11px]' : 'w-16 px-2 py-1.5 text-xs'} font-semibold text-center bg-transparent focus:outline-none tabular-nums`}
                              />
                              <span className="pr-1.5 text-[10px] font-mono opacity-60">kg</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                addToCart({
                                  productId: p.id,
                                  slug: p.slug,
                                  sku: p.sku,
                                  nameVi: p.name_vi,
                                  nameEn: p.name_en,
                                  variantLabel: `${selectedKg} kg · ${p.screen_size} ${p.processing_method}`,
                                  unitPriceVnd: unitVnd,
                                  unitPriceUsd: unitUsd,
                                  quantity: selectedKg,
                                  imageKey: p.image_key,
                                  unit: 'kg',
                                });
                                showToast(
                                  t(
                                    `Đã thêm ${selectedKg} kg (${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}) vào giỏ`,
                                    `Added ${selectedKg} kg to cart`
                                  )
                                );
                              }}
                              className={`flex-1 min-w-0 truncate bg-[#00552B] text-white font-semibold rounded hover:bg-[#003D25] cursor-pointer text-center ${
                                isAllGrid ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
                              }`}
                            >
                              {isAllGrid
                                ? t('Thêm', 'Add')
                                : t(
                                    `Thêm · ${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}`,
                                    `Add · ${formatPrice(unitVnd * selectedKg, unitUsd * selectedKg)}`
                                  )}
                            </button>
                          </div>

                          <Link
                            to={localePath(`/product/${p.slug}`)}
                            className="block text-center text-[11px] font-medium text-[#00552B] dark:text-[#C6A667] hover:underline truncate"
                          >
                            {isAllGrid ? t('Thông số & Báo giá →', 'Specs & Quote →') : t('Xem thông số & Yêu cầu mẫu / báo giá →', 'View specs & Request sample / quote →')}
                          </Link>
                        </div>
                      );
                    })()
                  ) : p.sub_category === 'Gift Voucher' || p.slug.startsWith('gift-voucher-') ? (
                    <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums`}>
                          {formatPrice(p.price_vnd, p.price_usd)}
                        </span>
                        {!isAllGrid && (
                          <span className="text-[10px] font-mono text-[#202020]/55 dark:text-[#F1EFEA]/55">
                            {t('SMS / Zalo · Email', 'SMS / Zalo · Email')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setGiftModalMode('gift');
                            setGiftModalProduct(p);
                          }}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 bg-[#00552B] hover:bg-[#003D25] text-white font-semibold rounded cursor-pointer whitespace-nowrap ${
                            isAllGrid ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
                          }`}
                        >
                          <Gift className="w-3.5 h-3.5 shrink-0" />
                          <span>{isAllGrid ? t('Tặng', 'Gift') : t('Tặng ngay', 'Send Gift')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const firstVar = p.variants[0];
                            addToCart({
                              productId: p.id,
                              slug: p.slug,
                              sku: p.sku,
                              nameVi: p.name_vi,
                              nameEn: p.name_en,
                              variantLabel: firstVar ? firstVar.label : 'Standard',
                              unitPriceVnd: firstVar ? firstVar.priceVnd : p.price_vnd,
                              unitPriceUsd: firstVar ? firstVar.priceUsd : p.price_usd,
                              quantity: 1,
                              imageKey: p.image_key,
                            });
                            showToast(t('Đã thêm vào giỏ hàng', 'Added to cart'));
                          }}
                          className={`border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] font-semibold rounded hover:bg-[#00552B]/8 cursor-pointer shrink-0 whitespace-nowrap ${
                            isAllGrid ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
                          }`}
                        >
                          {t('+ Giỏ', '+ Cart')}
                        </button>
                      </div>
                    </div>
                  ) : isDripBag && activeDripVar ? (
                    (() => {
                      const minVar = p.variants.reduce((min, v) => (v.priceVnd < min.priceVnd ? v : min), p.variants[0]);
                      return (
                        <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[10px] sm:text-[11px] font-medium text-[#202020]/60 dark:text-[#F1EFEA]/60 block tabular-nums">
                                {t(`Từ ${formatPrice(minVar.priceVnd, minVar.priceUsd)}`, `From ${formatPrice(minVar.priceVnd, minVar.priceUsd)}`)}
                              </span>
                              <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums block`}>
                                {formatPrice(activeDripVar.priceVnd, activeDripVar.priceUsd)}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-[#202020]/55 dark:text-[#F1EFEA]/55 shrink-0">
                              {activeDripVar.sku || p.sku}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label={t('Chọn quy cách', 'Select pack size')}>
                            {p.variants.map((v, vIdx) => {
                              const isSelected = vIdx === selectedDripIdx;
                              const labelText = lang === 'en' && v.labelEn ? v.labelEn : localizeVariantLabel(v.label, lang);
                              return (
                                <button
                                  key={v.sku || v.label}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() => setVariantByProduct((prev) => ({ ...prev, [p.id]: vIdx }))}
                                  className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/8 dark:bg-[#00552B]/30 text-[#003D25] dark:text-[#C6A667] font-semibold'
                                      : 'border-[#202020]/15 dark:border-white/15 text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:border-[#00552B]/45'
                                  }`}
                                >
                                  <span className={`${isAllGrid ? 'text-[10px]' : 'text-[11px] sm:text-xs'} leading-tight truncate`}>
                                    {labelText}
                                  </span>
                                  <span className="text-[11px] font-mono tabular-nums shrink-0 opacity-90">
                                    {formatPrice(v.priceVnd, v.priceUsd)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              addToCart({
                                productId: p.id,
                                slug: p.slug,
                                sku: activeDripVar.sku || p.sku,
                                nameVi: p.name_vi,
                                nameEn: p.name_en,
                                variantLabel: activeDripVar.label,
                                unitPriceVnd: activeDripVar.priceVnd,
                                unitPriceUsd: activeDripVar.priceUsd,
                                quantity: 1,
                                imageKey: activeDripVar.imageKey || p.image_key,
                              });
                              showToast(
                                t(
                                  `Đã thêm ${p.name_vi} (${activeDripVar.label}) vào giỏ`,
                                  `Added ${p.name_en} (${activeDripVar.labelEn || localizeVariantLabel(activeDripVar.label, 'en')}) to cart`
                                )
                              );
                            }}
                            className={`w-full min-h-[40px] bg-[#00552B] text-white font-semibold rounded-lg hover:bg-[#003D25] transition-colors cursor-pointer ${
                              isAllGrid ? 'px-2.5 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'
                            }`}
                          >
                            {t('Thêm vào giỏ', 'Add to Cart')} · {formatPrice(activeDripVar.priceVnd, activeDripVar.priceUsd)}
                          </button>
                        </div>
                      );
                    })()
                  ) : isNutsSnacks && activeVar ? (
                    (() => {
                      const priceSummary = getProductSellablePriceSummary(p);
                      const activeAvail = getVariantAvailabilityMeta(activeVar, p.status);
                      const shellNote = lang === 'en' ? activeVar.grossWeightNoteEn : activeVar.grossWeightNoteVi;
                      return (
                        <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="min-w-0">
                              {priceSummary.hasAnyBuyable ? (
                                <>
                                  {priceSummary.hasDifferentPrices && priceSummary.sellableCount > 1 && (
                                    <span className="text-[10px] sm:text-[11px] font-medium text-[#202020]/60 dark:text-[#F1EFEA]/60 block tabular-nums">
                                      {t(
                                        `Từ ${formatPrice(priceSummary.minVnd, priceSummary.minUsd)}`,
                                        `From ${formatPrice(priceSummary.minVnd, priceSummary.minUsd)}`
                                      )}
                                    </span>
                                  )}
                                  <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums block`}>
                                    {formatPrice(activeVar.priceVnd, activeVar.priceUsd)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-[10px] sm:text-[11px] font-semibold text-amber-700 dark:text-amber-400 block">
                                    {priceSummary.allPendingStock
                                      ? t('Chờ nhập hàng · Chưa mở bán', 'Pending Stock · Coming Soon')
                                      : t('Tạm hết hàng', 'Temporarily Out of Stock')}
                                  </span>
                                  <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#202020]/65 dark:text-[#F1EFEA]/65 tabular-nums block`}>
                                    {formatPrice(activeVar.priceVnd, activeVar.priceUsd)}
                                  </span>
                                </>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-[#202020]/55 dark:text-[#F1EFEA]/55 shrink-0 truncate max-w-[125px]">
                              {activeVar.sku || p.sku}
                            </span>
                          </div>

                          {(p.screen_size || shellNote) && (
                            <p className="text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/65 leading-tight">
                              {[p.screen_size, shellNote].filter(Boolean).join(' · ')}
                            </p>
                          )}

                          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label={t('Chọn quy cách', 'Select pack size')}>
                            {p.variants.map((v, vIdx) => {
                              const isSelected = vIdx === selectedVarIdx;
                              const vAvail = getVariantAvailabilityMeta(v, p.status);
                              const labelText = lang === 'en' && v.labelEn ? v.labelEn : v.label;
                              return (
                                <button
                                  key={v.id || v.sku || v.label}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() => setVariantByProduct((prev) => ({ ...prev, [p.id]: vIdx }))}
                                  className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/8 dark:bg-[#00552B]/30 text-[#003D25] dark:text-[#C6A667] font-semibold'
                                      : 'border-[#202020]/15 dark:border-white/15 text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:border-[#00552B]/45'
                                  } ${!vAvail.buyable ? 'opacity-70' : ''}`}
                                >
                                  <span className={`${isAllGrid ? 'text-[10px]' : 'text-[11px] sm:text-xs'} leading-tight truncate`}>
                                    {labelText}
                                    {!vAvail.buyable && (
                                      <span className="ml-1 text-[10px] font-normal text-amber-700 dark:text-amber-400">
                                        ({lang === 'en' ? vAvail.labelEn : vAvail.labelVi})
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-[11px] font-mono tabular-nums shrink-0 opacity-90">
                                    {formatPrice(v.priceVnd, v.priceUsd)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={!activeAvail.buyable}
                            onClick={() => {
                              if (!activeAvail.buyable) return;
                              addToCart({
                                productId: p.id,
                                variantId: activeVar.id,
                                slug: p.slug,
                                sku: activeVar.sku || p.sku,
                                nameVi: p.name_vi,
                                nameEn: p.name_en,
                                variantLabel: activeVar.label,
                                unitPriceVnd: activeVar.priceVnd,
                                unitPriceUsd: activeVar.priceUsd,
                                quantity: 1,
                                imageKey: activeVar.imageKey || p.image_key,
                              });
                              showToast(
                                t(
                                  `Đã thêm ${p.name_vi} (${activeVar.label}) vào giỏ`,
                                  `Added ${p.name_en} (${activeVar.labelEn || activeVar.label}) to cart`
                                )
                              );
                            }}
                            className={`w-full min-h-[40px] font-semibold rounded-lg transition-colors ${
                              activeAvail.buyable
                                ? 'bg-[#00552B] text-white hover:bg-[#003D25] cursor-pointer'
                                : 'bg-[#202020]/10 dark:bg-white/10 text-[#202020]/50 dark:text-[#F1EFEA]/50 cursor-not-allowed'
                            } ${isAllGrid ? 'px-2.5 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'}`}
                          >
                            {activeAvail.buyable
                              ? `${t('Thêm vào giỏ', 'Add to Cart')} · ${formatPrice(activeVar.priceVnd, activeVar.priceUsd)}`
                              : lang === 'en'
                                ? activeAvail.labelEn
                                : activeAvail.labelVi}
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className={`${isAllGrid ? 'px-3 pb-3 pt-2 space-y-1.5' : 'px-3.5 sm:px-4 pb-3.5 pt-2.5 space-y-2'} border-t border-[#202020]/8 dark:border-white/10`}>
                      {p.variants && p.variants.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label={t('Chọn quy cách nhanh', 'Quick select size')}>
                          {p.variants.slice(0, 4).map((v, vIdx) => {
                            const isSelected = vIdx === selectedVarIdx;
                            const shortLabel = lang === 'en' && v.labelEn ? v.labelEn : localizeVariantLabel(v.label, lang);
                            return (
                              <button
                                key={v.sku || `${p.id}-v-${vIdx}`}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => setVariantByProduct((prev) => ({ ...prev, [p.id]: vIdx }))}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                  isSelected
                                    ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/10 dark:bg-[#C6A667]/20 text-[#003D25] dark:text-[#F3D79B]'
                                    : 'border-[#202020]/12 dark:border-white/12 text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:border-[#00552B]/40'
                                }`}
                              >
                                {shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`${isAllGrid ? 'text-sm' : 'text-base'} font-bold text-[#202020] dark:text-[#F1EFEA] tabular-nums block`}>
                            {formatPrice(activeVar ? activeVar.priceVnd : p.price_vnd, activeVar ? activeVar.priceUsd : p.price_usd)}
                          </span>
                          {!isAllGrid && p.is_demo_data === 1 && (
                            <span className="text-[10px] text-[#202020]/50 dark:text-[#F1EFEA]/50">
                              {t('Giá tham khảo phát triển', 'Reference Demo Price')}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const chosenVar = activeVar || p.variants[0];
                            addToCart({
                              productId: p.id,
                              variantId: chosenVar?.id,
                              slug: p.slug,
                              sku: chosenVar?.sku || p.sku,
                              nameVi: p.name_vi,
                              nameEn: p.name_en,
                              variantLabel: chosenVar ? chosenVar.label : 'Standard',
                              unitPriceVnd: chosenVar ? chosenVar.priceVnd : p.price_vnd,
                              unitPriceUsd: chosenVar ? chosenVar.priceUsd : p.price_usd,
                              quantity: 1,
                              imageKey: chosenVar?.imageKey || p.image_key,
                            });
                            showToast(
                              chosenVar
                                ? t(`Đã thêm ${p.name_vi} (${chosenVar.label})`, `Added ${p.name_en} (${localizeVariantLabel(chosenVar.label, 'en')})`)
                                : t('Đã thêm vào giỏ hàng', 'Added to cart')
                            );
                          }}
                          className={`bg-[#00552B] text-white font-medium rounded-lg hover:bg-[#003D25] cursor-pointer shrink-0 transition-colors ${
                            isAllGrid ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
                          }`}
                        >
                          {isAllGrid ? t('Mua', 'Add') : t('Thêm vào giỏ', 'Add to Cart')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                </ScrollReveal>
              );
            })}
          </div>
        );
      })()}
      {(category === 'roasted' || category === 'roasted_beans') && (
        <RoastedCatalogGuideSection />
      )}
      <RecentlyViewedStrip />

      {/* Quick View Modal */}
      {quickViewProduct && (() => {
        const chosenVar = quickViewProduct.variants?.[qvVariantIdx];
        const isKg = quickViewProduct.category === 'roasted_beans' && (quickViewProduct.pricing_tiers?.length || 0) > 0;
        const activeTier = isKg ? resolveVolumeTier(quickViewProduct.pricing_tiers!, qvQty) : null;
        const unitVnd = activeTier ? activeTier.priceVnd : chosenVar?.priceVnd || quickViewProduct.price_vnd;
        const unitUsd = activeTier ? activeTier.priceUsd : chosenVar?.priceUsd || quickViewProduct.price_usd;
        const activeSku = chosenVar?.sku || quickViewProduct.sku;
        const activeImg = chosenVar?.imageKey || quickViewProduct.image_key;

        return (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setQuickViewProduct(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/15 dark:border-white/15 max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-12"
          >
            <div className="sm:col-span-5 aspect-[4/5] sm:aspect-auto bg-[#F8F5EF] dark:bg-[#0E1512]">
              <MediaImage
                imageKey={activeImg}
                alt={lang === 'vi' ? quickViewProduct.name_vi : quickViewProduct.name_en}
                brandMark="bottom-left"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono text-[#00552B] dark:text-[#C6A667] font-semibold">
                      {activeSku} · {localizeCoffeeType(quickViewProduct.coffee_type, lang)}
                    </p>
                    <h3 className="text-lg font-bold text-[#202020] dark:text-[#F1EFEA] mt-0.5">
                      {lang === 'vi' ? quickViewProduct.name_vi : quickViewProduct.name_en}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(null)}
                    className="p-1.5 rounded-lg hover:bg-[#F8F5EF] dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 line-clamp-3">
                  {lang === 'vi' ? quickViewProduct.description_vi : quickViewProduct.description_en}
                </p>

                {quickViewProduct.variants && quickViewProduct.variants.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                      {t('Chọn quy cách:', 'Select Variant:')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {quickViewProduct.variants.map((v, idx) => (
                        <button
                          key={v.sku || v.label}
                          type="button"
                          onClick={() => setQvVariantIdx(idx)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            qvVariantIdx === idx
                              ? 'border-[#00552B] bg-[#00552B] text-white'
                              : 'border-[#202020]/15 dark:border-white/15'
                          }`}
                        >
                          {lang === 'en' && v.labelEn ? v.labelEn : localizeVariantLabel(v.label, lang)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#202020]/10 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                    {formatPrice(unitVnd * qvQty, unitUsd * qvQty)}
                  </span>
                  <div className="inline-flex items-center border border-[#202020]/15 dark:border-white/15 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQvQty((q) => Math.max(1, q - 1))}
                      className="w-7 h-7 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-2.5 text-xs font-mono font-bold tabular-nums">{qvQty}</span>
                    <button
                      type="button"
                      onClick={() => setQvQty((q) => q + 1)}
                      className="w-7 h-7 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={chosenVar ? !isVariantBuyable(chosenVar, quickViewProduct.status) : false}
                    onClick={() => {
                      if (chosenVar && !isVariantBuyable(chosenVar, quickViewProduct.status)) return;
                      addToCart({
                        productId: quickViewProduct.id,
                        variantId: chosenVar?.id,
                        slug: quickViewProduct.slug,
                        sku: activeSku,
                        nameVi: quickViewProduct.name_vi,
                        nameEn: quickViewProduct.name_en,
                        variantLabel: isKg
                          ? `${qvQty} kg${activeTier ? ` · ${activeTier.labelVi}` : ''}`
                          : chosenVar?.label || 'Standard',
                        unitPriceVnd: unitVnd,
                        unitPriceUsd: unitUsd,
                        quantity: qvQty,
                        imageKey: activeImg,
                        unit: isKg ? 'kg' : 'unit',
                        pricingTiers: isKg ? quickViewProduct.pricing_tiers : undefined,
                      });
                      showToast(t('Đã thêm vào giỏ hàng', 'Added to cart'));
                      setQuickViewProduct(null);
                    }}
                    className={`flex-1 py-2.5 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 ${
                      chosenVar && !isVariantBuyable(chosenVar, quickViewProduct.status)
                        ? 'bg-[#202020]/10 dark:bg-white/10 text-[#202020]/50 dark:text-[#F1EFEA]/50 cursor-not-allowed'
                        : 'bg-[#00552B] hover:bg-[#003D25] text-white cursor-pointer'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {chosenVar && !isVariantBuyable(chosenVar, quickViewProduct.status)
                        ? lang === 'en'
                          ? getVariantAvailabilityMeta(chosenVar, quickViewProduct.status).labelEn
                          : getVariantAvailabilityMeta(chosenVar, quickViewProduct.status).labelVi
                        : t('Thêm vào giỏ hàng', 'Add to Cart')}
                    </span>
                  </button>
                  <Link
                    to={localePath(`/product/${quickViewProduct.slug}`)}
                    onClick={() => setQuickViewProduct(null)}
                    className="px-3.5 py-2.5 border border-[#202020]/20 dark:border-white/20 text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    {t('Chi tiết →', 'Details →')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      <GiftVoucherModal
        isOpen={Boolean(giftModalProduct)}
        initialProduct={giftModalProduct}
        allVoucherProducts={products.filter((item) => item.sub_category === 'Gift Voucher' || item.slug.startsWith('gift-voucher-'))}
        initialMode={giftModalMode}
        onClose={() => setGiftModalProduct(null)}
      />

      <BarcodeScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </div>
  );
};
