import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Gift,
  Image as ImageIcon,
  Layers,
  Lock,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  ToggleLeft,
  ToggleRight,
  Trash2,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../context/StoreContext';
import { ROAR_8_PERSONALITIES } from '../../lib/roarGiftCatalog';

type GiftAdminTab =
  | 'dashboard'
  | 'vouchers_campaigns'
  | 'cards'
  | 'catalog'
  | 'greetings'
  | 'flags_audit';

type AnalyticsRange = '7d' | '30d' | 'all';

interface GiftVoucherItem {
  id: number;
  code: string;
  title_vi: string;
  title_en: string;
  promo_type: string;
  discount_type: 'percent' | 'fixed' | 'free_shipping' | string;
  discount_value: number;
  min_order_value: number;
  start_date: string;
  end_date: string;
  usage_limit: number;
  used_count: number;
  active: number;
  isValid: boolean;
  invalidReason: string;
  giftAttachedCount: number;
  giftClaimedCount: number;
}

interface GiftDashboardResponse {
  range: AnalyticsRange;
  kpis: {
    totalCreated: number;
    totalV2: number;
    totalLegacy: number;
    uniqueSenders: number;
    openedCards: number;
    totalOpens: number;
    openRatePct: number;
    sealRatePct: number;
    sealBrokenCards: number;
    scratchCards: number;
    claimedCards: number;
    thankYouCards: number;
    viralKFactor: number;
    shareClicks: number;
    qrDownloads: number;
    aiGenerations: number;
    productClicks: number;
    addToCartCount: number;
    quizCompletions: number;
    referralConversions: number;
    referralPointsAwarded: number;
  };
  funnel: Array<{
    key: string;
    labelVi: string;
    labelEn: string;
    count: number;
  }>;
  dailyTrend: Array<{
    date: string;
    created: number;
    opened: number;
    claimed: number;
  }>;
  phase2Adoption: {
    multimediaCount: number;
    scheduledCount: number;
    secretMessageCount: number;
    secretSenderCount: number;
    privatePinCount: number;
    secretRevealedCards: number;
    quizCompletions: number;
    referralConversions: number;
    referralPointsAwarded: number;
  };
  quizDistribution: Array<{ personality_id: string; count: number }>;
  vouchers: GiftVoucherItem[];
  byOccasion: Array<{ occasion_code: string; count: number }>;
  byTemplate: Array<{ template_code: string; count: number }>;
  byPersonality: Array<{ personality_id: string; count: number }>;
  recentCards: Array<{
    gift_id: string;
    sender_name: string;
    sender_identity_mode?: string;
    recipient_name: string;
    occasion_code: string;
    template_code: string;
    personality_id: string | null;
    seal_code: string;
    gift_mode: string;
    voucher_code: string;
    open_at?: string | null;
    expires_at?: string | null;
    max_views?: number | null;
    campaign_id?: string | null;
    referral_code?: string | null;
    hasPin?: boolean;
    hasSecret?: boolean;
    hasMedia?: boolean;
    status: string;
    opened_count: number;
    seal_broken_count: number;
    claimed_at: string | null;
    created_at: string;
  }>;
  occasions: Array<{
    code: string;
    name_vi: string;
    name_en: string;
    occasion_group: string;
    default_template_code: string;
    default_seal_code: string;
    sort_order: number;
    is_active: number;
  }>;
  templates: Array<{
    code: string;
    nameVi: string;
    nameEn: string;
    category: string;
    isSpecial: boolean;
    isActive: boolean;
  }>;
  waxSeals: Array<{
    code: string;
    name_vi: string;
    name_en: string;
    motif: string;
    category: string;
    is_active: number;
  }>;
  greetingLibrary: Array<{
    id: number;
    occasion_code: string;
    relationship: string;
    style: string;
    personality_id: string;
    title_vi: string;
    title_en: string;
    message_vi: string;
    message_en: string;
  }>;
  campaigns: Array<{
    campaign_code: string;
    name_vi: string;
    name_en: string;
    subtitle_vi: string;
    subtitle_en?: string;
    template_code: string;
    seal_code: string;
    personality_id?: string;
    voucher_code: string;
    starts_at?: string | null;
    ends_at?: string | null;
    budget_limit?: number | null;
    is_active: number;
  }>;
  featureFlags: Array<{
    flag_key: string;
    enabled: number;
    description: string;
    updated_at: string;
  }>;
  auditLogs: Array<{
    id: number;
    admin_email: string;
    module_code: string;
    action: string;
    target_id: string;
    details_json: string;
    created_at: string;
  }>;
  reports: Array<{
    id: number;
    gift_id: string;
    reason: string;
    details: string;
    status: string;
    created_at: string;
  }>;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const plusDaysIso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

export const AdminRoarGiftCenter: React.FC = () => {
  const { lang, t } = useI18n();
  const { showToast } = useStore();

  const [activeTab, setActiveTab] = useState<GiftAdminTab>('dashboard');
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [data, setData] = useState<GiftDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cardSearch, setCardSearch] = useState('');
  const [cardStatusFilter, setCardStatusFilter] = useState<'all' | 'active' | 'revoked' | 'archived'>('all');

  // New occasion form
  const [newOccCode, setNewOccCode] = useState('');
  const [newOccVi, setNewOccVi] = useState('');
  const [newOccEn, setNewOccEn] = useState('');

  // New greeting preset form
  const [newGreetOcc, setNewGreetOcc] = useState('birthday');
  const [newGreetStyle, setNewGreetStyle] = useState('warm');
  const [newGreetTitleVi, setNewGreetTitleVi] = useState('');
  const [newGreetMsgVi, setNewGreetMsgVi] = useState('');
  const [newGreetMsgEn, setNewGreetMsgEn] = useState('');

  // Phase 2 Campaign Manager form
  const [newCampCode, setNewCampCode] = useState('');
  const [newCampVi, setNewCampVi] = useState('');
  const [newCampEn, setNewCampEn] = useState('');
  const [newCampSubVi, setNewCampSubVi] = useState('');
  const [newCampTemplate, setNewCampTemplate] = useState('black_gold');
  const [newCampSeal, setNewCampSeal] = useState('roar_logo');
  const [newCampVoucher, setNewCampVoucher] = useState('');
  const [newCampStartsAt, setNewCampStartsAt] = useState(todayIso());
  const [newCampEndsAt, setNewCampEndsAt] = useState(plusDaysIso(45));
  const [newCampBudget, setNewCampBudget] = useState('500');

