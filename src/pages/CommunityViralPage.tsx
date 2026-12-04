import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarCheck2,
  Check,
  ChevronDown,
  Coffee,
  Compass,
  Flame,
  FlaskConical,
  Gavel,
  Gift,
  HeartHandshake,
  LayoutGrid,
  MapPin,
  PackageOpen,
  Scissors,
  Share2,
  Sparkles,
  Trophy,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { copyShareText } from '../lib/socialShare';
import { BrewCommunityFeed } from '../components/BrewCommunityFeed';
import { CoffeePassportStudio } from '../components/CoffeePassportStudio';
import { CoffeeSoulmateMatch } from '../components/CoffeeSoulmateMatch';
import { CoffeeTarotOracle } from '../components/CoffeeTarotOracle';
import { CommunityCuppingRoom } from '../components/CommunityCuppingRoom';
import { DailyCoffeePollCard } from '../components/DailyCoffeePollCard';
import { GroupOrderHub } from '../components/GroupOrderHub';
import { GroupSlashHub } from '../components/GroupSlashHub';
import { LiveAuctionSection } from '../components/LiveAuctionSection';
import { LuckyEnvelopeHub } from '../components/LuckyEnvelopeHub';
import { MascotBadgeVault } from '../components/MascotBadgeVault';
import { AchievementsFramesHub } from '../components/AchievementsFramesHub';
import { MascotBlindBoxAlbum } from '../components/MascotBlindBoxAlbum';
import { MascotClanWarHub } from '../components/MascotClanWarHub';
import { RecipeContestHub } from '../components/RecipeContestHub';
import { ReferralMilestoneBar } from '../components/ReferralMilestoneBar';
import { ReferralMilestonePanel } from '../components/ReferralMilestonePanel';
import { SevenDayHabitChallenge } from '../components/SevenDayHabitChallenge';
import { SmartRestockBirthdayHub } from '../components/SmartRestockBirthdayHub';
import { SquadStreakHub } from '../components/SquadStreakHub';
import { StoryCardGenerator } from '../components/StoryCardGeneratorModal';
import { SuspendedCoffeeWall } from '../components/SuspendedCoffeeWall';
import { VietnamCheckinMapHub } from '../components/VietnamCheckinMapHub';
import { WeeklyTournamentHub } from '../components/WeeklyTournamentHub';
import { EcosystemInterlinkHub } from '../components/EcosystemInterlinkHub';

export type CommunityHubTab =
  | 'feed'
  | 'match'
  | 'clan'
  | 'tournament'
  | 'blindbox'
  | 'squad'
  | 'slash'
  | 'auction'
  | 'suspended'
  | 'habit7'
  | 'cupping'
  | 'poll'
  | 'tarot'
  | 'group'
  | 'passport'
  | 'restock'
  | 'referral'
  | 'story'
  | 'lucky'
  | 'recipes'
  | 'map'
  | 'badges';

const TAB_CANONICAL_PATH: Record<CommunityHubTab, string> = {
  feed: '/community',
  match: '/hop-gu-ca-phe',
  clan: '/dai-chien-bo-lac',
  tournament: '/giai-dau-tuan',
  blindbox: '/bo-suu-tap-linh-vat',
  squad: '/to-doi-diem-danh',
  slash: '/chem-gia-tap-the',
  auction: '/dau-gia',
  suspended: '/ca-phe-treo',
  habit7: '/thu-thach-7-ngay',
  cupping: '/phong-thu-nem',
  poll: '/binh-chon-gu',
  lucky: '/chia-loc',
  recipes: '/cong-thuc',
  map: '/ban-do-roar',
  badges: '/huy-hieu',
  tarot: '/rut-que-ca-phe',
  group: '/mua-chung',
  passport: '/ho-chieu-ca-phe',
  restock: '/nhac-het-hat',
  referral: '/moi-ban',
  story: '/the-gu-story',
};

const VALID_TABS = new Set<string>(Object.keys(TAB_CANONICAL_PATH));
const FEATURED_TABS: CommunityHubTab[] = ['auction', 'slash', 'feed', 'tournament'];

type TabGroupKey = 'community' | 'play' | 'rewards' | 'tools';

