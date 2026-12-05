import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Coffee,
  Compass,
  FileText,
  Gamepad2,
  Mic,
  MicOff,
  PackageSearch,
  Plus,
  Search,
  Sparkles,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { MediaImage } from './MediaImage';
import { fetchJournalWithFallback, fetchProductsWithFallback } from '../lib/staticFallback';
import { DEFAULT_GAME_CONFIGS, GAME_URL_SLUGS } from '../lib/gamesCatalog';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchShortcut {
  id: string;
  group: 'guide' | 'feature';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  path: string;
  keywords: string;
}

const BREW_AND_FEATURE_SHORTCUTS: SearchShortcut[] = [
  {
    id: 'combo-builder',
    group: 'feature',
    titleVi: 'Tự Chọn Combo Tiết Kiệm (Mix & Match -10% đến -15%)',
    titleEn: 'Mix & Match Combo Builder (Save 10%–15%)',
    subtitleVi: 'Tự phối Cà phê + Hạt dinh dưỡng + Cacao + Phin giấy · Tự áp mã ROARCOMBO10 / ROARCOMBO15',
    subtitleEn: 'Build custom Coffee + Nuts + Cacao + Drip bundles with instant 10%–15% tier savings',
    path: '/combo-tiet-kiem',
    keywords: 'combo tiet kiem mix match goi tiet kiem giam 10 15 roarcombo10 roarcombo15 bundle',
  },
  {
    id: 'nutrition-planner',
    group: 'feature',
    titleVi: 'Lịch Dinh Dưỡng & Gợi Ý Cà Phê 7 Ngày (Hạt + Cacao)',
    titleEn: '7-Day Nutrition & Smart Coffee Pairing Planner',
    subtitleVi: 'Tính khẩu phần Hạt dinh dưỡng, Protein, Omega-3 & giờ cắt Caffeine theo mục tiêu cá nhân',
    subtitleEn: 'Personalized 7-day nut grams, protein, Omega-3 & caffeine curfew with 1-tap weekly basket',
    path: '/dinh-duong-7-ngay',
    keywords: 'dinh duong 7 ngay nutrition planner eat clean gym keto me bau omega 3 hat granola cacao',
  },
  {
    id: 'nuts-snacks-cacao',
    group: 'feature',
    titleVi: 'Hạt, Đồ Ăn Nhẹ & Cacao Nguyên Chất (22 Sản Phẩm)',
    titleEn: 'Nuts, Dried Fruit, Granola & Cacao (22 SKUs)',
    subtitleVi: 'Điều rang muối, Mắc ca nứt vỏ, Hạt hỗn hợp 5 loại, Xoài sấy dẻo, Granola & Bột Cacao',
    subtitleEn: 'Salted cashews, macadamias, 5-nut mix, soft dried mango, granola & pure cacao powder',
    path: '/coffee/hat-do-an-nhe-cacao',
    keywords: 'hat do an nhe cacao dieu rang muoi mac ca hanh nhan oc cho bi xanh granola xoai say nho kho',
  },
  {
    id: 'track-order',
    group: 'feature',
    titleVi: 'Tra cứu đơn hàng & Mua lại 1 chạm',
    titleEn: 'Track Order & 1-Tap Reorder',
    subtitleVi: 'Xem 5 bước rang → đóng gói → giao hàng bằng Mã đơn hoặc SĐT',
    subtitleEn: '5-step roast-to-door progress via Order ID or phone',
    path: '/tra-cuu-don-hang',
    keywords: 'tra cuu don hang van don shipping track reorder mua lai',
  },
  {
    id: 'affiliate-shop',
    group: 'feature',
    titleVi: 'Gian hàng Đại Sứ ROAR (CTV Hoa hồng 8%)',
    titleEn: 'ROAR Ambassador Mini-Shop (8% Commission)',
    subtitleVi: 'Tạo trang Top 3 gu tủ cá nhân, chia sẻ nhận hoa hồng về Ví ROAR',
    subtitleEn: 'Curate your Top 3 coffees and earn 8% wallet commission',
    path: '/dai-su',
    keywords: 'dai su ctv affiliate hoa hong gian hang chia se link kiem tien',
  },
  {
    id: 'market-prices',
    group: 'feature',
    titleVi: 'Giá Cà Phê Hôm Nay (Nội địa & London/NY)',
    titleEn: 'Live Coffee Market Prices (VN & ICE)',
    subtitleVi: 'Biểu đồ diễn biến Đắk Lắk, Lâm Đồng, Gia Lai, Robusta & Arabica',
    subtitleEn: 'Vietnam domestic & ICE futures real-time coffee charts',
    path: '/gia-thi-truong',
    keywords: 'gia ca phe hom nay thi truong dak lak lam dong robusta arabica london',
  },
  {
    id: 'b2b-horeca',
    group: 'feature',
    titleVi: 'Báo giá Sỉ Quán & HORECA / Nhân xanh 27 SKU',
    titleEn: 'B2B Wholesale HORECA & 27-SKU Green Beans',
    subtitleVi: 'Ước tính Cost ly, chiết khấu 5 bậc kg & đăng ký mẫu thử miễn phí',
    subtitleEn: 'Cup cost calculator, 5-tier kg pricing & free B2B samples',
    path: '/partners',
    keywords: 'gia si horeca mo quan b2b nhan xanh xuong rang oem xuat khau',
  },
  {
    id: 'short-url',
    group: 'feature',
    titleVi: 'Rút Gọn Link Thương Hiệu (roarcoffee.vn/s/xxx)',
    titleEn: 'Branded Short URL Tool (roarcoffee.vn/s/xxx)',
    subtitleVi: 'Tạo link rút gọn kiểu bit.ly mang tên miền ROAR kèm mã QR & đếm lượt click',
    subtitleEn: 'Create custom roarcoffee.vn/s/xxx short links with QR codes & click tracking',
    path: '/rut-gon-link',
    keywords: 'rut gon link shorten url bitly bit.ly roarcoffee.vn/s qr code',
  },
  {
    id: 'esign-proposal',
    group: 'feature',
    titleVi: 'Link Báo Giá & Đề Xuất Ký Điện Tử Online (E-Sign)',
    titleEn: 'Online E-Sign Quote & Proposal Link',
    subtitleVi: 'Tạo báo giá doanh nghiệp & gửi link để đối tác ký xác nhận trực tuyến ngay',
    subtitleEn: 'Generate B2B proposals with live electronic signature pad and PDF print',
    path: '/bao-gia-dien-tu',
    keywords: 'bao gia de xuat ky dien tu esign e-sign hop dong proposal b2b qua tang',
  },
  {
    id: 'oem-studio',
    group: 'feature',
    titleVi: 'Studio Thiết Kế Bao Bì OEM / Private Label',
    titleEn: 'OEM / Private Label Bag Mockup Studio',
    subtitleVi: 'Tải logo, chọn màu túi cà phê, xuất PNG & gắn thẳng vào Báo Giá E-Sign',
    subtitleEn: 'Upload logo, preview front/back coffee pouch, export PNG & attach to quote',
    path: '/oem-studio',
    keywords: 'oem private label thiet ke bao bi tui ca phe gia cong thuong hieu rieng mockup',
  },
  {
    id: 'digital-coa',
    group: 'feature',
    titleVi: 'Chứng Thư Chất Lượng Số & Truy Xuất Lô Rang (COA)',
    titleEn: 'Digital COA & Roast Batch Traceability',
    subtitleVi: 'Tra cứu điểm Cupping SCA, độ ẩm, tỷ trọng hạt & mã QR kiểm định từng mẻ rang',
    subtitleEn: 'Verify SCA cupping scores, bean moisture, elevation & batch QR certificates',
    path: '/chung-thu-coa',
    keywords: 'coa chung thu chat luong truy xuat nguon goc sca cupping me rang qr',
  },
  {
    id: 'b2b-credit',
    group: 'feature',
    titleVi: 'Cổng Công Nợ, Hạn Mức & Xuất Hóa Đơn VAT B2B',
    titleEn: 'B2B Credit Limit, Ledger & VAT E-Invoice Portal',
    subtitleVi: 'Theo dõi công nợ Net 15/30, đối chiếu chứng từ và yêu cầu xuất hóa đơn VAT',
    subtitleEn: 'Track Net 15/30 credit balances, statements, and request VAT e-invoices',
    path: '/cong-no-b2b',
    keywords: 'cong no han muc b2b net 30 hoa don vat hddt ke toan',
  },
  {
    id: 'cupping-tour',
    group: 'feature',
    titleVi: 'Đặt Lịch Thử Nếm (Cupping) & Tham Quan Xưởng Rang',
    titleEn: 'Book Cupping Session & Roastery Tour',
    subtitleVi: 'Chọn khung giờ thử mẫu hạt cùng Head Roaster và nhận ngay vé QR check-in',
    subtitleEn: 'Reserve guided cupping or B2B roastery tour with instant QR boarding pass',
    path: '/dat-lich-thu-nem',
    keywords: 'dat lich thu nem cupping tham quan xuong rang workshop ve qr',
  },
  {
    id: 'rma-support',
    group: 'feature',
    titleVi: 'Trung Tâm Hỗ Trợ Đơn Hàng & Đổi Trả (RMA)',
    titleEn: 'Order Support & RMA Ticket Center',
    subtitleVi: 'Gửi phiếu đổi độ xay, bảo hành hạt rang mộc hoặc hỗ trợ vận chuyển theo mã đơn',
    subtitleEn: 'Open order support tickets for grind exchanges or roast quality warranty',
    path: '/ho-tro-don-hang',
    keywords: 'rma doi tra bao hanh ho tro don hang khieu nai sai do xay',
  },
  {
    id: 'barista-sop',
    group: 'feature',
    titleVi: 'Bộ Công Thức Pha Chế Quán & Tính Cost Ly (Barista SOP)',
    titleEn: 'Barista SOP & Drink Menu Costing Kit',
    subtitleVi: 'Định lượng 6 món chủ lực, tính giá vốn theo giá hạt ROAR & checklist mở/đóng ca',
    subtitleEn: 'Standardized café drink recipes, live cup costing & printable shift checklists',
    path: '/sop-barista',
    keywords: 'barista sop cong thuc pha che tinh cost ly menu quan mo ca dong ca checklist',
  },
  {
    id: 'sca-cupping-lab',
    group: 'feature',
    titleVi: 'Phiếu Chấm Điểm SCA & Đường Cong Nhiệt Rang',
    titleEn: 'SCA Cupping Protocol & Roast Profile Curve Lab',
    subtitleVi: 'Chấm 10 tiêu chí SCA, biểu đồ mạng nhện & đường cong Bean Temp / RoR / DTR %',
    subtitleEn: 'Evaluate 10 SCA sensory metrics with live radar chart and real batch roast curves',
    path: '/cupping-lab',
    keywords: 'sca cupping cham diem duong cong rang ror dtr roast curve qc lab',
  },
  {
    id: 'water-chemistry',
    group: 'feature',
    titleVi: 'Kiểm Định Nước Pha Chế SCA & Pha Khoáng (TDS/GH/KH)',
    titleEn: 'SCA Brew Water Chemistry & Mineral Calculator',
    subtitleVi: 'Đo TDS/GH/KH/pH, cảnh báo đóng cặn nồi hơi & tính công thức bù khoáng Epsom/Baking Soda',
    subtitleEn: 'Diagnose brew water TDS/GH/KH/pH and compute exact mineral dosing per liter',
    path: '/nuoc-pha-che',
    keywords: 'nuoc pha che tds gh kh ph sca khoang water chemistry dong can noi hoi',
  },
  {
    id: 'b2b-sample-kit',
    group: 'feature',
    titleVi: 'Đăng Ký Bộ Mẫu Thử Rang Xay Cho Quán (Sample Kit)',
    titleEn: 'Request Free B2B Cafe Roast Sample Kit',
    subtitleVi: 'Chọn 3–5 gói 100g test trực tiếp trên máy pha của quán & nhận tư vấn dial-in',
    subtitleEn: 'Select 3–5 roast samples (100g) to test on your cafe machine',
    path: '/mau-thu-b2b',
    keywords: 'mau thu sample kit b2b mo quan test hat rang xay mien phi',
  },
  {
    id: 'supply-contracts',
    group: 'feature',
    titleVi: 'Hợp Đồng Nguyên Tắc & Khóa Giá Hạt Theo Mùa',
    titleEn: 'B2B Supply Contracts & Green Bean Price Lock',
    subtitleVi: 'Khóa giá trần 3–12 tháng chống biến động sàn cà phê & theo dõi sản lượng rút hàng',
    subtitleEn: 'Lock wholesale coffee rates for 3–12 months and track volume drawdowns',
    path: '/hop-dong-khoa-gia',
    keywords: 'hop dong khoa gia b2b price lock san luong cam ket chuoi quan',
  },
  {
    id: 'delivery-pod',
    group: 'feature',
    titleVi: 'Giao Hàng & Ký Biên Bản Giao Nhận Điện Tử (Digital POD)',
    titleEn: 'Delivery Dispatch & Digital Proof of Delivery',
    subtitleVi: 'Kiểm đếm thùng hàng, ký xác nhận trực tiếp trên điện thoại & xuất biên bản PDF',
    subtitleEn: 'Verify cartons, capture touch signatures, and print official POD receipts',
    path: '/giao-nhan-pod',
    keywords: 'giao hang pod ky nhan bien ban giao nhan dien tu delivery dispatch',
  },
  {
    id: 'equipment-care',
    group: 'feature',
    titleVi: 'Sổ Bảo Trì Máy Pha, Máy Xay & Lọc Nước Quán',
    titleEn: 'Espresso Machine, Grinder & Filter Maintenance Hub',
    subtitleVi: 'Tự động đếm tuổi thọ lưỡi xay (kg), lõi lọc nước (lít) & lịch vệ sinh Backflush',
    subtitleEn: 'Automated countdowns for backflushing, gaskets, grinder burrs, and water cartridges',
    path: '/bao-tri-may-pha',
    keywords: 'bao tri may pha may xay loc nuoc backflush gasket luoi xay maintenance',
  },
  {
    id: 'cafe-menu-qr',
    group: 'feature',
    titleVi: 'Trình Tạo Menu Quán A4/A5 & Mã QR Đặt Tại Bàn',
    titleEn: 'Cafe Printable Menu & Table QR Builder',
    subtitleVi: 'Tùy biến món & giá, gắn huy hiệu Proudly Serving ROAR Coffee & in menu kèm mã QR',
    subtitleEn: 'Build custom branded cafe menus with table QR codes ready for printing',
    path: '/tao-menu-quan',
    keywords: 'tao menu quan qr dat ban thuc don in a4 tent card cafe menu',
  },
  {
    id: 'partner-media-kit',
    group: 'feature',
    titleVi: 'Kho Tài Liệu Bán Hàng & Media Kit Đối Tác',
    titleEn: 'Partner Media Kit & Sales Enablement Vault',
    subtitleVi: 'Spec Sheet 8 dòng hạt, POSM đặt quầy, kịch bản chốt quán & sổ tay Barista',
    subtitleEn: 'Download bean spec sheets, counter POSM, B2B sales scripts & brew guides',
    path: '/tai-lieu-doi-tac',
    keywords: 'tai lieu doi tac media kit spec sheet posm standee kich ban ban hang',
  },
  {
    id: 'esg-impact',
    group: 'feature',
    titleVi: 'Chứng Nhận Cà Phê Bền Vững ESG & Dấu Chân Carbon',
    titleEn: 'Corporate ESG Sustainability & Carbon Impact Certificate',
    subtitleVi: 'Tính thặng dư nông hộ Direct Trade, CO₂ tiết giảm & in Chứng nhận ESG PDF',
    subtitleEn: 'Quantify Direct Trade farmer premiums, CO₂ savings & print ESG certificates',
    path: '/chung-nhan-esg',
    keywords: 'esg ben vung carbon footprint direct trade nong ho csr doanh nghiep chung nhan',
  },
  {
    id: 'voice-reminders',
    group: 'feature',
    titleVi: 'Lịch Nhắc Thông Minh & Nhắc Bằng Giọng Nói ROAR',
    titleEn: 'Smart Schedule & Spoken Voice Reminders',
    subtitleVi: 'Tự đọc giọng tiếng Việt nhắc pha cà phê, uống nước, cắt caffeine & xuất lịch .ICS',
    subtitleEn: 'Automated voice reminders for brewing, hydration, caffeine curfew & .ICS export',
    path: '/lich-nhac-giong-noi',
    keywords: 'lich nhac thong minh giong noi voice reminder bao thuc doc tieng viet uong nuoc cat caffeine',
  },
  {
    id: 'roast-lab',
    group: 'feature',
    titleVi: 'Phòng Rang Ảo Trực Tiếp (Roast Curve Lab)',
    titleEn: 'Interactive Roast Curve & Bean Lab',
    subtitleVi: 'Kéo thanh nhiệt 145°C–234°C xem hạt biến màu, 1st/2nd Crack & biểu đồ hương vị',
    subtitleEn: 'Scrub 145°C–234°C roast timeline with live bean color & flavor shift',
    path: '/phong-rang-ao',
    keywords: 'phong rang ao roast curve lab rang nhat rang vua rang dam agtron 1st crack',
  },
  {
    id: 'mood-pairing',
    group: 'feature',
    titleVi: 'Hôm Nay Uống Gì? (Gợi Ý Theo Tâm Trạng & Đồ Ăn)',
    titleEn: 'Mood & Food Pairing Coffee Picker',
    subtitleVi: 'Chọn tâm trạng + đồ ăn kèm → ra ngay công thức pha, hạt ROAR & nhạc quán',
    subtitleEn: 'Pick your mood + snack pairing for tailored recipe, beans & soundtrack',
    path: '/hom-nay-uong-gi',
    keywords: 'hom nay uong gi mood pairing tam trang banh mi croissant keo ngot goi y',
  },
  {
    id: 'extraction-compass',
    group: 'feature',
    titleVi: 'La Bàn Chiết Xuất 2D & Bác Sĩ Pha Chế',
    titleEn: '2D Coffee Extraction Compass & Troubleshooter',
    subtitleVi: 'Chạm tọa độ Chua/Đắng × Nhạt/Đậm để vẽ mũi tên cân chỉnh về Sweet Spot',
    subtitleEn: 'Tap Sour/Bitter × Weak/Strong grid for instant dial-in correction vector',
    path: '/bac-si-pha-che',
    keywords: 'la ban chiet xuat bac si pha che chua dang nhat dam sweet spot dial in',
  },
  {
    id: 'gift-scratch-card',
    group: 'feature',
    titleVi: 'Thiệp Quà Tặng Sáp Vàng & Cào Voucher Ẩn',
    titleEn: 'Wax Seal Gift Unboxing & Gold Foil Scratch Card',
    subtitleVi: 'Trải nghiệm mở thiệp sáp ROAR & cào lớp nhũ vàng mở mã ưu đãi bí mật',
    subtitleEn: 'Break the wax seal and scratch gold foil to reveal a secret voucher',
    path: '/gift/roar-reserve-gift-demo',
    keywords: 'thiep qua tang cao voucher sap vang gift unboxing scratch card qua tang',
  },
  {
    id: 'taste-quiz',
    group: 'feature',
    titleVi: 'Trắc nghiệm Tìm Gu Cà Phê 30 giây & Tự Phối Trộn 3D',
    titleEn: '30s Coffee Taste Quiz & 3D Custom Blend Studio',
    subtitleVi: 'Gợi ý chuẩn tỷ lệ Robusta/Arabica, xoay túi 3D, chọn huy hiệu & tải ảnh PNG',
    subtitleEn: 'Find your roast profile, tilt 3D pouch with crests & export PNG mockup',
    path: '/tim-gu-ca-phe',
    keywords: 'tim gu quiz coffee lab phoi tron nhan rieng custom blend 3d png',
  },
  {
    id: 'subscription',
    group: 'feature',
    titleVi: 'Giao Cà Phê Định Kỳ (Tiết kiệm đến 15% + Freeship)',
    titleEn: 'Coffee Subscription (Save up to 15% + Freeship)',
    subtitleVi: 'Tự động rang mới và giao định kỳ 14–45 ngày không lo hết hạt',
    subtitleEn: 'Freshly roasted recurring delivery every 14–45 days',
    path: '/giao-dinh-ky',
    keywords: 'giao dinh ky subscription dat dinh ky freeship tiet kiem',
  },
  {
    id: 'community-viral',
    group: 'feature',
    titleVi: 'Cộng đồng ROAR · Giải Đấu Tuần · Blind-Box · Chém Giá',
    titleEn: 'ROAR Community · Weekly Tournament · Blind-Box · Slash',
    subtitleVi: 'Đập hộp 8 linh vật, tổ đội điểm danh 7 ngày & chém giá tập thể',
    subtitleEn: 'Collect 8 mascots, 7-day squad chest & group slash deals',
    path: '/community',
    keywords: 'cong dong blind box linh vat giai dau tuan chem gia to doi diem danh',
  },
  {
    id: 'roast-trace',
    group: 'feature',
    titleVi: 'Truy xuất Mẻ Rang & Nhật ký Cao Nguyên',
    titleEn: 'Roast Batch Traceability',
    subtitleVi: 'Kiểm tra ngày rang, nông hộ, độ cao và đường cong rang mẻ hạt',
    subtitleEn: 'Verify roast date, farm lot, altitude & roast curve',
    path: '/truy-xuat-me-rang',
    keywords: 'truy xuat me rang trace batch ngay rang cau dat dak lak',
  },
  {
    id: 'guide-phin',
    group: 'guide',
    titleVi: 'Cẩm nang pha Phin Truyền Thống chuẩn đậm vị',
    titleEn: 'Vietnamese Phin Brewing Master Guide',
    subtitleVi: 'Tỷ lệ 25g cà phê · 92°C · Ủ 30 giây cho giọt đậm sánh mịn',
    subtitleEn: '25g dose · 92°C · 30s bloom for syrupy rich Phin extraction',
    path: '/brewing-handbook',
    keywords: 'pha phin cam nang pha che ty le nuoc nhiet do u ca phe',
  },
  {
    id: 'guide-espresso',
    group: 'guide',
    titleVi: 'Công thức pha Espresso & Latte Art tại nhà',
    titleEn: 'Espresso & Latte Art Home Guide',
    subtitleVi: '18g in → 36g out trong 27 giây · Crema dày màu hạt dẻ',
    subtitleEn: '18g in → 36g out in 27s · Rich hazelnut crema',
    path: '/brewing-handbook',
    keywords: 'espresso may pha latte cappuccino crema chiet xuat barista',
  },
  {
    id: 'guide-pourover',
    group: 'guide',
    titleVi: 'Pour-Over V60 & Cold Brew ủ lạnh 14 giờ',
    titleEn: 'V60 Pour-Over & 14h Cold Brew Guide',
    subtitleVi: 'Khai mở hương hoa quả thanh tao của Arabica Cầu Đất 1.500m',
    subtitleEn: 'Unlock floral & fruity notes of 1,500m Cau Dat Arabica',
    path: '/brewing-handbook',
    keywords: 'v60 pour over cold brew u lanh arabica chua thanh',
  },
];

