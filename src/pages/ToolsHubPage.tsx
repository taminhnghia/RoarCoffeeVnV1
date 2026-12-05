import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Coffee,
  Flame,
  Pin,
  PinOff,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';

type ToolRole = 'all' | 'drinker' | 'barista' | 'cafe_owner' | 'b2b_partner' | 'admin';

interface ToolDirectoryItem {
  id: string;
  role: Exclude<ToolRole, 'all'>;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  to: string;
  categoryVi: string;
  categoryEn: string;
  keywords: string;
  adminOnly?: boolean;
}

const PINNED_STORAGE_KEY = 'roar_pinned_tools_v1';

const TOOLS_DIRECTORY: ToolDirectoryItem[] = [
  // 1. Người thưởng thức (Drinkers)
  {
    id: 'combo-builder',
    role: 'drinker',
    titleVi: 'Tự Chọn Combo Tiết Kiệm (Mix & Match -10% đến -15%)',
    titleEn: 'Mix & Match Combo Builder (Save 10%–15%)',
    descVi: 'Tự phối Cà phê + Hạt dinh dưỡng + Trái cây sấy + Cacao hoặc chọn nhanh 4 bộ gợi ý và tự áp mã ROARCOMBO10/ROARCOMBO15.',
    descEn: 'Build custom Coffee + Nuts + Dried Fruit + Cacao bundles or load 4 presets with instant 10%–15% tier savings.',
    to: '/combo-tiet-kiem',
    categoryVi: 'Tiết kiệm Combo',
    categoryEn: 'Bundle Builder',
    keywords: 'combo tiet kiem mix match hat cacao giam 10 15 roarcombo10 roarcombo15',
  },
  {
    id: 'nutrition-planner',
    role: 'drinker',
    titleVi: 'Lịch Dinh Dưỡng & Ghép Cặp Cà Phê 7 Ngày',
    titleEn: '7-Day Nutrition & Smart Coffee Pairing Planner',
    descVi: 'Tính khẩu phần Hạt dinh dưỡng (g/ngày), Đạm thực vật, Omega-3 & giờ cắt Caffeine theo mục tiêu cá nhân với giỏ mua trọn tuần 1 chạm.',
    descEn: 'Calculate daily nut grams, plant protein, Omega-3 & safe caffeine curfew with a 1-tap weekly basket.',
    to: '/dinh-duong-7-ngay',
    categoryVi: 'Dinh dưỡng & Hạt',
    categoryEn: 'Nutrition & Pairing',
    keywords: 'dinh duong 7 ngay nutrition eat clean gym keto me bau omega 3 hat granola cacao',
  },
  {
    id: 'coffee-lab',
    role: 'drinker',
    titleVi: 'Coffee Lab · Tìm Gu, Tỉ Lệ Pha & Phối Trộn',
    titleEn: 'Coffee Lab · Taste Quiz, Brew Ratio & Blend',
    descVi: 'Trắc nghiệm tìm gu trong 30 giây, tự phối tỷ lệ hạt riêng, đồng hồ pha live và dự đoán caffeine giấc ngủ.',
    descEn: '30-second taste match, custom bean blending studio, live brew timer, and caffeine sleep planner.',
    to: '/coffee-lab',
    categoryVi: 'Khám phá & Pha chế',
    categoryEn: 'Discovery & Brew',
    keywords: 'gu taste quiz blend timer caffeine sleep lab',
  },
  {
    id: 'brewing-handbook',
    role: 'drinker',
    titleVi: 'Cẩm Nang Pha Chế (15 Công Thức Chuẩn)',
    titleEn: 'Brewing Handbook (15 Recipes)',
    descVi: 'Hướng dẫn từng bước Phin truyền thống, Pour-Over V60, Espresso, Cold Brew và Cà phê Muối.',
    descEn: 'Step-by-step guides for Vietnamese Phin, V60 Pour-Over, Espresso, Cold Brew, and Salted Coffee.',
    to: '/brewing-handbook',
    categoryVi: 'Hướng dẫn',
    categoryEn: 'Handbook',
    keywords: 'pha phin v60 espresso cold brew recipe handbook',
  },
  {
    id: 'subscriptions',
    role: 'drinker',
    titleVi: 'Gói Giao Cà Phê Định Kỳ (-15%)',
    titleEn: 'Fresh Roast Coffee Subscriptions (-15%)',
    descVi: 'Đặt lịch nhận mẻ rang mới định kỳ 2 tuần / 1 tháng, tự do tạm dừng hoặc đổi vị hạt trong Tài khoản.',
    descEn: 'Automated biweekly/monthly fresh-roasted deliveries with self-service pause and bean swap.',
    to: '/subscriptions',
    categoryVi: 'Tiết kiệm định kỳ',
    categoryEn: 'Subscription',
    keywords: 'dinh ky subscription auto delivery pause swap',
  },
  {
    id: 'play-games',
    role: 'drinker',
    titleVi: 'ROAR Play & Win (Nhận Quà & Voucher)',
    titleEn: 'ROAR Play & Win Arcade',
    descVi: 'Trải nghiệm kho mini-game rang xay, ROAR Cube 3D, điểm danh hằng ngày đổi quà và voucher thật.',
    descEn: 'Coffee mini-games, 3D ROAR Cube, daily check-in streaks, and redeemable store vouchers.',
    to: '/play',
    categoryVi: 'Giải trí & Đổi quà',
    categoryEn: 'Games & Rewards',
    keywords: 'game play win voucher qua tang mini game cube',
  },
  {
    id: 'community-viral',
    role: 'drinker',
    titleVi: 'Cộng Đồng, Hộ Chiếu Cà Phê & Đặt Nhóm',
    titleEn: 'Community, Coffee Passport & Group Order',
    descVi: 'Đóng dấu hành trình vùng trồng Việt Nam, lì xì cà phê và tạo phòng đặt nhóm văn phòng giảm giá sâu.',
    descEn: 'Collect Vietnamese origin stamps, share lucky envelopes, and split office group orders.',
    to: '/community',
    categoryVi: 'Cộng đồng',
    categoryEn: 'Community',
    keywords: 'cong dong passport ho chieu dat nhom group order li xi',
  },
  {
    id: 'gift-vouchers',
    role: 'drinker',
    titleVi: 'Thẻ Quà Tặng Điện Tử & Hộp Quà Sáp Niêm Phong',
    titleEn: 'Digital Gift Vouchers & Wax-Seal Gift Box',
    descVi: 'Gửi tặng thẻ quà ROAR qua Email/Zalo kèm thiệp chúc mừng mở hộp tương tác.',
    descEn: 'Send instant ROAR Gift Vouchers via Email/Zalo with interactive wax-seal unboxing.',
    to: '/coffee/gift-vouchers',
    categoryVi: 'Quà tặng',
    categoryEn: 'Gifting',
    keywords: 'gift voucher qua tang thiep unboxing',
  },

  // 2. Barista & Kỹ thuật (Barista & Roastery Tech)
  {
    id: 'water-chemistry',
    role: 'barista',
    titleVi: 'Phòng Thí Nghiệm Nước Pha Chế Chuẩn SCA',
    titleEn: 'SCA Brew Water Chemistry Lab',
    descVi: 'Tính toán TDS, độ cứng GH/KH, tỷ lệ pha nước RO và định lượng muối Epsom / Baking Soda chuẩn chiết xuất.',
    descEn: 'Dial TDS, GH/KH hardness, RO dilution ratio, and mineral dosing to protect boilers and boost sweetness.',
    to: '/nuoc-pha-che',
    categoryVi: 'Kỹ thuật chiết xuất',
    categoryEn: 'Extraction Science',
    keywords: 'nuoc pha che water tds gh kh ro sca epsom',
  },
  {
    id: 'sca-cupping-lab',
    role: 'barista',
    titleVi: 'SCA Cupping & Phòng Phân Tích Đường Cong Rang',
    titleEn: 'SCA Cupping & Roast Curve Lab',
    descVi: 'Chấm điểm thử nếm 10 tiêu chí SCA, tính Development Time Ratio (DTR%) và lưu hồ sơ mẻ rang.',
    descEn: '10-attribute SCA cupping sheet, DTR% roast curve telemetry, and QC sensory scoring.',
    to: '/cupping-lab',
    categoryVi: 'QC & Thử nếm',
    categoryEn: 'QC & Cupping',
    keywords: 'sca cupping roast curve dtr agtron qc',
  },
  {
    id: 'roast-tracker',
    role: 'barista',
    titleVi: 'Truy Xuất Lô Rang & Chu Kỳ Degas',
    titleEn: 'Roast Batch Tracker & Degas Window',
    descVi: 'Tra cứu mã lô trên bao bì để xem ngày rang, Q-Grader phụ trách và cửa sổ thưởng thức ngon nhất.',
    descEn: 'Look up bag batch codes for roast date, roaster notes, and peak degas brew window.',
    to: '/trace',
    categoryVi: 'Truy xuất nguồn gốc',
    categoryEn: 'Traceability',
    keywords: 'lo rang batch tracker degas qr truy xuat',
  },
  {
    id: 'market-prices',
    role: 'barista',
    titleVi: 'Bảng Giá Sàn Cà Phê London / New York & Tây Nguyên',
    titleEn: 'Live Coffee Futures & Highland Market Prices',
    descVi: 'Theo dõi giá Robusta London, Arabica New York, cà phê nhân Tây Nguyên và tiêu xuất khẩu.',
    descEn: 'Track Robusta London, Arabica NY futures, domestic highland green bean and pepper prices.',
    to: '/gia-thi-truong',
    categoryVi: 'Dữ liệu thị trường',
    categoryEn: 'Market Intel',
    keywords: 'gia ca phe san london new york robusta arabica tay nguyen',
  },

  // 3. Chủ quán & F&B (Cafe Owners)
  {
    id: 'cafe-calculator',
    role: 'cafe_owner',
    titleVi: 'Máy Tính Cost Ly & Biên Lợi Nhuận Quán Cà Phê',
    titleEn: 'Cafe Cup Costing & Profit Margin Calculator',
    descVi: 'Tính chi tiết giá vốn nguyên liệu theo từng món, điểm hòa vốn tháng và gợi ý giá bán tối ưu.',
    descEn: 'Calculate exact per-cup COGS, monthly break-even volume, and optimal menu pricing.',
    to: '/du-toan-quan-cafe',
    categoryVi: 'Tài chính quán',
    categoryEn: 'Cafe Finance',
    keywords: 'cost ly loi nhuan margin tinh gia von quan cafe',
  },
  {
    id: 'barista-sop',
    role: 'cafe_owner',
    titleVi: 'Bộ SOP Pha Chế & Định Lượng Quầy Bar',
    titleEn: 'Barista SOP & Standardized Costing Kit',
    descVi: 'Chuẩn hóa quy trình vận hành quầy bar, định lượng gram/ml đồng nhất cho nhân viên mới.',
    descEn: 'Standardized bar recipes, dosing sheets, and shift checklists for consistent cup quality.',
    to: '/sop-barista',
    categoryVi: 'Vận hành quầy bar',
    categoryEn: 'Bar Operations',
    keywords: 'sop barista dinh luong cong thuc quan nhan vien',
  },
  {
    id: 'cafe-menu-qr',
    role: 'cafe_owner',
    titleVi: 'Trình Tạo Menu Quán & Mã QR Đặt Bàn',
    titleEn: 'Cafe Menu & Table QR Builder',
    descVi: 'Tạo thực đơn điện tử chuyên nghiệp và in bộ mã QR đặt tại từng bàn trong vài phút.',
    descEn: 'Design digital cafe menus and print scannable table QR stands in minutes.',
    to: '/tao-menu-quan',
    categoryVi: 'Marketing tại quán',
    categoryEn: 'In-Store Marketing',
    keywords: 'menu qr ban quan cafe thuc don',
  },
  {
    id: 'equipment-care',
    role: 'cafe_owner',
    titleVi: 'Sổ Bảo Trì Máy Pha, Máy Xay & Lọc Nước',
    titleEn: 'Espresso Machine & Water Filter Maintenance Hub',
    descVi: 'Theo dõi lịch thay gioăng, thay lõi lọc nước, vệ sinh backflush để tránh hỏng máy giờ cao điểm.',
    descEn: 'Track gasket swaps, water filter life, and backflush schedules to prevent peak-hour downtime.',
    to: '/bao-tri-may-pha',
    categoryVi: 'Bảo trì thiết bị',
    categoryEn: 'Equipment Care',
    keywords: 'bao tri may pha espresso may xay loc nuoc',
  },
  {
    id: 'quick-order',
    role: 'cafe_owner',
    titleVi: 'Đặt Hàng Nhanh Cho Quán (Bulk Quick Order)',
    titleEn: 'Rapid Cafe Restock Order Sheet',
    descVi: 'Chọn số lượng nhiều mã hạt rang sỉ trên một màn hình duy nhất và đẩy thẳng vào giỏ thanh toán.',
    descEn: 'Enter quantities across all roasted coffee SKUs on one sheet for 15-second restocking.',
    to: '/dat-nhanh',
    categoryVi: 'Nhập hàng nhanh',
    categoryEn: 'Fast Reorder',
    keywords: 'dat hang nhanh bulk quick order nhap hang si',
  },

  // 4. Đại lý & Đối tác B2B (Distributors & B2B)
  {
    id: 'distributor-portal',
    role: 'b2b_partner',
    titleVi: 'Cổng Đại Lý & In Bảng Giá Sỉ Gắn Tên Riêng',
    titleEn: 'Distributor Portal & Custom Wholesale Price Sheet',
    descVi: 'Tùy chọn sản phẩm thêm/bớt, gắn tên đại lý riêng và in/lưu PDF bảng giá sỉ chuẩn chuyên nghiệp.',
    descEn: 'Customize product selections, brand wholesale price lists with your agency name, and export PDF.',
    to: '/cong-dai-ly',
    categoryVi: 'Đại lý phân phối',
    categoryEn: 'Distributors',
    keywords: 'dai ly bang gia si pdf phan phoi portal',
  },
  {
    id: 'oem-studio',
    role: 'b2b_partner',
    titleVi: 'Studio Thiết Kế Bao Bì OEM / Private Label',
    titleEn: 'OEM Private Label Bag Mockup Studio',
    descVi: 'Xem trước logo thương hiệu riêng trên túi cà phê van 1 chiều và gửi yêu cầu gia công trực tiếp.',
    descEn: 'Preview your private-label logo on valve bags and submit custom OEM roast briefs.',
    to: '/oem-studio',
    categoryVi: 'Gia công OEM',
    categoryEn: 'OEM Studio',
    keywords: 'oem private label bao bi tui gia cong thuong hieu',
  },
  {
    id: 'digital-coa',
    role: 'b2b_partner',
    titleVi: 'Trung Tâm Chứng Nhận COA Số & Kiểm Nghiệm',
    titleEn: 'Digital COA & Lab Certificates Center',
    descVi: 'Tra cứu giấy chứng nhận chất lượng, độ ẩm, an toàn thực phẩm cho từng lô hàng xuất xưởng.',
    descEn: 'Verify lab moisture, safety certificates, and sensory COA sheets for wholesale lots.',
    to: '/chung-thu-coa',
    categoryVi: 'Hồ sơ chất lượng',
    categoryEn: 'Compliance & COA',
    keywords: 'coa chung nhan kiem nghiem chat luong vsattp',
  },
  {
    id: 'b2b-sample-kit',
    role: 'b2b_partner',
    titleVi: 'Đăng Ký Bộ Mẫu Thử Hạt Rang B2B',
    titleEn: 'B2B Roast Sample Kit Request',
    descVi: 'Yêu cầu bộ mẫu thử hạt rang/nhân xanh theo đúng gu của quán trước khi ký hợp đồng cung ứng.',
    descEn: 'Request curated roasted or green bean sample kits tailored to your cafe profile.',
    to: '/mau-thu-b2b',
    categoryVi: 'Mẫu thử B2B',
    categoryEn: 'Sample Kit',
    keywords: 'mau thu sample kit b2b quan',
  },
  {
    id: 'b2b-credit-vat',
    role: 'b2b_partner',
    titleVi: 'Cổng Công Nợ, Hợp Đồng & Hóa Đơn VAT',
    titleEn: 'B2B Credit Terms, Contracts & VAT Portal',
    descVi: 'Theo dõi hạn mức công nợ, lịch thanh toán và tải hồ sơ hóa đơn đỏ doanh nghiệp.',
    descEn: 'Track corporate credit limits, supply contract schedules, and VAT invoices.',
    to: '/cong-no-b2b',
    categoryVi: 'Kế toán B2B',
    categoryEn: 'B2B Finance',
    keywords: 'cong no vat hoa don hop dong b2b',
  },
  {
    id: 'partner-media-kit',
    role: 'b2b_partner',
    titleVi: 'Kho Ảnh Truyền Thông & Chứng Nhận ESG',
    titleEn: 'Partner Media Kit & ESG Impact',
    descVi: 'Tải bộ ảnh sản phẩm độ phân giải cao, brochure đại lý và chứng nhận phát triển bền vững.',
    descEn: 'Download high-res product assets, distributor brochures, and sustainability impact reports.',
    to: '/tai-lieu-doi-tac',
    categoryVi: 'Tài liệu bán hàng',
    categoryEn: 'Sales Enablement',
    keywords: 'media kit brochure anh esg ben vung',
  },

  // 5. Quản trị & Vận hành Xưởng (Admin Only)
  {
    id: 'admin-mini-pos',
    role: 'admin',
    titleVi: 'Mini POS Quét Mã Tại Quầy / Showroom',
    titleEn: 'Showroom Counter Mini POS',
    descVi: 'Quét mã vạch sản phẩm & QR hội viên để trừ Ví ROAR, tích điểm tức thì và in hóa đơn nhiệt 80mm.',
    descEn: 'Scan barcodes & member QR cards to settle via ROAR Wallet/Points and print 80mm receipts.',
    to: '/admin?section=mini_pos',
    categoryVi: 'Quản trị bán hàng',
    categoryEn: 'Admin POS',
    keywords: 'pos quay showroom quet ma in hoa don 80mm',
    adminOnly: true,
  },
  {
    id: 'admin-ops-auto',
    role: 'admin',
    titleVi: 'Tự Động Đối Soát VietQR & Cảnh Báo Vận Hành',
    titleEn: 'VietQR Auto-Reconcile & Ops Alerts',
    descVi: 'Cấu hình Webhook SePay/Casso/PayOS tự cộng Ví/xác nhận đơn và cảnh báo Telegram/Webhook tức thì.',
    descEn: 'Configure SePay/Casso/PayOS auto-settlement webhooks and instant Telegram/Webhook alerts.',
    to: '/admin?section=ops_automation',
    categoryVi: 'Tự động hóa Admin',
    categoryEn: 'Admin Automation',
    keywords: 'vietqr webhook sepay casso payos telegram alert tu dong',
    adminOnly: true,
  },
  {
    id: 'admin-batch-labels',
    role: 'admin',
    titleVi: 'In Tem Nhãn Lô Rang & Mã Vạch Túi',
    titleEn: 'Roast Batch & Bag Label Printer',
    descVi: 'Xuất tem dán túi cà phê có QR truy xuất lô rang, ngày rang và hạn dùng theo chuẩn xưởng.',
    descEn: 'Print coffee bag labels with traceable roast batch QR, roast date, and expiry.',
    to: '/admin?section=batch_labels',
    categoryVi: 'Xưởng rang',
    categoryEn: 'Roastery Ops',
    keywords: 'in tem nhan lo rang qr batch label',
    adminOnly: true,
  },
];

function loadPinnedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const ToolsHubPage: React.FC = () => {
  const { t, localePath } = useI18n();
  const { user } = useStore();
  const isAdmin = user?.role === 'admin';

  const [role, setRole] = useState<ToolRole>('all');
  const [search, setSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedIds());

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 8);
      try {
        window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const visibleTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TOOLS_DIRECTORY.filter((item) => {
      if (item.adminOnly && !isAdmin) return false;
      if (role !== 'all' && item.role !== role) return false;
      if (!q) return true;
      return (
        item.titleVi.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.descVi.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q) ||
        item.keywords.includes(q)
      );
    });
  }, [isAdmin, role, search]);

  const pinnedTools = useMemo(
    () =>
      pinnedIds
        .map((id) => TOOLS_DIRECTORY.find((x) => x.id === id && (!x.adminOnly || isAdmin)))
        .filter((x): x is ToolDirectoryItem => Boolean(x)),
    [pinnedIds, isAdmin]
  );

  const roleTabs: Array<{ id: ToolRole; vi: string; en: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'all', vi: 'Tất cả tiện ích', en: 'All Tools', icon: Coffee },
    { id: 'drinker', vi: 'Người thưởng thức', en: 'Coffee Drinkers', icon: Coffee },
    { id: 'barista', vi: 'Barista & Kỹ thuật', en: 'Barista & Tech', icon: Flame },
    { id: 'cafe_owner', vi: 'Chủ Quán & F&B', en: 'Cafe Owners', icon: Store },
    { id: 'b2b_partner', vi: 'Đại Lý & B2B', en: 'Distributors & B2B', icon: Building2 },
    ...(isAdmin ? [{ id: 'admin' as const, vi: 'Quản trị Xưởng', en: 'Admin Ops', icon: ShieldCheck }] : []),
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="space-y-3 max-w-2xl">
        <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
          {t('Trung tâm Tiện ích ROAR COFFEE®', 'ROAR COFFEE® Tools Directory')}
        </p>
        <h1 className="text-2xl sm:text-4xl font-bold text-[#202020] dark:text-[#F1EFEA] tracking-tight text-balance">
          {t('Mọi công cụ cà phê gọn gàng theo đúng nhu cầu của bạn', 'Every coffee utility organized by your role')}
        </h1>
        <p className="text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
          {t(
            'Lọc nhanh theo nhóm người dùng, tìm kiếm tức thì hoặc ghim các công cụ hay dùng nhất lên đầu trang để truy cập trong 1 chạm.',
            'Filter by role, search instantly, or pin your most-used tools to the top for one-tap access.'
          )}
        </p>
      </div>

      <div className="space-y-3.5 sm:space-y-4">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#202020]/45 dark:text-[#F1EFEA]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Tìm công cụ: nước pha, cost ly, bảng giá sỉ, COA, lô rang...', 'Search tools: water lab, margin, wholesale, COA, roast batch...')}
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#16221C] border border-[#202020]/12 dark:border-white/12 text-[#202020] dark:text-[#F1EFEA] focus:outline-none focus:border-[#00552B] dark:focus:border-[#C6A667]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 sm:mx-0 sm:px-1 sm:flex-wrap sm:w-fit sm:p-1 sm:bg-[#202020]/5 sm:dark:bg-white/5 sm:rounded-xl">
          {roleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = role === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRole(tab.id)}
                className={`snap-start shrink-0 min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#00552B] text-white shadow-xs'
                    : 'bg-white sm:bg-transparent dark:bg-[#16221C] sm:dark:bg-transparent border border-[#202020]/10 sm:border-0 dark:border-white/10 text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:text-[#202020] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t(tab.vi, tab.en)}
              </button>
            );
          })}
        </div>
      </div>

      {pinnedTools.length > 0 && !search.trim() && (
        <section className="space-y-3 pb-6 border-b border-[#202020]/10 dark:border-white/10">
          <h2 className="text-xs font-bold text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
            <Pin className="w-3.5 h-3.5" />
            {t('Công cụ đã ghim của bạn', 'Your Pinned Tools')} ({pinnedTools.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pinnedTools.map((tool) => (
              <div
                key={`pin-${tool.id}`}
                className="bg-[#00552B]/6 dark:bg-[#C6A667]/10 rounded-xl border border-[#00552B]/20 dark:border-[#C6A667]/25 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={tool.adminOnly ? tool.to : localePath(tool.to)}
                    className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] leading-snug"
                  >
                    {t(tool.titleVi, tool.titleEn)}
                  </Link>
                  <button
                    type="button"
                    onClick={() => togglePin(tool.id)}
                    aria-label={t('Bỏ ghim', 'Unpin')}
                    className="p-1 text-[#00552B] dark:text-[#C6A667] hover:bg-black/5 rounded cursor-pointer shrink-0"
                  >
                    <PinOff className="w-3.5 h-3.5" />
                  </button>
                </div>
                <Link
                  to={tool.adminOnly ? tool.to : localePath(tool.to)}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1"
                >
                  {t('Mở ngay', 'Open')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {visibleTools.length === 0 ? (
        <div className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#202020] dark:text-[#F1EFEA]">
            {t('Không tìm thấy công cụ phù hợp.', 'No matching tools found.')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setRole('all');
            }}
            className="px-4 py-2 bg-[#00552B] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            {t('Xem tất cả công cụ', 'Show All Tools')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleTools.map((tool) => {
            const isPinned = pinnedIds.includes(tool.id);
            const targetHref = tool.adminOnly ? tool.to : localePath(tool.to);
            return (
              <div
                key={tool.id}
                className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4 hover:border-[#00552B]/35 dark:hover:border-[#C6A667]/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#202020]/55 dark:text-[#F1EFEA]/55">
                    <span>{t(tool.categoryVi, tool.categoryEn)}</span>
                    <button
                      type="button"
                      onClick={() => togglePin(tool.id)}
                      title={isPinned ? t('Bỏ ghim', 'Unpin') : t('Ghim lên đầu', 'Pin to top')}
                      className={`p-1 rounded cursor-pointer transition-colors ${
                        isPinned
                          ? 'text-[#00552B] dark:text-[#C6A667]'
                          : 'text-[#202020]/40 dark:text-[#F1EFEA]/40 hover:text-[#202020] dark:hover:text-white'
                      }`}
                    >
                      {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <Link
                    to={targetHref}
                    className="block text-base font-bold text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] leading-snug"
                  >
                    {t(tool.titleVi, tool.titleEn)}
                  </Link>

                  <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
                    {t(tool.descVi, tool.descEn)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#202020]/8 dark:border-white/10 flex items-center justify-between">
                  <Link
                    to={targetHref}
                    className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5 hover:underline"
                  >
                    {t('Mở công cụ', 'Launch Tool')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
