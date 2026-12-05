import React, { Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Breadcrumb } from './components/Breadcrumb';
import { CafeChillPlayer } from './components/CafeChillPlayer';
import { CartDrawer } from './components/CartDrawer';
import { CoffeeCompareDock } from './components/CoffeeCompareBar';
import { FloatingAssistDock } from './components/FloatingAssistDock';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LiveActivityToast } from './components/LiveActivityToast';
import { MemberPushListener } from './components/MemberPushListener';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MorningFocusLoungeModal } from './components/MorningFocusLoungeModal';
import { SmartReminderDaemon } from './components/SmartReminderDaemon';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAInstallPrompt';
import { UnfinishedOrderReminder } from './components/UnfinishedOrderReminder';
import { StoreProvider } from './context/StoreContext';
import { I18nProvider, stripLocalePrefix, useI18n } from './i18n/I18nContext';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { captureReferralFromUrl } from './lib/roarCubeEngine';
import { prefetchPrimaryRoutesIdle } from './lib/routePrefetch';
import { trackRouteForDailyQuest } from './lib/dailyQuestEngine';
import { installGlobalLoudspeakerUnlock } from './lib/mobileLoudspeakerAudio';
import {
  isDynamicImportError,
  lazyNamedWithRetry,
  triggerGuardedChunkReload,
} from './lib/lazyWithRetry';