  // Phase 2 Voucher Engine form
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherTitleVi, setNewVoucherTitleVi] = useState('');
  const [newVoucherTitleEn, setNewVoucherTitleEn] = useState('');
  const [newVoucherType, setNewVoucherType] = useState<'percent' | 'fixed' | 'free_shipping'>('percent');
  const [newVoucherValue, setNewVoucherValue] = useState('15');
  const [newVoucherMinOrder, setNewVoucherMinOrder] = useState('250000');
  const [newVoucherLimit, setNewVoucherLimit] = useState('300');
  const [newVoucherStart, setNewVoucherStart] = useState(todayIso());
  const [newVoucherEnd, setNewVoucherEnd] = useState(plusDaysIso(90));

  const loadDashboard = useCallback(
    async (targetRange: AnalyticsRange = range) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/gift/dashboard?range=${encodeURIComponent(targetRange)}`);
        if (!res.ok) throw new Error('Failed to load gift admin dashboard');
        const json = (await res.json()) as GiftDashboardResponse;
        setData(json);
      } catch {
        showToast(t('Không thể tải dữ liệu ROAR Gift Admin Center.', 'Could not load ROAR Gift Admin Center.'));
      } finally {
        setLoading(false);
      }
    },
    [range, showToast, t]
  );

  useEffect(() => {
    loadDashboard(range);
  }, [range, loadDashboard]);

  const filteredCards = useMemo(() => {
    if (!data?.recentCards) return [];
    const q = cardSearch.trim().toLowerCase();
    return data.recentCards.filter((c) => {
      if (cardStatusFilter !== 'all' && c.status !== cardStatusFilter) return false;
      if (!q) return true;
      return (
        c.gift_id.toLowerCase().includes(q) ||
        c.sender_name.toLowerCase().includes(q) ||
        c.recipient_name.toLowerCase().includes(q) ||
        c.occasion_code.toLowerCase().includes(q) ||
        (c.campaign_id || '').toLowerCase().includes(q) ||
        (c.voucher_code || '').toLowerCase().includes(q)
      );
    });
  }, [data?.recentCards, cardSearch, cardStatusFilter]);

  const maxDailyCount = useMemo(() => {
    if (!data?.dailyTrend?.length) return 1;
    return Math.max(
      1,
      ...data.dailyTrend.map((d) => Math.max(d.created, d.opened, d.claimed))
    );
  }, [data?.dailyTrend]);

  const funnelBase = useMemo(() => {
    if (!data?.funnel?.length) return 1;
    return Math.max(1, data.funnel[0].count, ...data.funnel.map((f) => f.count));
  }, [data?.funnel]);

  const handleExportAnalyticsCsv = () => {
    if (!data) return;
    const rows: string[][] = [
      ['Section', 'Metric', 'Value'],
      ['Summary', 'Range', data.range],
      ['KPI', 'Total Cards Created', String(data.kpis.totalCreated)],
      ['KPI', 'V2 Cards', String(data.kpis.totalV2)],
      ['KPI', 'Legacy Cards', String(data.kpis.totalLegacy)],
      ['KPI', 'Unique Senders', String(data.kpis.uniqueSenders)],
      ['KPI', 'Opened Cards', String(data.kpis.openedCards)],
      ['KPI', 'Open Rate (%)', String(data.kpis.openRatePct)],
      ['KPI', 'Seal Broken Cards', String(data.kpis.sealBrokenCards)],
      ['KPI', 'Seal Break Rate (%)', String(data.kpis.sealRatePct)],
      ['KPI', 'Scratch Played Cards', String(data.kpis.scratchCards)],
      ['KPI', 'Claimed Cards', String(data.kpis.claimedCards)],
      ['KPI', 'Thank-You Loop Cards', String(data.kpis.thankYouCards)],
      ['KPI', 'Viral K-Factor', String(data.kpis.viralKFactor)],
      ['KPI', 'AI Generations', String(data.kpis.aiGenerations)],
      ['KPI', 'QR Downloads', String(data.kpis.qrDownloads)],
      ['KPI', 'Share Clicks', String(data.kpis.shareClicks)],
      ['KPI', 'Product Clicks', String(data.kpis.productClicks)],
      ['KPI', 'Add To Cart', String(data.kpis.addToCartCount)],
      ['Phase 2', 'Multimedia Cards', String(data.phase2Adoption.multimediaCount)],
      ['Phase 2', 'Scheduled Time-Lock Cards', String(data.phase2Adoption.scheduledCount)],
      ['Phase 2', 'Secret Message Cards', String(data.phase2Adoption.secretMessageCount)],
      ['Phase 2', 'Secret Message Revealed', String(data.phase2Adoption.secretRevealedCards)],
      ['Phase 2', 'Secret Sender Cards', String(data.phase2Adoption.secretSenderCount)],
      ['Phase 2', 'Private PIN / Expiry / Max-View Cards', String(data.phase2Adoption.privatePinCount)],
      ['Phase 2', 'Coffee Personality Quiz Completions', String(data.phase2Adoption.quizCompletions)],
      ['Phase 2', 'Gift Referral Conversions', String(data.phase2Adoption.referralConversions)],
      ['Phase 2', 'Gift Referral Points Awarded', String(data.phase2Adoption.referralPointsAwarded)],
      ...data.funnel.map((f) => ['Funnel', f.labelEn, String(f.count)]),
      ...data.dailyTrend.map((d) => [
        'DailyTrend',
        d.date,
        `created=${d.created};opened=${d.opened};claimed=${d.claimed}`,
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roar-gift-analytics-${data.range}-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleModerateCard = async (giftId: string, status: 'active' | 'revoked' | 'archived') => {
    const res = await fetch(`/api/admin/gift/cards/${encodeURIComponent(giftId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(t(`Đã chuyển trạng thái thiệp ${giftId} → ${status}`, `Updated card ${giftId} → ${status}`));
      loadDashboard(range);
    }
  };

  const handleToggleFlag = async (flagKey: string, currentEnabled: number) => {
    const res = await fetch(`/api/admin/gift/feature-flags/${encodeURIComponent(flagKey)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: currentEnabled !== 1 }),
    });
    if (res.ok) {
      showToast(t(`Đã cập nhật Feature Flag: ${flagKey}`, `Updated feature flag: ${flagKey}`));
      loadDashboard(range);
    }
  };

  const handleToggleOccasion = async (code: string, isActive: number) => {
    const res = await fetch(`/api/admin/gift/occasions/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: isActive !== 1 }),
    });
    if (res.ok) {
      showToast(t(`Đã cập nhật dịp ${code}`, `Updated occasion ${code}`));
      loadDashboard(range);
    }
  };

  const handleAddOccasion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOccCode.trim() || !newOccVi.trim()) return;
    const res = await fetch('/api/admin/gift/occasions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newOccCode.trim(),
        name_vi: newOccVi.trim(),
        name_en: newOccEn.trim() || newOccVi.trim(),
      }),
    });
    if (res.ok) {
      setNewOccCode('');
      setNewOccVi('');
      setNewOccEn('');
      showToast(t('Đã thêm dịp tặng mới!', 'New occasion created!'));
      loadDashboard(range);
    }
  };

  const handleToggleTemplate = async (code: string, field: 'is_active' | 'is_special', currentVal: boolean) => {
    const res = await fetch(`/api/admin/gift/templates/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !currentVal }),
    });
    if (res.ok) {
      showToast(t(`Đã cập nhật mẫu thiệp ${code}`, `Updated template ${code}`));
      loadDashboard(range);
    }
  };

  const handleToggleWaxSeal = async (code: string, isActive: number) => {
    const res = await fetch(`/api/admin/gift/wax-seals/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: isActive !== 1 }),
    });
    if (res.ok) {
      showToast(t(`Đã cập nhật dấu sáp ${code}`, `Updated wax seal ${code}`));
      loadDashboard(range);
    }
  };

  const handleAddGreeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGreetTitleVi.trim() || !newGreetMsgVi.trim()) return;
    const res = await fetch('/api/admin/gift/greetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        occasion_code: newGreetOcc,
        style: newGreetStyle,
        title_vi: newGreetTitleVi.trim(),
        title_en: newGreetTitleVi.trim(),
        message_vi: newGreetMsgVi.trim(),
        message_en: newGreetMsgEn.trim() || newGreetMsgVi.trim(),
      }),
    });
    if (res.ok) {
      setNewGreetTitleVi('');
      setNewGreetMsgVi('');
      setNewGreetMsgEn('');
      showToast(t('Đã thêm lời chúc vào Thư Viện CMS!', 'Added greeting preset to CMS library!'));
      loadDashboard(range);
    }
  };

  const handleDeleteGreeting = async (id: number) => {
    const res = await fetch(`/api/admin/gift/greetings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(t('Đã xóa lời chúc mẫu.', 'Deleted greeting preset.'));
      loadDashboard(range);
    }
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampCode.trim() || !newCampVi.trim()) return;
    const res = await fetch('/api/admin/gift/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaign_code: newCampCode.trim(),
        name_vi: newCampVi.trim(),
        name_en: newCampEn.trim() || newCampVi.trim(),
        subtitle_vi: newCampSubVi.trim(),
        template_code: newCampTemplate,
        seal_code: newCampSeal,
        voucher_code: newCampVoucher.trim().toUpperCase(),
        starts_at: newCampStartsAt || null,
        ends_at: newCampEndsAt || null,
        budget_limit: Math.max(0, Number(newCampBudget || 0)),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewCampCode('');
      setNewCampVi('');
      setNewCampEn('');
      setNewCampSubVi('');
      setNewCampVoucher('');
      showToast(t('Đã lưu chiến dịch quà tặng!', 'Gift campaign saved!'));
      loadDashboard(range);
    } else {
      showToast(json.error || t('Không thể lưu chiến dịch.', 'Failed to save campaign.'));
    }
  };

  const handleToggleCampaign = async (code: string, isActive: number) => {
    const res = await fetch(`/api/admin/gift/campaigns/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: isActive !== 1 }),
    });
    if (res.ok) {
      showToast(t(`Đã cập nhật chiến dịch ${code}`, `Updated campaign ${code}`));
      loadDashboard(range);
    }
  };

  const handleDeleteCampaign = async (code: string) => {
    const res = await fetch(`/api/admin/gift/campaigns/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast(t(`Đã xóa chiến dịch ${code}`, `Deleted campaign ${code}`));
      loadDashboard(range);
    }
  };

  const handleCopyCampaignLink = async (code: string) => {
    const url = `${window.location.origin}/gift/studio?campaign=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t(`Đã sao chép link Studio chiến dịch: ${code}`, `Copied campaign Studio link: ${code}`));
    } catch {
      showToast(url);
    }
  };

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVoucherCode.trim() || !newVoucherTitleVi.trim()) return;
    const res = await fetch('/api/admin/gift/vouchers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newVoucherCode.trim().toUpperCase(),
        title_vi: newVoucherTitleVi.trim(),
        title_en: newVoucherTitleEn.trim() || newVoucherTitleVi.trim(),
        discount_type: newVoucherType,
        discount_value: newVoucherType === 'free_shipping' ? 0 : Math.max(0, Number(newVoucherValue || 0)),
        min_order_value: Math.max(0, Number(newVoucherMinOrder || 0)),
        usage_limit: Math.max(1, Number(newVoucherLimit || 200)),
        start_date: newVoucherStart,
        end_date: newVoucherEnd,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewVoucherCode('');
      setNewVoucherTitleVi('');
      setNewVoucherTitleEn('');
      showToast(t(`Đã lưu mã ưu đãi ${json.code}!`, `Saved voucher ${json.code}!`));
      loadDashboard(range);
    } else {
      showToast(json.error || t('Không thể tạo voucher.', 'Could not save voucher.'));
    }
  };

  const handleToggleVoucher = async (code: string, currentActive: number) => {
    const res = await fetch(`/api/admin/gift/vouchers/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: currentActive !== 1 }),
    });
    if (res.ok) {
      showToast(
        currentActive === 1
          ? t(`Đã tạm dừng voucher ${code}`, `Paused voucher ${code}`)
          : t(`Đã kích hoạt voucher ${code}`, `Activated voucher ${code}`)
      );
      loadDashboard(range);
    }
  };

  const formatVoucherDiscount = (v: GiftVoucherItem) => {
    if (v.discount_type === 'free_shipping') return t('Freeship', 'Free Shipping');
    if (v.discount_type === 'percent') return `-${v.discount_value}%`;
    return `-${v.discount_value.toLocaleString('vi-VN')}đ`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 rounded-2xl p-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00552B] dark:text-[#C6A667]">
            ROAR GIFT ECOSYSTEM PHASE 2 · CMS ADMIN CENTER (G01–G23)
          </p>
          <h2 className="font-serif text-2xl font-bold mt-0.5">
            {t('Trung Tâm Quản Trị Quà Tặng, Chiến Dịch & Voucher', 'ROAR Gift, Campaigns & Voucher Admin Center')}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/gift/studio"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> {t('Mở Studio', 'Open Studio')}
          </Link>
          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00552B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> {t('Xuất CSV', 'Export CSV')}
          </button>
          <button
            type="button"
            onClick={() => loadDashboard(range)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> {t('Làm mới', 'Refresh')}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'dashboard', icon: <BarChart3 className="w-3.5 h-3.5" />, vi: 'Analytics Nâng Cao', en: 'Advanced Analytics' },
            { id: 'vouchers_campaigns', icon: <Tag className="w-3.5 h-3.5" />, vi: 'Voucher & Chiến Dịch', en: 'Vouchers & Campaigns' },
            { id: 'cards', icon: <Gift className="w-3.5 h-3.5" />, vi: 'Thiệp & Kiểm Duyệt', en: 'Cards & Reports' },
            { id: 'catalog', icon: <Layers className="w-3.5 h-3.5" />, vi: 'Mẫu · Dịp · Dấu Sáp', en: 'Templates · Seals' },
            { id: 'greetings', icon: <BookOpen className="w-3.5 h-3.5" />, vi: 'Thư Viện Lời Chúc', en: 'Greeting Library' },
            { id: 'flags_audit', icon: <Flag className="w-3.5 h-3.5" />, vi: 'Feature Flags & Audit', en: 'Flags & Audit' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-[#00552B] text-white'
                : 'bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 hover:border-[#C6A667]'
            }`}
          >
            {tab.icon}
            <span>{lang === 'vi' ? tab.vi : tab.en}</span>
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="p-10 text-center text-xs opacity-60">{t('Đang tải dữ liệu thực từ hệ thống...', 'Loading live Gift Analytics...')}</div>
      ) : !data ? (
        <div className="p-10 text-center text-xs text-red-600">{t('Không có dữ liệu.', 'No data available.')}</div>
      ) : (
        <>
          {/* TAB 1: ADVANCED ANALYTICS (PHASE 2) */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Date Range Selector Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <TrendingUp className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
                  <span>{t('Khung thời gian phân tích', 'Analytics Timeframe')}</span>
                </div>
                <div className="inline-flex rounded-lg border border-[#202020]/15 dark:border-white/15 p-0.5 bg-black/[0.02] dark:bg-white/[0.03]">
                  {(
                    [
                      { id: '7d', vi: '7 ngày', en: '7 Days' },
                      { id: '30d', vi: '30 ngày', en: '30 Days' },
                      { id: 'all', vi: 'Tất cả', en: 'All Time' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRange(opt.id)}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                        range === opt.id
                          ? 'bg-[#00552B] text-white'
                          : 'text-[#202020]/70 dark:text-white/70 hover:text-[#00552B] dark:hover:text-[#E6C987]'
                      }`}
                    >
                      {lang === 'vi' ? opt.vi : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6 Primary KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  {
                    label: t('Tổng Thiệp Tạo', 'Total Created'),
                    value: data.kpis.totalCreated,
                    sub: `V2: ${data.kpis.totalV2} · ${data.kpis.uniqueSenders} ${t('người gửi', 'senders')}`,
                  },
                  {
                    label: t('Tỷ Lệ Mở Thiệp', 'Open Rate'),
                    value: `${data.kpis.openRatePct}%`,
                    sub: `${data.kpis.openedCards} ${t('đã mở', 'opened')} (${data.kpis.totalOpens} views)`,
                  },
                  {
                    label: t('Phá Dấu Sáp', 'Seal Broken'),
                    value: `${data.kpis.sealRatePct}%`,
                    sub: `${data.kpis.sealBrokenCards} ${t('thiệp', 'cards')} · ${data.kpis.scratchCards} ${t('cào nhũ', 'scratches')}`,
                  },
                  {
                    label: t('Viral K-Factor', 'Viral K-Factor'),
                    value: data.kpis.viralKFactor,
                    sub: `${data.kpis.thankYouCards} ${t('cảm ơn', 'replies')} · ${data.kpis.referralConversions} ref`,
                  },
                  {
                    label: t('Quiz Cá Tính', 'Quiz Completed'),
                    value: data.kpis.quizCompletions,
                    sub: `${data.kpis.claimedCards} ${t('voucher nhận', 'claimed')}`,
                  },
                  {
                    label: t('Tương Tác & Đơn', 'Engagement'),
                    value: data.kpis.addToCartCount,
                    sub: `${data.kpis.productClicks} click · ${data.kpis.aiGenerations} AI · ${data.kpis.qrDownloads} QR`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-4"
                  >
                    <p className="text-[11px] opacity-65 font-semibold">{kpi.label}</p>
                    <p className="font-serif text-2xl font-bold tabular-nums text-[#00552B] dark:text-[#E6C987] mt-1">
                      {kpi.value}
                    </p>
                    <p className="text-[11px] opacity-60 tabular-nums mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Funnel + 14-Day Trend Chart */}
              <div className="grid lg:grid-cols-12 gap-4">
                {/* Conversion Funnel */}
                <div className="lg:col-span-6 rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm">
                      {t('Phễu Chuyển Đổi ROAR Gift (8 Bước)', 'ROAR Gift Conversion Funnel (8 Steps)')}
                    </h3>
                    <span className="text-[11px] opacity-60 tabular-nums">
                      {range === '7d' ? t('7 ngày qua', 'Last 7d') : range === '30d' ? t('30 ngày qua', 'Last 30d') : t('Toàn thời gian', 'All time')}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {data.funnel.map((step, idx) => {
                      const pct = funnelBase > 0 ? Math.round((step.count / funnelBase) * 100) : 0;
                      const prevCount = idx > 0 ? data.funnel[idx - 1].count : step.count;
                      const stepConv = idx > 0 && prevCount > 0 ? Math.round((step.count / prevCount) * 100) : 100;
                      return (
                        <div key={step.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">
                              <span className="opacity-45 tabular-nums mr-1.5">{idx + 1}.</span>
                              {lang === 'vi' ? step.labelVi : step.labelEn}
                            </span>
                            <span className="tabular-nums font-bold text-[#00552B] dark:text-[#E6C987]">
                              {step.count}{' '}
                              <span className="font-normal text-[11px] opacity-60">
                                ({pct}%{idx > 0 ? ` · ${stepConv}% bước trước` : ''})
                              </span>
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#00552B] to-[#C6A667] transition-all duration-300"
                              style={{ width: `${Math.max(step.count > 0 ? 4 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 14-Day Trend Bar Chart */}
                <div className="lg:col-span-6 rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-sm">
                      {t('Xu Hướng 14 Ngày Gần Nhất', '14-Day Daily Gift Trend')}
                    </h3>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#00552B]" /> {t('Tạo mới', 'Created')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#C6A667]" /> {t('Đã mở', 'Opened')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> {t('Nhận mã', 'Claimed')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-14 gap-1.5 items-end h-44 pt-4 border-b border-[#202020]/10 dark:border-white/10 pb-2">
                    {data.dailyTrend.map((day) => {
                      const hCreated = Math.round((day.created / maxDailyCount) * 100);
                      const hOpened = Math.round((day.opened / maxDailyCount) * 100);
                      const hClaimed = Math.round((day.claimed / maxDailyCount) * 100);
                      const label = day.date.slice(5);
                      return (
                        <div
                          key={day.date}
                          title={`${day.date} — ${t('Tạo', 'Created')}: ${day.created}, ${t('Mở', 'Opened')}: ${day.opened}, ${t('Nhận mã', 'Claimed')}: ${day.claimed}`}
                          className="flex flex-col items-center justify-end h-full gap-1 group"
                        >
                          <div className="w-full flex items-end justify-center gap-[2px] flex-1">
                            <div
                              className="w-1.5 sm:w-2 rounded-t bg-[#00552B] transition-all"
                              style={{ height: `${day.created > 0 ? Math.max(8, hCreated) : 2}%`, opacity: day.created > 0 ? 1 : 0.15 }}
                            />
                            <div
                              className="w-1.5 sm:w-2 rounded-t bg-[#C6A667] transition-all"
                              style={{ height: `${day.opened > 0 ? Math.max(8, hOpened) : 2}%`, opacity: day.opened > 0 ? 1 : 0.15 }}
                            />
                            <div
                              className="w-1.5 sm:w-2 rounded-t bg-emerald-400 transition-all"
                              style={{ height: `${day.claimed > 0 ? Math.max(8, hClaimed) : 2}%`, opacity: day.claimed > 0 ? 1 : 0.15 }}
                            />
                          </div>
                          <span className="text-[9px] opacity-55 tabular-nums -rotate-45 origin-center mt-1 hidden sm:block">
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-60 tabular-nums">
                    <span>{data.dailyTrend[0]?.date}</span>
                    <span>
                      {t('Tổng 14 ngày:', '14d Total:')}{' '}
                      {data.dailyTrend.reduce((s, d) => s + d.created, 0)} {t('tạo', 'created')} ·{' '}
                      {data.dailyTrend.reduce((s, d) => s + d.opened, 0)} {t('mở', 'opened')} ·{' '}
                      {data.dailyTrend.reduce((s, d) => s + d.claimed, 0)} {t('nhận mã', 'claimed')}
                    </span>
                    <span>{data.dailyTrend[data.dailyTrend.length - 1]?.date}</span>
                  </div>
                </div>
              </div>

              {/* Phase 2 Feature Adoption Grid */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm">
                  {t('Mức Độ Sử Dụng Tính Năng Phase 2', 'Phase 2 Feature Adoption')}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                  {[
                    {
                      icon: <ImageIcon className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Đa phương tiện', 'Multimedia'),
                      value: data.phase2Adoption.multimediaCount,
                      sub: t('Ảnh / Voice / Video', 'Photo / Audio / Video'),
                    },
                    {
                      icon: <Clock className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Hẹn giờ mở', 'Time-Locked'),
                      value: data.phase2Adoption.scheduledCount,
                      sub: t('Đếm ngược mở thiệp', 'Scheduled unlock'),
                    },
                    {
                      icon: <Sparkles className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Secret Message', 'Secret Message'),
                      value: data.phase2Adoption.secretMessageCount,
                      sub: `${data.phase2Adoption.secretRevealedCards} ${t('đã chạm mở', 'revealed')}`,
                    },
                    {
                      icon: <EyeOff className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Secret Sender', 'Secret Sender'),
                      value: data.phase2Adoption.secretSenderCount,
                      sub: t('Ẩn / Hé lộ danh tính', 'Hidden / Reveal'),
                    },
                    {
                      icon: <Lock className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Thiệp Riêng Tư', 'Private Cards'),
                      value: data.phase2Adoption.privatePinCount,
                      sub: t('PIN / Hạn mở / Max view', 'PIN / Expiry / Burn'),
                    },
                    {
                      icon: <BarChart3 className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Coffee Quiz', 'Coffee Quiz'),
                      value: data.phase2Adoption.quizCompletions,
                      sub: t('Lượt hoàn thành', 'Completions'),
                    },
                    {
                      icon: <UserPlus className="w-3.5 h-3.5 text-[#C6A667]" />,
                      label: t('Gift Referral', 'Gift Referral'),
                      value: data.phase2Adoption.referralConversions,
                      sub: `+${data.phase2Adoption.referralPointsAwarded} ${t('điểm', 'pts')}`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-3 bg-black/[0.015] dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-75">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </div>
                      <p className="font-serif text-xl font-bold tabular-nums text-[#00552B] dark:text-[#E6C987] mt-1">
                        {item.value}
                      </p>
                      <p className="text-[10px] opacity-60 mt-0.5 truncate">{item.sub}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4-Column Breakdown */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                  <h3 className="font-bold text-sm">{t('Top Dịp Tặng Quà', 'Top Occasions')}</h3>
                  {data.byOccasion.length === 0 ? (
                    <p className="text-xs opacity-60">{t('Chưa có dữ liệu thiệp V2.', 'No V2 card data yet.')}</p>
                  ) : (
                    <div className="space-y-2">
                      {data.byOccasion.map((r) => (
                        <div key={r.occasion_code} className="flex items-center justify-between text-xs">
                          <span className="font-medium truncate">{r.occasion_code}</span>
                          <span className="font-bold tabular-nums text-[#00552B] dark:text-[#E6C987]">{r.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                  <h3 className="font-bold text-sm">{t('Top Mẫu Thiệp', 'Top Templates')}</h3>
                  {data.byTemplate.length === 0 ? (
                    <p className="text-xs opacity-60">{t('Chưa có dữ liệu.', 'No data yet.')}</p>
                  ) : (
                    <div className="space-y-2">
                      {data.byTemplate.map((r) => (
                        <div key={r.template_code} className="flex items-center justify-between text-xs">
                          <span className="font-medium truncate">{r.template_code}</span>
                          <span className="font-bold tabular-nums text-[#00552B] dark:text-[#E6C987]">{r.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                  <h3 className="font-bold text-sm">{t('Cá Tính Trên Thiệp', 'Card Personalities')}</h3>
                  {data.byPersonality.length === 0 ? (
                    <p className="text-xs opacity-60">{t('Chưa có dữ liệu.', 'No data yet.')}</p>
                  ) : (
                    <div className="space-y-2">
                      {data.byPersonality.map((r) => {
                        const found = ROAR_8_PERSONALITIES.find((p) => p.id === r.personality_id);
                        return (
                          <div key={r.personality_id} className="flex items-center justify-between text-xs gap-2">
                            <span className="font-medium truncate">
                              {found ? `${found.id} · ${lang === 'vi' ? found.name_vi : found.name_en}` : r.personality_id}
                            </span>
                            <span className="font-bold tabular-nums text-[#00552B] dark:text-[#E6C987]">{r.count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                  <h3 className="font-bold text-sm">{t('Kết Quả Coffee Quiz', 'Quiz Personality Results')}</h3>
                  {data.quizDistribution.length === 0 ? (
                    <p className="text-xs opacity-60">{t('Chưa có lượt hoàn thành Quiz.', 'No quiz completions yet.')}</p>
                  ) : (
                    <div className="space-y-2">
                      {data.quizDistribution.map((r) => {
                        const found = ROAR_8_PERSONALITIES.find((p) => p.id === r.personality_id);
                        return (
                          <div key={r.personality_id} className="flex items-center justify-between text-xs gap-2">
                            <span className="font-medium truncate">
                              {found ? `${found.id} · ${lang === 'vi' ? found.name_vi : found.name_en}` : r.personality_id}
                            </span>
                            <span className="font-bold tabular-nums text-[#00552B] dark:text-[#E6C987]">{r.count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VOUCHER ENGINE & CAMPAIGN MANAGER (PHASE 2 — G14 / G15) */}
          {activeTab === 'vouchers_campaigns' && (
            <div className="space-y-6">
              {/* G14: VOUCHER ENGINE */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#C6A667]" />
                    {t(`G14 · Voucher Engine Quà Tặng (${data.vouchers.length})`, `G14 · Gift Voucher Engine (${data.vouchers.length})`)}
                  </h3>
                  <span className="text-[11px] opacity-60">
                    {t('Mã hợp lệ tự động xác thực ngay trong Gift Studio Bước 5', 'Valid codes verify live inside Gift Studio Step 5')}
                  </span>
                </div>

                <form
                  onSubmit={handleAddVoucher}
                  className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 border-b border-[#202020]/10 dark:border-white/10 pb-4"
                >
                  <input
                    type="text"
                    value={newVoucherCode}
                    onChange={(e) => setNewVoucherCode(e.target.value.toUpperCase())}
                    placeholder={t('Mã voucher * (vd: ROARGIFT20)', 'Voucher code * (e.g. ROARGIFT20)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-mono uppercase"
                    required
                  />
                  <input
                    type="text"
                    value={newVoucherTitleVi}
                    onChange={(e) => setNewVoucherTitleVi(e.target.value)}
                    placeholder={t('Tiêu đề ưu đãi (VI) *', 'Voucher Title (VI) *')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                    required
                  />
                  <input
                    type="text"
                    value={newVoucherTitleEn}
                    onChange={(e) => setNewVoucherTitleEn(e.target.value)}
                    placeholder={t('Tiêu đề tiếng Anh (tùy chọn)', 'Voucher Title (EN, optional)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newVoucherType}
                      onChange={(e) => setNewVoucherType(e.target.value as 'percent' | 'fixed' | 'free_shipping')}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2 py-1.5 text-xs"
                    >
                      <option value="percent">% {t('Giảm', 'Off')}</option>
                      <option value="fixed">VNĐ</option>
                      <option value="free_shipping">Freeship</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      disabled={newVoucherType === 'free_shipping'}
                      value={newVoucherType === 'free_shipping' ? '0' : newVoucherValue}
                      onChange={(e) => setNewVoucherValue(e.target.value)}
                      placeholder={newVoucherType === 'percent' ? '15' : '50000'}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-2.5 py-1.5 text-xs tabular-nums disabled:opacity-40"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={newVoucherMinOrder}
                    onChange={(e) => setNewVoucherMinOrder(e.target.value)}
                    placeholder={t('Đơn tối thiểu (VNĐ)', 'Min order (VND)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newVoucherLimit}
                    onChange={(e) => setNewVoucherLimit(e.target.value)}
                    placeholder={t('Giới hạn lượt dùng', 'Usage limit')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs tabular-nums"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={newVoucherStart}
                      onChange={(e) => setNewVoucherStart(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-2 py-1.5 text-xs"
                      aria-label={t('Ngày bắt đầu', 'Start date')}
                    />
                    <input
                      type="date"
                      value={newVoucherEnd}
                      onChange={(e) => setNewVoucherEnd(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-2 py-1.5 text-xs"
                      aria-label={t('Ngày kết thúc', 'End date')}
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#00552B] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('Lưu Voucher Engine', 'Save Voucher')}
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-black/5 dark:bg-white/5">
                      <tr>
                        <th className="px-3 py-2.5">{t('Mã Voucher', 'Code')}</th>
                        <th className="px-3 py-2.5">{t('Ưu Đãi & Đơn Tối Thiểu', 'Offer & Min Order')}</th>
                        <th className="px-3 py-2.5">{t('Lượt Dùng CMS', 'CMS Usage')}</th>
                        <th className="px-3 py-2.5">{t('Gắn Thiệp / Đã Nhận', 'Attached / Claimed')}</th>
                        <th className="px-3 py-2.5">{t('Hiệu Lực', 'Validity')}</th>
                        <th className="px-3 py-2.5 text-right">{t('Trạng Thái', 'Status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#202020]/5 dark:divide-white/5">
                      {data.vouchers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-3 py-6 text-center opacity-60">
                            {t('Chưa có mã ưu đãi nào.', 'No vouchers configured yet.')}
                          </td>
                        </tr>
                      ) : (
                        data.vouchers.map((v) => (
                          <tr key={v.id}>
                            <td className="px-3 py-2.5">
                              <p className="font-mono font-bold text-[#00552B] dark:text-[#E6C987]">{v.code}</p>
                              <p className="text-[11px] opacity-70 truncate max-w-[200px]">
                                {lang === 'vi' ? v.title_vi : v.title_en}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <span className="font-bold">{formatVoucherDiscount(v)}</span>
                              <span className="block text-[11px] opacity-65">
                                {t('Từ', 'Min')} {v.min_order_value.toLocaleString('vi-VN')}đ
                              </span>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              {v.used_count} / {v.usage_limit}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <span className="font-semibold">{v.giftAttachedCount}</span> {t('thiệp', 'cards')} ·{' '}
                              <span className="text-[#00552B] dark:text-[#7CE0A6] font-bold">{v.giftClaimedCount}</span>{' '}
                              {t('nhận', 'claimed')}
                            </td>
                            <td className="px-3 py-2.5 text-[11px] opacity-75 tabular-nums">
                              {v.start_date} → {v.end_date}
                              {!v.isValid && v.invalidReason && (
                                <span className="block text-amber-600 dark:text-amber-300 font-semibold">
                                  {v.invalidReason}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleVoucher(v.code, v.active)}
                                className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                  v.active === 1
                                    ? 'bg-[#00552B] text-white'
                                    : 'bg-black/10 dark:bg-white/10 opacity-70'
                                }`}
                              >
                                {v.active === 1 ? 'ACTIVE' : 'PAUSED'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* G15: CAMPAIGN MANAGER */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#C6A667]" />
                    {t(`G15 · Campaign Manager (${data.campaigns.length})`, `G15 · Gift Campaign Manager (${data.campaigns.length})`)}
                  </h3>
                  <span className="text-[11px] opacity-60">
                    {t('Sao chép link /gift/studio?campaign=... để gán sẵn mẫu thiệp, dấu sáp & voucher', 'Copy /gift/studio?campaign=... link to pre-bind template, seal & voucher')}
                  </span>
                </div>

                <form
                  onSubmit={handleAddCampaign}
                  className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 border-b border-[#202020]/10 dark:border-white/10 pb-4"
                >
                  <input
                    type="text"
                    value={newCampCode}
                    onChange={(e) => setNewCampCode(e.target.value)}
                    placeholder="campaign-code * (vd: tet-2027)"
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-mono"
                    required
                  />
                  <input
                    type="text"
                    value={newCampVi}
                    onChange={(e) => setNewCampVi(e.target.value)}
                    placeholder={t('Tên chiến dịch (VI) *', 'Campaign Name (VI) *')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                    required
                  />
                  <input
                    type="text"
                    value={newCampEn}
                    onChange={(e) => setNewCampEn(e.target.value)}
                    placeholder={t('Tên chiến dịch (EN)', 'Campaign Name (EN)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={newCampSubVi}
                    onChange={(e) => setNewCampSubVi(e.target.value)}
                    placeholder={t('Mô tả ngắn hiển thị', 'Short campaign subtitle')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <select
                    value={newCampTemplate}
                    onChange={(e) => setNewCampTemplate(e.target.value)}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2.5 py-1.5 text-xs"
                  >
                    {data.templates.map((tpl) => (
                      <option key={tpl.code} value={tpl.code}>
                        {t('Mẫu:', 'Template:')} {lang === 'vi' ? tpl.nameVi : tpl.nameEn}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newCampSeal}
                    onChange={(e) => setNewCampSeal(e.target.value)}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2.5 py-1.5 text-xs"
                  >
                    {data.waxSeals.map((seal) => (
                      <option key={seal.code} value={seal.code}>
                        {t('Dấu sáp:', 'Seal:')} {lang === 'vi' ? seal.name_vi : seal.name_en}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    list="gift-voucher-options"
                    value={newCampVoucher}
                    onChange={(e) => setNewCampVoucher(e.target.value.toUpperCase())}
                    placeholder={t('Mã Voucher đính kèm (tùy chọn)', 'Voucher Code (optional)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-mono uppercase"
                  />
                  <datalist id="gift-voucher-options">
                    {data.vouchers
                      .filter((v) => v.active === 1)
                      .map((v) => (
                        <option key={v.code} value={v.code}>
                          {v.title_vi}
                        </option>
                      ))}
                  </datalist>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={newCampStartsAt}
                      onChange={(e) => setNewCampStartsAt(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-2 py-1.5 text-xs"
                      aria-label={t('Bắt đầu', 'Starts at')}
                    />
                    <input
                      type="date"
                      value={newCampEndsAt}
                      onChange={(e) => setNewCampEndsAt(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-2 py-1.5 text-xs"
                      aria-label={t('Kết thúc', 'Ends at')}
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={newCampBudget}
                    onChange={(e) => setNewCampBudget(e.target.value)}
                    placeholder={t('Hạn mức thiệp / ngân sách', 'Card budget cap (0 = unlimited)')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs tabular-nums"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 lg:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#00552B] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('Lưu Chiến Dịch Quà Tặng', 'Save Gift Campaign')}
                  </button>
                </form>

                <div className="grid md:grid-cols-2 gap-3">
                  {data.campaigns.length === 0 ? (
                    <p className="text-xs opacity-60">{t('Chưa có chiến dịch quà tặng nào.', 'No campaigns created yet.')}</p>
                  ) : (
                    data.campaigns.map((camp) => (
                      <div
                        key={camp.campaign_code}
                        className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-4 flex flex-col justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-sm">{lang === 'vi' ? camp.name_vi : camp.name_en}</p>
                              <p className="font-mono text-[11px] text-[#00552B] dark:text-[#E6C987]">
                                {camp.campaign_code}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCampaign(camp.campaign_code, camp.is_active)}
                              className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                camp.is_active ? 'bg-[#00552B] text-white' : 'bg-black/10 dark:bg-white/10 opacity-65'
                              }`}
                            >
                              {camp.is_active ? 'ACTIVE' : 'PAUSED'}
                            </button>
                          </div>
                          {camp.subtitle_vi && <p className="opacity-70 text-[11px]">{camp.subtitle_vi}</p>}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] opacity-70 pt-1">
                            <span>
                              {t('Mẫu:', 'Tpl:')} <strong>{camp.template_code}</strong>
                            </span>
                            <span>
                              {t('Dấu sáp:', 'Seal:')} <strong>{camp.seal_code}</strong>
                            </span>
                            {camp.voucher_code && (
                              <span>
                                Voucher: <strong className="font-mono">{camp.voucher_code}</strong>
                              </span>
                            )}
                            {Number(camp.budget_limit || 0) > 0 && (
                              <span className="tabular-nums">
                                {t('Hạn mức:', 'Budget:')} <strong>{Number(camp.budget_limit).toLocaleString('vi-VN')}</strong>
                              </span>
                            )}
                          </div>
                          {(camp.starts_at || camp.ends_at) && (
                            <p className="text-[11px] opacity-60 flex items-center gap-1 tabular-nums">
                              <Calendar className="w-3 h-3" />
                              {camp.starts_at || '—'} → {camp.ends_at || '—'}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#202020]/10 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => handleCopyCampaignLink(camp.campaign_code)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#202020]/15 dark:border-white/15 hover:border-[#C6A667] text-[11px] font-semibold cursor-pointer"
                          >
                            <Copy className="w-3 h-3" /> {t('Sao chép link Studio', 'Copy Studio Link')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCampaign(camp.campaign_code)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-red-500/10 text-[11px] font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> {t('Xóa', 'Delete')}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CARDS & MODERATION (G09) */}
          {activeTab === 'cards' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={cardSearch}
                    onChange={(e) => setCardSearch(e.target.value)}
                    placeholder={t('Tìm Gift ID, người gửi, người nhận, chiến dịch, voucher...', 'Search Gift ID, sender, recipient, campaign, voucher...')}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] text-xs"
                  />
                </div>
                <select
                  value={cardStatusFilter}
                  onChange={(e) => setCardStatusFilter(e.target.value as 'all' | 'active' | 'revoked' | 'archived')}
                  className="rounded-xl border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-3 py-2 text-xs font-semibold"
                >
                  <option value="all">{t('Mọi trạng thái', 'All Status')}</option>
                  <option value="active">Active</option>
                  <option value="revoked">Revoked</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5">
                    <tr>
                      <th className="px-4 py-3">Gift ID</th>
                      <th className="px-4 py-3">{t('Người gửi → Người nhận', 'Sender → Recipient')}</th>
                      <th className="px-4 py-3">{t('Dịp / Mẫu / Phase 2', 'Occasion / Phase 2')}</th>
                      <th className="px-4 py-3">{t('Tương tác', 'Engagement')}</th>
                      <th className="px-4 py-3">{t('Trạng thái', 'Status')}</th>
                      <th className="px-4 py-3 text-right">{t('Kiểm duyệt', 'Moderation')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202020]/5 dark:divide-white/5">
                    {filteredCards.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center opacity-60">
                          {t('Không tìm thấy thiệp nào.', 'No matching gift cards found.')}
                        </td>
                      </tr>
                    ) : (
                      filteredCards.map((c) => {
                        const features: string[] = [];
                        if (c.hasMedia) features.push('Media');
                        if (c.open_at) features.push('Time-Lock');
                        if (c.hasSecret) features.push('Secret');
                        if (c.sender_identity_mode && c.sender_identity_mode !== 'visible') features.push('SecretSender');
                        if (c.hasPin) features.push('PIN');
                        if (c.max_views && c.max_views > 0) features.push(`Max:${c.max_views}`);
                        if (c.voucher_code) features.push(`Voucher:${c.voucher_code}`);
                        if (c.referral_code) features.push(`Ref:${c.referral_code}`);
                        return (
                          <tr key={c.gift_id}>
                            <td className="px-4 py-3 font-mono text-[11px]">
                              <Link to={`/gift/${c.gift_id}`} target="_blank" className="text-[#00552B] dark:text-[#E6C987] hover:underline">
                                {c.gift_id.slice(0, 18)}…
                              </Link>
                            </td>
                            <td className="px-4 py-3 font-semibold">
                              {c.sender_name} → {c.recipient_name}
                            </td>
                            <td className="px-4 py-3">
                              <div className="opacity-80">
                                {c.occasion_code} · {c.template_code}
                                {c.personality_id ? ` · ${c.personality_id}` : ''}
                              </div>
                              {features.length > 0 && (
                                <div className="text-[10px] opacity-60 font-mono mt-0.5">{features.join(' · ')}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 opacity-75 tabular-nums">
                              Open: {c.opened_count} · Seal: {c.seal_broken_count}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  c.status === 'active'
                                    ? 'bg-[#00552B]/15 text-[#00552B] dark:text-[#7CE0A6]'
                                    : c.status === 'revoked'
                                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                      : 'bg-black/10 opacity-60'
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                              {c.status !== 'active' && (
                                <button
                                  type="button"
                                  onClick={() => handleModerateCard(c.gift_id, 'active')}
                                  className="px-2.5 py-1 rounded bg-[#00552B] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  {t('Khôi phục', 'Restore')}
                                </button>
                              )}
                              {c.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => handleModerateCard(c.gift_id, 'revoked')}
                                  className="px-2.5 py-1 rounded bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  {t('Thu hồi', 'Revoke')}
                                </button>
                              )}
                              {c.status !== 'archived' && (
                                <button
                                  type="button"
                                  onClick={() => handleModerateCard(c.gift_id, 'archived')}
                                  className="px-2.5 py-1 rounded border border-red-500/30 text-red-600 text-[11px] font-bold cursor-pointer"
                                >
                                  {t('Lưu trữ', 'Archive')}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Abuse Reports */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  {t(`Báo Cáo Lạm Dụng (${data.reports.length})`, `Abuse Reports (${data.reports.length})`)}
                </h3>
                {data.reports.length === 0 ? (
                  <p className="text-xs opacity-60">{t('Không có báo cáo vi phạm nào.', 'No abuse reports recorded.')}</p>
                ) : (
                  <div className="space-y-2">
                    {data.reports.map((rep) => (
                      <div key={rep.id} className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-mono font-bold">{rep.gift_id}</span> · <span className="font-semibold">{rep.reason}</span>
                          {rep.details && <p className="opacity-75 mt-0.5">{rep.details}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleModerateCard(rep.gift_id, 'revoked')}
                          className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px] cursor-pointer"
                        >
                          {t('Thu hồi thiệp này', 'Revoke Card')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: TEMPLATES, OCCASIONS, WAX SEALS, 8 PERSONALITIES (G02-G05) */}
          {activeTab === 'catalog' && (
            <div className="space-y-6">
              {/* G05 Link to Brand 8 Personalities */}
              <div className="rounded-2xl border border-[#C6A667]/40 bg-[#C6A667]/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Sparkles className="w-4 h-4 text-[#00552B] dark:text-[#E6C987]" />
                  <span>
                    <strong>G05 — ROAR 8 Personalities (gồm Rồng Việt Nam P08):</strong>{' '}
                    {t('Đồng bộ trực tiếp với bảng Linh vật & Vùng trồng trong Admin CMS.', 'Synced live with Mascots & Origins in Admin CMS.')}
                  </span>
                </div>
                <Link
                  to="/admin?section=brand"
                  className="px-3.5 py-1.5 rounded-lg bg-[#00552B] text-white text-xs font-bold"
                >
                  {t('Quản lý 8 Linh Vật →', 'Manage 8 Mascots →')}
                </Link>
              </div>

              {/* G02 Templates */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm">{t(`G02 · Mẫu Thiệp (${data.templates.length})`, `G02 · Card Templates (${data.templates.length})`)}</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {data.templates.map((tpl) => (
                    <div
                      key={tpl.code}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{lang === 'vi' ? tpl.nameVi : tpl.nameEn}</p>
                        <p className="text-[11px] opacity-60">{tpl.code} · {tpl.category}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTemplate(tpl.code, 'is_special', tpl.isSpecial)}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            tpl.isSpecial ? 'bg-[#C6A667] text-[#141414]' : 'bg-black/5 dark:bg-white/10 opacity-60'
                          }`}
                        >
                          ★
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleTemplate(tpl.code, 'is_active', tpl.isActive)}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            tpl.isActive ? 'bg-[#00552B] text-white' : 'bg-red-500/15 text-red-600'
                          }`}
                        >
                          {tpl.isActive ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* G03 Occasions */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-4">
                <h3 className="font-bold text-sm">{t(`G03 · Dịp Tặng Quà (${data.occasions.length})`, `G03 · Occasions (${data.occasions.length})`)}</h3>
                <form onSubmit={handleAddOccasion} className="grid sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newOccCode}
                    onChange={(e) => setNewOccCode(e.target.value)}
                    placeholder="code (vd: housewarming)"
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={newOccVi}
                    onChange={(e) => setNewOccVi(e.target.value)}
                    placeholder={t('Tên tiếng Việt', 'Vietnamese Name')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={newOccEn}
                    onChange={(e) => setNewOccEn(e.target.value)}
                    placeholder={t('Tên tiếng Anh', 'English Name')}
                    className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#00552B] text-white text-xs font-bold cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> {t('Thêm Dịp', 'Add Occasion')}
                  </button>
                </form>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {data.occasions.map((occ) => (
                    <div
                      key={occ.code}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium">{lang === 'vi' ? occ.name_vi : occ.name_en}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleOccasion(occ.code, occ.is_active)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                          occ.is_active ? 'bg-[#00552B] text-white' : 'bg-black/10 opacity-60'
                        }`}
                      >
                        {occ.is_active ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* G04 Wax Seals */}
              <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm">{t(`G04 · Thư Viện Dấu Sáp (${data.waxSeals.length})`, `G04 · Wax Seals (${data.waxSeals.length})`)}</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {data.waxSeals.map((seal) => (
                    <div
                      key={seal.code}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium">{lang === 'vi' ? seal.name_vi : seal.name_en}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleWaxSeal(seal.code, seal.is_active)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                          seal.is_active ? 'bg-[#00552B] text-white' : 'bg-black/10 opacity-60'
                        }`}
                      >
                        {seal.is_active ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: GREETING LIBRARY (G06) */}
          {activeTab === 'greetings' && (
            <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-4">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#C6A667]" />
                {t(`G06 · Thư Viện Lời Chúc CMS (${data.greetingLibrary.length})`, `G06 · CMS Greeting Library (${data.greetingLibrary.length})`)}
              </h3>
              <form onSubmit={handleAddGreeting} className="grid md:grid-cols-2 gap-3 border-b border-[#202020]/10 dark:border-white/10 pb-4">
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newGreetOcc}
                      onChange={(e) => setNewGreetOcc(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2.5 py-1.5 text-xs"
                    >
                      {data.occasions.map((o) => (
                        <option key={o.code} value={o.code}>
                          {o.name_vi}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newGreetStyle}
                      onChange={(e) => setNewGreetStyle(e.target.value)}
                      className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2.5 py-1.5 text-xs"
                    >
                      <option value="warm">Warm</option>
                      <option value="luxury">Luxury</option>
                      <option value="inspiring">Inspiring</option>
                      <option value="professional">Professional</option>
                      <option value="witty">Witty</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={newGreetTitleVi}
                    onChange={(e) => setNewGreetTitleVi(e.target.value)}
                    placeholder={t('Tiêu đề lời chúc *', 'Greeting title *')}
                    className="w-full rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <button type="submit" className="w-full py-2 rounded-lg bg-[#00552B] text-white text-xs font-bold cursor-pointer">
                    + {t('Thêm Lời Chúc Mẫu', 'Add Greeting Preset')}
                  </button>
                </div>
                <div className="space-y-2">
                  <textarea
                    value={newGreetMsgVi}
                    onChange={(e) => setNewGreetMsgVi(e.target.value)}
                    rows={2}
                    placeholder={t('Nội dung lời chúc tiếng Việt *', 'Vietnamese greeting message *')}
                    className="w-full rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <textarea
                    value={newGreetMsgEn}
                    onChange={(e) => setNewGreetMsgEn(e.target.value)}
                    rows={2}
                    placeholder={t('Nội dung tiếng Anh (tùy chọn)', 'English message (optional)')}
                    className="w-full rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
                  />
                </div>
              </form>

              <div className="grid md:grid-cols-2 gap-2.5 max-h-[460px] overflow-auto pr-1">
                {data.greetingLibrary.map((g) => (
                  <div key={g.id} className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{g.title_vi}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteGreeting(g.id)}
                        className="text-red-600 hover:bg-red-500/10 p-1 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="opacity-75">{g.message_vi}</p>
                    <p className="text-[10px] opacity-55">
                      {g.occasion_code} · {g.style}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: FEATURE FLAGS & AUDIT LOGS (G22 / G23) */}
          {activeTab === 'flags_audit' && (
            <div className="grid lg:grid-cols-12 gap-6">
              {/* G22 Feature Flags */}
              <div className="lg:col-span-6 rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Flag className="w-4 h-4 text-[#C6A667]" />
                  {t('G22 · Quản Trị Feature Flags Theo Phase', 'G22 · Phased Rollout Feature Flags')}
                </h3>
                <div className="space-y-2">
                  {data.featureFlags.map((flag) => (
                    <div
                      key={flag.flag_key}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold">{flag.flag_key}</p>
                        <p className="text-[11px] opacity-65">{flag.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(flag.flag_key, flag.enabled)}
                        className="shrink-0 cursor-pointer"
                        aria-label={`Toggle ${flag.flag_key}`}
                      >
                        {flag.enabled === 1 ? (
                          <ToggleRight className="w-7 h-7 text-[#00552B] dark:text-[#7CE0A6]" />
                        ) : (
                          <ToggleLeft className="w-7 h-7 opacity-40" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* G23 Audit Logs */}
              <div className="lg:col-span-6 rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#C6A667]" />
                  {t('G23 · Nhật Ký Kiểm Toán ROAR Gift', 'G23 · Gift Admin Audit Logs')}
                </h3>
                {data.auditLogs.length === 0 ? (
                  <p className="text-xs opacity-60">{t('Chưa có thao tác quản trị nào được ghi nhận.', 'No admin actions logged yet.')}</p>
                ) : (
                  <div className="space-y-2 max-h-[460px] overflow-auto pr-1">
                    {data.auditLogs.map((log) => (
                      <div key={log.id} className="rounded-xl border border-[#202020]/10 dark:border-white/10 p-3 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#00552B] dark:text-[#E6C987]">
                            [{log.module_code}] {log.action}
                          </span>
                          <span className="text-[10px] opacity-55 tabular-nums">{log.created_at}</span>
                        </div>
                        <p className="text-[11px] opacity-75">
                          Target: <span className="font-mono">{log.target_id}</span> · By: {log.admin_email || 'admin'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
