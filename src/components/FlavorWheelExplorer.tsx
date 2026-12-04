import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { fetchProductsWithFallback } from '../lib/staticFallback';
import { MediaImage } from './MediaImage';
import { CoffeeCompareButton } from './CoffeeCompareBar';

interface FlavorNote {
  id: string;
  labelVi: string;
  labelEn: string;
  familyVi: string;
  familyEn: string;
  color: string;
  descVi: string;
  descEn: string;
  keywords: string[];
}

const FLAVOR_NOTES: FlavorNote[] = [
  {
    id: 'dark-chocolate',
    labelVi: 'Socola Đen & Cacao',
    labelEn: 'Dark Chocolate & Cocoa',
    familyVi: 'Đậm & Sâu',
    familyEn: 'Deep & Bold',
    color: '#4A2C2A',
    descVi: 'Đậm vị cacao nguyên chất, hậu đắng thanh sang trọng — linh hồn của Robusta Đắk Lắk và Espresso chuẩn gu Việt.',
    descEn: 'Rich dark cocoa depth with a refined finish — signature of Central Highlands Robusta and bold espresso blends.',
    keywords: ['socola', 'chocolate', 'cacao', 'cocoa', 'robusta', 'đậm', 'phin', 'tiger', 'lion'],
  },
  {
    id: 'caramel',
    labelVi: 'Caramel & Đường Nâu',
    labelEn: 'Caramel & Brown Sugar',
    familyVi: 'Ngọt Bùi',
    familyEn: 'Sweet & Smooth',
    color: '#8B5A2B',
    descVi: 'Ngọt ấm từ phản ứng caramel hóa hạt chín cây 100%, đặc biệt nổi bật ở các lô sơ chế Honey.',
    descEn: 'Warm caramelized sweetness from 100% ripe-picked cherries, shining in Honey-processed lots.',
    keywords: ['caramel', 'mật ong', 'honey', 'đường', 'ngọt', 'sweet', 'espresso'],
  },
  {
    id: 'nutty',
    labelVi: 'Hạt Dẻ & Hạnh Nhân',
    labelEn: 'Hazelnut & Almond',
    familyVi: 'Béo Bùi',
    familyEn: 'Roasted Nutty',
    color: '#B5894C',
    descVi: 'Béo bùi tự nhiên, cân bằng hoàn hảo khi kết hợp cùng sữa đặc hoặc sữa tươi thanh trùng.',
    descEn: 'Toasted hazelnut warmth that pairs seamlessly with condensed milk or steamed microfoam.',
    keywords: ['hạt dẻ', 'hazelnut', 'hạnh nhân', 'almond', 'nut', 'bùi', 'culi', 'lion', 'wolf'],
  },
  {
    id: 'citrus',
    labelVi: 'Cam Quýt & Chanh Vàng',
    labelEn: 'Citrus & Lemon Zest',
    familyVi: 'Chua Thanh',
    familyEn: 'Bright & Fruity',
    color: '#C97B2E',
    descVi: 'Độ chua thanh tao đánh thức vị giác từ Arabica vùng cao 1.500m Cầu Đất & Sơn La.',
    descEn: 'Sparkling citrus clarity from 1,500m high-altitude Cau Dat and Son La Arabica.',
    keywords: ['cam', 'citrus', 'chanh', 'arabica', 'cầu đất', 'cbu', 'washed', 'fox', 'eagle'],
  },
  {
    id: 'floral',
    labelVi: 'Hoa Trắng & Trà Nhài',
    labelEn: 'White Blossom & Jasmine',
    familyVi: 'Hương Hoa',
    familyEn: 'Floral & Tea-like',
    color: '#2F6F4E',
    descVi: 'Thanh khiết như trà ô long, hương hoa cà phê trắng tinh tế cho gu Pour-Over V60 và Cold Brew.',
    descEn: 'Delicate jasmine blossom and clean tea-like elegance tailored to V60 Pour-Over and Cold Brew.',
    keywords: ['hoa', 'floral', 'jasmine', 'trà', 'tea', 'arabica', 'reserve', 'owl', 'black-panther'],
  },
  {
    id: 'berry',
    labelVi: 'Trái Cây Chín & Mật',
    labelEn: 'Ripe Berry & Stone Fruit',
    familyVi: 'Trái Cây',
    familyEn: 'Fruity Natural',
    color: '#8E3B46',
    descVi: 'Nốt quả mọng chín đỏ và mứt trái cây từ quy trình phơi giàn Natural chín mọng Tây Nguyên.',
    descEn: 'Lush ripe berry and stone fruit sweetness developed through raised-bed Natural drying.',
    keywords: ['trái cây', 'fruit', 'berry', 'natural', 'nat', 'mứt', 'reserve', 'măng đen'],
  },
  {
    id: 'spice',
    labelVi: 'Gia Vị & Tiêu Tây Nguyên',
    labelEn: 'Highland Spice & Pepper',
    familyVi: 'Bản Địa',
    familyEn: 'Terroir Spice',
    color: '#5C6B43',
    descVi: 'Cay nồng ấm áp và thơm thảo mộc núi rừng từ hạt Tiêu Đen, Tiêu Sọ và Culi peaberry tuyển chọn.',
    descEn: 'Aromatic highland warmth from Dak Lak black & white pepper and dense Culi peaberry lots.',
    keywords: ['tiêu', 'pepper', 'gia vị', 'spice', 'culi', 'thảo mộc', 'wood', 'gỗ'],
  },
  {
    id: 'cream',
    labelVi: 'Vani & Kem Béo Mịn',
    labelEn: 'Vanilla & Silky Crema',
    familyVi: 'Êm Mượt',
    familyEn: 'Creamy & Velvety',
    color: '#C6A667',
    descVi: 'Kết cấu sánh mịn, hương vani dịu ngọt — lý tưởng cho Latte, Bạc xỉu và cà phê hòa tan cao cấp.',
    descEn: 'Velvety mouthfeel with gentle vanilla notes — crafted for Latte, Bac Xiu, and premium instant lines.',
    keywords: ['vani', 'vanilla', 'kem', 'cream', 'sữa', 'milk', 'instant', 'hòa tan', 'gold', 'silver'],
  },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildWedgePath(cx: number, cy: number, rInner: number, rOuter: number, startAngle: number, endAngle: number) {
  const p1 = polarToCartesian(cx, cy, rOuter, endAngle);
  const p2 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p3 = polarToCartesian(cx, cy, rInner, startAngle);
  const p4 = polarToCartesian(cx, cy, rInner, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x} ${p4.y} Z`;
}

export const FlavorWheelExplorer: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { addToCart, formatPrice, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<string>(FLAVOR_NOTES[0].id);

  useEffect(() => {
    fetchProductsWithFallback()
      .then((list) => setProducts((Array.isArray(list) ? list : []).filter((p) => p.status === 'active')))
      .catch(() => {});
  }, []);

  const activeNote = useMemo(
    () => FLAVOR_NOTES.find((n) => n.id === selectedId) || FLAVOR_NOTES[0],
    [selectedId]
  );

  const matchedProducts = useMemo(() => {
    const scored = products
      .filter((p) => p.sub_category !== 'Gift Voucher')
      .map((p) => {
        const hay = `${p.name_vi} ${p.name_en} ${p.tasting_notes_vi} ${p.tasting_notes_en} ${p.coffee_type} ${p.processing_method} ${p.mascot_slug} ${p.category}`.toLowerCase();
        const score = activeNote.keywords.reduce((acc, kw) => acc + (hay.includes(kw) ? 1 : 0), 0);
        return { p, score };
      })
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score || (b.p.featured || 0) - (a.p.featured || 0));
    return scored.slice(0, 6).map((r) => r.p);
  }, [products, activeNote]);

  const sliceAngle = 360 / FLAVOR_NOTES.length;

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Interactive SVG Wheel */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <svg
            viewBox="0 0 320 320"
            className="w-full max-w-[310px] h-auto select-none drop-shadow-sm"
            role="img"
            aria-label={t('Bánh xe hương vị cà phê ROAR', 'ROAR Coffee Flavor Wheel')}
          >
            {FLAVOR_NOTES.map((note, idx) => {
              const start = idx * sliceAngle + 1.2;
              const end = (idx + 1) * sliceAngle - 1.2;
              const isSelected = note.id === activeNote.id;
              const mid = (start + end) / 2;
              const labelPt = polarToCartesian(160, 160, isSelected ? 112 : 106, mid);
              const d = buildWedgePath(160, 160, 56, isSelected ? 152 : 142, start, end);
              return (
                <g
                  key={note.id}
                  onClick={() => setSelectedId(note.id)}
                  className="cursor-pointer transition-all duration-200"
                >
                  <path
                    d={d}
                    fill={note.color}
                    opacity={isSelected ? 1 : 0.78}
                    stroke={isSelected ? '#F8F5EF' : 'rgba(255,255,255,0.25)'}
                    strokeWidth={isSelected ? 2.5 : 1}
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#F8F5EF"
                    fontSize="9.5"
                    fontWeight={isSelected ? '700' : '600'}
                    className="pointer-events-none"
                  >
                    {(lang === 'vi' ? note.familyVi : note.familyEn).slice(0, 11)}
                  </text>
                </g>
              );
            })}
            <circle cx="160" cy="160" r="52" fill="#003D25" stroke="#C6A667" strokeWidth="2.5" />
            <text x="160" y="153" textAnchor="middle" fill="#C6A667" fontSize="9" fontWeight="700" letterSpacing="1.5">
              ROAR
            </text>
            <text x="160" y="169" textAnchor="middle" fill="#F8F5EF" fontSize="10" fontWeight="700">
              {t('HƯƠNG VỊ', 'FLAVOR')}
            </text>
          </svg>
          <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 mt-2">
            {t('Chạm vào từng lát hương vị trên bánh xe để lọc đúng lô cà phê', 'Tap any slice on the wheel to filter matching ROAR lots')}
          </p>
        </div>

        {/* Selected Flavor Detail + Quick Selector */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>{t('Bánh Xe Hương Vị Cảm Quan', 'Interactive Sensory Flavor Wheel')}</span>
            </p>
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full shrink-0 border border-black/15" style={{ backgroundColor: activeNote.color }} />
              <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] dark:text-[#F1EFEA]">
                {lang === 'vi' ? activeNote.labelVi : activeNote.labelEn}
              </h2>
            </div>
            <p className="text-sm text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-relaxed">
              {lang === 'vi' ? activeNote.descVi : activeNote.descEn}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FLAVOR_NOTES.map((note) => {
              const active = note.id === activeNote.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedId(note.id)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors flex items-center gap-2 ${
                    active
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/10 dark:border-white/10 hover:border-[#00552B]/40'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: note.color }} />
                  <span className="truncate">{lang === 'vi' ? note.familyVi : note.familyEn}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#202020]/10 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-[#202020]/65 dark:text-[#F1EFEA]/65">
              {t(`Tìm thấy ${matchedProducts.length} dòng sản phẩm ROAR mang nốt hương này`, `Found ${matchedProducts.length} ROAR lots carrying this flavor note`)}
            </span>
            <Link to={localePath('/shop')} className="font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1">
              <span>{t('Xem toàn bộ cửa hàng', 'View Full Catalog')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Matching Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {matchedProducts.map((p) => {
          const firstVar = p.variants?.[0];
          const isKg = (p.pricing_tiers && p.pricing_tiers.length > 0) || p.category === 'roasted_beans';
          return (
            <div
              key={p.slug}
              className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <Link to={localePath(`/product/${p.slug}`)} className="block aspect-[4/3] bg-[#F8F5EF] dark:bg-[#0E1512] overflow-hidden">
                  <MediaImage
                    imageKey={p.image_key}
                    alt={lang === 'vi' ? p.name_vi : p.name_en}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                </Link>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-[#00552B] dark:text-[#C6A667] font-bold">{p.sku}</span>
                    <span className="opacity-60">{p.origin_region || 'Tây Nguyên'}</span>
                  </div>
                  <Link
                    to={localePath(`/product/${p.slug}`)}
                    className="font-bold text-sm text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] line-clamp-1 block"
                  >
                    {lang === 'vi' ? p.name_vi : p.name_en}
                  </Link>
                  <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 line-clamp-2">
                    {lang === 'vi' ? p.tasting_notes_vi || p.subtitle_vi : p.tasting_notes_en || p.subtitle_en}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4 pt-2 border-t border-[#202020]/8 dark:border-white/8 flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-sm text-[#00552B] dark:text-[#C6A667] tabular-nums">
                  {formatPrice(p.price_vnd, p.price_usd)}
                  {isKg && <span className="text-[11px] font-normal">/kg</span>}
                </span>
                <div className="flex items-center gap-1.5">
                  <CoffeeCompareButton product={p} compact />
                  <button
                    type="button"
                    onClick={() => {
                      addToCart({
                        productId: p.id,
                        slug: p.slug,
                        sku: p.sku,
                        nameVi: p.name_vi,
                        nameEn: p.name_en,
                        variantLabel: isKg ? '1 kg' : firstVar?.label || 'Standard',
                        unitPriceVnd: isKg ? p.pricing_tiers?.[0]?.priceVnd || p.price_vnd : firstVar?.priceVnd || p.price_vnd,
                        unitPriceUsd: isKg ? p.pricing_tiers?.[0]?.priceUsd || p.price_usd : firstVar?.priceUsd || p.price_usd,
                        quantity: 1,
                        imageKey: p.image_key,
                        unit: isKg ? 'kg' : 'unit',
                        pricingTiers: isKg ? p.pricing_tiers : undefined,
                      });
                      showToast(t(`Đã thêm ${p.name_vi} vào giỏ hàng`, `Added ${p.name_en} to cart`));
                    }}
                    className="px-2.5 py-1.5 rounded bg-[#00552B] hover:bg-[#003D25] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>{t('Thêm', 'Add')}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
