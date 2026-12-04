import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  QrCode,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { AdminPageEditLink } from './AdminPageEditBar';
import { MediaImage } from './MediaImage';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';

interface StageInterlink {
  labelVi: string;
  labelEn: string;
  to: string;
  kind: 'route' | 'journal';
}

interface StageMetadata {
  step: string;
  phaseVi: string;
  phaseEn: string;
  title_vi: string;
  title_en: string;
  body_vi: string;
  body_en: string;
  imageKey: string;
  captionVi: string;
  captionEn: string;
  specs: Array<{ labelVi: string; labelEn: string; valueVi: string; valueEn: string }>;
  checkpointsVi: string[];
  checkpointsEn: string[];
  links: StageInterlink[];
}

const STAGE_ENRICHMENTS: StageMetadata[] = [
  {
    step: '01',
    phaseVi: 'Nông học & Địa lý',
    phaseEn: 'Agronomy & Terroir',
    title_vi: '01. Canh tác & Thổ nhưỡng Cao nguyên',
    title_en: '01. Highland Cultivation & Terroir',
    body_vi:
      'Cây cà phê ROAR được chăm sóc theo mô hình nông lâm kết hợp dưới tán cây che bóng trên nền đất đỏ bazan giàu khoáng tại Đắk Lắk, Đắk Nông, Gia Lai và cao nguyên Cầu Đất 1.500m.',
    body_en:
      'ROAR coffee grows under shade-tree agroforestry on mineral-rich red basalt plateaus in Đắk Lắk, Đắk Nông, Gia Lai, and 1,500m Cầu Đất highlands.',
    imageKey: 'journal_sustainable_farm',
    captionVi: 'Mô hình vườn cà phê nông lâm kết hợp giữ ẩm đất & làm chậm chín quả',
    captionEn: 'Shade-grown agroforestry slowing cherry maturation for denser sugars',
    specs: [
      { labelVi: 'Độ cao', labelEn: 'Altitude', valueVi: '600–1.550 m', valueEn: '600–1,550 m' },
      { labelVi: 'Thổ nhưỡng', labelEn: 'Soil', valueVi: 'Đất đỏ Bazan', valueEn: 'Volcanic Basalt' },
      { labelVi: 'Giống chủ lực', labelEn: 'Varieties', valueVi: 'TR4 · TR9 · Catimor', valueEn: 'TR4 · TR9 · Catimor' },
    ],
    checkpointsVi: [
      'Cắt tỉa cành định kỳ, bổ sung hữu cơ vi sinh giúp rễ khỏe và quả chắc nhân.',
      'Chênh lệch nhiệt độ ngày–đêm trên cao nguyên tích tụ đường tự nhiên và axit hữu cơ tinh tế.',
    ],
    checkpointsEn: [
      'Organic composting and selective pruning build strong root systems and high-density beans.',
      'Cool highland nights slow cherry ripening, concentrating natural sugars and aromatic precursors.',
    ],
    links: [
      { labelVi: 'Bản đồ 10 vùng nguyên liệu', labelEn: '10 Vietnam Coffee Regions Map', to: '/origins', kind: 'route' },
      { labelVi: 'Thổ nhưỡng đất đỏ Bazan Đắk Lắk', labelEn: 'Dak Lak Basalt Soil Study', to: '/journal/tho-nhuong-dat-do-bazan-dak-lak-va-dak-nong', kind: 'journal' },
      { labelVi: 'Hành trình Arabica Cầu Đất 1.500m', labelEn: 'Cau Dat 1,500m Arabica Story', to: '/journal/hanh-trinh-arabica-cau-dat-1500m', kind: 'journal' },
    ],
  },
  {
    step: '02',
    phaseVi: 'Mùa vụ & Thu hoạch',
    phaseEn: 'Harvest Discipline',
    title_vi: '02. Thu hái chín đỏ chọn lọc',
    title_en: '02. Selective Ripe Cherry Harvesting',
    body_vi:
      'Thay vì tuốt cành ồ ạt, các lô cà phê chuẩn ROAR ưu tiên hái tay chọn lọc quả chín đỏ đạt độ đường Brix cao, loại bỏ ngay quả xanh, quả khô và dị vật ngay tại vườn.',
    body_en:
      'Instead of strip-picking, ROAR lots prioritize selective hand-harvesting of ripe red cherries at peak Brix sugar levels, removing unripe greens and defects at the farm.',
    imageKey: 'journal_farmer_harvest',
    captionVi: 'Thu hái chọn lọc bằng tay theo nhiều đợt chín từ tháng 11 đến tháng 1',
    captionEn: 'Multi-pass hand harvesting across the November–January highland season',
    specs: [
      { labelVi: 'Tỷ lệ quả chín', labelEn: 'Ripe Ratio', valueVi: '≥ 95% chín đỏ', valueEn: '≥ 95% ripe red' },
      { labelVi: 'Độ đường Brix', labelEn: 'Brix Sugar', valueVi: '18 – 22° Bx', valueEn: '18 – 22° Bx' },
      { labelVi: 'Thời gian vận chuyển', labelEn: 'Farm to Mill', valueVi: '< 8 giờ sau hái', valueEn: '< 8 hrs post-pick' },
    ],
    checkpointsVi: [
      'Đưa quả tươi về xưởng sơ chế trong ngày để tránh lên men ngoại ý gây mùi mốc hoặc chát gắt.',
      'Rửa phân loại tỷ trọng bằng bể nước giúp tách nổi quả lép, sâu đục quả trước khi sơ chế.',
    ],
    checkpointsEn: [
      'Cherries reach the washing station the same day to prevent uncontrolled fermentation.',
      'Water density flotation separates floaters, broca-damaged, and under-developed cherries.',
    ],
    links: [
      { labelVi: 'Mùa vụ & Thu hoạch chọn lọc', labelEn: 'Selective Harvest Guide', to: '/journal/mua-vu-ca-phe-thu-hoach-chon-loc-va-chat-luong', kind: 'journal' },
      { labelVi: 'Từ hoa đến hạt cà phê', labelEn: 'From Blossom to Bean', to: '/journal/tu-hoa-den-hat-hanh-trinh-hinh-thanh-chat-luong', kind: 'journal' },
    ],
  },
  {
    step: '03',
    phaseVi: 'Sơ chế & Lên men',
    phaseEn: 'Post-Harvest Craft',
    title_vi: '03. Sơ chế chuẩn hóa Natural · Honey · CBU',
    title_en: '03. Standardized Natural · Honey · CBU Processing',
    body_vi:
      'Ba phương pháp sơ chế được vận hành độc lập trên giàn phơi cao và nhà màng kiểm soát nhiệt–ẩm, định hình bản sắc vị từ dày ngọt (Natural), mật ong cân bằng (Honey) đến sạch trong chuẩn xuất khẩu (Washed CBU).',
    body_en:
      'Three distinct processing tracks on raised beds and solar drying houses sculpt flavor profiles from bold fruit sweetness (Natural), balanced caramel (Honey), to crisp export clarity (Washed CBU).',
    imageKey: 'journal_coffee_processes',
    captionVi: 'Kiểm soát độ dày lớp phơi và đảo hạt 2 giờ/lần suốt 12–21 ngày',
    captionEn: 'Controlled bed depth with regular raking every 2 hours over 12–21 days',
    specs: [
      { labelVi: 'Phương pháp', labelEn: 'Methods', valueVi: 'Natural · Honey · CBU', valueEn: 'Natural · Honey · CBU' },
      { labelVi: 'Thời gian phơi', labelEn: 'Drying Window', valueVi: '10 – 21 ngày', valueEn: '10 – 21 days' },
      { labelVi: 'Độ ẩm kết thúc', labelEn: 'Target Moisture', valueVi: '10.5 – 12.0%', valueEn: '10.5 – 12.0%' },
    ],
    checkpointsVi: [
      'CBU (Chế biến Ướt): lên men kiểm soát pH 18–36 giờ, rửa sạch hoàn toàn lớp nhớt tạo hậu vị cực sạch.',
      'Theo dõi ẩm kế và nhiệt độ khối hạt mỗi ngày để ngăn nứt vỏ lụa hay quá nhiệt khi phơi nắng gắt.',
    ],
    checkpointsEn: [
      'CBU Washed undergoes pH-monitored 18–36h fermentation and clean water washing for pristine clarity.',
      'Daily moisture and ambient logging prevent case-hardening or mold during drying.',
    ],
    links: [
      { labelVi: 'Phân biệt Natural, Honey & CBU', labelEn: 'Natural vs Honey vs CBU', to: '/journal/phan-biet-natural-honey-va-cbu-washed', kind: 'journal' },
      { labelVi: 'Ma trận 27 cấu hình Nhân xanh', labelEn: '27 Green Coffee Matrix', to: '/green-coffee', kind: 'route' },
      { labelVi: 'Nhiệt độ & độ ẩm lên men', labelEn: 'Fermentation Science', to: '/journal/nhiet-do-va-do-am-len-men-hat-nhan-xanh', kind: 'journal' },
    ],
  },
  {
    step: '04',
    phaseVi: 'Phân loại & QC Nhân xanh',
    phaseEn: 'Grading & Green QC',
    title_vi: '04. Phân sàng S14 · S16 · S18 & Kiểm định COA',
    title_en: '04. Screen S14 · S16 · S18 Grading & COA Lab',
    body_vi:
      'Hạt nhân xanh nghỉ ổn định trong bao GrainPro kín ẩm, sau đó đi qua hệ thống tách đá, phân trọng lực, bắn màu quang học và phân sàng chuẩn hóa S14, S16, S18 cùng tách riêng hạt Culi (Peaberry).',
    body_en:
      'Rested green lots pass through destoners, gravity tables, color sorters, and calibrated S14, S16, and S18 sieves alongside morphological Culi (Peaberry) separation.',
    imageKey: 'journal_defect_sorting',
    captionVi: 'Kiểm tra cỡ sàng chuẩn, đo độ ẩm điện tử và phân tích lỗi nhân xanh theo lô',
    captionEn: 'Precision screen sieving, electronic moisture metering, and lot defect grading',
    specs: [
      { labelVi: 'Cỡ sàng chuẩn', labelEn: 'Screen Sizes', valueVi: 'S14 · S16 · S18', valueEn: 'S14 · S16 · S18' },
      { labelVi: 'Hoạt độ nước (Aw)', labelEn: 'Water Activity', valueVi: '0.52 – 0.60 Aw', valueEn: '0.52 – 0.60 Aw' },
      { labelVi: 'Bao bì lưu kho', labelEn: 'Storage', valueVi: 'GrainPro + Đay 60kg', valueEn: 'GrainPro + 60kg Jute' },
    ],
    checkpointsVi: [
      'Loại bỏ hạt đen, hạt vỡ, hạt mốc và tạp chất bằng máy bắn màu + kiểm tay trước khi đóng lô.',
      'Mỗi lô nhân xanh xuất xưởng đều có mã Lot truy xuất vùng trồng, ngày sơ chế và thông số COA.',
    ],
    checkpointsEn: [
      'Optical color sorting plus hand-picking remove black, broken, and sour defects.',
      'Every lot carries full traceability codes with origin, processing date, and COA metrics.',
    ],
    links: [
      { labelVi: 'Xem 27 mã Nhân xanh B2B', labelEn: 'Explore 27 Green SKUs', to: '/green-coffee', kind: 'route' },
      { labelVi: 'Tiêu chuẩn sàng S14, S16, S18', labelEn: 'S14 / S16 / S18 Standards', to: '/journal/tieu-chuan-sang-s14-s16-s18-trong-thuong-mai', kind: 'journal' },
      { labelVi: 'Giá Robusta London & Arabica NY', labelEn: 'Live London & NY Prices', to: '/gia-thi-truong', kind: 'route' },
    ],
  },
  {
    step: '05',
    phaseVi: 'Kỹ nghệ Rang mộc',
    phaseEn: 'Precision Drum Roasting',
    title_vi: '05. Nghệ thuật Rang mộc 100% theo Biểu đồ Nhiệt',
    title_en: '05. 100% Pure Roasting by Calibrated Thermal Curves',
    body_vi:
      'ROAR rang mộc hoàn toàn không bơ, không hương liệu trên máy rang hồi lưu khí nóng, ghi log đường cong nhiệt độ (RoR), điểm First Crack và tỷ lệ phát triển (DTR) cho từng dòng Phin, Espresso và Reserve.',
    body_en:
      'ROAR roasts 100% pure without butter or additives using real-time Rate-of-Rise (RoR) logging, First Crack timing, and tailored Development Time Ratios (DTR) for Phin, Espresso, and Reserve.',
    imageKey: 'product_roasting_drum_clean',
    captionVi: 'Làm nguội nhanh dưới 4 phút bằng khay hút gió để khóa trọn hương thơm vừa phát triển',
    captionEn: 'Rapid sub-4-minute cooling locks volatile aromatics right after drop',
    specs: [
      { labelVi: 'Nhiệt độ xả hạt', labelEn: 'Drop Temp', valueVi: '196 – 214°C', valueEn: '196 – 214°C' },
      { labelVi: 'Thời gian rang', labelEn: 'Roast Time', valueVi: '10 – 13 phút', valueEn: '10 – 13 min' },
      { labelVi: 'Cam kết', labelEn: 'Purity', valueVi: '100% Rang mộc', valueEn: '100% Additive-Free' },
    ],
    checkpointsVi: [
      'Kiểm soát phản ứng Maillard (150–185°C) tạo nền ngọt caramel, sô-cô-la và hạt rang bùi béo.',
      'So màu Agtron sau mỗi mẻ giúp đảm bảo ly cà phê của khách hàng và quán HORECA luôn đồng nhất.',
    ],
    checkpointsEn: [
      'Calibrated Maillard phase (150–185°C) builds sweet chocolate, caramel, and roasted nut depth.',
      'Post-roast color verification guarantees repeatable flavor across retail and HORECA batches.',
    ],
    links: [
      { labelVi: 'Mua Hạt Rang S18 Espresso', labelEn: 'Shop S18 Roasted Beans', to: '/coffee/roasted-beans', kind: 'route' },
      { labelVi: 'Phản ứng Maillard & First Crack', labelEn: 'Maillard & First Crack', to: '/journal/phan-ung-maillard-va-first-crack-trong-rang-ca-phe', kind: 'journal' },
      { labelVi: 'Truy xuất mẻ rang QR', labelEn: 'Roast Batch QR Tracker', to: '/trace', kind: 'route' },
    ],
  },
  {
    step: '06',
    phaseVi: 'Xả khí & Đóng gói',
    phaseEn: 'Degassing & Grinding',
    title_vi: '06. Ủ xả khí Degassing, Xay chuẩn cỡ & Van 1 chiều',
    title_en: '06. Controlled Degassing, Precision Grinding & Valve Sealing',
    body_vi:
      'Hạt sau rang được xả khí CO₂ tự nhiên trước khi xay bằng đĩa thép công nghiệp theo từng cấu hình: Phin thô-vừa, Espresso siêu mịn, Phin giấy 10g hay Pour-over — rồi đóng kín trong túi van 1 chiều ngăn oxy hóa.',
    body_en:
      'Freshly roasted lots rest for controlled CO₂ degassing before precision steel-burr grinding tailored to Phin, Espresso, 10g Drip Bags, or Pour-over, sealed in one-way aroma-valve pouches.',
    imageKey: 'journal_degassing_bloom',
    captionVi: 'Kiểm soát cỡ hạt đồng đều (particle distribution) tránh bột siêu mịn gây đắng khét',
    captionEn: 'Uniform grind particle distribution prevents over-extracted bitterness',
    specs: [
      { labelVi: 'Ủ Degassing', labelEn: 'Degassing', valueVi: '3 – 7 ngày tối ưu', valueEn: '3 – 7 days optimal' },
      { labelVi: 'Cỡ xay Phin', labelEn: 'Phin Grind', valueVi: '750 – 900 µm', valueEn: '750 – 900 µm' },
      { labelVi: 'Cỡ xay Espresso', labelEn: 'Espresso Grind', valueVi: '250 – 350 µm', valueEn: '250 – 350 µm' },
    ],
    checkpointsVi: [
      'Van 1 chiều nhập khẩu thoát khí CO₂ tự nhiên nhưng khóa chặt oxy và hơi ẩm từ bên ngoài.',
      'Dòng Phin giấy ROAR định lượng chính xác 10g/phin, hàn kín từng gói cho trải nghiệm pha nhanh 2 phút.',
    ],
    checkpointsEn: [
      'Imported one-way degassing valves vent CO₂ while blocking oxygen and moisture ingress.',
      'ROAR Drip Bags pack calibrated 10g single servings sealed individually for peak aroma.',
    ],
    links: [
      { labelVi: 'Cà phê Rang xay 8 Linh Vật', labelEn: '8-Personality Ground Coffee', to: '/coffee/roasted', kind: 'route' },
      { labelVi: 'Cà phê Phin giấy tiện lợi', labelEn: 'Single-Serve Drip Bags', to: '/coffee/ca-phe-phin-giay', kind: 'route' },
      { labelVi: 'Hiểu về Degassing & Bloom CO₂', labelEn: 'CO₂ Degassing Guide', to: '/journal/ca-phe-sau-khi-rang-degassing-co2-va-thoi-diem-pha', kind: 'journal' },
    ],
  },
  {
    step: '07',
    phaseVi: 'Chiết xuất Chuẩn mực',
    phaseEn: 'Calibrated Extraction',
    title_vi: '07. Chiết xuất & Nghệ thuật Pha chế Đa phương pháp',
    title_en: '07. Multi-Method Brewing & Precision Extraction',
    body_vi:
      'Một hạt cà phê tốt chỉ thực sự tỏa sáng khi được chiết xuất đúng nhiệt độ nước (90–94°C), đúng tỷ lệ bột/nước và thời gian ủ nở Bloom — dù là ly Phin đồng sữa đá truyền thống hay shot Espresso 9 bar dày crema.',
    body_en:
      'Great beans shine through disciplined water temperature (90–94°C), brew ratio, and bloom timing—whether in a traditional brass Phin or a tiger-striped 9-bar Espresso shot.',
    imageKey: 'product_brewing_ritual',
    captionVi: 'Từng giọt chiết xuất cân bằng độ đậm (Body), vị ngọt tự nhiên và hậu vị sạch',
    captionEn: 'Every drop calibrated for balanced body, natural sweetness, and clean finish',
    specs: [
      { labelVi: 'Nhiệt độ nước', labelEn: 'Water Temp', valueVi: '90 – 94°C', valueEn: '90 – 94°C' },
      { labelVi: 'Phin Việt Nam', labelEn: 'Phin Recipe', valueVi: '20g · 85ml · 4–5p', valueEn: '20g · 85ml · 4–5m' },
      { labelVi: 'Espresso 9 Bar', labelEn: 'Espresso', valueVi: '18g → 36g · 28s', valueEn: '18g → 36g · 28s' },
    ],
    checkpointsVi: [
      'Nước pha chuẩn độ cứng trung tính (TDS 75–120 ppm) giúp mở trọn hương thơm mà không làm chát ly.',
      'Sử dụng máy tính tỷ lệ pha trực tuyến của ROAR để quy đổi tức thì theo số lượng ly.',
    ],
    checkpointsEn: [
      'Balanced mineral water (75–120 ppm TDS) unlocks floral and chocolate aromatics cleanly.',
      'Use ROAR’s interactive Brewing Calculator to scale any recipe by serving count.',
    ],
    links: [
      { labelVi: 'Mở Máy tính Pha chế ROAR', labelEn: 'Interactive Brewing Calculator', to: '/brewing', kind: 'route' },
      { labelVi: 'Cẩm nang pha chế chuyên sâu', labelEn: 'Brewing Handbook', to: '/cam-nang-pha-che', kind: 'route' },
      { labelVi: 'Nghệ thuật pha Phin chuẩn ROAR', labelEn: 'Vietnamese Phin Ritual', to: '/journal/nghe-thuat-pha-phin-viet-nam-chuan-roar', kind: 'journal' },
    ],
  },
  {
    step: '08',
    phaseVi: 'Cảm quan & Bản sắc',
    phaseEn: 'Sensory & Identity',
    title_vi: '08. Thử nếm Cupping & Thưởng thức Bản lĩnh Riêng',
    title_en: '08. Q-Standard Cupping & Defining Your Character',
    body_vi:
      'Trước khi tới tay bạn, mỗi lô đều trải qua phiên thử nếm mù (Blind Cupping) trên 4 trục cảm quan: Độ đậm, Hương thơm, Độ chua thanh và Hậu ngọt — gắn liền với 8 Linh Vật Bản Sắc ROAR để bạn tìm đúng tách cà phê của chính mình.',
    body_en:
      'Before release, every lot undergoes blind cupping across four sensory axes—Body, Aroma, Acidity, and Sweet Finish—mapped to ROAR’s 8 Brand Personalities so every drinker finds their signature cup.',
    imageKey: 'journal_cupping_lab',
    captionVi: 'Phòng Lab thử nếm mù kiểm định độ sạch, cân bằng và hậu vị trước khi phát hành',
    captionEn: 'Blind sensory lab cupping validates cleanliness, balance, and aftertaste',
    specs: [
      { labelVi: 'Thử nếm mù', labelEn: 'Lab Protocol', valueVi: '100% lô rang mới', valueEn: '100% of roast lots' },
      { labelVi: 'Hệ quy chiếu', labelEn: 'Identity System', valueVi: '8 Linh Vật ROAR', valueEn: '8 ROAR Personalities' },
      { labelVi: 'Đỉnh cao', labelEn: 'Flagship', valueVi: 'Báo Đen & Rồng', valueEn: 'Panther & Dragon' },
    ],
    checkpointsVi: [
      'Đánh giá tách cà phê ở cả 3 dải nhiệt độ: Nóng (hương bùng nổ), Ấm (vị ngọt mở) và Nguội (kiểm chứng độ sạch).',
      'Khám phá bài trắc nghiệm 30 giây hoặc 8 Linh Vật để chọn đúng gu từ Hổ đậm mạnh đến Báo Đen & Rồng Thăng Long.',
    ],
    checkpointsEn: [
      'Cupped across hot, warm, and cool stages to prove zero harsh astringency even as it cools.',
      'Explore the 8 Brand Personalities to match your palate from bold Tiger Phin to Black Panther & Imperial Dragon.',
    ],
    links: [
      { labelVi: 'Khám phá 8 Linh Vật Bản Sắc', labelEn: 'Explore 8 Personalities', to: '/personalities', kind: 'route' },
      { labelVi: 'ROAR Signature Reserve (Báo Đen)', labelEn: 'Signature Reserve Edition', to: '/signature-reserve', kind: 'route' },
      { labelVi: 'Cupping — Cách chuyên gia chấm điểm', labelEn: 'How Experts Cup Coffee', to: '/journal/cupping-cach-chuyen-gia-danh-gia-chat-luong-ca-phe', kind: 'journal' },
    ],
  },
];

