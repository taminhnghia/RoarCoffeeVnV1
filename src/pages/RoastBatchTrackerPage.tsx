import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Flame,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useI18n } from '../i18n/I18nContext';

interface RoastCurvePoint {
  min: number;
  tempC: number;
  phase: string;
}

interface RoastBatchDto {
  id: number;
  batch_code: string;
  product_slug: string;
  product_name_vi: string;
  product_name_en: string;
  origin_region: string;
  farm_partner: string;
  harvest_crop: string;
  altitude_m: string;
  process_method: string;
  moisture_pct: string;
  roast_date: string;
  roast_level: string;
  agtron_score: string;
  roaster_master: string;
  best_from_day: number;
  best_to_day: number;
  cupping_score: number;
  tasting_notes_vi: string;
  tasting_notes_en: string;
  coa_ref: string;
  daysSinceRoast: number;
  freshnessStage: 'degassing' | 'peak' | 'mature';
  freshnessLabelVi: string;
  freshnessLabelEn: string;
  roastCurve: RoastCurvePoint[];
}

const PHASE_NOTES: Record<string, { vi: string; en: string }> = {
  Charge: { vi: 'Nạp hạt nhân xanh vào trống rang nóng để ổn định nhiệt.', en: 'Green beans enter preheated drum for thermal soak.' },
  'Turning Point': { vi: 'Điểm cân bằng nhiệt thấp nhất trước khi hạt bắt đầu hấp thụ năng lượng.', en: 'Lowest bean-probe equilibrium before steady exothermic rise.' },
  Yellowing: { vi: 'Hạt thoát ẩm, chuyển sang sắc vàng cỏ khô & hương bánh mì nướng nhẹ.', en: 'Moisture evaporates as beans shift golden with sweet cereal notes.' },
  Maillard: { vi: 'Phản ứng đường–axit amin kiến tạo vị caramel, socola và độ ngọt hậu.', en: 'Maillard browning builds cocoa, caramel, and syrupy body.' },
  'First Crack': { vi: 'Hạt giãn nở, tiếng nổ đầu tiên báo hiệu hương thơm đặc sản bùng nổ.', en: 'First audible crack releases volatile floral and fruity aromatics.' },
  Drop: { vi: 'Xả mẻ làm nguội nhanh trong 3 phút để khóa trọn hương vị đỉnh cao.', en: 'Rapid cooling tray drop locks peak sweetness and clean finish.' },
};

