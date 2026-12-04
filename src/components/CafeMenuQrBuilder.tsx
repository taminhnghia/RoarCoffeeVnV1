import React, { useMemo, useState } from 'react';
import { Coffee, Copy, Plus, Printer, QrCode, Sparkles, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { AdaptiveLogo } from './AdaptiveLogo';

interface MenuDrink {
  id: string;
  category: 'espresso' | 'vietnamese' | 'signature';
  name: string;
  desc: string;
  priceVnd: number;
  highlight?: boolean;
}

const DEFAULT_MENU_ITEMS: MenuDrink[] = [
  { id: 'm1', category: 'vietnamese', name: 'Cà Phê Sữa Đá Sài Gòn', desc: 'Fine Robusta Honey Đắk Lắk rang mộc · Sữa đặc béo mịn', priceVnd: 35000, highlight: true },
  { id: 'm2', category: 'vietnamese', name: 'Bạc Xỉu Kem Sữa Dừa', desc: '3 tầng sữa tươi thanh trùng, cốt Robusta thơm ngậy', priceVnd: 39000 },
  { id: 'm3', category: 'espresso', name: 'Americano Cầu Đất (Nóng/Đá)', desc: '100% Arabica Cầu Đất 1.550m · Hương cam vàng & caramel', priceVnd: 45000 },
  { id: 'm4', category: 'espresso', name: 'Latte Nghệ Nhân (House Blend)', desc: 'Double Espresso · Sữa đánh foam mịn lụa', priceVnd: 49000, highlight: true },
  { id: 'm5', category: 'signature', name: 'Cold Brew Cam Sả Thảo Mộc', desc: 'Ủ lạnh 16 giờ từ hạt Cầu Đất Washed · Thanh mát tỉnh táo', priceVnd: 55000, highlight: true },
  { id: 'm6', category: 'signature', name: 'Cà Phê Muối Kem Mặn', desc: 'Kem phô mai muối biển hòa quyện cốt Espresso đậm đà', priceVnd: 49000 },
];

function buildDeterministicQrBits(seed: string): boolean[][] {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);
  let state = Math.abs(hash) || 1337;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (!inFinder) {
        state = (state * 1664525 + 1013904223) >>> 0;
        grid[r][c] = (state & 3) === 0 || (state & 5) === 5;
      }
    }
  }
  return grid;
}

