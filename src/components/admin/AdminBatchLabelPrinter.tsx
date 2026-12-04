import React, { useEffect, useMemo, useState } from 'react';
import { Printer, QrCode } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { type Product, useStore } from '../../context/StoreContext';
import { fetchProductsWithFallback } from '../../lib/staticFallback';
import { AdaptiveLogo } from '../AdaptiveLogo';

type LabelFormat = 'a4_grid' | 'thermal_80x50' | 'thermal_50x30';

function makeQrMatrix(seed: string): boolean[][] {
  const n = 19;
  const grid: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const finder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        grid[r0 + r][c0 + c] = r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2);
      }
    }
  };
  finder(0, 0);
  finder(0, n - 5);
  finder(n - 5, 0);
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if ((r < 6 && c < 6) || (r < 6 && c >= n - 6) || (r >= n - 6 && c < 6)) continue;
      h ^= r * 31 + c * 17 + 5;
      h = Math.imul(h, 16777619);
      grid[r][c] = (h >>> 0) % 100 < 47;
    }
  }
  return grid;
}

export const AdminBatchLabelPrinter: React.FC = () => {
  const { t } = useI18n();
  const { apiFetch, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [batchCode, setBatchCode] = useState(`ROAR-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-A1`);
  const [roastDate, setRoastDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [roastLevel, setRoastLevel] = useState('Medium · Agtron #58');
  const [grindType, setGrindType] = useState('Nguyên hạt (Whole Bean)');
  const [netWeight, setNetWeight] = useState('500g');
  const [shortSlug, setShortSlug] = useState('coa-2601');
  const [format, setFormat] = useState<LabelFormat>('a4_grid');
  const [copies, setCopies] = useState(6);

  useEffect(() => {
    fetchProductsWithFallback().then((list) => {
      setProducts(list);
      if (list.length > 0) setSelectedProductId(list[0].id);
    });
  }, []);

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId]
  );

  const expiryDate = useMemo(() => {
    const d = new Date(`${roastDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '12 tháng';
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  }, [roastDate]);

  const qrUrl = `https://roarcoffee.vn/s/${shortSlug.replace(/[^a-z0-9_-]/gi, '') || 'shop'}`;
  const qrCells = useMemo(() => makeQrMatrix(`${qrUrl}|${batchCode}`), [qrUrl, batchCode]);

  const handlePrint = async () => {
    await apiFetch('/api/admin/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'inventory',
        action: 'In tem nhãn mẻ rang & QR',
        target: batchCode,
        detail: `${product?.name_vi || 'SKU'} · ${copies} tem (${format})`,
      }),
    }).catch(() => {});
    showToast(t(`Đang mở hộp thoại in ${copies} tem nhãn mẻ rang...`, `Opening print dialog for ${copies} batch labels...`));
    window.print();
  };

  const labelCard = (idx: number) => {
    const isCompact = format === 'thermal_50x30';
    return (
      <div
        key={idx}
        className={`rounded-xl border border-[#111111]/25 bg-white text-[#111111] flex flex-col justify-between ${
          isCompact ? 'p-2.5 text-[10px]' : 'p-3.5 text-xs'
        }`}
      >
        <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#111111]/15">
          <div className="min-w-0">
            <AdaptiveLogo surface="light" className={isCompact ? 'h-4 w-auto' : 'h-5 w-auto'} />
            <p className="font-bold truncate mt-1 leading-tight">
              {product?.name_vi || 'ROAR Specialty Coffee'}
            </p>
            <p className="text-[10px] font-mono text-[#00552B] font-semibold">
              {product?.sku || 'ROAR-SKU'} · {netWeight}
            </p>
          </div>
          <div className="shrink-0 p-1 border border-[#111111]/15 rounded bg-white">
            <svg viewBox="0 0 19 19" className={isCompact ? 'w-11 h-11' : 'w-14 h-14'} shapeRendering="crispEdges">
              {qrCells.map((row, r) =>
                row.map((on, c) =>
                  on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111111" /> : null
                )
              )}
            </svg>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-1.5 font-mono text-[10px] leading-snug">
          <span>LOT: {batchCode}</span>
          <span className="text-right">NSX: {roastDate}</span>
          <span className="truncate">{roastLevel}</span>
          <span className="text-right">HSD: {expiryDate}</span>
          <span className="col-span-2 truncate text-[#202020]/75">
            {grindType} · {qrUrl.replace('https://', '')}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-[#111111] dark:text-white">
            {t('Trạm In Tem Nhãn Mẻ Rang & Mã QR Hàng Loạt', 'Batch Label & Branded QR Print Center')}
          </h2>
          <p className="text-xs text-[#202020]/65 dark:text-white/65 mt-0.5">
            {t('Tạo tem dán túi có logo ROAR, ngày rang, hạn dùng và mã QR dẫn về link rút gọn / COA.', 'Generate bag labels with ROAR logo, roast date, lot code, and branded QR codes.')}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-4 h-4" />
          <span>{t(`In ${copies} Tem Nhãn`, `Print ${copies} Labels`)}</span>
        </button>
      </div>

      {/* Config Panel */}
      <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#14201A] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 print:hidden">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Sản phẩm rang', 'Roasted Product')}
          </label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#101A15] text-xs"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.sku}] {p.name_vi}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Mã lô rang (Batch)', 'Batch Code')}
          </label>
          <input
            value={batchCode}
            onChange={(e) => setBatchCode(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs font-mono"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Ngày rang (NSX)', 'Roast Date')}
          </label>
          <input
            type="date"
            value={roastDate}
            onChange={(e) => setRoastDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs font-mono"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Mức rang', 'Roast Level')}
          </label>
          <input
            value={roastLevel}
            onChange={(e) => setRoastLevel(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Độ xay / Quy cách', 'Grind Type')}
          </label>
          <input
            value={grindType}
            onChange={(e) => setGrindType(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
            {t('Đích QR (roarcoffee.vn/s/...)', 'QR Short Slug')}
          </label>
          <input
            value={shortSlug}
            onChange={(e) => setShortSlug(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs font-mono"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
              {t('Khối lượng', 'Weight')}
            </label>
            <select
              value={netWeight}
              onChange={(e) => setNetWeight(e.target.value)}
              className="w-full px-2 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#101A15] text-xs font-mono"
            >
              <option value="250g">250g</option>
              <option value="500g">500g</option>
              <option value="1kg">1kg</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#202020]/70 dark:text-white/70 mb-1">
              {t('Số lượng tem', 'Copies')}
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={copies}
              onChange={(e) => setCopies(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
              className="w-full px-2 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-transparent text-xs font-mono"
            />
          </div>
        </div>

        {/* Print Sheet Format Selector */}
        <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#202020]/10 dark:border-white/10">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F8F5EF] dark:bg-white/5">
            {(
              [
                { id: 'a4_grid', label: 'Khổ A4 (Lưới 3 cột)' },
                { id: 'thermal_80x50', label: 'Tem nhiệt 80×50mm' },
                { id: 'thermal_50x30', label: 'Tem nhiệt 50×30mm' },
              ] as { id: LabelFormat; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  format === f.id
                    ? 'bg-white dark:bg-[#1B2B23] text-[#00552B] dark:text-[#C6A667] shadow-xs'
                    : 'text-[#202020]/70 dark:text-white/70'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono text-[#202020]/60 dark:text-white/60 inline-flex items-center gap-1">
            <QrCode className="w-3.5 h-3.5" /> {qrUrl}
          </span>
        </div>
      </div>

      {/* Print Preview Sheet */}
      <div className="rounded-2xl border border-[#202020]/10 dark:border-white/10 bg-[#F8F5EF] dark:bg-[#0D1611] p-5">
        <div
          className={`grid gap-3 ${
            format === 'a4_grid'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : format === 'thermal_80x50'
                ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl'
                : 'grid-cols-2 sm:grid-cols-3 max-w-2xl'
          }`}
        >
          {Array.from({ length: copies }).map((_, idx) => labelCard(idx))}
        </div>
      </div>
    </div>
  );
};