const PROCESS_CARDS = [
  {
    code: 'NATURAL',
    nameVi: 'Chế biến Khô (Natural)',
    nameEn: 'Natural Process',
    imageKey: 'journal_coffee_processes',
    durationVi: '16 – 21 ngày phơi nguyên quả',
    durationEn: '16 – 21 days whole-cherry drying',
    summaryVi:
      'Quả chín đỏ phơi nguyên trái trên giàn lưới thoáng khí, đảo đều liên tục để đường từ thịt quả thẩm thấu sâu vào nhân hạt.',
    summaryEn:
      'Ripe red cherries dry intact on raised mesh beds with constant turning, infusing natural fruit sugars deep into the seed.',
    body: 92,
    sweetness: 88,
    clarity: 68,
    notesVi: 'Sô-cô-la đen · Trái cây chín · Thể chất dày',
    notesEn: 'Dark chocolate · Ripe berry · Syrupy heavy body',
    bestForVi: 'Phin truyền thống · Cà phê sữa đá · Espresso đậm',
    bestForEn: 'Traditional Phin · Iced milk coffee · Bold Espresso',
  },
  {
    code: 'HONEY',
    nameVi: 'Chế biến Mật ong (Honey)',
    nameEn: 'Honey Process',
    imageKey: 'journal_anaerobic_ferment',
    durationVi: '12 – 16 ngày giữ lớp mật nhớt',
    durationEn: '12 – 16 days with mucilage intact',
    summaryVi:
      'Xát vỏ quả chín nhưng giữ lại 60–100% lớp nhớt giàu pectin khi phơi nhà màng, mang đến vị ngọt mật ong và độ cân bằng êm mượt.',
    summaryEn:
      'Depulped cherries dry with 60–100% sweet pectin mucilage intact inside solar houses, yielding caramelized honey balance.',
    body: 82,
    sweetness: 92,
    clarity: 82,
    notesVi: 'Mật ong hoa cà phê · Caramel · Hậu ngọt kéo dài',
    notesEn: 'Blossom honey · Caramel · Lingering sweet finish',
    bestForVi: 'Espresso hiện đại · Phin tinh tế · Cold Brew',
    bestForEn: 'Modern Espresso · Refined Phin · Cold Brew',
  },
  {
    code: 'CBU WASHED',
    nameVi: 'Chế biến Ướt (CBU)',
    nameEn: 'Washed Process (CBU)',
    imageKey: 'journal_cbu_washed',
    durationVi: '10 – 13 ngày sau lên men & rửa sạch',
    durationEn: '10 – 13 days post-ferment washing',
    summaryVi:
      'Ký hiệu chuẩn riêng của ROAR COFFEE cho chế biến ướt: lên men kiểm soát, rửa sạch hoàn toàn lớp nhớt cho hạt sáng xanh, vị sạch và thanh thoát.',
    summaryEn:
      'ROAR COFFEE’s official Washed designation: controlled fermentation and crystal-clean washing for luminous green beans and crisp clarity.',
    body: 74,
    sweetness: 84,
    clarity: 96,
    notesVi: 'Hương hoa trắng · Cam chanh dịu · Cực kỳ sạch vị',
    notesEn: 'White floral · Gentle citrus · Crystal-clean finish',
    bestForVi: 'Signature Reserve · Pour-over V60 · Xuất khẩu đặc sản',
    bestForEn: 'Signature Reserve · V60 Pour-over · Export Specialty',
  },
];

