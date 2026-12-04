import type { Lang } from '../i18n/I18nContext';
import { stripLocalePrefix } from '../i18n/I18nContext';

interface RouteSeoMeta {
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  noIndex?: boolean;
}

const DEFAULT_SEO: RouteSeoMeta = {
  titleVi: 'ROAR COFFEE® — Khơi Bản Lĩnh. Đậm Chất Riêng. | Cà Phê Việt Nam',
  titleEn: 'ROAR COFFEE® — Igniting Courage. Defining Character. | Vietnam Coffee',
  descVi:
    'ROAR COFFEE — Thương hiệu cà phê Việt Nam cao cấp: Cà phê rang xay, 27 SKUs nhân xanh S14/S16/S18 (Natural, Honey, CBU Washed), Hòa tan & B2B Export.',
  descEn:
    'ROAR COFFEE — Distinctive Vietnamese coffee brand: roasted blends, 27-SKU green coffee matrix (NAT, HON, CBU), instant coffee, gift vouchers & B2B export.',
};

const STATIC_ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': DEFAULT_SEO,
  '/shop': {
    titleVi: 'Cửa Hàng Cà Phê Chính Thức | ROAR COFFEE®',
    titleEn: 'Official Coffee Storefront | ROAR COFFEE®',
    descVi:
      'Khám phá trọn bộ cà phê rang xay, cà phê hạt rang 5 mức giá kg, cà phê nhân xanh B2B, hòa tan Silver/Gold và Gift Voucher ROAR COFFEE.',
    descEn:
      'Shop roasted ground coffee, 5-tier volume roasted beans, B2B green coffee, instant collections, and ROAR digital gift vouchers.',
  },
  '/coffee/roasted': {
    titleVi: 'Cà Phê Rang Xay & Phối Trộn 8 Linh Vật Bản Sắc | ROAR COFFEE®',
    titleEn: 'Roasted Coffee & Eight Personalities Blends | ROAR COFFEE®',
    descVi:
      'Tuyển chọn Robusta House Blend, Arabica Selection, Espresso và Espresso Gold rang mộc theo 8 linh vật bản sắc ROAR COFFEE.',
    descEn:
      'Explore Robusta House Blend, Arabica Selection, Espresso and Espresso Gold freshly roasted for Vietnam brewing rituals.',
  },
  '/category/roasted-coffee': {
    titleVi: 'Cà Phê Rang Xay & Phối Trộn 8 Linh Vật Bản Sắc | ROAR COFFEE®',
    titleEn: 'Roasted Coffee & Eight Personalities Blends | ROAR COFFEE®',
    descVi:
      'Tuyển chọn Robusta House Blend, Arabica Selection, Espresso và Espresso Gold rang mộc theo 8 linh vật bản sắc ROAR COFFEE.',
    descEn:
      'Explore Robusta House Blend, Arabica Selection, Espresso and Espresso Gold freshly roasted for Vietnam brewing rituals.',
  },
  '/coffee/roasted-beans': {
    titleVi: 'Cà Phê Hạt Rang Giá Theo Kg (5 Mức Sản Lượng) | ROAR COFFEE®',
    titleEn: 'Roasted Coffee Beans (5-Tier Kg Volume Pricing) | ROAR COFFEE®',
    descVi:
      'Bảng giá sỉ & lẻ cà phê hạt rang Robusta, Arabica và Espresso nguyên chất theo 5 nấc sản lượng từ 1kg đến ≥100kg cho quán và văn phòng.',
    descEn:
      '5-tier volume kg pricing (1kg to ≥100kg) on fresh roasted whole beans for cafes, HORECA partners, and offices.',
  },
  '/category/roasted-beans': {
    titleVi: 'Cà Phê Hạt Rang Giá Theo Kg (5 Mức Sản Lượng) | ROAR COFFEE®',
    titleEn: 'Roasted Coffee Beans (5-Tier Kg Volume Pricing) | ROAR COFFEE®',
    descVi:
      'Bảng giá sỉ & lẻ cà phê hạt rang Robusta, Arabica và Espresso nguyên chất theo 5 nấc sản lượng từ 1kg đến ≥100kg cho quán và văn phòng.',
    descEn:
      '5-tier volume kg pricing (1kg to ≥100kg) on fresh roasted whole beans for cafes, HORECA partners, and offices.',
  },
  '/coffee/green-coffee': {
    titleVi: 'Cà Phê Nhân Xanh Cao Nguyên B2B | ROAR COFFEE®',
    titleEn: 'Vietnamese Green Coffee Beans B2B Catalog | ROAR COFFEE®',
    descVi:
      'Nguồn cung cà phê nhân xanh Robusta, Arabica, Culi sàng S14, S16, S18 sơ chế Natural, Honey và Washed CBU chuẩn COA.',
    descEn:
      'Commercial green coffee beans across Robusta, Arabica, and Culi in S14/S16/S18 grades and NAT/HON/CBU processing.',
  },
  '/category/green-coffee': {
    titleVi: 'Cà Phê Nhân Xanh Cao Nguyên B2B | ROAR COFFEE®',
    titleEn: 'Vietnamese Green Coffee Beans B2B Catalog | ROAR COFFEE®',
    descVi:
      'Nguồn cung cà phê nhân xanh Robusta, Arabica, Culi sàng S14, S16, S18 sơ chế Natural, Honey và Washed CBU chuẩn COA.',
    descEn:
      'Commercial green coffee beans across Robusta, Arabica, and Culi in S14/S16/S18 grades and NAT/HON/CBU processing.',
  },
  '/coffee/green-beans': {
    titleVi: 'Ma Trận 27 SKUs Cà Phê Nhân Xanh Xuất Khẩu | ROAR COFFEE®',
    titleEn: '27-SKU Green Coffee Export Matrix | ROAR COFFEE®',
    descVi:
      'Tra cứu và xuất báo giá 27 cấu hình cà phê nhân xanh Việt Nam (3 dòng hạt × 3 cỡ sàng × 3 phương pháp sơ chế) đóng bao 30–1000kg.',
    descEn:
      'Inspect specs, request samples, and export quotes for 27 standardized Vietnamese green coffee lots (S14–S18, NAT/HON/CBU).',
  },
  '/green-coffee': {
    titleVi: 'Ma Trận 27 SKUs Cà Phê Nhân Xanh Xuất Khẩu | ROAR COFFEE®',
    titleEn: '27-SKU Green Coffee Export Matrix | ROAR COFFEE®',
    descVi:
      'Tra cứu và xuất báo giá 27 cấu hình cà phê nhân xanh Việt Nam (3 dòng hạt × 3 cỡ sàng × 3 phương pháp sơ chế) đóng bao 30–1000kg.',
    descEn:
      'Inspect specs, request samples, and export quotes for 27 standardized Vietnamese green coffee lots (S14–S18, NAT/HON/CBU).',
  },
  '/coffee/ca-phe-phin-giay': {
    titleVi: 'Cà Phê Phin Giấy ROAR Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    titleEn: 'Drip Bag Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    descVi:
      'Cà phê rang xay trong phin giấy có quai gài miệng ly. Mỗi phin được bọc kín riêng. Chọn hộp 10 phin để thử gu hoặc túi zip 30 phin để pha hằng ngày.',
    descEn:
      'Ground coffee in a paper filter that hooks onto your cup. Each drip bag is individually sealed. Choose a box of 10 to find your favorite or a zip pouch of 30 for everyday brewing.',
  },
  '/category/ca-phe-phin-giay': {
    titleVi: 'Cà Phê Phin Giấy ROAR Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    titleEn: 'Drip Bag Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    descVi:
      'Cà phê rang xay trong phin giấy có quai gài miệng ly. Mỗi phin được bọc kín riêng. Chọn hộp 10 phin để thử gu hoặc túi zip 30 phin để pha hằng ngày.',
    descEn:
      'Ground coffee in a paper filter that hooks onto your cup. Each drip bag is individually sealed. Choose a box of 10 to find your favorite or a zip pouch of 30 for everyday brewing.',
  },
  '/coffee/drip-bag': {
    titleVi: 'Cà Phê Phin Giấy ROAR Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    titleEn: 'Drip Bag Coffee — Đậm Vị, Gu Việt, Vị Thanh | ROAR COFFEE®',
    descVi:
      'Cà phê rang xay trong phin giấy có quai gài miệng ly. Mỗi phin được bọc kín riêng. Chọn hộp 10 phin để thử gu hoặc túi zip 30 phin để pha hằng ngày.',
    descEn:
      'Ground coffee in a paper filter that hooks onto your cup. Each drip bag is individually sealed. Choose a box of 10 to find your favorite or a zip pouch of 30 for everyday brewing.',
  },
  '/coffee/hat-do-an-nhe-cacao': {
    titleVi: 'Hạt, Đồ ăn nhẹ & Cacao — 22 Sản Phẩm | ROAR COFFEE®',
    titleEn: 'Nuts, Snacks & Cacao — 22 Curated Items | ROAR COFFEE®',
    descVi:
      'Khám phá danh mục Hạt, Đồ ăn nhẹ & Cacao tại ROAR Coffee gồm Hạt dinh dưỡng, Trái cây sấy, Granola & Bánh hạt và Bột cacao pha chế với đầy đủ quy cách đóng gói.',
    descEn:
      'Explore Nuts, Snacks & Cacao at ROAR Coffee featuring Nuts, Dried Fruit, Granola & Nut Snacks, and Cacao Powder in two convenient pack sizes.',
  },
  '/category/hat-do-an-nhe-cacao': {
    titleVi: 'Hạt, Đồ ăn nhẹ & Cacao — 22 Sản Phẩm | ROAR COFFEE®',
    titleEn: 'Nuts, Snacks & Cacao — 22 Curated Items | ROAR COFFEE®',
    descVi:
      'Khám phá danh mục Hạt, Đồ ăn nhẹ & Cacao tại ROAR Coffee gồm Hạt dinh dưỡng, Trái cây sấy, Granola & Bánh hạt và Bột cacao pha chế với đầy đủ quy cách đóng gói.',
    descEn:
      'Explore Nuts, Snacks & Cacao at ROAR Coffee featuring Nuts, Dried Fruit, Granola & Nut Snacks, and Cacao Powder in two convenient pack sizes.',
  },
  '/hat-do-an-nhe-cacao': {
    titleVi: 'Hạt, Đồ ăn nhẹ & Cacao — 22 Sản Phẩm | ROAR COFFEE®',
    titleEn: 'Nuts, Snacks & Cacao — 22 Curated Items | ROAR COFFEE®',
    descVi:
      'Khám phá danh mục Hạt, Đồ ăn nhẹ & Cacao tại ROAR Coffee gồm Hạt dinh dưỡng, Trái cây sấy, Granola & Bánh hạt và Bột cacao pha chế với đầy đủ quy cách đóng gói.',
    descEn:
      'Explore Nuts, Snacks & Cacao at ROAR Coffee featuring Nuts, Dried Fruit, Granola & Nut Snacks, and Cacao Powder in two convenient pack sizes.',
  },
  '/coffee/instant': {
    titleVi: 'Cà Phê Hòa Tan Silver & Gold | ROAR COFFEE®',
    titleEn: 'ROAR Instant Coffee — Silver & Gold | ROAR COFFEE®',
    descVi:
      'Giải pháp cà phê hòa tan tiện lợi giữ trọn hậu vị Robusta & Arabica Việt Nam: dòng Silver đậm đà và Gold êm thanh.',
    descEn:
      'Convenient Silver & Gold instant coffee sachets crafted for rich Vietnamese character anytime, anywhere.',
  },
  '/category/instant': {
    titleVi: 'Cà Phê Hòa Tan Silver & Gold | ROAR COFFEE®',
    titleEn: 'ROAR Instant Coffee — Silver & Gold | ROAR COFFEE®',
    descVi:
      'Giải pháp cà phê hòa tan tiện lợi giữ trọn hậu vị Robusta & Arabica Việt Nam: dòng Silver đậm đà và Gold êm thanh.',
    descEn:
      'Convenient Silver & Gold instant coffee sachets crafted for rich Vietnamese character anytime, anywhere.',
  },
  '/coffee/pepper': {
    titleVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên Nguyên Chất | ROAR COFFEE®',
    titleEn: 'Highland Black & White Pepper Jars & Grinders | ROAR COFFEE®',
    descVi:
      'Đặc sản Tiêu Đen Xay 45g/90g, Tiêu Đen Sọ 45g/90g và Tiêu Hạt Cối Xay 70g tuyển chọn từ nông trại đất đỏ bazan Tây Nguyên.',
    descEn:
      'Pure Central Highlands black & white pepper jars (45g/90g) and 70g built-in grinder bottles sourced from Dak Lak & Gia Lai.',
  },
  '/category/pepper': {
    titleVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên Nguyên Chất | ROAR COFFEE®',
    titleEn: 'Highland Black & White Pepper Jars & Grinders | ROAR COFFEE®',
    descVi:
      'Đặc sản Tiêu Đen Xay 45g/90g, Tiêu Đen Sọ 45g/90g và Tiêu Hạt Cối Xay 70g tuyển chọn từ nông trại đất đỏ bazan Tây Nguyên.',
    descEn:
      'Pure Central Highlands black & white pepper jars (45g/90g) and 70g built-in grinder bottles sourced from Dak Lak & Gia Lai.',
  },
  '/pepper': {
    titleVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên Nguyên Chất | ROAR COFFEE®',
    titleEn: 'Highland Black & White Pepper Jars & Grinders | ROAR COFFEE®',
    descVi:
      'Đặc sản Tiêu Đen Xay 45g/90g, Tiêu Đen Sọ 45g/90g và Tiêu Hạt Cối Xay 70g tuyển chọn từ nông trại đất đỏ bazan Tây Nguyên.',
    descEn:
      'Pure Central Highlands black & white pepper jars (45g/90g) and 70g built-in grinder bottles sourced from Dak Lak & Gia Lai.',
  },
  '/coffee/gift-vouchers': {
    titleVi: 'Thẻ Quà Tặng Điện Tử ROAR E-Voucher | ROAR COFFEE®',
    titleEn: 'ROAR Digital Gift E-Vouchers | ROAR COFFEE®',
    descVi:
      'Gửi tặng E-Voucher cà phê ROAR qua Email hoặc SMS/Zalo với lời chúc riêng và mã sử dụng trừ trực tiếp khi thanh toán.',
    descEn:
      'Send instant ROAR coffee gift vouchers via Email or SMS/Zalo with personalized messages and direct checkout redemption.',
  },
  '/category/gift-vouchers': {
    titleVi: 'Thẻ Quà Tặng Điện Tử ROAR E-Voucher | ROAR COFFEE®',
    titleEn: 'ROAR Digital Gift E-Vouchers | ROAR COFFEE®',
    descVi:
      'Gửi tặng E-Voucher cà phê ROAR qua Email hoặc SMS/Zalo với lời chúc riêng và mã sử dụng trừ trực tiếp khi thanh toán.',
    descEn:
      'Send instant ROAR coffee gift vouchers via Email or SMS/Zalo with personalized messages and direct checkout redemption.',
  },
  '/about': {
    titleVi: 'Về ROAR COFFEE® — Câu Chuyện Thương Hiệu & Brand DNA R – O – A – R',
    titleEn: 'About ROAR COFFEE® — Brand Story & R – O – A – R Brand DNA',
    descVi:
      'Tìm hiểu ý nghĩa RO (Robusta) + AR (Arabica) = ROAR, 4 trụ cột Brand DNA R – O – A – R (Roots, Originality, Artistry, Refinement) và hành trình nâng tầm cà phê Việt Nam.',
    descEn:
      'Discover RO (Robusta) + AR (Arabica) = ROAR, our four R – O – A – R Brand DNA pillars (Roots, Originality, Artistry, Refinement), and Vietnamese coffee craft.',
  },
  '/personalities': {
    titleVi: '8 Linh Vật Bản Sắc ROAR COFFEE® | Chọn Gu Cà Phê Của Bạn',
    titleEn: 'Eight ROAR Coffee Personalities | Find Your Flavor Profile',
    descVi:
      'Khám phá 8 linh vật bản sắc từ Hổ đậm bản lĩnh, Sư tử chuẩn Phin, Cáo Espresso, Đại bàng Gold đến Song Đỉnh Báo Đen & Rồng Thăng Long.',
    descEn:
      'Explore the eight signature flavor archetypes from bold Tiger and Lion Phin blends to Eagle Gold, Black Panther & Imperial Dragon.',
  },
  '/origins': {
    titleVi: 'Bản Đồ 10+ Vùng Nguyên Liệu Cà Phê Việt Nam | ROAR COFFEE®',
    titleEn: '10+ Vietnamese Highland Coffee Origins Map | ROAR COFFEE®',
    descVi:
      'Bản đồ tương tác vùng trồng Robusta Tây Nguyên và Arabica Cầu Đất, Sơn La, Khe Sanh với thông số độ cao và niên vụ.',
    descEn:
      'Interactive highland origin map covering Buon Ma Thuot, Dak Nong, Cau Dat 1,500m, Son La and Khe Sanh.',
  },
  '/regions': {
    titleVi: 'Bản Đồ 10+ Vùng Nguyên Liệu Cà Phê Việt Nam | ROAR COFFEE®',
    titleEn: '10+ Vietnamese Highland Coffee Origins Map | ROAR COFFEE®',
    descVi:
      'Bản đồ tương tác vùng trồng Robusta Tây Nguyên và Arabica Cầu Đất, Sơn La, Khe Sanh với thông số độ cao và niên vụ.',
    descEn:
      'Interactive highland origin map covering Buon Ma Thuot, Dak Nong, Cau Dat 1,500m, Son La and Khe Sanh.',
  },
  '/farm-to-cup': {
    titleVi: 'Quy Trình Từ Nông Trại Đến Tách Cà Phê & Chuẩn COA | ROAR COFFEE®',
    titleEn: 'From Farm to Cup Traceability & Quality Control | ROAR COFFEE®',
    descVi:
      'Kiểm soát chất lượng từ thu hái chín đỏ, sơ chế Natural/Honey/CBU Washed, kiểm ẩm ≤12.5% đến rang mộc chuẩn COA.',
    descEn:
      'Full traceability from ripe cherry harvesting and NAT/HON/CBU processing to moisture COA verification and small-batch roasting.',
  },
  '/quality': {
    titleVi: 'Tiêu Chuẩn Chất Lượng Rang Mộc & COA | ROAR COFFEE®',
    titleEn: 'COA Quality Control & Pure Roasting Standards | ROAR COFFEE®',
    descVi:
      'Cam kết 100% cà phê rang mộc không tẩm ướp, kiểm nghiệm độ ẩm ≤12.5%, sàng lọc tạp chất và công bố COA theo từng lô.',
    descEn:
      'Pure roast commitment with zero flavorings, ≤12.5% moisture verification, screen grading and lot-level COA transparency.',
  },
  '/signature-reserve': {
    titleVi: 'ROAR Signature Reserve — Lô Đặc Sản Giới Hạn | ROAR COFFEE®',
    titleEn: 'ROAR Signature Reserve — Limited Micro-Lot Collection | ROAR COFFEE®',
    descVi:
      'Bộ sưu tập cà phê đặc sản tuyển chọn theo mùa vụ cao nguyên và dòng Báo Đen Signature Reserve dành cho người sành cà phê.',
    descEn:
      'Curated limited highland micro-lots and the flagship Black Panther Signature Reserve collection.',
  },
  '/brewing': {
    titleVi: 'Hướng Dẫn Pha Chế Phin, Espresso & Pour-Over | ROAR COFFEE®',
    titleEn: 'Phin, Espresso & Pour-Over Brewing Guide | ROAR COFFEE®',
    descVi:
      'Công thức tỷ lệ, nhiệt độ nước và cỡ xay chuẩn cho Phin Việt Nam, máy Espresso, Cold Brew và V60 cùng ROAR COFFEE.',
    descEn:
      'Dial-in brew ratios, grind guidance, and water temperatures for Vietnamese Phin, Espresso, Cold Brew, and Pour-Over.',
  },
  '/brewing-handbook': {
    titleVi: 'Cẩm Nang Pha Chế Cà Phê (15 Bài Chuyên Sâu) | ROAR COFFEE®',
    titleEn: '15-Chapter Coffee Brewing Handbook | ROAR COFFEE®',
    descVi:
      'Thư viện 15 bài hướng dẫn kỹ thuật chiết xuất Phin, Espresso, Moka, Pour-over, Cold Brew và quản lý chất lượng nước pha cà phê.',
    descEn:
      'In-depth 15-chapter extraction library covering Phin, Espresso, Moka Pot, V60, Cold Brew and barista water chemistry.',
  },
  '/cam-nang-pha-che': {
    titleVi: 'Cẩm Nang Pha Chế Cà Phê (15 Bài Chuyên Sâu) | ROAR COFFEE®',
    titleEn: '15-Chapter Coffee Brewing Handbook | ROAR COFFEE®',
    descVi:
      'Thư viện 15 bài hướng dẫn kỹ thuật chiết xuất Phin, Espresso, Moka, Pour-over, Cold Brew và quản lý chất lượng nước pha cà phê.',
    descEn:
      'In-depth 15-chapter extraction library covering Phin, Espresso, Moka Pot, V60, Cold Brew and barista water chemistry.',
  },
  '/journal': {
    titleVi: 'Tạp Chí Cà Phê & Kiến Thức Rang Xay | ROAR COFFEE®',
    titleEn: 'ROAR Coffee Journal & Sourcing Dispatches | ROAR COFFEE®',
    descVi:
      'Bài viết chuyên sâu về văn hóa cà phê Việt Nam, phân tích Robusta vs Arabica, kỹ thuật rang và xu hướng F&B.',
    descEn:
      'Editorial dispatches on Vietnamese coffee culture, Robusta & Arabica sensory profiles, roasting craft and F&B insights.',
  },
  '/promotions': {
    titleVi: 'Ưu Đãi & Mã Giảm Giá Thành Viên ROAR CLUB | ROAR COFFEE®',
    titleEn: 'Promotions & ROAR CLUB Member Vouchers | ROAR COFFEE®',
    descVi:
      'Tổng hợp mã giảm giá, freeship, quà tặng thành viên và ưu đãi nạp Ví ROAR mới nhất.',
    descEn:
      'Active promo codes, free shipping milestones, welcome perks and ROAR Wallet bonus offers.',
  },
  '/play': {
    titleVi: 'ROAR Play & Win — Mini-Game Săn Quà Cà Phê & Voucher | ROAR COFFEE®',
    titleEn: 'ROAR Play & Win — Interactive Coffee Games & Real Gifts | ROAR COFFEE®',
    descVi:
      'Chơi 7 mini-game tương tác Vòng Quay, Lắc Điện Thoại, Xin Xăm Cà Phê, Đoán Gu, Lật Thẻ, Thu Hoạch Cao Nguyên và Rương Bí Ẩn để nhận điểm ROAR, voucher và quà tặng cà phê thật.',
    descEn:
      'Play 7 interactive coffee mini-games including Lucky Wheel, Shake & Win, Fortune Stick, Flavour Quiz, Memory Match, Highland Harvest and Mystery Chests to win points, vouchers and real coffee gifts.',
  },
  '/games': {
    titleVi: 'ROAR Play & Win — Mini-Game Săn Quà Cà Phê & Voucher | ROAR COFFEE®',
    titleEn: 'ROAR Play & Win — Interactive Coffee Games & Real Gifts | ROAR COFFEE®',
    descVi:
      'Chơi 7 mini-game tương tác tại ROAR COFFEE để nhận điểm ROAR, mã giảm giá và sản phẩm cà phê tặng kèm.',
    descEn:
      'Play 7 interactive ROAR COFFEE mini-games to earn points, vouchers and physical coffee gift prizes.',
  },
  '/roar-play': {
    titleVi: 'ROAR Play & Win — Mini-Game Săn Quà Cà Phê & Voucher | ROAR COFFEE®',
    titleEn: 'ROAR Play & Win — Interactive Coffee Games & Real Gifts | ROAR COFFEE®',
    descVi:
      'Chơi 7 mini-game tương tác tại ROAR COFFEE để nhận điểm ROAR, mã giảm giá và sản phẩm cà phê tặng kèm.',
    descEn:
      'Play 7 interactive ROAR COFFEE mini-games to earn points, vouchers and physical coffee gift prizes.',
  },
  '/partners': {
    titleVi: 'Đối Tác Bán Sỉ & HORECA (Quán, Khách Sạn, Văn Phòng) | ROAR COFFEE®',
    titleEn: 'Wholesale & HORECA Coffee Partner Program | ROAR COFFEE®',
    descVi:
      'Cung ứng cà phê hạt rang giá sỉ 5 nấc sản lượng, rang gia công theo gu quán và đào tạo barista cho đối tác HORECA.',
    descEn:
      'Commercial wholesale supply, 5-tier roasted bean pricing, custom profile roasting and barista support for HORECA.',
  },
  '/b2b': {
    titleVi: 'Cổng Thương Mại B2B & Đối Tác Sỉ | ROAR COFFEE®',
    titleEn: 'B2B Commercial Supply & Wholesale Portal | ROAR COFFEE®',
    descVi:
      'Giải pháp cung ứng cà phê hạt rang và nhân xanh B2B toàn quốc với hợp đồng dài hạn và báo giá theo sản lượng.',
    descEn:
      'Nationwide B2B coffee supply for cafes, distributors and corporate buyers with volume contract pricing.',
  },
  '/oem-export': {
    titleVi: 'Gia Công OEM, Nhãn Riêng (Private Label) & Xuất Khẩu | ROAR COFFEE®',
    titleEn: 'OEM Roasting, Private Label & Coffee Export | ROAR COFFEE®',
    descVi:
      'Dịch vụ gia công rang xay OEM, đóng gói nhãn riêng và xuất khẩu cà phê Việt Nam theo điều kiện EXW / FOB / CIF.',
    descEn:
      'End-to-end OEM coffee roasting, private label packaging and international export under EXW, FOB and CIF terms.',
  },
  '/farm-membership': {
    titleVi: 'Hợp Tác Nông Hộ & Nguồn Cung Bền Vững | ROAR COFFEE®',
    titleEn: 'Farm Membership & Sustainable Sourcing Network | ROAR COFFEE®',
    descVi:
      'Chương trình đồng hành cùng nông hộ Tây Nguyên thu hái chín đỏ, sơ chế sạch và truy xuất nguồn gốc minh bạch.',
    descEn:
      'Partnering with Vietnamese highland growers for ripe cherry harvesting, clean processing and full traceability.',
  },
  '/gia-thi-truong': {
    titleVi: 'Giá Cà Phê Và Hồ Tiêu — Giá Thị Trường | ROAR COFFEE®',
    titleEn: 'Coffee & Pepper Market Prices | ROAR COFFEE®',
    descVi:
      'Theo dõi giá cà phê kỳ hạn Robusta London, Arabica New York, B3 Brazil, giá cà phê Việt Nam, nội địa Brazil, hồ tiêu thế giới và tham khảo xuất khẩu.',
    descEn:
      'Reference market prices for Robusta London, Arabica New York, B3 Brazil futures, Vietnam domestic coffee, Brazil domestic coffee, world pepper, and export reference.',
  },
  '/market-prices': {
    titleVi: 'Giá Cà Phê Và Hồ Tiêu — Giá Thị Trường | ROAR COFFEE®',
    titleEn: 'Coffee & Pepper Market Prices | ROAR COFFEE®',
    descVi:
      'Theo dõi giá cà phê kỳ hạn Robusta London, Arabica New York, B3 Brazil, giá cà phê Việt Nam, nội địa Brazil, hồ tiêu thế giới và tham khảo xuất khẩu.',
    descEn:
      'Reference market prices for Robusta London, Arabica New York, B3 Brazil futures, Vietnam domestic coffee, Brazil domestic coffee, world pepper, and export reference.',
  },
  '/contact': {
    titleVi: 'Liên Hệ Tư Vấn Bán Lẻ & B2B | ROAR COFFEE®',
    titleEn: 'Contact Retail Support & B2B Desk | ROAR COFFEE®',
    descVi:
      'Liên hệ ROAR COFFEE để được tư vấn chọn vị cà phê, báo giá sỉ HORECA, yêu cầu mẫu nhân xanh hoặc hợp tác OEM.',
    descEn:
      'Reach ROAR COFFEE retail care, B2B wholesale desk, green bean sample fulfillment or OEM export specialists.',
  },
  '/orders/track': {
    titleVi: 'Tra Cứu Đơn Hàng & Tiến Độ Vận Chuyển | ROAR COFFEE®',
    titleEn: 'Track Order & Real-Time Shipping ETA | ROAR COFFEE®',
    descVi:
      'Kiểm tra trạng thái giao hàng thời gian thực, ngày nhận dự kiến, mã QR thanh toán và in hóa đơn đơn hàng ROAR COFFEE.',
    descEn:
      'Check live shipping progress, estimated arrival dates, payment QR codes and printable invoices for your ROAR orders.',
  },
  '/track-order': {
    titleVi: 'Tra Cứu Đơn Hàng & Tiến Độ Vận Chuyển | ROAR COFFEE®',
    titleEn: 'Track Order & Real-Time Shipping ETA | ROAR COFFEE®',
    descVi:
      'Kiểm tra trạng thái giao hàng thời gian thực, ngày nhận dự kiến, mã QR thanh toán và in hóa đơn đơn hàng ROAR COFFEE.',
    descEn:
      'Check live shipping progress, estimated arrival dates, payment QR codes and printable invoices for your ROAR orders.',
  },
  '/privacy': {
    titleVi: 'Chính Sách Bảo Mật Thông Tin Khách Hàng | ROAR COFFEE®',
    titleEn: 'Privacy Policy & Data Protection | ROAR COFFEE®',
    descVi:
      'Quy định thu thập, lưu trữ, bảo mật dữ liệu thành viên, lịch sử đơn hàng và quyền kiểm soát thông tin tại ROAR COFFEE.',
    descEn:
      'How ROAR COFFEE collects, safeguards and manages member profile data, orders and privacy preferences.',
  },
  '/terms': {
    titleVi: 'Điều Khoản Sử Dụng & Quy Định Thương Mại | ROAR COFFEE®',
    titleEn: 'Terms & Conditions of Sale & B2B Trade | ROAR COFFEE®',
    descVi:
      'Điều khoản giao dịch bán lẻ, quy định sử dụng E-Voucher, Ví thành viên ROAR và điều kiện thương mại B2B.',
    descEn:
      'Commercial terms covering retail orders, ROAR Wallet, E-Vouchers, loyalty points and B2B green coffee contracts.',
  },
  '/shipping': {
    titleVi: 'Chính Sách Vận Chuyển, Freeship & Đổi Trả | ROAR COFFEE®',
    titleEn: 'Shipping Rates, Free Delivery & Returns Policy | ROAR COFFEE®',
    descVi:
      'Thông tin phí giao hàng toàn quốc, miễn phí vận chuyển từ 500.000đ, thời gian nhận hàng và quy trình đổi trả 7 ngày.',
    descEn:
      'Nationwide shipping timelines, 500k VND free-shipping threshold, 7-day return eligibility and B2B freight terms.',
  },
  '/cart': {
    titleVi: 'Giỏ Hàng | ROAR COFFEE®',
    titleEn: 'Shopping Cart | ROAR COFFEE®',
    descVi: 'Xem lại sản phẩm cà phê trong giỏ hàng của bạn tại ROAR COFFEE.',
    descEn: 'Review your selected coffee products in your ROAR COFFEE shopping cart.',
    noIndex: true,
  },
  '/checkout': {
    titleVi: 'Thanh Toán Đơn Hàng | ROAR COFFEE®',
    titleEn: 'Checkout | ROAR COFFEE®',
    descVi: 'Hoàn tất đơn hàng ROAR COFFEE qua VietQR, Ví ROAR, điểm thưởng hoặc COD.',
    descEn: 'Complete your ROAR COFFEE order via VietQR, ROAR Wallet, reward points or COD.',
    noIndex: true,
  },
  '/account': {
    titleVi: 'Tài Khoản & Ví Thành Viên ROAR CLUB | ROAR COFFEE®',
    titleEn: 'ROAR CLUB Member Portal & Wallet | ROAR COFFEE®',
    descVi: 'Quản lý hạng thành viên, Ví ROAR, điểm thưởng, lịch sử đơn hàng và E-Voucher.',
    descEn: 'Manage your ROAR CLUB tier, member wallet, loyalty points, order history and gift vouchers.',
    noIndex: true,
  },
  '/hop-gu-ca-phe': {
    titleVi: 'So Độ Hợp Gu Cà Phê 2 Người · Xuất Thẻ Đôi 9:16 | ROAR COFFEE®',
    titleEn: 'Two-Person Coffee Compatibility Match & 9:16 Card | ROAR COFFEE®',
    descVi: 'Tạo link mời người yêu, bạn thân hoặc đồng nghiệp chấm % hợp gu cà phê và xuất Thẻ Đôi 9:16 đăng Story.',
    descEn: 'Invite a friend or partner to calculate your coffee compatibility score and download a 9:16 couple story card.',
  },
  '/coffee-match': {
    titleVi: 'So Độ Hợp Gu Cà Phê 2 Người · Xuất Thẻ Đôi 9:16 | ROAR COFFEE®',
    titleEn: 'Two-Person Coffee Compatibility Match & 9:16 Card | ROAR COFFEE®',
    descVi: 'Tạo link mời người yêu, bạn thân hoặc đồng nghiệp chấm % hợp gu cà phê và xuất Thẻ Đôi 9:16 đăng Story.',
    descEn: 'Invite a friend or partner to calculate your coffee compatibility score and download a 9:16 couple story card.',
  },
  '/dai-chien-bo-lac': {
    titleVi: 'Đại Chiến 8 Bộ Lạc Linh Vật ROAR (Hổ, Sư Tử, Rồng...) | ROAR COFFEE®',
    titleEn: 'Battle of the 8 ROAR Mascot Clans | ROAR COFFEE®',
    descVi: 'Gia nhập Bộ Lạc Linh Vật theo gu cà phê, tiếp sức mỗi ngày, tuyển đồng đội và mở khóa ưu đãi vô địch tuần.',
    descEn: 'Join one of 8 ROAR Mascot Clans, rally daily points, recruit teammates and unlock champion perks.',
  },
  '/clan-war': {
    titleVi: 'Đại Chiến 8 Bộ Lạc Linh Vật ROAR | ROAR COFFEE®',
    titleEn: 'Battle of the 8 ROAR Mascot Clans | ROAR COFFEE®',
    descVi: 'Gia nhập Bộ Lạc Linh Vật theo gu cà phê, tiếp sức mỗi ngày và đua Top 8 tuần.',
    descEn: 'Join one of 8 ROAR Mascot Clans, rally daily points and compete weekly.',
  },
  '/ca-phe-treo': {
    titleVi: 'Bức Tường Cà Phê Treo · Gửi Ly Năng Lượng Cho Người Lạ | ROAR COFFEE®',
    titleEn: 'Suspended Coffee Wall · Pay Kindness Forward | ROAR COFFEE®',
    descVi: 'Treo 1 ly cà phê kèm lời nhắn động lực hoặc nhận ly cà phê treo từ cộng đồng yêu cà phê ROAR.',
    descEn: 'Hang an encouraging suspended coffee note or claim a warm cup and story card from the ROAR community.',
  },
  '/suspended-coffee': {
    titleVi: 'Bức Tường Cà Phê Treo | ROAR COFFEE®',
    titleEn: 'Suspended Coffee Wall | ROAR COFFEE®',
    descVi: 'Treo 1 ly cà phê kèm lời nhắn động lực hoặc nhận ly cà phê treo từ cộng đồng ROAR.',
    descEn: 'Hang an encouraging suspended coffee note or claim a warm cup from the ROAR community.',
  },
  '/thu-thach-7-ngay': {
    titleVi: 'Thử Thách 7 Ngày Uống Cà Phê Chuẩn Gu & Chứng Nhận 9:16 | ROAR COFFEE®',
    titleEn: '7-Day Specialty Coffee Habit Challenge & Certificate | ROAR COFFEE®',
    descVi: 'Hoàn thành 7 nghi thức thưởng thức cà phê rang mộc mỗi ngày, nhận 200 ROAR Bean và tải Chứng Nhận 9:16.',
    descEn: 'Complete 7 daily specialty tasting rituals, earn 200 ROAR Beans and unlock your 9:16 Connoisseur Certificate.',
  },
  '/7-day-challenge': {
    titleVi: 'Thử Thách 7 Ngày Uống Cà Phê Chuẩn Gu | ROAR COFFEE®',
    titleEn: '7-Day Specialty Coffee Habit Challenge | ROAR COFFEE®',
    descVi: 'Hoàn thành 7 nghi thức thưởng thức cà phê rang mộc mỗi ngày và tải Chứng Nhận 9:16.',
    descEn: 'Complete 7 daily specialty tasting rituals and unlock your 9:16 Certificate.',
  },
  '/phong-thu-nem': {
    titleVi: 'Phòng Thử Nếm Cộng Đồng & Biểu Đồ Radar Hương Vị | ROAR COFFEE®',
    titleEn: 'Community Cupping Room & Live Flavor Radar | ROAR COFFEE®',
    descVi: 'So sánh biểu đồ cảm quan Roaster với điểm đánh giá thực tế từ cộng đồng ROAR trên 5 trục hương vị.',
    descEn: 'Compare Roaster sensory baselines with real community ratings across 5 coffee flavor axes.',
  },
  '/cupping-room': {
    titleVi: 'Phòng Thử Nếm Cộng Đồng | ROAR COFFEE®',
    titleEn: 'Community Cupping Room & Flavor Radar | ROAR COFFEE®',
    descVi: 'So sánh biểu đồ cảm quan Roaster với điểm đánh giá thực tế từ cộng đồng ROAR.',
    descEn: 'Compare Roaster sensory baselines with real community ratings.',
  },
  '/tu-phoi-tron': {
    titleVi: 'Xưởng Tự Phối Trộn Gu Cà Phê & In Nhãn Riêng | ROAR Coffee Lab',
    titleEn: 'Custom Coffee Blend Studio & Private Label | ROAR Coffee Lab',
    descVi: 'Tự chọn tỷ lệ Robusta, Arabica Cầu Đất, Culi, mức rang và in tên cá nhân lên bao bì ROAR.',
    descEn: 'Craft your personal Robusta, Arabica & Culi ratio with custom label engraving.',
  },
  '/custom-blend': {
    titleVi: 'Xưởng Tự Phối Trộn Gu Cà Phê | ROAR Coffee Lab',
    titleEn: 'Custom Coffee Blend Studio | ROAR Coffee Lab',
    descVi: 'Tự chọn tỷ lệ hạt và in nhãn cá nhân hóa tại ROAR Coffee Lab.',
    descEn: 'Design your bespoke origin blend and custom bag label.',
  },
  '/bac-si-pha-che': {
    titleVi: 'Bác Sĩ Pha Chế · Chẩn Đoán & Chỉnh Vị Cà Phê 1 Chạm | ROAR Coffee Lab',
    titleEn: 'Barista Brew Troubleshooter | ROAR Coffee Lab',
    descVi: 'Cà phê bị quá đắng, quá chua, loãng hay phin nghẹt? Nhận ngay 3 bước khắc phục chuẩn Barista.',
    descEn: 'Coffee too bitter, sour, weak or clogged? Get instant 3-step Barista dial-in fixes.',
  },
  '/barista-doctor': {
    titleVi: 'Bác Sĩ Pha Chế 1 Chạm | ROAR Coffee Lab',
    titleEn: 'Barista Brew Troubleshooter | ROAR Coffee Lab',
    descVi: 'Chẩn đoán lỗi chiết xuất Phin, Espresso, V60 ngay lập tức.',
    descEn: 'Instant dial-in troubleshooting for Phin, Espresso and Pour-Over.',
  },
  '/lich-caffeine': {
    titleVi: 'Lịch Uống Caffeine & Tối Ưu Giấc Ngủ | ROAR Coffee Lab',
    titleEn: 'Caffeine & Sleep Half-Life Planner | ROAR Coffee Lab',
    descVi: 'Tính toán thời điểm uống cà phê tỉnh táo nhất trong ngày mà vẫn ngủ ngon ban đêm.',
    descEn: 'Calculate your peak focus coffee window and caffeine cutoff time for deep sleep.',
  },
  '/caffeine-planner': {
    titleVi: 'Lịch Uống Caffeine & Giấc Ngủ | ROAR Coffee Lab',
    titleEn: 'Caffeine & Sleep Planner | ROAR Coffee Lab',
    descVi: 'Tối ưu lịch uống cà phê theo nhịp sinh học và giờ đi ngủ.',
    descEn: 'Optimize your daily coffee timing around your sleep schedule.',
  },
  '/binh-chon-gu': {
    titleVi: 'Bình Chọn Gu Cà Phê Mỗi Ngày | ROAR COFFEE®',
    titleEn: 'Daily Coffee Taste Poll | ROAR COFFEE®',
    descVi: 'Tham gia bình chọn kèo gu cà phê mỗi ngày cùng cộng đồng ROAR và nhận +15 ROAR Bean.',
    descEn: 'Vote in today’s ROAR coffee matchup and earn +15 ROAR Beans.',
  },
  '/the-gu-story': {
    titleVi: 'Tạo Thẻ Gu Cà Phê Story 9:16 Độc Quyền | ROAR COFFEE®',
    titleEn: '9:16 Coffee Identity Story Card Generator | ROAR COFFEE®',
    descVi: 'Xuất ảnh Story 9:16 chân dung Gu Cà Phê với 8 Linh Vật ROAR sắc nét 1080px.',
    descEn: 'Generate crisp 1080px 9:16 coffee personality story cards across 8 ROAR archetypes.',
  },
  '/phong-rang-ao': {
    titleVi: 'Phòng Rang Ảo Tương Tác (Virtual Roast Lab) | ROAR COFFEE®',
    titleEn: 'Interactive Virtual Coffee Roast Lab | ROAR COFFEE®',
    descVi: 'Trải nghiệm mô phỏng nhiệt độ rang mộc, đường cong First Crack và hương vị cà phê ROAR.',
    descEn: 'Simulate coffee roast curves, first crack timing, and flavor transformation in the ROAR Roast Lab.',
  },
  '/roast-lab': {
    titleVi: 'Phòng Rang Ảo Tương Tác | ROAR COFFEE®',
    titleEn: 'Interactive Virtual Coffee Roast Lab | ROAR COFFEE®',
    descVi: 'Mô phỏng nhiệt độ rang mộc và lựa chọn hồ sơ rang phù hợp gu thưởng thức.',
    descEn: 'Simulate coffee roast curves and match your ideal roast profile.',
  },
  '/hom-nay-uong-gi': {
    titleVi: 'Hôm Nay Uống Gì? — Gợi Ý Gu Cà Phê Theo Tâm Trạng | ROAR COFFEE®',
    titleEn: 'What Should I Drink Today? — Mood Coffee Pairing | ROAR COFFEE®',
    descVi: 'Chọn tâm trạng, thời tiết và khung giờ để ROAR gợi ý tách cà phê hợp gu nhất hôm nay.',
    descEn: 'Pick your mood, weather, and schedule to get an instant ROAR coffee pairing.',
  },
  '/mood-picker': {
    titleVi: 'Hôm Nay Uống Gì? | ROAR COFFEE®',
    titleEn: 'Mood Coffee Pairing Picker | ROAR COFFEE®',
    descVi: 'Gợi ý món cà phê ROAR phù hợp với tâm trạng và năng lượng trong ngày.',
    descEn: 'Find your ideal ROAR coffee match based on your current mood.',
  },
  '/lich-nhac-giong-noi': {
    titleVi: 'Lịch Nhắc Pha Cà Phê & Trợ Lý Giọng Nói Thông Minh | ROAR COFFEE®',
    titleEn: 'Smart Coffee Schedule & Voice Reminder Assistant | ROAR COFFEE®',
    descVi: 'Cài lịch nhắc pha cà phê, uống nước và cắt caffeine bằng giọng nói tiếng Việt / tiếng Anh tự động.',
    descEn: 'Automated voice reminders for brewing, hydration, and sleep-safe caffeine curfews.',
  },
  '/voice-reminders': {
    titleVi: 'Lịch Nhắc Giọng Nói Thông Minh | ROAR COFFEE®',
    titleEn: 'Smart Voice Coffee Reminders | ROAR COFFEE®',
    descVi: 'Trợ lý giọng nói nhắc nhở thói quen thưởng thức cà phê khoa học mỗi ngày.',
    descEn: 'Voice assistant for healthy daily coffee and hydration habits.',
  },
  '/rut-gon-link': {
    titleVi: 'Công Cụ Rút Gọn Link Thương Hiệu roarcoffee.vn/s/ | ROAR COFFEE®',
    titleEn: 'Branded Short URL Studio (roarcoffee.vn/s/) | ROAR COFFEE®',
    descVi: 'Tạo đường dẫn rút gọn thương hiệu roarcoffee.vn/s/xxx kèm mã QR và thống kê lượt truy cập.',
    descEn: 'Create custom roarcoffee.vn/s/xxx short links with QR codes and click tracking.',
  },
  '/shorten': {
    titleVi: 'Rút Gọn Link Thương Hiệu | ROAR COFFEE®',
    titleEn: 'Branded Short URL Tool | ROAR COFFEE®',
    descVi: 'Tạo link rút gọn roarcoffee.vn/s/xxx chuyên nghiệp cho chiến dịch và đối tác.',
    descEn: 'Generate branded roarcoffee.vn/s/xxx links for campaigns and partners.',
  },
  '/bao-gia-dien-tu': {
    titleVi: 'Tạo Link Báo Giá & Đề Xuất Ký Xác Nhận Điện Tử (E-Sign) | ROAR COFFEE®',
    titleEn: 'Online E-Sign Proposal & Quote Builder | ROAR COFFEE®',
    descVi: 'Tạo báo giá B2B & quà tặng doanh nghiệp trực tuyến, gửi link cho đối tác ký xác nhận điện tử ngay lập tức.',
    descEn: 'Create itemized B2B and corporate gift proposals with instant online electronic signature links.',
  },
  '/oem-studio': {
    titleVi: 'Studio Thiết Kế Bao Bì OEM / Private Label | ROAR COFFEE®',
    titleEn: 'Private Label Bag & OEM Mockup Studio | ROAR COFFEE®',
    descVi: 'Tự thiết kế túi cà phê mang thương hiệu riêng, tải logo và gắn trực tiếp vào báo giá E-Sign.',
    descEn: 'Design custom Private Label coffee pouches, upload your logo, and attach directly to quotes.',
  },
  '/thiet-ke-bao-bi': {
    titleVi: 'Thiết Kế Bao Bì Cà Phê Thương Hiệu Riêng OEM | ROAR COFFEE®',
    titleEn: 'Private Label Bag Studio | ROAR COFFEE®',
    descVi: 'Công cụ dựng mockup bao bì cà phê 250g/500g/1kg mặt trước & mặt sau cho quán và doanh nghiệp.',
    descEn: 'Interactive front and back coffee pouch mockup studio for cafés and corporate partners.',
  },
  '/chung-thu-coa': {
    titleVi: 'Chứng Thư Chất Lượng Số (Digital COA) & Truy Xuất Lô Rang | ROAR COFFEE®',
    titleEn: 'Digital COA & Roast Batch Traceability | ROAR COFFEE®',
    descVi: 'Tra cứu chứng nhận SCA Cupping, độ ẩm, độ cao vùng trồng và mã QR xác thực từng lô rang ROAR Coffee.',
    descEn: 'Inspect SCA cupping scores, moisture specs, elevation, and QR verification per roast batch.',
  },
  '/coa': {
    titleVi: 'Chứng Thư COA & Truy Xuất Nguồn Gốc | ROAR COFFEE®',
    titleEn: 'Digital COA Certificate Lookup | ROAR COFFEE®',
    descVi: 'Xác thực chất lượng hạt cà phê rang mộc ROAR Coffee theo từng mã lô.',
    descEn: 'Verify ROAR Coffee pure-roasted batch quality certificates online.',
  },
  '/cong-no-b2b': {
    titleVi: 'Cổng Công Nợ, Hạn Mức & Hóa Đơn VAT B2B | ROAR COFFEE®',
    titleEn: 'B2B Credit Limit & VAT E-Invoice Portal | ROAR COFFEE®',
    descVi: 'Quản lý hạn mức công nợ Net 15/30, đối chiếu sổ giao dịch và gửi yêu cầu xuất hóa đơn VAT điện tử.',
    descEn: 'Manage B2B credit lines, reconcile statements, and request compliant VAT e-invoices.',
  },
  '/dat-lich-thu-nem': {
    titleVi: 'Đặt Lịch Thử Nếm Cupping & Tham Quan Xưởng Rang | ROAR COFFEE®',
    titleEn: 'Book Cupping Session & Roastery Tour | ROAR COFFEE®',
    descVi: 'Đặt lịch thử mẫu hạt Specialty Cupping cùng Head Roaster và nhận vé điện tử QR check-in ngay.',
    descEn: 'Schedule a guided specialty cupping or B2B roastery tour with an instant QR boarding pass.',
  },
  '/ho-tro-don-hang': {
    titleVi: 'Trung Tâm Hỗ Trợ Đơn Hàng & Đổi Trả (RMA) | ROAR COFFEE®',
    titleEn: 'Order Support & RMA Ticket Center | ROAR COFFEE®',
    descVi: 'Mở phiếu hỗ trợ đổi độ xay, bảo hành hạt rang mộc và theo dõi tiến độ xử lý trực tuyến.',
    descEn: 'Submit order support or grind exchange tickets and track resolution progress live.',
  },
  '/sop-barista': {
    titleVi: 'Bộ Công Thức Quán & Tính Cost Ly (Barista SOP) | ROAR COFFEE®',
    titleEn: 'Barista SOP & Drink Menu Costing Kit | ROAR COFFEE®',
    descVi: 'Công thức chuẩn định lượng 6 món cà phê chủ lực, tính giá cost tự động và checklist mở/đóng ca cho quán.',
    descEn: 'Standard café drink recipes, live cup cost calculator, and printable shift checklists.',
  },
  '/cupping-lab': {
    titleVi: 'Phiếu Chấm Điểm SCA & Đường Cong Nhiệt Rang | ROAR COFFEE®',
    titleEn: 'SCA Cupping Protocol & Roast Curve Lab | ROAR COFFEE®',
    descVi: 'Chấm điểm thử nếm 10 tiêu chí chuẩn SCA với biểu đồ mạng nhện và theo dõi đường cong nhiệt rang Bean Temp / RoR / DTR %.',
    descEn: 'Official 10-criteria SCA cupping evaluation with live spider chart and batch Bean Temp / RoR curves.',
  },
  '/nuoc-pha-che': {
    titleVi: 'Kiểm Định Nước Pha Chế Chuẩn SCA & Pha Khoáng | ROAR COFFEE®',
    titleEn: 'SCA Brew Water Chemistry & Mineral Calculator | ROAR COFFEE®',
    descVi: 'Phân tích TDS, GH, KH, pH nguồn nước pha chế, cảnh báo đóng cặn nồi hơi và tính công thức bù khoáng theo lít.',
    descEn: 'Diagnose coffee brew water TDS, GH, KH, pH against SCA standards and compute mineral dosing.',
  },
  '/mau-thu-b2b': {
    titleVi: 'Đăng Ký Bộ Mẫu Thử Rang Xay Cho Quán (Sample Kit) | ROAR COFFEE®',
    titleEn: 'B2B Cafe Roast Sample Kit Request | ROAR COFFEE®',
    descVi: 'Chọn 3–5 dòng hạt 100g thử trực tiếp trên máy pha của quán kèm tư vấn dial-in từ Q-Grader ROAR.',
    descEn: 'Order 3–5 x 100g roast sample kits to dial in on your cafe espresso gear.',
  },
  '/hop-dong-khoa-gia': {
    titleVi: 'Hợp Đồng Nguyên Tắc & Khóa Giá Hạt B2B | ROAR COFFEE®',
    titleEn: 'B2B Supply Contracts & Bean Price Lock | ROAR COFFEE®',
    descVi: 'Khóa khung giá hạt 3–12 tháng chống biến động thị trường và theo dõi sản lượng rút hàng theo cam kết.',
    descEn: 'Lock wholesale coffee rates for 3–12 months and monitor real-time volume drawdowns.',
  },
  '/giao-nhan-pod': {
    titleVi: 'Điều Phối Giao Hàng & Ký Nhận Điện Tử (Digital POD) | ROAR COFFEE®',
    titleEn: 'Delivery Dispatch & Digital Proof of Delivery | ROAR COFFEE®',
    descVi: 'Quản lý tuyến giao hàng B2B, ký xác nhận giao nhận trực tiếp trên điện thoại và in biên bản chuẩn kế toán.',
    descEn: 'B2B delivery dispatch tracking with touch signature capture and printable POD receipts.',
  },
  '/bao-tri-may-pha': {
    titleVi: 'Sổ Bảo Trì Máy Pha, Máy Xay & Lọc Nước Quán | ROAR COFFEE®',
    titleEn: 'Espresso Machine & Grinder Maintenance Hub | ROAR COFFEE®',
    descVi: 'Theo dõi tự động lịch Backflush, thay gioăng, tuổi thọ lưỡi xay theo kg hạt và thay lõi lọc nước.',
    descEn: 'Automated maintenance countdowns for backflushing, group gaskets, burr life, and water cartridges.',
  },
  '/tao-menu-quan': {
    titleVi: 'Trình Tạo Thực Đơn Quán A4/A5 & Mã QR Đặt Bàn | ROAR COFFEE®',
    titleEn: 'Cafe Printable Menu & Table QR Builder | ROAR COFFEE®',
    descVi: 'Thiết kế menu đồ uống mang thương hiệu quán kèm huy hiệu Proudly Serving ROAR Coffee và mã QR đặt tại bàn.',
    descEn: 'Design branded cafe drink menus with Proudly Serving ROAR Coffee seals and printable table QR stands.',
  },
  '/tai-lieu-doi-tac': {
    titleVi: 'Kho Tài Liệu Bán Hàng & Media Kit Đối Tác | ROAR COFFEE®',
    titleEn: 'Partner Media Kit & Sales Enablement Vault | ROAR COFFEE®',
    descVi: 'Tải Spec Sheet kỹ thuật hạt, mẫu POSM đặt quầy, kịch bản chốt khách B2B và cẩm nang Barista.',
    descEn: 'Centralized spec sheets, counter POSM, B2B sales playbooks, and brew guides for ROAR partners.',
  },
  '/chung-nhan-esg': {
    titleVi: 'Chứng Nhận Cà Phê Bền Vững ESG & Dấu Chân Carbon | ROAR COFFEE®',
    titleEn: 'Corporate ESG Sustainability & Carbon Impact Report | ROAR COFFEE®',
    descVi: 'Định lượng thu nhập Direct Trade về nông hộ, CO₂ tiết giảm và cấp Chứng nhận ESG PDF cho doanh nghiệp.',
    descEn: 'Quantify Direct Trade farmer premiums, CO₂e savings, and issue printable Corporate ESG Certificates.',
  },
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, hreflang?: string) {
  if (typeof document === 'undefined') return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function upsertJsonLd(scriptId: string, payload: Record<string, unknown> | null) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(scriptId);
  if (!payload) {
    existing?.remove();
    return;
  }
  const el = (existing || document.createElement('script')) as HTMLScriptElement;
  el.id = scriptId;
  el.type = 'application/ld+json';
  el.textContent = JSON.stringify(payload);
  if (!existing) document.head.appendChild(el);
}