const TRENDING_TERMS_VI = [
  'Điều rang muối',
  'Mắc ca',
  'Combo tiết kiệm',
  'Dinh dưỡng 7 ngày',
  'Đậm vị ít chua',
  'Bột cacao',
  'Phin giấy',
  'Quà tặng 300k',
];
const TRENDING_TERMS_EN = [
  'Salted Cashews',
  'Macadamias',
  'Combo Builder',
  '7-Day Nutrition',
  'Bold low acid',
  'Cacao powder',
  'Drip Bag',
  'Gift under 300k',
];

const RECENT_SEARCH_KEY = 'roar_recent_searches';

function foldText(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

interface ParsedSearchIntent {
  hasIntent: boolean;
  maxVnd: number | null;
  lowAcidity: boolean;
  bold: boolean;
  floral: boolean;
  sweet: boolean;
  espresso: boolean;
  phin: boolean;
  drip: boolean;
  coldbrew: boolean;
  gift: boolean;
  nutsSnacks: boolean;
  summaryVi: string;
  summaryEn: string;
}

function parseSearchIntent(q: string): ParsedSearchIntent {
  const empty: ParsedSearchIntent = {
    hasIntent: false,
    maxVnd: null,
    lowAcidity: false,
    bold: false,
    floral: false,
    sweet: false,
    espresso: false,
    phin: false,
    drip: false,
    coldbrew: false,
    gift: false,
    nutsSnacks: false,
    summaryVi: '',
    summaryEn: '',
  };
  if (!q) return empty;

  let maxVnd: number | null = null;
  const kMatch = q.match(/(?:duoi|under|<=|tam|khoang|\s|^)(\d{2,4})\s*k\b/);
  if (kMatch) {
    const val = Number(kMatch[1]);
    if (val >= 30 && val <= 5000) maxVnd = val * 1000;
  } else {
    const vndMatch = q.match(/(?:duoi|under|<=)\s*(\d{5,7})\b/);
    if (vndMatch) {
      const val = Number(vndMatch[1]);
      if (val >= 30000 && val <= 5000000) maxVnd = val;
    }
  }

  const lowAcidity = /(it chua|khong chua|ko chua|bot chua|low acid)/.test(q);
  const bold = /(dam|dang|manh|bold|tinh tao|robusta|culi)/.test(q);
  const floral = /(thom|chua thanh|hoa qua|floral|fruity|arabica|cau dat|nhe nhang)/.test(q);
  const sweet = /(ngot|sua|caramel|honey|mat ong|hoa tan|instant)/.test(q);
  const espresso = /(pha may|espresso|latte|cappuccino|crema)/.test(q);
  const phin = /(pha phin|\bphin\b)/.test(q) && !/(phin giay)/.test(q);
  const drip = /(phin giay|drip|tui loc)/.test(q);
  const coldbrew = /(cold brew|coldbrew|u lanh|pour over|v60)/.test(q);
  const gift = /(qua tang|voucher|gift|tang qua|ly su|binh giu nhiet|non|du |tote|merch)/.test(q);
  const nutsSnacks = /(hat |dieu|mac ca|macadamia|hanh nhan|almond|oc cho|walnut|bi xanh|pumpkin|de cuoi|pistachio|ko nia|xoai|mango|nho |raisin|granola|banh hat|cacao|cocoa|eat clean|an vat|snack)/.test(q);

  const labelsVi: string[] = [];
  const labelsEn: string[] = [];
  if (nutsSnacks) {
    labelsVi.push('Hạt, Đồ ăn nhẹ & Cacao');
    labelsEn.push('Nuts, Snacks & Cacao');
  }
  if (gift) {
    labelsVi.push('Quà tặng & Voucher');
    labelsEn.push('Gifts & Vouchers');
  }
  if (bold) {
    labelsVi.push('Gu đậm đà');
    labelsEn.push('Bold body');
  }
  if (lowAcidity) {
    labelsVi.push('Ít chua');
    labelsEn.push('Low acidity');
  }
  if (floral) {
    labelsVi.push('Thơm thanh hoa quả');
    labelsEn.push('Floral & bright');
  }
  if (sweet) {
    labelsVi.push('Hậu ngọt dịu');
    labelsEn.push('Sweet finish');
  }
  if (espresso) {
    labelsVi.push('Pha máy Espresso');
    labelsEn.push('Espresso');
  }
  if (phin) {
    labelsVi.push('Pha Phin');
    labelsEn.push('Phin brew');
  }
  if (drip) {
    labelsVi.push('Phin giấy tiện lợi');
    labelsEn.push('Drip bag');
  }
  if (coldbrew) {
    labelsVi.push('Pour-Over / Cold Brew');
    labelsEn.push('Pour-Over / Cold Brew');
  }
  if (maxVnd !== null) {
    labelsVi.push(`Ngân sách ≤ ${maxVnd.toLocaleString('vi-VN')}₫`);
    labelsEn.push(`Budget ≤ ${maxVnd.toLocaleString('en-US')}₫`);
  }

  const hasIntent = labelsVi.length > 0;
  return {
    hasIntent,
    maxVnd,
    lowAcidity,
    bold,
    floral,
    sweet,
    espresso,
    phin,
    drip,
    coldbrew,
    gift,
    nutsSnacks,
    summaryVi: labelsVi.join(' · '),
    summaryEn: labelsEn.join(' · '),
  };
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const { lang, t, localePath } = useI18n();
  const { formatPrice, addToCart, showToast } = useStore();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(RECENT_SEARCH_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string').slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
      } catch {
        // silent
      }
      return next;
    });
  };

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      try {
        window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
      } catch {
        // silent
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCH_KEY);
    } catch {
      // silent
    }
  };

  const stopVoiceSearch = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // silent
    }
    recognitionRef.current = null;
    setListening(false);
  };

  const toggleVoiceSearch = () => {
    if (listening) {
      stopVoiceSearch();
      return;
    }
    const SpeechRec =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;
    if (!SpeechRec) {
      showToast(
        t(
          'Trình duyệt hiện tại chưa hỗ trợ tìm kiếm giọng nói.',
          'Voice search is not supported in this browser.'
        )
      );
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript || '';
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          setQuery(cleaned);
          if (event.results[event.results.length - 1]?.isFinal) {
            saveRecentSearch(cleaned);
          }
        }
      };
      rec.onerror = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
    }
  };

  useEffect(() => {
    if (!open && listening) stopVoiceSearch();
  }, [open, listening]);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 40);
    if (products.length === 0) {
      fetchProductsWithFallback(new URLSearchParams())
        .then((list) => setProducts((list || []).filter((p) => p.status === 'active')))
        .catch(() => {});
    }
    if (articles.length === 0) {
      fetchJournalWithFallback()
        .then((list) => setArticles(Array.isArray(list) ? list : []))
        .catch(() => {});
    }
  }, [open, products.length, articles.length]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  const normalizedQ = foldText(query);
  const searchIntent = useMemo(() => parseSearchIntent(normalizedQ), [normalizedQ]);
  const totalGamesCount = DEFAULT_GAME_CONFIGS.length;

  const matchedProducts = useMemo(() => {
    if (!normalizedQ) return products.filter((p) => p.category !== 'green_bean').slice(0, 4);

    const scored = products
      .map((p) => {
        const hay = foldText(
          `${p.name_vi} ${p.name_en} ${p.sku} ${p.category} ${p.sub_category || ''} ${p.coffee_type || ''} ${p.roast_profile_vi || ''} ${p.tasting_notes_vi || ''} ${p.subtitle_vi || ''} ${(p.brewing_methods || []).join(' ')}`
        );
        const effPrice = p.variants?.[0]?.priceVnd || p.price_vnd;
        let score = 0;

        if (hay.includes(normalizedQ)) score += 100;
        const tokens = normalizedQ.split(/\s+/).filter((tok) => tok.length >= 2);
        let tokenHits = 0;
        for (const tok of tokens) {
          if (hay.includes(tok)) tokenHits += 1;
        }
        if (tokenHits > 0) score += tokenHits * 14;

        if (searchIntent.hasIntent) {
          const isGiftItem =
            p.category === 'gift_voucher' ||
            /(voucher|qua tang|gift|ly su|binh|phin nhom|non|tote|du )/.test(hay);
          const isRobustaLike = /(robusta|culi|bold|dam|phin)/.test(hay);
          const isArabicaLike = /(arabica|cau dat|hoa qua|floral|signature|reserve|chua thanh)/.test(hay);

          if (searchIntent.nutsSnacks) {
            if (p.category === 'nuts_snacks_cacao') score += 60;
            else score -= 10;
          }
          if (searchIntent.gift) {
            if (isGiftItem) score += 55;
            else score -= 12;
          }
          if (searchIntent.lowAcidity) {
            if (isRobustaLike && !isGiftItem && p.category !== 'pepper' && p.category !== 'green_bean') score += 45;
            if (isArabicaLike && !isRobustaLike) score -= 25;
          }
          if (searchIntent.bold) {
            if (isRobustaLike && p.category !== 'green_bean') score += 40;
          }
          if (searchIntent.floral) {
            if (isArabicaLike && p.category !== 'green_bean') score += 45;
          }
          if (searchIntent.sweet) {
            if (/(honey|mat ong|caramel|sua|instant|hoa tan|milk)/.test(hay)) score += 42;
          }
          if (searchIntent.espresso) {
            if (/(espresso|pha may|crema|latte)/.test(hay)) score += 45;
          }
          if (searchIntent.phin) {
            if (/(phin|robusta|bold|heritage)/.test(hay) && p.category !== 'drip_bag') score += 40;
          }
          if (searchIntent.drip) {
            if (p.category === 'drip_bag' || /(phin giay|drip)/.test(hay)) score += 55;
          }
          if (searchIntent.coldbrew) {
            if (/(cold brew|pour over|v60|arabica|cau dat)/.test(hay)) score += 45;
          }
          if (searchIntent.maxVnd !== null) {
            if (effPrice > 0 && effPrice <= searchIntent.maxVnd && p.category !== 'green_bean') {
              score += 36;
            } else {
              score -= 60;
            }
          }
        }

        return { p, score };
      })
      .filter((x) => x.score > 18)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 6).map((x) => x.p);
  }, [products, normalizedQ, searchIntent]);

  const matchedArticles = useMemo(() => {
    if (articles.length === 0) return [];
    if (!normalizedQ) return articles.slice(0, 3);
    return articles
      .filter((a) => {
        const hay = foldText(
          `${a.title_vi || ''} ${a.title_en || ''} ${a.excerpt_vi || ''} ${a.excerpt_en || ''} ${a.category || ''} ${a.slug || ''} ${String(a.content_vi || '').slice(0, 400)}`
        );
        return hay.includes(normalizedQ);
      })
      .slice(0, 5);
  }, [articles, normalizedQ]);

  const matchedGames = useMemo(() => {
    if (!normalizedQ) return DEFAULT_GAME_CONFIGS.slice(0, 4);
    return DEFAULT_GAME_CONFIGS.filter((g) => {
      const slug = GAME_URL_SLUGS[g.game_key] || g.game_key;
      const hay = foldText(
        `${g.title_vi} ${g.title_en} ${slug} ${g.game_key} ${g.subtitle_vi} ${g.subtitle_en}`
      );
      return hay.includes(normalizedQ);
    }).slice(0, 5);
  }, [normalizedQ]);

  const matchedShortcuts = useMemo(() => {
    if (!normalizedQ) return BREW_AND_FEATURE_SHORTCUTS.slice(0, 5);
    return BREW_AND_FEATURE_SHORTCUTS.filter((s) => {
      const hay = foldText(`${s.titleVi} ${s.titleEn} ${s.subtitleVi} ${s.subtitleEn} ${s.keywords}`);
      return hay.includes(normalizedQ);
    }).slice(0, 5);
  }, [normalizedQ]);

  const flatDestinations = useMemo(() => {
    const list: Array<{ key: string; path: string }> = [];
    matchedProducts.forEach((p) => list.push({ key: `p-${p.id}`, path: `/product/${p.slug}` }));
    matchedArticles.forEach((a) => list.push({ key: `a-${a.slug || a.id}`, path: `/journal/${a.slug}` }));
    matchedGames.forEach((g) => {
      const slug = GAME_URL_SLUGS[g.game_key] || g.game_key;
      list.push({ key: `g-${g.game_key}`, path: `/play/${slug}` });
    });
    matchedShortcuts.forEach((s) => list.push({ key: `s-${s.id}`, path: s.path }));
    return list;
  }, [matchedProducts, matchedArticles, matchedGames, matchedShortcuts]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (flatDestinations.length ? (prev + 1) % flatDestinations.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatDestinations.length ? (prev - 1 + flatDestinations.length) % flatDestinations.length : 0
        );
      } else if (e.key === 'Enter' && flatDestinations[activeIndex]) {
        e.preventDefault();
        const target = flatDestinations[activeIndex];
        onClose();
        navigate(localePath(target.path));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, flatDestinations, activeIndex, navigate, localePath]);

  if (!open) return null;

  const go = (path: string) => {
    if (query.trim().length >= 2) saveRecentSearch(query.trim());
    stopVoiceSearch();
    onClose();
    navigate(localePath(path));
  };

  const hasAny =
    matchedProducts.length > 0 ||
    matchedArticles.length > 0 ||
    matchedGames.length > 0 ||
    matchedShortcuts.length > 0;
  let runningIdx = -1;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Tìm kiếm toàn trang ROAR COFFEE', 'Global ROAR COFFEE Search')}
      className="fixed inset-0 z-[105] flex items-start justify-center p-3 sm:p-6 pt-[7vh] sm:pt-[10vh]"
    >
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#131F19] border border-[#202020]/15 dark:border-[#C6A667]/30 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        {/* Search Input Header */}
        <div className="px-4 py-3.5 border-b border-[#202020]/10 dark:border-white/10 flex items-center gap-2.5 bg-[#F8F5EF]/70 dark:bg-[#0E1512]">
          <Search className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              listening
                ? t('Đang lắng nghe giọng nói của bạn...', 'Listening to your voice...')
                : t(
                    `Tìm cà phê, điều rang muối, mắc ca, cacao, combo, ${totalGamesCount} game...`,
                    `Search coffee, cashews, macadamias, cacao, combos, ${totalGamesCount} games...`
                  )
            }
            className="flex-1 bg-transparent text-sm text-[#202020] dark:text-[#F1EFEA] placeholder:text-[#202020]/45 dark:placeholder:text-white/40 focus:outline-none min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('Xóa từ khóa', 'Clear query')}
              className="p-1.5 text-[#202020]/50 dark:text-white/50 hover:text-[#202020] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleVoiceSearch}
            aria-label={t('Tìm bằng giọng nói', 'Voice search')}
            title={t('Tìm bằng giọng nói (Tiếng Việt / English)', 'Voice search')}
            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
              listening
                ? 'bg-red-600 text-white animate-pulse'
                : 'bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B] hover:text-white'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#202020]/55 dark:text-white/55 border border-[#202020]/15 dark:border-white/15 rounded">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng tìm kiếm', 'Close search')}
            className="sm:hidden p-1 text-[#202020]/60 dark:text-white/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Recent Search History */}
        {recentSearches.length > 0 && !query && (
          <div className="px-4 py-2 border-b border-[#202020]/8 dark:border-white/10 flex flex-wrap items-center gap-1.5 bg-[#F8F5EF]/40 dark:bg-[#0E1512]/50">
            <Clock className="w-3.5 h-3.5 text-[#202020]/50 dark:text-white/50 shrink-0" />
            <span className="text-[11px] font-medium text-[#202020]/55 dark:text-white/55 mr-0.5">
              {t('Gần đây:', 'Recent:')}
            </span>
            {recentSearches.map((term) => (
              <span
                key={term}
                className="inline-flex items-center rounded-md bg-white dark:bg-[#131F19] border border-[#202020]/10 dark:border-white/10 text-[11px] text-[#202020]/80 dark:text-[#F1EFEA]/85 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setQuery(term)}
                  className="px-2 py-0.5 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearch(term)}
                  aria-label={t('Xóa khỏi lịch sử', 'Remove from history')}
                  className="px-1 py-0.5 text-[#202020]/40 dark:text-white/40 hover:text-red-600 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearRecentSearches}
              className="ml-auto text-[10px] font-medium text-[#202020]/50 dark:text-white/50 hover:text-red-600 cursor-pointer"
            >
              {t('Xóa hết', 'Clear all')}
            </button>
          </div>
        )}

        {/* Trending & Smart Intent Chips (Wrapped, Never Clipped) */}
        <div className="px-4 py-2 border-b border-[#202020]/8 dark:border-white/10 flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#131F19]">
          <TrendingUp className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
          {(lang === 'vi' ? TRENDING_TERMS_VI : TRENDING_TERMS_EN).map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                saveRecentSearch(term);
              }}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:bg-[#00552B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {searchIntent.hasIntent && (
          <div className="px-4 py-2 bg-[#00552B]/8 dark:bg-[#C6A667]/12 border-b border-[#00552B]/15 dark:border-[#C6A667]/25 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#003D25] dark:text-[#F3D79B] min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
              <span className="truncate">
                {t('Bộ lọc thông minh:', 'Smart intent:')}{' '}
                <span className="font-bold">{lang === 'vi' ? searchIntent.summaryVi : searchIntent.summaryEn}</span>
              </span>
            </span>
            <span className="font-mono text-[10px] text-[#00552B] dark:text-[#C6A667] shrink-0">
              {matchedProducts.length} {t('gợi ý', 'matches')}
            </span>
          </div>
        )}

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {!hasAny ? (
            <div className="py-10 text-center space-y-2">
              <Coffee className="w-8 h-8 mx-auto text-[#202020]/25 dark:text-white/25" />
              <p className="text-sm font-medium text-[#202020]/75 dark:text-[#F1EFEA]/75">
                {t(`Không tìm thấy kết quả khớp với "${query}"`, `No results matched "${query}"`)}
              </p>
              <button
                type="button"
                onClick={() => go(`/shop?q=${encodeURIComponent(query.trim())}`)}
                className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline cursor-pointer"
              >
                {t('Mở trang Cửa hàng để tìm nâng cao →', 'Search full catalog in Shop →')}
              </button>
            </div>
          ) : (
            <>
              {/* 1. Products */}
              {matchedProducts.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5" />
                      <span>{t('Sản phẩm Cà phê ROAR', 'ROAR Coffee Products')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : '/shop')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t('Xem tất cả →', 'All products →')}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {matchedProducts.map((p) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const firstVar = p.variants?.[0];
                      const priceVnd = firstVar?.priceVnd || p.price_vnd;
                      const priceUsd = firstVar?.priceUsd || p.price_usd;
                      return (
                        <div
                          key={p.id}
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => go(`/product/${p.slug}`)}
                            className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10">
                              <MediaImage
                                imageKey={p.image_key}
                                alt={lang === 'vi' ? p.name_vi : p.name_en}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                                {lang === 'vi' ? p.name_vi : p.name_en}
                              </p>
                              <p className="text-[11px] text-[#202020]/60 dark:text-white/60 truncate">
                                {p.sku} · {formatPrice(priceVnd, priceUsd)}
                              </p>
                            </div>
                          </button>
                          {p.category !== 'green_bean' && (
                            <button
                              type="button"
                              onClick={() => {
                                addToCart({
                                  productId: p.id,
                                  slug: p.slug,
                                  sku: firstVar?.sku || p.sku,
                                  nameVi: p.name_vi,
                                  nameEn: p.name_en,
                                  variantLabel: firstVar?.label || 'Standard',
                                  unitPriceVnd: priceVnd,
                                  unitPriceUsd: priceUsd,
                                  baseUnitPriceVnd: priceVnd,
                                  baseUnitPriceUsd: priceUsd,
                                  category: p.category,
                                  quantity: 1,
                                  imageKey: firstVar?.imageKey || p.image_key,
                                });
                                showToast(t(`Đã thêm ${p.name_vi} vào giỏ`, `Added ${p.name_en} to cart`));
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{t('Thêm', 'Add')}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 2. Journal Articles */}
              {matchedArticles.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t('Bài viết & Tạp chí Cà phê', 'Journal Articles & Guides')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go('/journal')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t('Tất cả bài viết →', 'All articles →')}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {matchedArticles.map((art) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const artTitle = lang === 'en' ? art.title_en || art.title_vi : art.title_vi || art.title_en;
                      const artExcerpt = lang === 'en' ? art.excerpt_en || art.excerpt_vi : art.excerpt_vi || art.excerpt_en;
                      return (
                        <button
                          key={art.slug || art.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(`/journal/${art.slug}`)}
                          className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10">
                            {art.cover_image_key ? (
                              <MediaImage imageKey={art.cover_image_key} alt={artTitle} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#00552B] dark:text-[#C6A667]">
                                <BookOpen className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                              {artTitle}
                            </p>
                            <p className="text-[11px] text-[#202020]/60 dark:text-white/60 truncate">
                              {art.category ? `${art.category} · ` : ''}
                              {artExcerpt || t('Đọc chi tiết trên Tạp chí ROAR', 'Read on ROAR Journal')}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 3. Games */}
              {matchedGames.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{t(`${totalGamesCount} Trò chơi Săn Voucher ROAR Play`, `${totalGamesCount} ROAR Play Games`)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go('/play')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t(`Sảnh ${totalGamesCount} game →`, `All ${totalGamesCount} games →`)}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {matchedGames.map((g) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const gameSlug = GAME_URL_SLUGS[g.game_key] || g.game_key;
                      return (
                        <button
                          key={g.game_key}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(`/play/${gameSlug}`)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                              {lang === 'vi' ? g.title_vi : g.title_en}
                            </p>
                            <p className="text-[11px] text-[#202020]/55 dark:text-white/55 truncate">
                              {lang === 'vi' ? g.subtitle_vi : g.subtitle_en}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 3. Guides & Features */}
              {matchedShortcuts.length > 0 && (
                <section className="space-y-1.5">
                  <div className="px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      <span>{t('Tiện ích, Cẩm nang & Cộng đồng', 'Tools, Guides & Community')}</span>
                    </span>
                  </div>
                  <div className="space-y-1">
                    {matchedShortcuts.map((s) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const Icon =
                        s.id === 'track-order'
                          ? PackageSearch
                          : s.id === 'affiliate-shop'
                            ? Store
                            : s.group === 'guide'
                              ? BookOpen
                              : Sparkles;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(s.path)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#C6A667] flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                                {lang === 'vi' ? s.titleVi : s.titleEn}
                              </p>
                              <p className="text-[11px] text-[#202020]/55 dark:text-white/55 truncate">
                                {lang === 'vi' ? s.subtitleVi : s.subtitleEn}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#202020]/40 dark:text-white/40 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Clean Footer Hints */}
        <div className="px-4 py-2.5 border-t border-[#202020]/10 dark:border-white/10 bg-[#F8F5EF]/60 dark:bg-[#0E1512] flex items-center justify-between text-[11px] text-[#202020]/55 dark:text-white/55">
          <span>
            {t('Tìm nhanh sản phẩm, bài viết & toàn bộ hệ sinh thái ROAR COFFEE', 'Instant search across products, journal articles & ROAR ecosystem')}
          </span>
          <span className="hidden sm:inline font-mono">↑↓ · Enter · Ctrl+K</span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
};