const DEEP_TOPICS = [
  {
    id: 'natural',
    vi: 'Chế biến Khô (Natural)',
    en: 'Natural Process',
    imageKey: 'journal_coffee_processes',
    metricVi: '16–21 ngày · Độ ẩm 11.5%',
    metricEn: '16–21 days · 11.5% Moisture',
    bodyVi:
      'Quả cà phê chín đỏ trên 95% được rửa sạch, tách quả nổi rồi rải mỏng trên giàn phơi cách mặt đất. Quá trình đảo đều mỗi 2 giờ giúp hạt khô đồng tâm, giữ trọn thể chất dày dặn, hậu vị sô-cô-la và hương trái cây chín đặc trưng cho gu Phin đậm Việt Nam.',
    bodyEn:
      'Over 95% ripe cherries are washed, floated to remove defects, and spread thinly on raised drying beds. Turning every 2 hours creates even drying, deep chocolate body, and ripe fruit sweetness prized for Vietnamese Phin.',
    bulletsVi: [
      'Tiết kiệm tối đa nguồn nước sạch tại vùng cao nguyên mùa khô.',
      'Đòi hỏi kiểm soát độ dày lớp phơi nghiêm ngặt tránh lên men quá mức.',
    ],
    bulletsEn: [
      'Minimal freshwater footprint during the dry highland harvest season.',
      'Strict bed-depth discipline prevents over-fermentation or mold.',
    ],
    linkTo: '/journal/phan-biet-natural-honey-va-cbu-washed',
    linkVi: 'Đọc chuyên đề so sánh 3 phương pháp sơ chế',
    linkEn: 'Read the 3-method processing guide',
  },
  {
    id: 'honey',
    vi: 'Chế biến Honey',
    en: 'Honey Process',
    imageKey: 'journal_anaerobic_ferment',
    metricVi: '12–16 ngày · Giữ 80% lớp nhớt',
    metricEn: '12–16 days · 80% Mucilage',
    bodyVi:
      'Sau khi xát vỏ ngoài, hạt thóc còn nguyên lớp chất nhầy tự nhiên (mucilage) giàu đường đơn được phơi trong nhà màng có mái che UV. Kết quả là tách cà phê có độ ngọt mật ong rõ nét, chua dịu dễ chịu và lớp crema sánh mịn khi pha máy.',
    bodyEn:
      'After depulping, parchment beans keep their sugar-rich mucilage while drying inside UV-filtered solar houses—creating honey sweetness, rounded acidity, and velvety espresso crema.',
    bulletsVi: [
      'Gồm các cấp độ Yellow, Red và Black Honey tùy tỷ lệ lớp nhớt giữ lại.',
      'Là cầu nối hoàn hảo giữa độ đậm của Natural và độ sạch của Washed CBU.',
    ],
    bulletsEn: [
      'Ranges across Yellow, Red, and Black Honey depending on retained mucilage.',
      'Bridges the full body of Natural with the clarity of Washed CBU.',
    ],
    linkTo: '/green-coffee',
    linkVi: 'Xem các mã Nhân xanh Honey S16 & S18',
    linkEn: 'Explore Honey S16 & S18 Green SKUs',
  },
  {
    id: 'cbu',
    vi: 'Chế biến Ướt (CBU)',
    en: 'Washed Process (CBU)',
    imageKey: 'journal_cbu_washed',
    metricVi: 'Lên men 18–36h · Độ sạch 96%',
    metricEn: '18–36h Ferment · 96% Clarity',
    bodyVi:
      'CBU là ký hiệu chính thức của ROAR COFFEE cho dòng Chế biến Ướt tiêu chuẩn cao: quả chín được xát vỏ, lên men kiểm soát nhiệt độ và pH, sau đó rửa sạch hoàn toàn lớp nhớt trước khi phơi giàn. Hạt nhân CBU có màu xanh ngọc đồng nhất, ít lỗi và chiết xuất cực sạch.',
    bodyEn:
      'CBU is ROAR COFFEE’s flagship Washed designation: ripe cherries undergo temperature- and pH-monitored fermentation and thorough washing before raised-bed drying, producing emerald-tinted, ultra-clean export lots.',
    bulletsVi: [
      'Nền tảng cốt lõi trong công thức ROAR Signature Reserve (Báo Đen).',
      'Đáp ứng tiêu chuẩn khắt khe cho cả quán Espresso cao cấp lẫn xuất khẩu container.',
    ],
    bulletsEn: [
      'Forms the architectural backbone of ROAR Signature Reserve (Black Panther).',
      'Meets strict QC benchmarks for specialty espresso bars and container exports.',
    ],
    linkTo: '/signature-reserve',
    linkVi: 'Khám phá ROAR Signature Reserve dùng nhân CBU',
    linkEn: 'Explore Signature Reserve crafted with CBU',
  },
  {
    id: 'selection',
    vi: 'Tuyển chọn Nhân xanh',
    en: 'Green Selection',
    imageKey: 'product_green_coffee_beans',
    metricVi: '27 cấu hình · S14 / S16 / S18',
    metricEn: '27 SKUs · S14 / S16 / S18',
    bodyVi:
      'Hệ thống Ma trận 27 cấu hình của ROAR chuẩn hóa 3 dòng hạt (Robusta, Arabica, Culi Peaberry) × 3 cỡ sàng (S14, S16, S18) × 3 sơ chế (Natural, Honey, CBU). Hạt đồng đều kích thước giúp truyền nhiệt đồng nhất trong trống rang, hạn chế cháy cạnh.',
    bodyEn:
      'ROAR’s 27-SKU Matrix standardizes 3 bean lines (Robusta, Arabica, Culi Peaberry) × 3 screen sizes (S14, S16, S18) × 3 processes (Natural, Honey, CBU) so every bean conducts heat evenly inside the roaster.',
    bulletsVi: [
      'Sàng S18 (≥7.1mm) cho hạt lớn đẹp mắt, tối ưu quán Espresso & rang trưng bày.',
      'Hạt Culi (Peaberry) tròn đơn hội tụ toàn bộ dưỡng chất của quả, hương thơm đậm đặc.',
    ],
    bulletsEn: [
      'Screen 18 (≥7.1mm) delivers striking visual uniformity for specialty bars.',
      'Single-seed Culi (Peaberry) concentrates aromatics and caffeine density.',
    ],
    linkTo: '/journal/tieu-chuan-sang-s14-s16-s18-trong-thuong-mai',
    linkVi: 'Tìm hiểu tiêu chuẩn sàng S14, S16, S18',
    linkEn: 'Read Screen S14, S16, S18 standards',
  },
  {
    id: 'roasting',
    vi: 'Khoa học Rang',
    en: 'Roasting Science',
    imageKey: 'journal_roast_degrees',
    metricVi: 'Light · Medium · Medium-Dark',
    metricEn: 'Light · Medium · Medium-Dark',
    bodyVi:
      'Trong 10–13 phút rang, hạt cà phê trải qua 3 pha quyết định: Sấy khô (Drying), Hóa nâu Maillard (hình thành trên 800 hợp chất hương) và Phát triển sau First Crack. ROAR thiết kế riêng đường cong nhiệt cho Robusta dày lực và Arabica thanh tao.',
    bodyEn:
      'Across 10–13 minutes, beans move through Drying, Maillard browning (creating 800+ aromatic compounds), and Post-First-Crack development—each calibrated separately for dense Robusta and delicate Arabica.',
    bulletsVi: [
      'Không cháy dầu khét mặt hạt, giữ vị đắng dịu sô-cô-la và hậu ngọt sâu.',
      'Hỗ trợ rang gia công OEM theo profile vị riêng cho chuỗi quán & doanh nghiệp.',
    ],
    bulletsEn: [
      'Zero scorched surface oil; preserves silky cocoa bitterness and lingering sweetness.',
      'Custom OEM roast profiling available for café chains and hospitality groups.',
    ],
    linkTo: '/journal/light-medium-dark-roast-ba-cap-do-rang-khac-nhau-the-nao',
    linkVi: 'So sánh 3 cấp độ rang Light · Medium · Dark',
    linkEn: 'Compare Light, Medium & Dark roasts',
  },
  {
    id: 'cupping',
    vi: 'Thử nếm (Cupping)',
    en: 'Sensory Cupping',
    imageKey: 'journal_cupping_lab',
    metricVi: 'Chấm điểm mù 4 trục cảm quan',
    metricEn: '4-Axis Blind Sensory Protocol',
    bodyVi:
      'Phòng Lab ROAR thực hiện thử nếm mù định kỳ với tỷ lệ chuẩn 8.25g cà phê / 150ml nước 93°C. Đánh giá độc lập hương khô (Fragrance), hương ướt (Aroma), độ sạch (Clean Cup), thể chất (Body) và hậu vị (Aftertaste) trước khi duyệt xuất kho.',
    bodyEn:
      'ROAR’s cupping lab evaluates blind bowls at 8.25g per 150ml (93°C), scoring dry fragrance, wet aroma, clean cup, body, and aftertaste prior to batch release.',
    bulletsVi: [
      'Phát hiện tức thì mọi sai lệch nhỏ nhất về mùi ẩm, rang sống hay khét.',
      'Dữ liệu cảm quan từng sản phẩm được công khai minh bạch trên từng trang chi tiết.',
    ],
    bulletsEn: [
      'Catches subtle moisture, under-roast, or baked defects before packaging.',
      'Every catalog SKU publishes its full 4-axis sensory chart transparently.',
    ],
    linkTo: '/journal/cupping-cach-chuyen-gia-danh-gia-chat-luong-ca-phe',
    linkVi: 'Xem quy trình Cupping chuyên gia',
    linkEn: 'Read the Q-Grader Cupping protocol',
  },
  {
    id: 'storage',
    vi: 'Bảo quản & Kho vận',
    en: 'Storage & Logistics',
    imageKey: 'journal_green_warehouse',
    metricVi: 'Kho mát 18–24°C · Độ ẩm <60%',
    metricEn: '18–24°C Warehouse · <60% RH',
    bodyVi:
      'Nhân xanh lưu kho trên pallet cách sàn trong bao lót kín khí GrainPro ngăn hút ẩm ngược. Cà phê rang thành phẩm đóng túi màng nhôm 3 lớp tích hợp van 1 chiều xả khí CO₂, giúp giữ hương tươi mới 12 tháng mà không cần chất bảo quản.',
    bodyEn:
      'Green beans rest off-floor in hermetic GrainPro liners to lock water activity; roasted lots ship in triple-layer foil pouches with one-way valves preserving peak freshness for 12 months without preservatives.',
    bulletsVi: [
      'Khuyến nghị bảo quản hộp kín nơi khô ráo, tránh ánh nắng trực tiếp và không cất tủ lạnh.',
      'Mỗi gói đều in ngày rang (Roast Date) rõ ràng và mã QR truy xuất lô sản xuất.',
    ],
    bulletsEn: [
      'Store sealed in a cool, dark cupboard—never refrigerate opened coffee bags.',
      'Every pouch prints its exact Roast Date and QR lot traceability code.',
    ],
    linkTo: '/trace',
    linkVi: 'Tra cứu mã mẻ rang QR trực tuyến',
    linkEn: 'Open QR Roast Batch Tracker',
  },
];