export const CafeMenuQrBuilder: React.FC = () => {
  const { t } = useI18n();
  const { showToast } = useStore();

  const [cafeName, setCafeName] = useState('ROAR Partner Coffee House');
  const [tagline, setTagline] = useState('Specialty Espresso & Cà Phê Rang Mộc 100%');
  const [wifiNote, setWifiNote] = useState('Wi-Fi: ROAR_GUEST · Pass: 88888888');
  const [tableNo, setTableNo] = useState('Bàn 05');
  const [themeKey, setThemeKey] = useState<'forest' | 'espresso' | 'cream'>('forest');
  const [showProudlyBadge, setShowProudlyBadge] = useState(true);
  const [items, setItems] = useState<MenuDrink[]>(DEFAULT_MENU_ITEMS);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState(45000);
  const [newCat, setNewCat] = useState<MenuDrink['category']>('signature');

  const menuSlug = useMemo(
    () =>
      cafeName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'partner-cafe',
    [cafeName]
  );

  const menuShareUrl = `https://roarcoffee.vn/s/menu-${menuSlug}`;
  const qrGrid = useMemo(() => buildDeterministicQrBits(`${menuShareUrl}|${tableNo}`), [menuShareUrl, tableNo]);

  const handleAddDrink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        category: newCat,
        name: newName.trim(),
        desc: newDesc.trim() || 'Pha chế từ hạt rang mộc ROAR Coffee',
        priceVnd: Math.max(10000, Number(newPrice) || 40000),
      },
    ]);
    setNewName('');
    setNewDesc('');
    showToast(t('Đã thêm món mới vào thực đơn quán!', 'Added drink to cafe menu!'));
  };

  const themeClasses =
    themeKey === 'forest'
      ? 'bg-[#003D25] text-[#F8F5EF] border-[#C6A667]/60'
      : themeKey === 'espresso'
        ? 'bg-[#1A130F] text-[#F8F5EF] border-[#C6A667]/50'
        : 'bg-[#FCFBF8] text-[#1D1B18] border-[#003D25]/25';

  return (
    <div className="space-y-6">
      <div className="print:hidden rounded-2xl bg-[#003D25] text-[#F8F5EF] border border-[#C6A667]/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <AdaptiveLogo variant="horizontal" surface="dark" darkTone="gold" size="2xs" />
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#E6C987] font-bold">
              CAFE DIGITAL MENU & TABLE QR BUILDER
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            {t('Trình Tạo Thực Đơn Quán A4/A5 & Mã QR Đặt Tại Bàn', 'Cafe Printable Menu & Table QR Builder')}
          </h2>
          <p className="text-xs text-[#F8F5EF]/80 max-w-2xl">
            {t(
              'Tiện ích miễn phí cho chủ quán đối tác ROAR: tùy biến danh sách đồ uống, chọn tông màu quán, gắn huy hiệu "Proudly Serving ROAR Coffee" và xuất file in A4/A5 kèm mã QR đặt tại bàn.',
              'Free tool for ROAR cafe partners: customize drinks, brand theme, "Proudly Serving ROAR Coffee" badge, and print ready-to-display table menus & QR stands.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(menuShareUrl).catch(() => {});
              showToast(t(`Đã chép link Menu QR: ${menuShareUrl}`, `Copied Menu QR link: ${menuShareUrl}`));
            }}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> {t('Chép Link QR', 'Copy QR URL')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> {t('In Menu A4 / Tent-Card PDF', 'Print Menu & QR Stand')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls (Hidden on Print) */}
        <div className="lg:col-span-5 print:hidden space-y-4 text-xs">
          <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/12 dark:border-white/12 p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
              <span>{t('1. Thông Tin Quán & Phong Cách Menu', '1. Cafe Identity & Theme')}</span>
            </h3>
            <input type="text" value={cafeName} onChange={(e) => setCafeName(e.target.value)} placeholder={t('Tên Quán Cà Phê', 'Cafe Name')} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] font-bold" />
            <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder={t('Khẩu hiệu quán', 'Tagline')} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={tableNo} onChange={(e) => setTableNo(e.target.value)} placeholder="Bàn 05" className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
              <input type="text" value={wifiNote} onChange={(e) => setWifiNote(e.target.value)} placeholder="Wi-Fi / Hotline" className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {(
                [
                  { id: 'forest', label: 'Xanh ROAR Hoàng Kim' },
                  { id: 'espresso', label: 'Nâu Espresso Đậm' },
                  { id: 'cream', label: 'Kem Sáng Tối Giản' },
                ] as const
              ).map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeKey(th.id)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    themeKey === th.id ? 'border-[#00552B] bg-[#00552B] text-white' : 'border-[#202020]/15 dark:border-white/15'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 pt-1 cursor-pointer font-semibold">
              <input type="checkbox" checked={showProudlyBadge} onChange={(e) => setShowProudlyBadge(e.target.checked)} className="accent-[#00552B]" />
              <span>{t('Hiển thị huy hiệu "Proudly Serving ROAR Coffee"', 'Show "Proudly Serving ROAR Coffee" seal')}</span>
            </label>
          </div>

          <form onSubmit={handleAddDrink} className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/12 dark:border-white/12 p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
              <span>{t('2. Thêm Món Đồ Uống Mới', '2. Add Drink Item')}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={newCat} onChange={(e) => setNewCat(e.target.value as MenuDrink['category'])} className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]">
                <option value="vietnamese">Cà Phê Việt Nam</option>
                <option value="espresso">Espresso Bar</option>
                <option value="signature">Signature / Cold Brew</option>
              </select>
              <input type="number" step={1000} value={newPrice} onChange={(e) => setNewPrice(Number(e.target.value) || 40000)} placeholder="Giá (₫)" className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] font-mono text-right" />
            </div>
            <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('Tên món (VD: Matcha Espresso Fusion)', 'Drink Name')} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
            <input type="text" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder={t('Mô tả ngắn hương vị...', 'Short flavor description...')} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
            <button type="submit" className="w-full py-2 rounded-xl bg-[#00552B] text-white font-bold cursor-pointer">
              + {t('Thêm vào Thực Đơn', 'Add to Menu')}
            </button>
          </form>
        </div>

        {/* Right: Printable Menu Sheet + Table QR Tent Card */}
        <div className="lg:col-span-7 space-y-4">
          <div className={`rounded-2xl border-2 p-6 sm:p-8 space-y-6 shadow-lg ${themeClasses}`}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-current/15 pb-5">
              <div className="space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] opacity-75">CRAFT COFFEE MENU</p>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{cafeName}</h3>
                <p className="text-xs opacity-80">{tagline}</p>
              </div>
              {showProudlyBadge && (
                <div className="px-3.5 py-2 rounded-xl border border-[#C6A667]/60 bg-[#C6A667]/15 text-center shrink-0">
                  <p className="text-[9px] font-mono uppercase tracking-widest text-[#C6A667] font-bold">PROUDLY SERVING</p>
                  <p className="text-xs font-extrabold tracking-wider">ROAR COFFEE®</p>
                  <p className="text-[9px] opacity-75">100% Rang Mộc Cao Nguyên</p>
                </div>
              )}
            </div>

            {(['vietnamese', 'espresso', 'signature'] as const).map((cat) => {
              const catItems = items.filter((it) => it.category === cat);
              if (catItems.length === 0) return null;
              const heading =
                cat === 'vietnamese'
                  ? 'CÀ PHÊ PHIN & GU VIỆT'
                  : cat === 'espresso'
                    ? 'ESPRESSO SPECIALTY BAR'
                    : 'SIGNATURE & COLD BREW';
              return (
                <div key={cat} className="space-y-2.5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#C6A667] font-bold inline-flex items-center gap-1.5">
                    <Coffee className="w-3.5 h-3.5" /> {heading}
                  </p>
                  <div className="divide-y divide-current/10">
                    {catItems.map((it) => (
                      <div key={it.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-sm font-bold flex items-center gap-2">
                            <span>{it.name}</span>
                            {it.highlight && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#C6A667] text-[#111111] font-extrabold">
                                BEST SELLER
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] opacity-75">{it.desc}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-extrabold text-sm tabular-nums">
                            {it.priceVnd.toLocaleString('vi-VN')}₫
                          </span>
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                            className="print:hidden p-1 opacity-55 hover:opacity-100 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Table QR Footer */}
            <div className="pt-4 border-t border-current/15 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left space-y-1 text-xs">
                <p className="font-mono font-bold text-[#C6A667] inline-flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" /> {t(`QUÉT MÃ QR MENU TẠI ${tableNo.toUpperCase()}`, `SCAN TABLE QR · ${tableNo.toUpperCase()}`)}
                </p>
                <p className="text-[11px] opacity-80">{wifiNote}</p>
                <p className="text-[10px] font-mono opacity-65">{menuShareUrl}</p>
              </div>
              <div className="bg-white p-2 rounded-xl border border-[#C6A667]/50 shrink-0">
                <svg viewBox="0 0 21 21" className="w-20 h-20">
                  {qrGrid.map((row, r) =>
                    row.map((on, c) =>
                      on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#003D25" /> : null
                    )
                  )}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