export const RoastBatchTrackerPage: React.FC = () => {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { lang, t, localePath } = useI18n();
  const { apiFetch } = useStore();

  const [batches, setBatches] = useState<RoastBatchDto[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<RoastBatchDto | null>(null);
  const [query, setQuery] = useState(code || '');
  const [loading, setLoading] = useState(true);
  const [notFoundMsg, setNotFoundMsg] = useState('');
  const [activePointIdx, setActivePointIdx] = useState<number>(4);

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/roast-batches')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list: RoastBatchDto[] = Array.isArray(d?.batches) ? d.batches : [];
        setBatches(list);
        if (!code && list.length > 0) {
          setSelectedBatch(list[0]);
          setQuery(list[0].batch_code);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  useEffect(() => {
    if (!code) return;
    setQuery(code);
    setNotFoundMsg('');
    apiFetch(`/api/roast-batches/${encodeURIComponent(code)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          setNotFoundMsg(data?.error || t('Không tìm thấy mã lô rang này.', 'Batch code not found.'));
          return;
        }
        if (data?.batch) {
          setSelectedBatch(data.batch);
          setActivePointIdx(Math.max(0, (data.batch.roastCurve?.length || 1) - 1));
        }
      })
      .catch(() => {});
  }, [code, apiFetch]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    setNotFoundMsg('');
    const res = await apiFetch(`/api/roast-batches/${encodeURIComponent(cleaned)}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.batch) {
      setNotFoundMsg(data?.error || t('Không tìm thấy mã lô rang này.', 'Batch code not found.'));
      return;
    }
    setSelectedBatch(data.batch);
    navigate(localePath(`/trace/${data.batch.batch_code}`), { replace: true });
  };

  // Compute SVG geometry for Roast Curve
  const chartGeometry = useMemo(() => {
    const pts = selectedBatch?.roastCurve || [];
    if (pts.length < 2) return null;
    const width = 680;
    const height = 270;
    const padL = 50;
    const padR = 26;
    const padT = 26;
    const padB = 42;
    const maxMin = Math.max(12, ...pts.map((p) => p.min));
    const minTemp = 70;
    const maxTemp = 230;

    const mapped = pts.map((p) => {
      const x = padL + (p.min / maxMin) * (width - padL - padR);
      const y = height - padB - ((p.tempC - minTemp) / (maxTemp - minTemp)) * (height - padT - padB);
      return { ...p, x, y };
    });

    const polyline = mapped.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `M ${mapped[0].x.toFixed(1)} ${(height - padB).toFixed(1)} ` +
      mapped.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
      ` L ${mapped[mapped.length - 1].x.toFixed(1)} ${(height - padB).toFixed(1)} Z`;

    return { width, height, padL, padR, padT, padB, maxMin, minTemp, maxTemp, mapped, polyline, areaPath };
  }, [selectedBatch]);

  const freshnessPct = useMemo(() => {
    if (!selectedBatch) return 50;
    const totalWindow = Math.max(50, selectedBatch.best_to_day + 10);
    return Math.max(4, Math.min(96, Math.round((selectedBatch.daysSinceRoast / totalWindow) * 100)));
  }, [selectedBatch]);

  return (
    <div className="min-h-screen bg-[#F8F5EF] dark:bg-[#0E1512] pb-20">
      {/* Header Band */}
      <section className="bg-[#003D25] text-[#F8F5EF] border-b border-[#C6A667]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#C6A667] flex items-center gap-2">
                <QrCode className="w-3.5 h-3.5" />
                {t('ROAR LIVE ROAST TRACEABILITY · MINH BẠCH MẺ RANG', 'ROAR LIVE ROAST TRACEABILITY · TRANSPARENT ROAST LOG')}
              </p>
              <h1 className="mt-3 text-3xl sm:text-5xl font-serif font-semibold tracking-tight text-white leading-[1.12]">
                {t('Truy xuất hồ sơ mẻ rang từ nông trại tới tách cà phê.', 'Trace every roast lot from farm harvest to your cup.')}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl">
                {t(
                  'Nhập mã lô in trên bao bì ROAR COFFEE để kiểm tra ngày rang, biểu đồ nhiệt độ trống rang thực tế, trạng thái xả khí CO₂ (degassing) và chứng nhận chất lượng COA.',
                  'Enter the lot code printed on your ROAR bag to inspect the roast date, live drum temperature curve, CO₂ degassing freshness window, and COA quality specs.'
                )}
              </p>
            </div>

            <form onSubmit={handleSearch} className="lg:col-span-5">
              <label className="block text-[11px] font-mono uppercase tracking-widest text-[#C6A667] mb-2">
                {t('Tra cứu mã lô (VD: ROAR-2611-SIG)', 'Search Lot Code (e.g. ROAR-2611-SIG)')}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ROAR-2611-SIG"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 font-mono text-sm focus:outline-none focus:border-[#C6A667]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-[#C6A667] hover:bg-[#b59454] text-[#0E1512] font-semibold text-sm transition cursor-pointer shrink-0"
                >
                  {t('Tra cứu', 'Trace')}
                </button>
              </div>
              {notFoundMsg && <p className="mt-2 text-xs text-amber-300">{notFoundMsg}</p>}
            </form>
          </div>

          {/* Quick Lot Selector */}
          {batches.length > 0 && (
            <div className="mt-8 pt-5 border-t border-white/15">
              <p className="text-[11px] font-mono uppercase tracking-wider text-white/60 mb-2.5">
                {t('Các mẻ rang gần nhất tại xưởng ROAR:', 'Latest roasted lots at ROAR Roastery:')}
              </p>
              <div className="flex flex-wrap gap-2">
                {batches.map((b) => {
                  const active = selectedBatch?.batch_code === b.batch_code;
                  return (
                    <button
                      type="button"
                      key={b.batch_code}
                      onClick={() => {
                        setSelectedBatch(b);
                        setQuery(b.batch_code);
                        setNotFoundMsg('');
                        navigate(localePath(`/trace/${b.batch_code}`), { replace: true });
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition cursor-pointer ${
                        active
                          ? 'bg-[#C6A667] text-[#0E1512] border-[#C6A667] font-bold'
                          : 'bg-white/5 text-white/85 border-white/15 hover:border-[#C6A667]/60'
                      }`}
                    >
                      {b.batch_code} · {lang === 'vi' ? b.product_name_vi : b.product_name_en}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Dossier Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {loading && !selectedBatch ? (
          <div className="py-16 text-center text-sm text-[#202020]/60 dark:text-white/60">
            {t('Đang tải hồ sơ mẻ rang...', 'Loading roast dossier...')}
          </div>
        ) : !selectedBatch ? (
          <div className="bg-white dark:bg-[#131D19] border border-[#202020]/10 dark:border-white/10 rounded-2xl p-10 text-center">
            <p className="text-sm text-[#202020]/70 dark:text-white/70">
              {t('Chọn một mã lô ở trên để xem chi tiết hồ sơ rang.', 'Select a batch code above to inspect its full roast log.')}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Top Identity & Freshness Bar */}
            <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#202020]/10 dark:border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded bg-[#00552B] text-white font-semibold">
                      LOT #{selectedBatch.batch_code}
                    </span>
                    <span className="text-[#202020]/65 dark:text-white/65">COA: {selectedBatch.coa_ref}</span>
                    <span className="text-[#00552B] dark:text-[#C6A667] font-semibold tabular-nums">
                      SCA {selectedBatch.cupping_score.toFixed(1)} pts
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-2xl sm:text-3xl font-serif font-semibold text-[#202020] dark:text-white">
                    {lang === 'vi' ? selectedBatch.product_name_vi : selectedBatch.product_name_en}
                  </h2>
                  <p className="mt-1 text-sm text-[#202020]/70 dark:text-white/70">
                    {lang === 'vi' ? selectedBatch.tasting_notes_vi : selectedBatch.tasting_notes_en}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link
                    to={localePath(`/product/${selectedBatch.product_slug}`)}
                    className="px-4 py-2.5 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {t('Đặt đúng mẻ rang này', 'Order This Roast Lot')}
                  </Link>
                  <Link
                    to={localePath(`/subscriptions?product=${selectedBatch.product_slug}`)}
                    className="px-4 py-2.5 rounded-xl border border-[#00552B] dark:border-[#C6A667] text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B]/5 text-xs sm:text-sm font-semibold flex items-center gap-2 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {t('Giao định kỳ -15%', 'Subscribe & Save 15%')}
                  </Link>
                </div>
              </div>

              {/* Degassing Freshness Timeline */}
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#202020] dark:text-white">
                      {t('Trạng thái độ tươi & xả khí CO₂ (Degassing)', 'Live Degassing & Freshness Status')}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#00552B] dark:text-[#7CE0A8] tabular-nums">
                    {t(`Đã rang ${selectedBatch.daysSinceRoast} ngày (${selectedBatch.roast_date})`, `${selectedBatch.daysSinceRoast} days post-roast (${selectedBatch.roast_date})`)}
                  </span>
                </div>

                <div className="relative h-3 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                  <div className="absolute inset-y-0 left-0 w-[12%] bg-amber-400/70" />
                  <div className="absolute inset-y-0 left-[12%] w-[70%] bg-[#00552B]" />
                  <div className="absolute inset-y-0 left-[82%] right-0 bg-[#C6A667]/70" />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#0E1512] shadow"
                    style={{ left: `calc(${freshnessPct}% - 7px)` }}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#00552B] dark:text-[#7CE0A8] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {lang === 'vi' ? selectedBatch.freshnessLabelVi : selectedBatch.freshnessLabelEn}
                  </span>
                  <span className="text-[#202020]/60 dark:text-white/60 font-mono tabular-nums">
                    {t(
                      `Đỉnh hương vị: Ngày ${selectedBatch.best_from_day} – Ngày ${selectedBatch.best_to_day}`,
                      `Peak window: Day ${selectedBatch.best_from_day} – Day ${selectedBatch.best_to_day}`
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Chart + Spec Sheet */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* SVG Roast Curve */}
              <div className="lg:col-span-7 bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-widest text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      {t('Biểu đồ nhiệt độ trống rang (Roast Profile)', 'Live Drum Temperature Curve')}
                    </p>
                    <h3 className="text-lg font-serif font-semibold text-[#202020] dark:text-white mt-0.5">
                      {selectedBatch.roast_level} · Agtron #{selectedBatch.agtron_score}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#202020]/60 dark:text-white/60">
                    {t('Chọn điểm để xem phản ứng hương', 'Tap nodes to inspect phases')}
                  </span>
                </div>

                {chartGeometry && (
                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                      className="w-full h-auto min-w-[480px]"
                      role="img"
                      aria-label="Roast temperature curve"
                    >
                      <defs>
                        <linearGradient id="roarCurveFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#00552B" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#00552B" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {[80, 120, 160, 200, 220].map((temp) => {
                        const y =
                          chartGeometry.height -
                          chartGeometry.padB -
                          ((temp - chartGeometry.minTemp) / (chartGeometry.maxTemp - chartGeometry.minTemp)) *
                            (chartGeometry.height - chartGeometry.padT - chartGeometry.padB);
                        return (
                          <g key={temp}>
                            <line
                              x1={chartGeometry.padL}
                              y1={y}
                              x2={chartGeometry.width - chartGeometry.padR}
                              y2={y}
                              stroke="currentColor"
                              strokeOpacity="0.1"
                              strokeDasharray="3 4"
                            />
                            <text
                              x={chartGeometry.padL - 8}
                              y={y + 4}
                              textAnchor="end"
                              fontSize="10"
                              fill="currentColor"
                              opacity="0.55"
                              fontFamily="monospace"
                            >
                              {temp}°C
                            </text>
                          </g>
                        );
                      })}

                      <path d={chartGeometry.areaPath} fill="url(#roarCurveFill)" />
                      <polyline
                        fill="none"
                        stroke="#00552B"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartGeometry.polyline}
                      />

                      {chartGeometry.mapped.map((pt, idx) => {
                        const active = idx === activePointIdx;
                        return (
                          <g
                            key={`${pt.phase}-${idx}`}
                            className="cursor-pointer"
                            onClick={() => setActivePointIdx(idx)}
                            onMouseEnter={() => setActivePointIdx(idx)}
                          >
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={active ? 7 : 5}
                              fill={active ? '#C6A667' : '#00552B'}
                              stroke="#FFFFFF"
                              strokeWidth="2"
                            />
                            <text
                              x={pt.x}
                              y={pt.y - 12}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight={active ? '700' : '500'}
                              fill="currentColor"
                            >
                              {pt.tempC}°C
                            </text>
                            <text
                              x={pt.x}
                              y={chartGeometry.height - 14}
                              textAnchor="middle"
                              fontSize="10"
                              fill="currentColor"
                              opacity={active ? '1' : '0.6'}
                              fontFamily="monospace"
                            >
                              {pt.min}m
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}

                {selectedBatch.roastCurve[activePointIdx] && (
                  <div className="mt-4 p-4 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#00552B] dark:text-[#C6A667] uppercase tracking-wider">
                        {selectedBatch.roastCurve[activePointIdx].phase} ·{' '}
                        {selectedBatch.roastCurve[activePointIdx].min} {t('phút', 'min')} ·{' '}
                        {selectedBatch.roastCurve[activePointIdx].tempC}°C
                      </p>
                      <p className="text-xs text-[#202020]/75 dark:text-white/75 mt-1">
                        {PHASE_NOTES[selectedBatch.roastCurve[activePointIdx].phase]
                          ? lang === 'vi'
                            ? PHASE_NOTES[selectedBatch.roastCurve[activePointIdx].phase].vi
                            : PHASE_NOTES[selectedBatch.roastCurve[activePointIdx].phase].en
                          : t('Điểm kiểm soát nhiệt tiêu chuẩn của nghệ nhân rang ROAR.', 'Standard thermal milestone logged by ROAR Roaster.')}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Lab & Origin Spec Grid */}
              <div className="lg:col-span-5 bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C6A667]" />
                  <h3 className="text-lg font-serif font-semibold text-[#202020] dark:text-white">
                    {t('Hồ sơ vùng nguyên liệu & kiểm định', 'Origin & Lab Dossier')}
                  </h3>
                </div>

                <dl className="divide-y divide-[#202020]/10 dark:divide-white/10 text-sm">
                  {[
                    { k: t('Vùng nguyên liệu', 'Origin Region'), v: selectedBatch.origin_region },
                    { k: t('Nông trại đối tác', 'Partner Farm'), v: selectedBatch.farm_partner },
                    { k: t('Niên vụ thu hoạch', 'Harvest Crop'), v: selectedBatch.harvest_crop },
                    { k: t('Độ cao canh tác', 'Altitude'), v: selectedBatch.altitude_m },
                    { k: t('Phương pháp sơ chế', 'Process Method'), v: selectedBatch.process_method },
                    { k: t('Độ ẩm nhân xanh', 'Green Moisture'), v: selectedBatch.moisture_pct },
                    { k: t('Mức rang / Agtron', 'Roast / Agtron'), v: `${selectedBatch.roast_level} (Agtron #${selectedBatch.agtron_score})` },
                    { k: t('Nghệ nhân phụ trách', 'Master Roaster'), v: selectedBatch.roaster_master },
                  ].map((row) => (
                    <div key={row.k} className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-xs text-[#202020]/60 dark:text-white/60">{row.k}</dt>
                      <dd className="text-xs sm:text-sm font-medium text-[#202020] dark:text-white text-right">{row.v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="pt-2 flex items-center gap-2.5 text-xs text-[#00552B] dark:text-[#C6A667]">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>
                    {t(
                      '100% hạt nhân sạch kiểm định không tạp chất · Đóng gói van 1 chiều bảo toàn hương thơm.',
                      '100% defect-screened specialty beans · Sealed with one-way aroma valve.'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