const AccountPage = lazyNamedWithRetry(() => import('./pages/AccountPage'), 'AccountPage');
const AdminCmsPage = lazyNamedWithRetry(() => import('./pages/AdminCmsPage'), 'AdminCmsPage');
const ContactPage = lazyNamedWithRetry(() => import('./pages/B2BPages'), 'ContactPage');
const LegalPage = lazyNamedWithRetry(() => import('./pages/B2BPages'), 'LegalPage');
const OemExportPage = lazyNamedWithRetry(() => import('./pages/B2BPages'), 'OemExportPage');
const PartnersPage = lazyNamedWithRetry(() => import('./pages/B2BPages'), 'PartnersPage');
const BrewingHandbookPage = lazyNamedWithRetry(() => import('./pages/BrewingHandbookPage'), 'BrewingHandbookPage');
const CartPage = lazyNamedWithRetry(() => import('./pages/CartCheckoutPage'), 'CartPage');
const CheckoutPage = lazyNamedWithRetry(() => import('./pages/CartCheckoutPage'), 'CheckoutPage');
const OrderTrackPage = lazyNamedWithRetry(() => import('./pages/CartCheckoutPage'), 'OrderTrackPage');
const CoffeeLabPage = lazyNamedWithRetry(() => import('./pages/CoffeeLabPage'), 'CoffeeLabPage');
const CommunityViralPage = lazyNamedWithRetry(() => import('./pages/CommunityViralPage'), 'CommunityViralPage');
const GiftUnboxingPage = lazyNamedWithRetry(() => import('./pages/GiftUnboxingPage'), 'GiftUnboxingPage');
const RoarGiftHubPage = lazyNamedWithRetry(() => import('./pages/RoarGiftHubPage'), 'RoarGiftHubPage');
const GreenCoffeePage = lazyNamedWithRetry(() => import('./pages/GreenCoffeePage'), 'GreenCoffeePage');
const JournalArticlePage = lazyNamedWithRetry(() => import('./pages/JournalPromotionsPages'), 'JournalArticlePage');
const JournalPage = lazyNamedWithRetry(() => import('./pages/JournalPromotionsPages'), 'JournalPage');
const PromotionsPage = lazyNamedWithRetry(() => import('./pages/JournalPromotionsPages'), 'PromotionsPage');
const MarketPricesPage = lazyNamedWithRetry(() => import('./pages/MarketPricesPage'), 'MarketPricesPage');
const PersonalitiesPage = lazyNamedWithRetry(() => import('./pages/PersonalitiesPage'), 'PersonalitiesPage');
const PlayGamesPage = lazyNamedWithRetry(() => import('./pages/PlayGamesPage'), 'PlayGamesPage');
const ProductDetailPage = lazyNamedWithRetry(() => import('./pages/ProductDetailPage'), 'ProductDetailPage');
const RoastBatchTrackerPage = lazyNamedWithRetry(() => import('./pages/RoastBatchTrackerPage'), 'RoastBatchTrackerPage');
const ShopPage = lazyNamedWithRetry(() => import('./pages/ShopPage'), 'ShopPage');
const SubscriptionPage = lazyNamedWithRetry(() => import('./pages/SubscriptionPage'), 'SubscriptionPage');
const RoarCubePage = lazyNamedWithRetry(() => import('./pages/RoarCubePage'), 'RoarCubePage');
const AboutPage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'AboutPage');
const BrewingGuidePage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'BrewingGuidePage');
const FarmMembershipPage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'FarmMembershipPage');
const FarmToCupPage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'FarmToCupPage');
const OriginsPage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'OriginsPage');
const SignatureReservePage = lazyNamedWithRetry(() => import('./pages/StoryPages'), 'SignatureReservePage');
const AffiliateMiniShopPage = lazyNamedWithRetry(() => import('./pages/AffiliateMiniShopPage'), 'AffiliateMiniShopPage');
const QuickOrderPage = lazyNamedWithRetry(() => import('./pages/QuickOrderPage'), 'QuickOrderPage');
const CafeCalculatorPage = lazyNamedWithRetry(() => import('./pages/CafeCalculatorPage'), 'CafeCalculatorPage');
const DistributorPage = lazyNamedWithRetry(() => import('./pages/DistributorPage'), 'DistributorPage');
const DistributorPortalPage = lazyNamedWithRetry(() => import('./pages/DistributorPortalPage'), 'DistributorPortalPage');
const ShortUrlPage = lazyNamedWithRetry(() => import('./pages/ShortLinkRedirectPage'), 'ShortUrlPage');
const ShortLinkRedirectPage = lazyNamedWithRetry(() => import('./pages/ShortLinkRedirectPage'), 'ShortLinkRedirectPage');
const ProposalSignPage = lazyNamedWithRetry(() => import('./pages/ProposalSignPage'), 'ProposalSignPage');
const OemStudioPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'OemStudioPage');
const DigitalCoaPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'DigitalCoaPage');
const B2BCreditPortalPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'B2BCreditPortalPage');
const CuppingTourPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'CuppingTourPage');
const RmaSupportPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'RmaSupportPage');
const BaristaSopPage = lazyNamedWithRetry(() => import('./pages/ProSuitePages'), 'BaristaSopPage');
const ScaCuppingLabPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'ScaCuppingLabPage');
const BrewWaterLabPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'BrewWaterLabPage');
const B2BSampleKitPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'B2BSampleKitPage');
const SupplyContractsPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'SupplyContractsPage');
const DeliveryPodPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'DeliveryPodPage');
const EquipmentCarePage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'EquipmentCarePage');
const CafeMenuQrPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'CafeMenuQrPage');
const PartnerMediaKitPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'PartnerMediaKitPage');
const EsgImpactPage = lazyNamedWithRetry(() => import('./pages/SpecialtySuitePages'), 'EsgImpactPage');
const ToolsHubPage = lazyNamedWithRetry(() => import('./pages/ToolsHubPage'), 'ToolsHubPage');
const OpsCenterPage = lazyNamedWithRetry(() => import('./pages/OpsCenterPage'), 'OpsCenterPage');
const ComboBuilderPage = lazyNamedWithRetry(() => import('./pages/ComboBuilderPage'), 'ComboBuilderPage');
const NutritionPlannerPage = lazyNamedWithRetry(() => import('./pages/NutritionPlannerPage'), 'NutritionPlannerPage');
const CafeArenaPage = lazyNamedWithRetry(() => import('./pages/CafeArenaPage'), 'CafeArenaPage');