export function updateCustomSeoHead(opts: {
  title: string;
  description: string;
  pathname: string;
  type?: 'website' | 'product' | 'article';
  imageUrl?: string;
}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const cleanPath = stripLocalePrefix(opts.pathname);
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${opts.pathname}`;
  const viHref = `${origin}${cleanPath === '/' ? '/' : cleanPath}`;
  const enHref = `${origin}${cleanPath === '/' ? '/en' : `/en${cleanPath}`}`;

  document.title = opts.title;
  upsertMetaTag('name', 'description', opts.description);
  upsertMetaTag('property', 'og:type', opts.type || 'website');
  upsertMetaTag('property', 'og:title', opts.title);
  upsertMetaTag('property', 'og:description', opts.description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('name', 'twitter:title', opts.title);
  upsertMetaTag('name', 'twitter:description', opts.description);
  if (opts.imageUrl) {
    upsertMetaTag('property', 'og:image', opts.imageUrl);
    upsertMetaTag('name', 'twitter:image', opts.imageUrl);
  }
  upsertLinkTag('canonical', canonicalUrl);
  upsertLinkTag('alternate', viHref, 'vi');
  upsertLinkTag('alternate', enHref, 'en');
  upsertLinkTag('alternate', viHref, 'x-default');
}

export function applyRouteSeo(pathname: string, lang: Lang): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const cleanPath = stripLocalePrefix(pathname);

  // Let detail pages manage their own fine-grained titles while keeping canonical & hreflang synced
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${pathname}`;
  const viHref = `${origin}${cleanPath === '/' ? '/' : cleanPath}`;
  const enHref = `${origin}${cleanPath === '/' ? '/en' : `/en${cleanPath}`}`;
  upsertLinkTag('canonical', canonicalUrl);
  upsertLinkTag('alternate', viHref, 'vi');
  upsertLinkTag('alternate', enHref, 'en');
  upsertLinkTag('alternate', viHref, 'x-default');

  if (
    cleanPath.startsWith('/product/') ||
    cleanPath.startsWith('/journal/') ||
    cleanPath === '/about'
  ) {
    return;
  }

  let matched = STATIC_ROUTE_SEO[cleanPath];
  if (!matched && cleanPath.startsWith('/personalities/')) {
    matched = STATIC_ROUTE_SEO['/personalities'];
  } else if (!matched && (cleanPath.startsWith('/brewing-handbook/') || cleanPath.startsWith('/cam-nang-pha-che/'))) {
    matched = STATIC_ROUTE_SEO['/brewing-handbook'];
  } else if (!matched && cleanPath.startsWith('/admin')) {
    matched = {
      titleVi: 'Quản trị Hệ thống CMS | ROAR COFFEE®',
      titleEn: 'ROAR COFFEE® CMS Admin',
      descVi: 'Cổng quản trị nội dung, đơn hàng, thành viên và báo giá B2B ROAR COFFEE.',
      descEn: 'ROAR COFFEE administrative CMS for products, orders, members and B2B leads.',
      noIndex: true,
    };
  }

  const resolved = matched || DEFAULT_SEO;
  const title = lang === 'vi' ? resolved.titleVi : resolved.titleEn;
  const desc = lang === 'vi' ? resolved.descVi : resolved.descEn;

  document.title = title;
  upsertMetaTag('name', 'description', desc);
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', desc);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', desc);
  upsertMetaTag('name', 'robots', resolved.noIndex ? 'noindex, nofollow' : 'index, follow');
}