export const FarmToCupExperience: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { cmsPages } = useStore();
  const [activeTopic, setActiveTopic] = useState(0);
  const page = cmsPages['farm-to-cup'];

  const eyebrow =
    (lang === 'vi' ? page?.eyebrow_vi : page?.eyebrow_en) ||
    t('Từ Nông Trại Đến Tách Cà Phê', 'From Farm to Cup');
  const title =
    (lang === 'vi' ? page?.title_vi : page?.title_en) ||
    t('Hành Trình 8 Giai Đoạn Kiến Tạo Chuẩn Mực ROAR COFFEE', 'Eight Disciplined Stages of ROAR COFFEE Craft');
  const body =
    (lang === 'vi' ? page?.body_vi : page?.body_en) ||
    t(
      'Minh bạch từng mắt xích từ vùng đất đỏ bazan Tây Nguyên, thu hái chín đỏ trên 95%, sơ chế chuẩn hóa Natural · Honey · CBU, phân sàng S14–S18 đến mẻ rang mộc 100% và tách cà phê đậm bản lĩnh mỗi ngày.',
      'Full chain transparency from volcanic highland farms and ≥95% ripe hand-harvesting through Natural, Honey, and CBU processing, S14–S18 grading, 100% pure roasting, and calibrated daily extraction.'
    );

  // Merge any CMS-edited stage text cleanly with our enriched photography, specs, and interlinks
  const stages = STAGE_ENRICHMENTS.map((meta, idx) => {
    const cmsSec = page?.sections?.[idx];
    return {
      ...meta,
      title_vi: cmsSec?.title_vi || meta.title_vi,
      title_en: cmsSec?.title_en || meta.title_en,
      body_vi: cmsSec?.body_vi || meta.body_vi,
      body_en: cmsSec?.body_en || meta.body_en,
    };
  });

  const currentTopic = DEEP_TOPICS[activeTopic];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12 sm:space-y-16">
      {/* 1. EDITORIAL HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-[#092116] text-[#F8F5EF] border border-[#C6A667]/25 shadow-xl">
        <div className="absolute inset-0">
          <MediaImage
            imageKey={page?.hero_image_key || 'hero_highland_harvest_banner'}
            alt={t('Thu hoạch cà phê vùng cao nguyên Tây Nguyên', 'Vietnamese highland coffee harvest')}
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061810] via-[#082016]/90 to-[#082016]/55" />
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-px bg-[#C6A667]" />
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#C6A667]">
                  {eyebrow}
                </p>
              </div>
              <AdminPageEditLink slug="farm-to-cup" />
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-white">
              {title}
            </h1>

            <p className="text-sm sm:text-base text-[#F8F5EF]/80 leading-relaxed max-w-2xl">
              {body}
            </p>

            {/* Direct Ecosystem Action Links */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={localePath('/green-coffee')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6A667] hover:bg-[#D6B778] text-[#111111] font-bold text-xs sm:text-sm transition"
              >
                <span>{t('Ma trận 27 mã Nhân xanh', '27 Green Coffee Matrix')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={localePath('/origins')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-semibold text-xs sm:text-sm transition"
              >
                <Compass className="w-4 h-4 text-[#C6A667]" />
                <span>{t('Bản đồ 10 vùng trồng', '10 Regions Map')}</span>
              </Link>
              <Link
                to={localePath('/trace')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-semibold text-xs sm:text-sm transition"
              >
                <QrCode className="w-4 h-4 text-emerald-300" />
                <span>{t('Truy xuất mẻ rang QR', 'Trace Roast Batch')}</span>
              </Link>
            </div>
          </div>

          {/* Right Framed Secondary Visual + Verified Quality Metrics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-[#C6A667]/35 shadow-2xl">
              <MediaImage
                imageKey="origin_central_highlands"
                alt={t('Vùng nguyên liệu Tây Nguyên ROAR COFFEE', 'Central Highlands ROAR COFFEE terroir')}
                className="w-full h-full object-cover"
                brandMark="bottom-right"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 pt-1">
              {[
                { k: '10', lVi: 'Vùng trồng Việt Nam', lEn: 'Vietnam Origins' },
                { k: '≥95%', lVi: 'Tỷ lệ quả chín đỏ', lEn: 'Ripe Red Cherries' },
                { k: '27 SKU', lVi: 'Chuẩn S14 · S16 · S18', lEn: 'S14 · S16 · S18 Matrix' },
                { k: '100%', lVi: 'Rang mộc không phụ gia', lEn: 'Pure Additive-Free' },
              ].map((stat) => (
                <div
                  key={stat.k}
                  className="rounded-xl bg-white/6 border border-white/10 px-3.5 py-2.5 backdrop-blur-xs"
                >
                  <div className="font-mono text-lg font-extrabold text-[#FDE68A] tabular-nums">{stat.k}</div>
                  <div className="text-[11px] text-[#F8F5EF]/75">{t(stat.lVi, stat.lEn)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUICK-JUMP 8-STAGE NAVIGATOR BAR */}
      <nav aria-label={t('Điều hướng 8 giai đoạn', '8-Stage Navigation')} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667]">
              {t('Chuỗi giá trị khép kín', 'Closed-Loop Value Chain')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] dark:text-[#F1EFEA]">
              {t('Chi Tiết 8 Bước Từ Vườn Đồi Đến Tách Cà Phê', '8 Illustrated Stages From Farm To Cup')}
            </h2>
          </div>
          <Link
            to={localePath('/brewing')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline"
          >
            <span>{t('Đi thẳng tới Công thức Pha chế', 'Jump to Brewing Recipes')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {stages.map((s) => (
            <a
              key={s.step}
              href={`#stage-${s.step}`}
              className="group rounded-xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] px-3 py-2.5 hover:border-[#00552B] dark:hover:border-[#C6A667] transition flex flex-col justify-between"
            >
              <span className="font-mono text-xs font-extrabold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                {s.step}
              </span>
              <span className="mt-1 text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] line-clamp-2 group-hover:text-[#00552B] dark:group-hover:text-[#FDE68A]">
                {lang === 'vi' ? s.phaseVi : s.phaseEn}
              </span>
            </a>
          ))}
        </div>
      </nav>

      {/* 3. ILLUSTRATED ALTERNATING 8-STAGE STORYLINE */}
      <div className="space-y-6 sm:space-y-8">
        {stages.map((s, idx) => {
          const reverse = idx % 2 === 1;
          return (
            <article
              key={s.step}
              id={`stage-${s.step}`}
              className="scroll-mt-24 rounded-2xl overflow-hidden bg-white dark:bg-[#14201A] border border-[#202020]/10 dark:border-white/10 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Editorial Photo Side */}
                <div
                  className={`lg:col-span-5 relative min-h-[240px] sm:min-h-[290px] bg-[#0B2117] ${
                    reverse ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <MediaImage
                    imageKey={s.imageKey}
                    alt={lang === 'vi' ? s.title_vi : s.title_en}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-[#092116]/90 text-[#FDE68A] border border-[#C6A667]/45 tabular-nums">
                      {s.step} / 08
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-black/55 text-white/90 backdrop-blur-xs">
                      {t(s.phaseVi, s.phaseEn)}
                    </span>
                  </div>
                  <p className="absolute bottom-3.5 inset-x-4 text-xs text-white/90 leading-snug">
                    {t(s.captionVi, s.captionEn)}
                  </p>
                </div>

                {/* Rich Technical & Interlinked Narrative Side */}
                <div
                  className={`lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-5 ${
                    reverse ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-xl sm:text-2xl font-bold text-[#003D25] dark:text-[#FDE68A] tracking-tight">
                        {lang === 'vi' ? s.title_vi : s.title_en}
                      </h3>
                      <p className="text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed">
                        {lang === 'vi' ? s.body_vi : s.body_en}
                      </p>
                    </div>

                    {/* 3 Technical Control Parameters */}
                    <div className="grid grid-cols-3 gap-2.5 py-3 border-y border-[#202020]/10 dark:border-white/10">
                      {s.specs.map((sp) => (
                        <div key={sp.labelEn}>
                          <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#202020]/55 dark:text-[#F1EFEA]/55">
                            {t(sp.labelVi, sp.labelEn)}
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-[#202020] dark:text-white mt-0.5 tabular-nums">
                            {t(sp.valueVi, sp.valueEn)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quality Checkpoints */}
                    <ul className="space-y-1.5">
                      {(lang === 'vi' ? s.checkpointsVi : s.checkpointsEn).map((cp, cpIdx) => (
                        <li
                          key={cpIdx}
                          className="flex items-start gap-2 text-xs sm:text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#00552B] dark:text-emerald-400 mt-0.5" />
                          <span>{cp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Contextual Interlinks */}
                  <div className="pt-3 border-t border-[#202020]/8 dark:border-white/10 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#202020]/50 dark:text-[#F1EFEA]/50 mr-1">
                      {t('Tìm hiểu thêm:', 'Explore deeper:')}
                    </span>
                    {s.links.map((lnk) => (
                      <Link
                        key={lnk.to}
                        to={localePath(lnk.to)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          lnk.kind === 'route'
                            ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#FDE68A] hover:bg-[#00552B] hover:text-white dark:hover:bg-[#C6A667] dark:hover:text-[#111111]'
                            : 'bg-[#F8F5EF] dark:bg-white/6 text-[#202020]/85 dark:text-[#F1EFEA]/85 border border-[#202020]/10 dark:border-white/10 hover:border-[#00552B] dark:hover:border-[#C6A667]'
                        }`}
                      >
                        {lnk.kind === 'journal' ? (
                          <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{t(lnk.labelVi, lnk.labelEn)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* 4. VISUAL 3-METHOD COMPARISON: NATURAL vs HONEY vs WASHED (CBU) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667]">
              {t('So sánh trực quan 3 phương pháp sơ chế', 'Visual Post-Harvest Comparison')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] dark:text-[#F1EFEA] mt-1">
              {t('Natural · Honey · Washed (CBU) Khác Nhau Thế Nào Trong Ly Cà Phê?', 'How Natural, Honey & Washed (CBU) Shape Your Cup')}
            </h2>
          </div>
          <Link
            to={localePath('/green-coffee')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline"
          >
            <span>{t('Mở Ma trận 27 mã Nhân xanh', 'Open 27-SKU Green Matrix')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROCESS_CARDS.map((p) => (
            <div
              key={p.code}
              className="rounded-2xl overflow-hidden bg-white dark:bg-[#14201A] border border-[#202020]/10 dark:border-white/10 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="relative aspect-[16/10] bg-[#0B2117]">
                  <MediaImage
                    imageKey={p.imageKey}
                    alt={t(p.nameVi, p.nameEn)}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-[#092116]/90 text-[#FDE68A] border border-[#C6A667]/40">
                    {p.code}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 text-xs font-medium text-white/90">
                    {t(p.durationVi, p.durationEn)}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#003D25] dark:text-[#FDE68A]">
                      {t(p.nameVi, p.nameEn)}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#202020]/78 dark:text-[#F1EFEA]/78 leading-relaxed">
                      {t(p.summaryVi, p.summaryEn)}
                    </p>
                  </div>

                  {/* Sensory Profile Bars */}
                  <div className="space-y-2 pt-1">
                    {[
                      { lVi: 'Thể chất (Body)', lEn: 'Body', v: p.body },
                      { lVi: 'Độ ngọt (Sweetness)', lEn: 'Sweetness', v: p.sweetness },
                      { lVi: 'Độ sạch (Clarity)', lEn: 'Clarity', v: p.clarity },
                    ].map((bar) => (
                      <div key={bar.lEn} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-[#202020]/75 dark:text-[#F1EFEA]/75">
                          <span>{t(bar.lVi, bar.lEn)}</span>
                          <span className="font-mono tabular-nums">{bar.v}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#00552B] to-[#C6A667]"
                            style={{ width: `${bar.v}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#F8F5EF] dark:bg-black/25 border-t border-[#202020]/8 dark:border-white/10 space-y-1">
                <div className="text-[11px] font-semibold text-[#00552B] dark:text-[#C6A667]">
                  {t(p.notesVi, p.notesEn)}
                </div>
                <div className="text-[11px] text-[#202020]/70 dark:text-[#F1EFEA]/70">
                  {t('Phù hợp:', 'Best for:')} {t(p.bestForVi, p.bestForEn)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. INTERACTIVE ILLUSTRATED TECHNICAL DEEP-DIVE LAB */}
      <section className="rounded-3xl bg-white dark:bg-[#14201A] border border-[#202020]/10 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667]">
              {t('Thư viện kỹ thuật ROAR', 'ROAR Technical Library')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] dark:text-[#F1EFEA] mt-1">
              {t('Chuyên Đề Sơ Chế, Rang Xay, Cupping & Bảo Quản', 'Processing, Roasting, Cupping & Storage Deep Dive')}
            </h2>
          </div>
          <Link
            to={localePath('/journal')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline"
          >
            <BookOpen className="w-4 h-4" />
            <span>{t('Xem trọn bộ Tạp chí Cà phê', 'Browse Full Coffee Journal')}</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEEP_TOPICS.map((tp, idx) => (
            <button
              key={tp.id}
              type="button"
              onClick={() => setActiveTopic(idx)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                activeTopic === idx
                  ? 'bg-[#00552B] text-white shadow-sm'
                  : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:text-[#00552B] dark:hover:text-[#FDE68A]'
              }`}
            >
              {t(tp.vi, tp.en)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 overflow-hidden">
          <div className="lg:col-span-5 relative min-h-[220px] bg-[#0B2117]">
            <MediaImage
              imageKey={currentTopic.imageKey}
              alt={t(currentTopic.vi, currentTopic.en)}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-[#092116]/90 border border-[#C6A667]/40 text-xs font-mono font-bold text-[#FDE68A]">
              {t(currentTopic.metricVi, currentTopic.metricEn)}
            </div>
          </div>

          <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="text-xl font-bold text-[#003D25] dark:text-[#FDE68A]">
                {t(currentTopic.vi, currentTopic.en)}
              </h3>
              <p className="text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85 leading-relaxed">
                {t(currentTopic.bodyVi, currentTopic.bodyEn)}
              </p>
              <ul className="space-y-2 pt-1">
                {(lang === 'vi' ? currentTopic.bulletsVi : currentTopic.bulletsEn).map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#00552B] dark:text-emerald-400 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <Link
                to={localePath(currentTopic.linkTo)}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#00552B] dark:text-[#C6A667] hover:underline"
              >
                <span>{t(currentTopic.linkVi, currentTopic.linkEn)}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CONNECTED ROAR ECOSYSTEM INTERLINK HUB */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667]">
              {t('Tiếp nối hành trình cùng ROAR COFFEE', 'Continue Your ROAR Journey')}
            </p>
            <h2 className="text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] mt-0.5">
              {t('Khám Phá Hệ Sinh Thái Dữ Liệu, Sản Phẩm & Đối Tác', 'Explore Origins, Market Data, Traceability & B2B')}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              to: '/origins',
              icon: Compass,
              img: 'origin_central_highlands',
              titleVi: 'Bản đồ 10 Vùng Trồng',
              titleEn: '10 Vietnam Coffee Regions',
              descVi: 'Xem vệ tinh & đặc tính hương vị từ Sơn La, Khe Sanh đến Đắk Lắk, Cầu Đất.',
              descEn: 'Interactive satellite & flavor map from Sơn La to Đắk Lắk and Cầu Đất.',
            },
            {
              to: '/gia-thi-truong',
              icon: TrendingUp,
              img: 'journal_commodity_exchange',
              titleVi: 'Giá Thị Trường London & NY',
              titleEn: 'Live London & NY Prices',
              descVi: 'Theo dõi trực tiếp biểu đồ sàn Robusta London, Arabica New York & giá Tây Nguyên.',
              descEn: 'Track live Robusta London, Arabica New York & Vietnam farmgate pricing.',
            },
            {
              to: '/brewing',
              icon: Flame,
              img: 'journal_espresso_crema',
              titleVi: 'Máy Tính & Cẩm Nang Pha',
              titleEn: 'Brewing Guide & Calculator',
              descVi: 'Tự tính gam bột, lượng nước, nhiệt độ cho Phin, Espresso, V60 & Cold Brew.',
              descEn: 'Dial exact grams, water & temperature for Phin, Espresso, V60 & Cold Brew.',
            },
            {
              to: '/oem-export',
              icon: Award,
              img: 'journal_traceability_lot',
              titleVi: 'Gia Công OEM & Xuất Khẩu',
              titleEn: 'OEM Roasting & Export B2B',
              descVi: 'Cung ứng nhân xanh 30kg–1.000kg, rang gia công thương hiệu riêng & chuẩn COA.',
              descEn: '30kg–1,000kg green lots, private-label OEM roasting & export COA support.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={localePath(card.to)}
                className="group rounded-2xl overflow-hidden bg-white dark:bg-[#14201A] border border-[#202020]/10 dark:border-white/10 hover:border-[#00552B] dark:hover:border-[#C6A667] transition flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#0B2117]">
                    <MediaImage
                      imageKey={card.img}
                      alt={t(card.titleVi, card.titleEn)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-3 w-8 h-8 rounded-lg bg-[#092116]/90 border border-[#C6A667]/40 text-[#FDE68A] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="text-base font-bold text-[#202020] dark:text-[#F1EFEA] group-hover:text-[#00552B] dark:group-hover:text-[#FDE68A] transition-colors">
                      {t(card.titleVi, card.titleEn)}
                    </h3>
                    <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-relaxed">
                      {t(card.descVi, card.descEn)}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#00552B] dark:text-[#C6A667]">
                  <span>{t('Khám phá ngay', 'Explore now')}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