function RouteLoadingFallback() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-pulse">
      <div className="space-y-3 max-w-xl">
        <div className="h-3 w-28 rounded bg-[#00552B]/15 dark:bg-[#C6A667]/20" />
        <div className="h-8 w-3/4 rounded-lg bg-[#202020]/10 dark:bg-white/10" />
        <div className="h-4 w-full rounded bg-[#202020]/8 dark:bg-white/8" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((k) => (
          <div
            key={k}
            className="rounded-xl border border-[#202020]/8 dark:border-white/10 bg-white/70 dark:bg-[#16221C]/70 overflow-hidden"
          >
            <div className="aspect-[4/5] bg-[#202020]/8 dark:bg-white/8" />
            <div className="p-3.5 space-y-2">
              <div className="h-3 w-1/2 rounded bg-[#202020]/10 dark:bg-white/10" />
              <div className="h-4 w-4/5 rounded bg-[#202020]/12 dark:bg-white/12" />
              <div className="h-8 w-full rounded-lg bg-[#00552B]/15 dark:bg-[#C6A667]/15" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (isDynamicImportError(error)) {
      triggerGuardedChunkReload();
    }
  }

  render() {
    if (this.state.error) {
      const isChunkErr = isDynamicImportError(this.state.error);
      return (
        <div className="min-h-screen bg-[#F8F5EF] text-[#202020] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-xl border border-[#202020]/15 p-6 space-y-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#00552B]">ROAR COFFEE®</p>
            <h1 className="text-xl font-bold">
              {isChunkErr ? 'Đang cập nhật phiên bản mới' : 'Không thể hiển thị nội dung'}
            </h1>
            <p className="text-xs text-[#202020]/75 leading-relaxed">
              {isChunkErr
                ? 'Kết nối mạng tạm gián đoạn hoặc hệ thống vừa cập nhật bản dựng mới. Nhấn tải lại để tiếp tục ngay.'
                : this.state.error.message}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Tải lại trang
              </button>
              <button
                type="button"
                onClick={() => this.setState({ error: null })}
                className="px-4 py-2 border border-[#202020]/20 text-[#202020] text-xs font-medium rounded-lg hover:bg-black/5 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const shopScrollMemory = new Map<string, number>();

function ScrollToTop() {
  const { pathname } = useLocation();
  const prevRouteRef = useRef(stripLocalePrefix(pathname));

  useEffect(() => {
    const nextRoute = stripLocalePrefix(pathname);
    const prevRoute = prevRouteRef.current;

    if (prevRoute !== nextRoute) {
      // Save catalog scroll position when entering a product page
      if (
        (prevRoute === '/shop' || prevRoute.startsWith('/coffee/') || prevRoute.startsWith('/category/')) &&
        nextRoute.startsWith('/product/')
      ) {
        shopScrollMemory.set(prevRoute, window.scrollY);
      }

      const isSwitchingGame =
        (prevRoute.startsWith('/play') || prevRoute.startsWith('/games') || prevRoute.startsWith('/roar-play')) &&
        (nextRoute.startsWith('/play') || nextRoute.startsWith('/games') || nextRoute.startsWith('/roar-play'));
      prevRouteRef.current = nextRoute;

      if (!isSwitchingGame) {
        const savedY =
          prevRoute.startsWith('/product/') && shopScrollMemory.has(nextRoute)
            ? shopScrollMemory.get(nextRoute)
            : undefined;
        if (typeof savedY === 'number' && savedY > 0) {
          shopScrollMemory.delete(nextRoute);
          window.requestAnimationFrame(() => {
            window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
      }
    }
  }, [pathname]);

  return null;
}

function GlobalReferralCapture() {
  const { search } = useLocation();
  useEffect(() => {
    captureReferralFromUrl();
  }, [search]);
  return null;
}

function RouteSeoSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const canonicalUrl = `https://roarcoffee.vn${pathname === '/' ? '/' : pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    const ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
  }, [pathname]);
  return null;
}

function RouteProgressBar() {
  const { pathname } = useLocation();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    prefetchPrimaryRoutesIdle();
  }, []);

  useEffect(() => {
    trackRouteForDailyQuest(stripLocalePrefix(pathname));
    setVisible(true);
    setProgress(35);
    const t1 = window.setTimeout(() => setProgress(82), 90);
    const t2 = window.setTimeout(() => setProgress(100), 220);
    const t3 = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[120] pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-[#00552B] via-[#C6A667] to-[#E6C98B] transition-all duration-200 ease-out shadow-[0_0_8px_rgba(198,166,103,0.7)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function renderPublicRoutes() {
  return (
    <>
    <Route index element={<HomePage />} />
    <Route path="shop" element={<ShopPage />} />
    <Route path="coffee/roasted" element={<ShopPage defaultCategory="roasted" />} />
    <Route path="coffee/roasted-beans" element={<ShopPage defaultCategory="roasted_beans" />} />
    <Route path="coffee/ca-phe-phin-giay" element={<ShopPage defaultCategory="drip_bag" />} />
    <Route path="coffee/drip-bag" element={<ShopPage defaultCategory="drip_bag" />} />
    <Route path="coffee/green-coffee" element={<ShopPage defaultCategory="green_bean" />} />
    <Route path="coffee/instant" element={<ShopPage defaultCategory="instant" />} />
    <Route path="coffee/hat-do-an-nhe-cacao" element={<ShopPage defaultCategory="nuts_snacks_cacao" />} />
    <Route path="coffee/nuts-snacks-cacao" element={<ShopPage defaultCategory="nuts_snacks_cacao" />} />
    <Route path="coffee/pepper" element={<ShopPage defaultCategory="pepper" />} />
    <Route path="coffee/gift-vouchers" element={<ShopPage defaultCategory="gift_voucher" />} />
    <Route path="coffee/green-beans" element={<GreenCoffeePage />} />
    <Route path="green-coffee" element={<GreenCoffeePage />} />
    <Route path="category/roasted-coffee" element={<ShopPage defaultCategory="roasted" />} />
    <Route path="category/roasted-beans" element={<ShopPage defaultCategory="roasted_beans" />} />
    <Route path="category/ca-phe-phin-giay" element={<ShopPage defaultCategory="drip_bag" />} />
    <Route path="category/drip-bag" element={<ShopPage defaultCategory="drip_bag" />} />
    <Route path="category/instant" element={<ShopPage defaultCategory="instant" />} />
    <Route path="category/hat-do-an-nhe-cacao" element={<ShopPage defaultCategory="nuts_snacks_cacao" />} />
    <Route path="category/pepper" element={<ShopPage defaultCategory="pepper" />} />
    <Route path="pepper" element={<ShopPage defaultCategory="pepper" />} />
    <Route path="category/gift-vouchers" element={<ShopPage defaultCategory="gift_voucher" />} />
    <Route path="category/green-coffee" element={<ShopPage defaultCategory="green_bean" />} />
    <Route path="ops" element={<OpsCenterPage />} />
    <Route path="ops/pos" element={<OpsCenterPage initialTab="pos" />} />
    <Route path="cafe-arena" element={<CafeArenaPage />} />
    <Route path="cafe-arena/:code" element={<CafeArenaPage />} />
    <Route path="phong-dau-quan" element={<CafeArenaPage />} />
    <Route path="phong-dau-quan/:code" element={<CafeArenaPage />} />
    <Route path="b2b" element={<PartnersPage />} />
    <Route path="combo-tiet-kiem" element={<ComboBuilderPage />} />
    <Route path="mix-match" element={<ComboBuilderPage />} />
    <Route path="combo-builder" element={<ComboBuilderPage />} />
    <Route path="dinh-duong-7-ngay" element={<NutritionPlannerPage />} />
    <Route path="nutrition-planner" element={<NutritionPlannerPage />} />
    <Route path="dat-nhanh" element={<QuickOrderPage />} />
    <Route path="quick-order" element={<QuickOrderPage />} />
    <Route path="du-toan-quan-cafe" element={<CafeCalculatorPage />} />
    <Route path="cafe-calculator" element={<CafeCalculatorPage />} />
    <Route path="track-order" element={<OrderTrackPage />} />
    <Route path="tra-cuu-don-hang" element={<OrderTrackPage />} />
    <Route path="dai-su" element={<AffiliateMiniShopPage />} />
    <Route path="dai-su/:code" element={<AffiliateMiniShopPage />} />
    <Route path="ambassador" element={<AffiliateMiniShopPage />} />
    <Route path="ambassador/:code" element={<AffiliateMiniShopPage />} />
    <Route path="product/:slug" element={<ProductDetailPage />} />
    <Route path="personalities" element={<PersonalitiesPage />} />
    <Route path="personalities/:slug" element={<PersonalitiesPage />} />
    <Route path="origins" element={<OriginsPage />} />
    <Route path="regions" element={<OriginsPage />} />
    <Route path="farm-to-cup" element={<FarmToCupPage />} />
    <Route path="quality" element={<FarmToCupPage />} />
    <Route path="brewing" element={<BrewingGuidePage />} />
    <Route path="brewing-handbook" element={<BrewingHandbookPage />} />
    <Route path="brewing-handbook/:slug" element={<BrewingHandbookPage />} />
    <Route path="cam-nang-pha-che" element={<BrewingHandbookPage />} />
    <Route path="cam-nang-pha-che/:slug" element={<BrewingHandbookPage />} />
    <Route path="about" element={<AboutPage />} />
    <Route path="signature-reserve" element={<SignatureReservePage />} />
    <Route path="farm-membership" element={<FarmMembershipPage />} />
    <Route path="promotions" element={<PromotionsPage />} />
    <Route path="voucher" element={<PromotionsPage />} />
    <Route path="san-voucher" element={<PromotionsPage />} />
    <Route path="play" element={<PlayGamesPage />} />
    <Route path="play/:gameSlug" element={<PlayGamesPage />} />
    <Route path="games" element={<PlayGamesPage />} />
    <Route path="games/:gameSlug" element={<PlayGamesPage />} />
    <Route path="roar-play" element={<PlayGamesPage />} />
    <Route path="roar-play/:gameSlug" element={<PlayGamesPage />} />
    <Route path="partners" element={<PartnersPage />} />
    <Route path="dai-ly" element={<DistributorPage />} />
    <Route path="distributor" element={<DistributorPage />} />
    <Route path="cong-dai-ly" element={<DistributorPortalPage />} />
    <Route path="distributor-portal" element={<DistributorPortalPage />} />
    <Route path="oem-export" element={<OemExportPage />} />
    <Route path="gia-thi-truong" element={<MarketPricesPage />} />
    <Route path="market-prices" element={<MarketPricesPage />} />
    <Route path="journal" element={<JournalPage />} />
    <Route path="journal/:slug" element={<JournalArticlePage />} />
    <Route path="cart" element={<CartPage />} />
    <Route path="checkout" element={<CheckoutPage />} />
    <Route path="orders/track" element={<OrderTrackPage />} />
    <Route path="subscriptions" element={<SubscriptionPage />} />
    <Route path="giao-dinh-ky" element={<SubscriptionPage />} />
    <Route path="trace" element={<RoastBatchTrackerPage />} />
    <Route path="trace/:code" element={<RoastBatchTrackerPage />} />
    <Route path="truy-xuat-me-rang" element={<RoastBatchTrackerPage />} />
    <Route path="gift" element={<RoarGiftHubPage section="home" />} />
    <Route path="gift/studio" element={<RoarGiftHubPage section="studio" />} />
    <Route path="gift/templates" element={<RoarGiftHubPage section="templates" />} />
    <Route path="gift/card" element={<RoarGiftHubPage section="card" />} />
    <Route path="gift/shop" element={<RoarGiftHubPage section="shop" />} />
    <Route path="gift/box" element={<RoarGiftHubPage section="box" />} />
    <Route path="gift/personality" element={<RoarGiftHubPage section="personality" />} />
    <Route path="gift/calendar" element={<RoarGiftHubPage section="calendar" />} />
    <Route path="gift/business" element={<RoarGiftHubPage section="business" />} />
    <Route path="gift/:token" element={<GiftUnboxingPage />} />
    <Route path="account/gifts" element={<RoarGiftHubPage section="my_gifts" />} />
    <Route path="community" element={<CommunityViralPage defaultTab="feed" />} />
    <Route path="cong-dong" element={<CommunityViralPage defaultTab="feed" />} />
    <Route path="hop-gu-ca-phe" element={<CommunityViralPage defaultTab="match" />} />
    <Route path="coffee-match" element={<CommunityViralPage defaultTab="match" />} />
    <Route path="dai-chien-bo-lac" element={<CommunityViralPage defaultTab="clan" />} />
    <Route path="clan-war" element={<CommunityViralPage defaultTab="clan" />} />
    <Route path="giai-dau-tuan" element={<CommunityViralPage defaultTab="tournament" />} />
    <Route path="weekly-tournament" element={<CommunityViralPage defaultTab="tournament" />} />
    <Route path="bo-suu-tap-linh-vat" element={<CommunityViralPage defaultTab="blindbox" />} />
    <Route path="blind-box" element={<CommunityViralPage defaultTab="blindbox" />} />
    <Route path="to-doi-diem-danh" element={<CommunityViralPage defaultTab="squad" />} />
    <Route path="squad-streak" element={<CommunityViralPage defaultTab="squad" />} />
    <Route path="chem-gia-tap-the" element={<CommunityViralPage defaultTab="slash" />} />
    <Route path="group-slash" element={<CommunityViralPage defaultTab="slash" />} />
    <Route path="dau-gia" element={<CommunityViralPage defaultTab="auction" />} />
    <Route path="live-auction" element={<CommunityViralPage defaultTab="auction" />} />
    <Route path="ca-phe-treo" element={<CommunityViralPage defaultTab="suspended" />} />
    <Route path="suspended-coffee" element={<CommunityViralPage defaultTab="suspended" />} />
    <Route path="thu-thach-7-ngay" element={<CommunityViralPage defaultTab="habit7" />} />
    <Route path="7-day-challenge" element={<CommunityViralPage defaultTab="habit7" />} />
    <Route path="phong-thu-nem" element={<CommunityViralPage defaultTab="cupping" />} />
    <Route path="cupping-room" element={<CommunityViralPage defaultTab="cupping" />} />
    <Route path="binh-chon-gu" element={<CommunityViralPage defaultTab="poll" />} />
    <Route path="daily-poll" element={<CommunityViralPage defaultTab="poll" />} />
    <Route path="the-gu-story" element={<CommunityViralPage defaultTab="story" />} />
    <Route path="story-card" element={<CommunityViralPage defaultTab="story" />} />
    <Route path="moi-ban" element={<CommunityViralPage defaultTab="referral" />} />
    <Route path="referral" element={<CommunityViralPage defaultTab="referral" />} />
    <Route path="tarot" element={<CommunityViralPage defaultTab="tarot" />} />
    <Route path="rut-que-ca-phe" element={<CommunityViralPage defaultTab="tarot" />} />
    <Route path="passport" element={<CommunityViralPage defaultTab="passport" />} />
    <Route path="ho-chieu-ca-phe" element={<CommunityViralPage defaultTab="passport" />} />
    <Route path="restock" element={<CommunityViralPage defaultTab="restock" />} />
    <Route path="nhac-het-hat" element={<CommunityViralPage defaultTab="restock" />} />
    <Route path="group-order" element={<CommunityViralPage defaultTab="group" />} />
    <Route path="mua-chung" element={<CommunityViralPage defaultTab="group" />} />
    <Route path="lucky-envelope" element={<CommunityViralPage defaultTab="lucky" />} />
    <Route path="lucky-envelope/:code" element={<CommunityViralPage defaultTab="lucky" />} />
    <Route path="chia-loc" element={<CommunityViralPage defaultTab="lucky" />} />
    <Route path="recipes" element={<CommunityViralPage defaultTab="recipes" />} />
    <Route path="cong-thuc" element={<CommunityViralPage defaultTab="recipes" />} />
    <Route path="vietnam-map" element={<CommunityViralPage defaultTab="map" />} />
    <Route path="ban-do-roar" element={<CommunityViralPage defaultTab="map" />} />
    <Route path="badges" element={<CommunityViralPage defaultTab="badges" />} />
    <Route path="huy-hieu" element={<CommunityViralPage defaultTab="badges" />} />
    <Route path="hoi-dap-roaster" element={<CommunityViralPage defaultTab="qa" />} />
    <Route path="ask-roaster" element={<CommunityViralPage defaultTab="qa" />} />
    <Route path="su-kien-roar" element={<CommunityViralPage defaultTab="events" />} />
    <Route path="events" element={<CommunityViralPage defaultTab="events" />} />
    <Route path="anh-danh-gia" element={<CommunityViralPage defaultTab="reviews" />} />
    <Route path="photo-reviews" element={<CommunityViralPage defaultTab="reviews" />} />
    <Route path="bang-xep-hang-thanh-vien" element={<CommunityViralPage defaultTab="members" />} />
    <Route path="members" element={<CommunityViralPage defaultTab="members" />} />
    <Route path="coffee-lab" element={<CoffeeLabPage defaultTab="quiz" />} />
    <Route path="lich-nhac-giong-noi" element={<CoffeeLabPage defaultTab="reminders" />} />
    <Route path="voice-reminders" element={<CoffeeLabPage defaultTab="reminders" />} />
    <Route path="phong-rang-ao" element={<CoffeeLabPage defaultTab="roast" />} />
    <Route path="roast-lab" element={<CoffeeLabPage defaultTab="roast" />} />
    <Route path="hom-nay-uong-gi" element={<CoffeeLabPage defaultTab="mood" />} />
    <Route path="mood-picker" element={<CoffeeLabPage defaultTab="mood" />} />
    <Route path="tim-gu-ca-phe" element={<CoffeeLabPage defaultTab="quiz" />} />
    <Route path="tu-phoi-tron" element={<CoffeeLabPage defaultTab="blend" />} />
    <Route path="custom-blend" element={<CoffeeLabPage defaultTab="blend" />} />
    <Route path="bac-si-pha-che" element={<CoffeeLabPage defaultTab="troubleshoot" />} />
    <Route path="barista-doctor" element={<CoffeeLabPage defaultTab="troubleshoot" />} />
    <Route path="lich-caffeine" element={<CoffeeLabPage defaultTab="caffeine" />} />
    <Route path="caffeine-planner" element={<CoffeeLabPage defaultTab="caffeine" />} />
    <Route path="banh-xe-huong-vi" element={<CoffeeLabPage defaultTab="wheel" />} />
    <Route path="hop-qua-tang" element={<CoffeeLabPage defaultTab="giftbox" />} />
    <Route path="dong-ho-pha-che" element={<CoffeeLabPage defaultTab="timer" />} />
    <Route path="rut-gon-link" element={<ShortUrlPage />} />
    <Route path="shorten" element={<ShortUrlPage />} />
    <Route path="s/:slug" element={<ShortLinkRedirectPage />} />
    <Route path="bao-gia-dien-tu" element={<ProposalSignPage />} />
    <Route path="de-xuat/:code" element={<ProposalSignPage />} />
    <Route path="proposal/:code" element={<ProposalSignPage />} />
    <Route path="oem-studio" element={<OemStudioPage />} />
    <Route path="thiet-ke-bao-bi" element={<OemStudioPage />} />
    <Route path="chung-thu-coa" element={<DigitalCoaPage />} />
    <Route path="coa" element={<DigitalCoaPage />} />
    <Route path="coa/:code" element={<DigitalCoaPage />} />
    <Route path="cong-no-b2b" element={<B2BCreditPortalPage />} />
    <Route path="b2b-credit" element={<B2BCreditPortalPage />} />
    <Route path="cupping-lab" element={<ScaCuppingLabPage />} />
    <Route path="ho-so-rang" element={<ScaCuppingLabPage />} />
    <Route path="nuoc-pha-che" element={<BrewWaterLabPage />} />
    <Route path="water-chemistry" element={<BrewWaterLabPage />} />
    <Route path="mau-thu-b2b" element={<B2BSampleKitPage />} />
    <Route path="sample-kit" element={<B2BSampleKitPage />} />
    <Route path="hop-dong-khoa-gia" element={<SupplyContractsPage />} />
    <Route path="supply-contracts" element={<SupplyContractsPage />} />
    <Route path="giao-nhan-pod" element={<DeliveryPodPage />} />
    <Route path="pod/:code" element={<DeliveryPodPage />} />
    <Route path="bao-tri-may-pha" element={<EquipmentCarePage />} />
    <Route path="equipment-care" element={<EquipmentCarePage />} />
    <Route path="tao-menu-quan" element={<CafeMenuQrPage />} />
    <Route path="menu-qr-builder" element={<CafeMenuQrPage />} />
    <Route path="tai-lieu-doi-tac" element={<PartnerMediaKitPage />} />
    <Route path="partner-kit" element={<PartnerMediaKitPage />} />
    <Route path="chung-nhan-esg" element={<EsgImpactPage />} />
    <Route path="esg-impact" element={<EsgImpactPage />} />
    <Route path="dat-lich-thu-nem" element={<CuppingTourPage />} />
    <Route path="cupping-tour" element={<CuppingTourPage />} />
    <Route path="ho-tro-don-hang" element={<RmaSupportPage />} />
    <Route path="rma" element={<RmaSupportPage />} />
    <Route path="sop-barista" element={<BaristaSopPage />} />
    <Route path="barista-sop" element={<BaristaSopPage />} />
    <Route path="tools" element={<ToolsHubPage />} />
    <Route path="tien-ich" element={<ToolsHubPage />} />
    <Route path="account" element={<AccountPage />} />
    <Route path="contact" element={<ContactPage />} />
    <Route path="privacy" element={<LegalPage doc="privacy" />} />
    <Route path="terms" element={<LegalPage doc="terms" />} />
    <Route path="shipping" element={<LegalPage doc="shipping" />} />
    <Route path="*" element={<NotFoundPage />} />
    </>
  );
}

function AppLayout() {
  const { pathname } = useLocation();
  const cleanRoute = stripLocalePrefix(pathname);
  const isAdminRoute = pathname.startsWith('/admin');
  const isFullscreenGameRoute =
    cleanRoute === '/game' ||
    cleanRoute.startsWith('/game/') ||
    cleanRoute === '/roar-cube' ||
    cleanRoute.startsWith('/roar-cube/');

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/admin" element={<AdminCmsPage />} />
          <Route path="/admin/*" element={<AdminCmsPage />} />
        </Routes>
      </Suspense>
    );
  }

  if (isFullscreenGameRoute) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/game" element={<RoarCubePage />} />
          <Route path="/game/*" element={<RoarCubePage />} />
          <Route path="/roar-cube" element={<RoarCubePage />} />
          <Route path="/roar-cube/*" element={<RoarCubePage />} />
          <Route path="/vi/game" element={<RoarCubePage />} />
          <Route path="/vi/roar-cube" element={<RoarCubePage />} />
          <Route path="/en/game" element={<RoarCubePage />} />
          <Route path="/en/roar-cube" element={<RoarCubePage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#202020] dark:bg-[#0E1512] dark:text-[#F1EFEA] transition-colors duration-200">
      <RouteProgressBar />
      <Header />
      <Breadcrumb />
      <main className="flex-1 min-w-0 w-full">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/">{renderPublicRoutes()}</Route>
            <Route path="/vi">{renderPublicRoutes()}</Route>
            <Route path="/en">{renderPublicRoutes()}</Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <MobileBottomNav />
      <CafeChillPlayer />
      <MorningFocusLoungeModal />
      <SmartReminderDaemon />
      <LiveActivityToast />
      <MemberPushListener />
      <FloatingAssistDock />
      <PWAInstallBanner />
      <UnfinishedOrderReminder />
      <OfflineIndicator />
      <CoffeeCompareDock />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    installGlobalLoudspeakerUnlock();
  }, []);

  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <GlobalReferralCapture />
        <RouteSeoSync />
        <I18nProvider>
          <StoreProvider>
            <AppLayout />
          </StoreProvider>
        </I18nProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