export const CommunityViralPage: React.FC<{ defaultTab?: CommunityHubTab }> = ({ defaultTab = 'feed' }) => {
  const { t, localePath } = useI18n();
  const { setCustomBreadcrumb, showToast } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [copiedLink, setCopiedLink] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const resolveTab = (): CommunityHubTab => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) {
      return param as CommunityHubTab;
    }
    if (searchParams.get('cardGift')) return 'blindbox';
    if (searchParams.get('squad')) return 'squad';
    if (searchParams.get('slash')) return 'slash';
    if (searchParams.get('m') || searchParams.get('match')) return 'match';
    if (searchParams.get('clan')) return 'clan';
    if (searchParams.get('fromOrder') || searchParams.get('envelope') || searchParams.get('e')) {
      return 'lucky';
    }
    if (searchParams.get('boost')) return 'referral';
    if (searchParams.get('room') || searchParams.get('gdata')) return 'group';
    if (searchParams.get('gu')) return 'story';
    return defaultTab;
  };

  const [activeTab, setActiveTab] = useState<CommunityHubTab>(resolveTab);

  useEffect(() => {
    setActiveTab(resolveTab());
  }, [searchParams, defaultTab]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const tabs: Array<{ id: CommunityHubTab; vi: string; en: string; group: TabGroupKey; icon: React.ReactNode }> = [
    { id: 'feed', vi: 'Khoe Ly Sáng', en: 'Brew Feed', group: 'community', icon: <Coffee className="w-3.5 h-3.5" /> },
    { id: 'cupping', vi: 'Phòng Thử Nếm', en: 'Cupping Radar', group: 'community', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: 'map', vi: 'Bản Đồ VN', en: 'Vietnam Map', group: 'community', icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: 'suspended', vi: 'Cà Phê Treo', en: 'Suspended Cup', group: 'community', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'recipes', vi: 'Thi Công Thức', en: 'Recipe Contest', group: 'community', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'tournament', vi: 'Giải Đấu Tuần', en: 'Weekly Tourney', group: 'play', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'match', vi: 'Hợp Gu 2 Người', en: 'Coffee Match', group: 'play', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
    { id: 'clan', vi: 'Đại Chiến 8 Bộ Lạc', en: '8 Clan War', group: 'play', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'tarot', vi: 'Rút Quẻ Cà Phê', en: 'Coffee Tarot', group: 'play', icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: 'poll', vi: 'Bình Chọn Gu', en: 'Daily Poll', group: 'play', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'blindbox', vi: 'Hộp Mù 8 Linh Vật', en: 'Mascot Blind-Box', group: 'rewards', icon: <PackageOpen className="w-3.5 h-3.5" /> },
    { id: 'squad', vi: 'Tổ Đội 7 Ngày', en: 'Squad Streak', group: 'rewards', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'habit7', vi: 'Thử Thách 7 Ngày', en: '7-Day Habit', group: 'rewards', icon: <CalendarCheck2 className="w-3.5 h-3.5" /> },
    { id: 'lucky', vi: 'Bao Lì Xì', en: 'Lucky Envelope', group: 'rewards', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'badges', vi: '8 Huy Hiệu', en: '8 Badges', group: 'rewards', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'referral', vi: 'Mời Bạn', en: 'Referral', group: 'rewards', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'auction', vi: 'Đấu Giá Live', en: 'Live Auction', group: 'tools', icon: <Gavel className="w-3.5 h-3.5" /> },
    { id: 'slash', vi: 'Chém Giá Tập Thể', en: 'Group Slash', group: 'tools', icon: <Scissors className="w-3.5 h-3.5" /> },
    { id: 'group', vi: 'Đơn Nhóm Live', en: 'Group Order', group: 'tools', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'passport', vi: 'Hộ Chiếu 8 Vùng', en: 'Coffee Passport', group: 'tools', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'restock', vi: 'Nhắc Hết Hạt & SN', en: 'Restock & B-Day', group: 'tools', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'story', vi: 'Thẻ Story 9:16', en: '9:16 Story', group: 'tools', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  const tabGroups: Array<{ key: TabGroupKey; vi: string; en: string }> = [
    { key: 'community', vi: 'Cộng Đồng & Thử Nếm', en: 'Community & Cupping' },
    { key: 'play', vi: 'Trò Chơi & Hợp Gu', en: 'Games & Taste Match' },
    { key: 'rewards', vi: 'Thử Thách & Quà Tặng', en: 'Challenges & Perks' },
    { key: 'tools', vi: 'Tiện Ích & Chia Sẻ', en: 'Utilities & Sharing' },
  ];

  const activeTabMeta = useMemo(
    () => tabs.find((item) => item.id === activeTab) || tabs[0],
    [activeTab]
  );

  const quickTabs = useMemo(() => {
    const base = FEATURED_TABS.map((id) => tabs.find((item) => item.id === id)!).filter(Boolean);
    if (!FEATURED_TABS.includes(activeTab)) {
      return [...base, activeTabMeta];
    }
    return base;
  }, [activeTab, activeTabMeta]);

  useEffect(() => {
    setCustomBreadcrumb([
      { labelVi: 'Cộng Đồng ROAR', labelEn: 'ROAR Community', to: '/community' },
      ...(activeTab !== 'feed'
        ? [{ labelVi: activeTabMeta.vi, labelEn: activeTabMeta.en }]
        : []),
    ]);
    return () => setCustomBreadcrumb(null);
  }, [setCustomBreadcrumb, activeTab, activeTabMeta]);

  const switchTab = (next: CommunityHubTab) => {
    setActiveTab(next);
    setMenuOpen(false);
    const targetPath = localePath(TAB_CANONICAL_PATH[next]);
    navigate(targetPath, { replace: false });
  };

  const currentShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${localePath(TAB_CANONICAL_PATH[activeTab])}`;
  }, [activeTab, localePath]);

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Editorial Header */}
      <header className="space-y-2.5 sm:space-y-3 border-b border-[#202020]/10 dark:border-white/10 pb-3 sm:pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
            {t('ROAR COFFEE® · Hệ sinh thái cộng đồng & lan tỏa tự nhiên', 'ROAR COFFEE® · Community & Viral Experience Hub')}
          </p>
          <button
            type="button"
            onClick={async () => {
              await copyShareText(currentShareUrl);
              setCopiedLink(true);
              showToast(
                t(
                  `Đã sao chép đường dẫn riêng: ${TAB_CANONICAL_PATH[activeTab]}`,
                  `Copied shareable URL: ${TAB_CANONICAL_PATH[activeTab]}`
                )
              );
              window.setTimeout(() => setCopiedLink(false), 2200);
            }}
            title={currentShareUrl}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8F5EF] dark:bg-[#16221C] border border-[#202020]/12 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" /> : <Share2 className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />}
            <span>{copiedLink ? t('Đã chép link!', 'Copied!') : t('Chép link mục này', 'Copy Link')}</span>
          </button>
        </div>

        <div className="space-y-1.5 max-w-3xl">
          <h1 className="text-2xl sm:text-4xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
            {t('Cộng Đồng Yêu Cà Phê & Trải Nghiệm Tương Tác ROAR', 'ROAR Coffee Community & Interactive Ritual Hub')}
          </h1>
          <p className="text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
            {t(
              'Mỗi tính năng có đường dẫn riêng dễ chia sẻ lên Facebook, Zalo, TikTok — chọn nhanh mục nổi bật hoặc mở danh sách đầy đủ bên dưới.',
              'Every feature has a direct shareable link — pick a featured tab or open the full directory below.'
            )}
          </p>
        </div>

        {/* Compact Single-Row Navigation (Desktop & Mobile) */}
        <div ref={menuRef} className="relative">
          <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#16221C] p-1.5 rounded-xl border border-[#202020]/10 dark:border-white/10">
            {/* Mobile: Compact Active Tab Display */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#00552B] text-white text-xs font-semibold inline-flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                {activeTabMeta.icon}
                <span className="truncate">{t(activeTabMeta.vi, activeTabMeta.en)}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-white/85 shrink-0">
                <span>{t(`Đổi mục (${tabs.length})`, `Switch (${tabs.length})`)}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </span>
            </button>

            {/* Desktop: 4 Quick Featured Tabs (+ active tab if outside featured) */}
            <div className="hidden md:flex flex-wrap items-center gap-1">
              {quickTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#00552B] text-white'
                      : 'text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                  }`}
                >
                  {tab.icon}
                  <span>{t(tab.vi, tab.en)}</span>
                </button>
              ))}
            </div>

            {/* Desktop: Compact Categorized All-Tabs Trigger */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                menuOpen
                  ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15 border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667]'
                  : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/10 dark:border-white/10 text-[#202020] dark:text-[#F1EFEA] hover:border-[#00552B] dark:hover:border-[#C6A667]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t(`Tất cả (${tabs.length})`, `All (${tabs.length})`)}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Categorized Popover Directory (Mobile: single-screen compact 2-col sheet; Desktop: 4-col dropdown) */}
          {menuOpen && (
            <>
              <div
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
                className="fixed inset-0 bg-black/45 backdrop-blur-[1px] z-[70] md:hidden"
              />
              <div className="fixed inset-x-2.5 top-1/2 -translate-y-1/2 z-[75] max-h-[88dvh] overflow-y-auto md:overflow-visible md:max-h-none md:translate-y-0 md:top-auto md:inset-x-0 md:absolute md:mt-2 md:z-30 bg-white dark:bg-[#131F19] rounded-2xl border border-[#202020]/12 dark:border-white/15 shadow-2xl p-3 sm:p-4 md:p-5">
                {/* Mobile Compact Header */}
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#202020]/10 dark:border-white/10 md:hidden">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#00552B] dark:text-[#C6A667]">
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{t(`Chuyên mục Cộng Đồng (${tabs.length})`, `Community Hub (${tabs.length})`)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label={t('Đóng menu', 'Close menu')}
                    className="w-6 h-6 rounded-lg bg-[#F8F5EF] dark:bg-white/10 text-[#202020] dark:text-[#F1EFEA] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
                  {tabGroups.map((group) => {
                    const groupItems = tabs.filter((item) => item.group === group.key);
                    return (
                      <div key={group.key} className="space-y-1 md:space-y-1.5">
                        <p className="text-[10px] md:text-[11px] font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667] px-1 md:px-2">
                          {t(group.vi, group.en)}
                        </p>
                        <div className="grid grid-cols-2 gap-1 md:grid-cols-1 md:gap-0.5">
                          {groupItems.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => switchTab(tab.id)}
                                className={`w-full px-2 py-1.5 md:px-2.5 md:py-2 rounded-lg text-[11px] md:text-xs font-semibold flex items-center justify-between gap-1 md:gap-2 text-left transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-[#00552B] text-white'
                                    : 'bg-[#F8F5EF]/75 dark:bg-white/[0.04] md:bg-transparent md:dark:bg-transparent text-[#202020]/85 dark:text-[#F1EFEA]/85 hover:bg-[#F8F5EF] dark:hover:bg-white/10'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5 md:gap-2 min-w-0">
                                  <span className="shrink-0">{tab.icon}</span>
                                  <span className="truncate">{t(tab.vi, tab.en)}</span>
                                </span>
                                {isActive && <Check className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Active Feature Panel */}
      {activeTab === 'feed' && (
        <div className="space-y-6">
          <DailyCoffeePollCard compact />
          <BrewCommunityFeed />
        </div>
      )}
      {activeTab === 'tournament' && <WeeklyTournamentHub />}
      {activeTab === 'blindbox' && <MascotBlindBoxAlbum />}
      {activeTab === 'squad' && <SquadStreakHub />}
      {activeTab === 'slash' && <GroupSlashHub />}
      {activeTab === 'auction' && <LiveAuctionSection />}
      {activeTab === 'match' && <CoffeeSoulmateMatch />}
      {activeTab === 'clan' && <MascotClanWarHub />}
      {activeTab === 'suspended' && <SuspendedCoffeeWall />}
      {activeTab === 'habit7' && <SevenDayHabitChallenge />}
      {activeTab === 'cupping' && <CommunityCuppingRoom />}
      {activeTab === 'poll' && <DailyCoffeePollCard />}
      {activeTab === 'lucky' && <LuckyEnvelopeHub />}
      {activeTab === 'recipes' && <RecipeContestHub />}
      {activeTab === 'map' && <VietnamCheckinMapHub />}
      {activeTab === 'badges' && (
        <div className="space-y-6">
          <AchievementsFramesHub />
          <MascotBadgeVault />
        </div>
      )}
      {activeTab === 'tarot' && <CoffeeTarotOracle />}
      {activeTab === 'group' && <GroupOrderHub />}
      {activeTab === 'passport' && <CoffeePassportStudio />}
      {activeTab === 'restock' && <SmartRestockBirthdayHub />}
      {activeTab === 'referral' && (
        <div className="space-y-6">
          <ReferralMilestoneBar />
          <ReferralMilestonePanel />
        </div>
      )}
      {activeTab === 'story' && (
        <StoryCardGenerator
          mode="inline"
          initialArchetypeSlug={searchParams.get('gu') || 'tiger'}
        />
      )}

      {/* Community Same-Category & Cross-Category Interlinks + Utilities */}
      <EcosystemInterlinkHub context="community" currentId={activeTab} />
    </div>
  );
};
