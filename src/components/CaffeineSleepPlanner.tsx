import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BellRing, Clock, Moon, Sunrise, Zap } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { applySmartRemindersFromCaffeinePlan } from '../lib/smartReminderEngine';

type SensitivityLevel = 'sensitive' | 'normal' | 'strong';

interface PlannedCup {
  hour: number; // 0..24 decimal
  labelVi: string;
  labelEn: string;
  mg: number;
  productSlug: string;
  productNameVi: string;
  productNameEn: string;
  reasonVi: string;
  reasonEn: string;
}

function formatHour(h: number): string {
  const normalized = ((h % 24) + 24) % 24;
  const hrs = Math.floor(normalized);
  const mins = Math.round((normalized - hrs) * 60);
  const hh = String(mins === 60 ? (hrs + 1) % 24 : hrs).padStart(2, '0');
  const mm = String(mins === 60 ? 0 : mins).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const CaffeineSleepPlanner: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { showToast } = useStore();
  const navigate = useNavigate();
  const isVi = lang === 'vi';

  const [wakeHour, setWakeHour] = useState<number>(6.5); // 06:30
  const [bedHour, setBedHour] = useState<number>(23); // 23:00
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>('normal');
  const [cupCount, setCupCount] = useState<1 | 2 | 3>(2);

  const plan = useMemo(() => {
    const halfLifeHours = sensitivity === 'sensitive' ? 6.5 : sensitivity === 'normal' ? 5.5 : 4.6;
    const curfewLead = sensitivity === 'sensitive' ? 10.5 : sensitivity === 'normal' ? 9 : 7.5;
    const maxSafeMg = sensitivity === 'sensitive' ? 200 : sensitivity === 'normal' ? 300 : 400;

    const effectiveBed = bedHour <= wakeHour ? bedHour + 24 : bedHour;
    const firstCupHour = wakeHour + 1.25; // +75 mins post-wake cortisol dip
    const curfewHour = Math.max(firstCupHour + 0.5, effectiveBed - curfewLead);

    const cups: PlannedCup[] = [];
    // Cup 1: Morning peak focus
    cups.push({
      hour: firstCupHour,
      labelVi: 'Ly 01 · Kích hoạt tập trung sáng',
      labelEn: 'Cup 01 · Morning Focus Launch',
      mg: sensitivity === 'sensitive' ? 115 : sensitivity === 'normal' ? 145 : 165,
      productSlug: sensitivity === 'sensitive' ? 'arabica-selection' : 'robusta-house-blend',
      productNameVi: sensitivity === 'sensitive' ? 'Arabica Selection Cầu Đất' : 'Robusta House Blend',
      productNameEn: sensitivity === 'sensitive' ? 'Cau Dat Arabica Selection' : 'Robusta House Blend',
      reasonVi: 'Sau khi thức dậy 75 phút, hormone cortisol tự nhiên hạ xuống — uống lúc này giúp tỉnh sâu và không mệt đột ngột giữa trưa.',
      reasonEn: '75 minutes after waking, morning cortisol dips — timing your first cup here prevents the midday crash.',
    });

    if (cupCount >= 2) {
      const cup2Hour = Math.min(curfewHour - 0.25, firstCupHour + 4.25);
      if (cup2Hour > firstCupHour + 1.5) {
        cups.push({
          hour: cup2Hour,
          labelVi: 'Ly 02 · Duy trì năng lượng đầu giờ chiều',
          labelEn: 'Cup 02 · Afternoon Steady Focus',
          mg: sensitivity === 'sensitive' ? 65 : sensitivity === 'normal' ? 95 : 120,
          productSlug: 'ca-phe-rang-xay-hai-hoa-500g',
          productNameVi: 'ROAR Rang Xay Hài Hòa (500g)',
          productNameEn: 'ROAR Balanced Ground (500g)',
          reasonVi: 'Hàm lượng caffeine vừa phải giúp vượt qua cơn buồn ngủ sau ăn trưa mà vẫn đào thải kịp trước giờ ngủ.',
          reasonEn: 'Moderate caffeine lifts post-lunch alertness while clearing smoothly before bedtime.',
        });
      }
    }

    if (cupCount >= 3) {
      const cup3Hour = Math.min(curfewHour, (cups[1]?.hour ?? firstCupHour) + 2.5);
      if (cup3Hour > (cups[1]?.hour ?? firstCupHour) + 1.2 && cup3Hour <= curfewHour) {
        cups.push({
          hour: cup3Hour,
          labelVi: 'Ly 03 · Chốt năng lượng nhẹ trước giờ cắt',
          labelEn: 'Cup 03 · Light Pre-Curfew Lift',
          mg: 65,
          productSlug: 'ca-phe-phin-giay-vi-thanh-hop-10',
          productNameVi: 'Phin Giấy Vị Thanh (10g)',
          productNameEn: 'Light Floral Drip Bag (10g)',
          reasonVi: 'Định lượng chuẩn 10g gọn nhẹ, hương thơm thanh giúp tăng nhịp làm việc cuối chiều mà không gây bồn chồn.',
          reasonEn: 'Precise 10g clean-floral dose adds late-afternoon clarity without jitters.',
        });
      }
    }

    const totalMg = cups.reduce((s, c) => s + c.mg, 0);

    // Pharmacokinetic curve samples from wakeHour to effectiveBed + 1
    const samples: Array<{ h: number; mg: number }> = [];
    const spanHours = effectiveBed - wakeHour;
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const h = wakeHour + (spanHours * i) / steps;
      let activeMg = 0;
      for (const c of cups) {
        if (h >= c.hour) {
          const elapsed = h - c.hour;
          // Smooth absorption ramp over 35 mins then exponential decay
          const absorption = Math.min(1, elapsed / 0.55);
          const decay = Math.pow(0.5, elapsed / halfLifeHours);
          activeMg += c.mg * absorption * decay;
        }
      }
      samples.push({ h, mg: activeMg });
    }

    const mgAtBed = Math.round(samples[samples.length - 1]?.mg || 0);
    const peakMg = Math.max(120, ...samples.map((s) => s.mg));
    const sleepSafe = mgAtBed <= 55;

    return {
      cups,
      totalMg,
      maxSafeMg,
      firstCupHour,
      curfewHour,
      effectiveBed,
      samples,
      mgAtBed,
      peakMg,
      sleepSafe,
    };
  }, [wakeHour, bedHour, sensitivity, cupCount]);

  // Build SVG path
  const svgW = 520;
  const svgH = 156;
  const padX = 14;
  const padTop = 18;
  const padBottom = 24;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;

  const points = plan.samples.map((s, idx) => {
    const x = padX + (idx / (plan.samples.length - 1)) * plotW;
    const y = padTop + plotH - (s.mg / (plan.peakMg * 1.12)) * plotH;
    return { x, y, h: s.h, mg: s.mg };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const curfewFrac = Math.min(
    1,
    Math.max(0, (plan.curfewHour - wakeHour) / (plan.effectiveBed - wakeHour))
  );
  const curfewX = padX + curfewFrac * plotW;

  return (
    <section
      id="caffeine-sleep-planner"
      className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-y lg:divide-y-0 divide-[#202020]/10 dark:divide-white/10">
        {/* LEFT: Daily Schedule Controls */}
        <div className="lg:col-span-5 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {t('Đồng Hồ Năng Lượng · Tính Theo Chu Kỳ Bán Rã Caffeine', 'Energy Clock · Pharmacokinetic Caffeine Model')}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
              {t('Lịch Uống Cà Phê Tỉnh Táo Cả Ngày & Ngủ Ngon Đêm Nay', 'Daily Caffeine & Deep-Sleep Timing Planner')}
            </h2>
            <p className="text-xs sm:text-sm text-[#202020]/70 dark:text-[#F1EFEA]/75 leading-relaxed">
              {t(
                'Chọn giờ thức dậy, giờ ngủ và độ nhạy caffeine để biết khung giờ vàng uống từng ly mà tối vẫn ngủ sâu giấc.',
                'Set your wake time, bedtime, and sensitivity to calculate optimal coffee windows and your exact caffeine curfew.'
              )}
            </p>
          </div>

          {/* Wake & Bed Sliders */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#202020] dark:text-[#F1EFEA] inline-flex items-center gap-1.5">
                  <Sunrise className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                  {t('Giờ thức dậy', 'Wake-Up Time')}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[#00552B] dark:text-[#C6A667]">
                  {formatHour(wakeHour)}
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={10}
                step={0.5}
                value={wakeHour}
                onChange={(e) => setWakeHour(Number(e.target.value))}
                className="w-full accent-[#00552B] dark:accent-[#C6A667] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#202020] dark:text-[#F1EFEA] inline-flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                  {t('Giờ đi ngủ mong muốn', 'Target Bedtime')}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[#00552B] dark:text-[#C6A667]">
                  {formatHour(bedHour)}
                </span>
              </div>
              <input
                type="range"
                min={21}
                max={25.5}
                step={0.5}
                value={bedHour}
                onChange={(e) => setBedHour(Number(e.target.value))}
                className="w-full accent-[#00552B] dark:accent-[#C6A667] cursor-pointer"
              />
            </div>
          </div>

          {/* Sensitivity & Cups */}
          <div className="space-y-4 pt-4 border-t border-[#202020]/10 dark:border-white/10">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
                {t('Mức độ nhạy với Caffeine', 'Caffeine Sensitivity')}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'sensitive', vi: 'Nhạy (≤200mg)', en: 'Sensitive' },
                  { id: 'normal', vi: 'Vừa (≤300mg)', en: 'Normal' },
                  { id: 'strong', vi: 'Đô mạnh (≤400mg)', en: 'High' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSensitivity(opt.id)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                      sensitivity === opt.id
                        ? 'bg-[#00552B] text-white border-[#00552B]'
                        : 'bg-[#FAF7F0] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 text-[#202020] dark:text-[#F1EFEA]'
                    }`}
                  >
                    {isVi ? opt.vi : opt.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
                {t('Số ly cà phê dự kiến hôm nay', 'Planned Cups Today')}
              </span>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#202020]/6 dark:bg-white/8">
                {([1, 2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCupCount(n)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      cupCount === n
                        ? 'bg-[#202020] dark:bg-[#C6A667] text-white dark:text-[#111111]'
                        : 'text-[#202020]/75 dark:text-[#F1EFEA]/80'
                    }`}
                  >
                    {n} {t('ly', n > 1 ? 'cups' : 'cup')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live Curve + Cup-by-Cup Schedule */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-[#FAF7F0]/60 dark:bg-[#0E1512]/55 space-y-5">
          {/* 3-Col Summary Strip */}
          <div className="grid grid-cols-3 gap-4 pb-4 border-b border-[#202020]/10 dark:border-white/10">
            <div>
              <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/65 block">
                {t('Giờ vàng ly đầu', 'First Cup Window')}
              </span>
              <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#00552B] dark:text-[#C6A667]">
                {formatHour(plan.firstCupHour)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/65 block">
                {t('Mốc cắt Caffeine', 'Caffeine Curfew')}
              </span>
              <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                {formatHour(plan.curfewHour)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/65 block">
                {t('Tổng / Còn lúc ngủ', 'Total / At Bedtime')}
              </span>
              <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                {plan.totalMg}mg{' '}
                <span className="text-xs font-normal text-[#00552B] dark:text-[#C6A667]">
                  / {plan.mgAtBed}mg
                </span>
              </span>
            </div>
          </div>

          {/* SVG Active Caffeine Curve */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/70">
              <span className="inline-flex items-center gap-1 font-semibold text-[#202020] dark:text-[#F1EFEA]">
                <Zap className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                {t('Đường cong Caffeine trong máu theo giờ', 'Active Caffeine Curve Throughout the Day')}
              </span>
              <span className="font-mono tabular-nums">
                {plan.sleepSafe
                  ? t('An toàn cho giấc ngủ sâu', 'Sleep-Safe Level')
                  : t('Hơi cao khi ngủ — nên giảm 1 ly', 'Slightly elevated at bedtime')}
              </span>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-3">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto block" role="img" aria-label="Caffeine Curve">
                <defs>
                  <linearGradient id="roarCaffFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00552B" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#00552B" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {/* Curfew dashed vertical marker */}
                <line
                  x1={curfewX}
                  y1={padTop}
                  x2={curfewX}
                  y2={padTop + plotH}
                  stroke="#C6A667"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <text
                  x={Math.min(svgW - 60, curfewX + 6)}
                  y={padTop + 11}
                  fill="#C6A667"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {t('CẮT', 'CUTOFF')} {formatHour(plan.curfewHour)}
                </text>

                <path d={areaPath} fill="url(#roarCaffFill)" />
                <path d={linePath} fill="none" stroke="#00552B" strokeWidth="2.5" strokeLinejoin="round" />

                {/* X-axis ticks */}
                <text x={padX} y={svgH - 6} fill="currentColor" opacity="0.55" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {formatHour(wakeHour)}
                </text>
                <text x={svgW / 2 - 14} y={svgH - 6} fill="currentColor" opacity="0.55" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {formatHour((wakeHour + plan.effectiveBed) / 2)}
                </text>
                <text x={svgW - padX - 32} y={svgH - 6} fill="currentColor" opacity="0.55" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {formatHour(bedHour)}
                </text>
              </svg>
            </div>
          </div>

          {/* Cup-by-Cup Schedule */}
          <div className="divide-y divide-[#202020]/10 dark:divide-white/10 border-t border-[#202020]/10 dark:border-white/10">
            {plan.cups.map((cup, idx) => (
              <div key={idx} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-mono font-bold tabular-nums text-[#00552B] dark:text-[#C6A667]">
                      {formatHour(cup.hour)}
                    </span>
                    <span className="font-bold text-[#202020] dark:text-[#F1EFEA]">
                      {isVi ? cup.labelVi : cup.labelEn}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#202020]/60 dark:text-[#F1EFEA]/65">
                      · ~{cup.mg}mg
                    </span>
                  </div>
                  <p className="text-xs text-[#202020]/72 dark:text-[#F1EFEA]/75 leading-relaxed">
                    {isVi ? cup.reasonVi : cup.reasonEn}
                  </p>
                </div>
                <Link
                  to={localePath(`/product/${cup.productSlug}`)}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>{isVi ? cup.productNameVi : cup.productNameEn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>

          {/* 1-Click Sync to Smart Voice Reminders */}
          <div className="pt-4 border-t border-[#202020]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70">
              {t(
                'Tự động nạp toàn bộ giờ uống cà phê & giờ cắt caffeine trên vào Lịch Nhắc Giọng Nói ROAR.',
                'Auto-schedule all calculated cup times & your curfew into ROAR Smart Voice Reminders.'
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                applySmartRemindersFromCaffeinePlan(
                  plan.cups.map((c) => ({
                    time: formatHour(c.hour),
                    labelVi: c.labelVi,
                    labelEn: c.labelEn,
                    productNameVi: c.productNameVi,
                    productNameEn: c.productNameEn,
                  })),
                  formatHour(plan.curfewHour)
                );
                showToast(
                  t(
                    `Đã đồng bộ ${plan.cups.length + 1} mốc nhắc giọng nói từ biểu đồ Caffeine của bạn!`,
                    `Synced ${plan.cups.length + 1} voice reminders from your Caffeine chart!`
                  )
                );
                navigate(localePath('/lich-nhac-giong-noi'));
              }}
              className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <BellRing className="w-3.5 h-3.5 text-[#C6A667]" />
              <span>{t('Bật Lịch Nhắc Giọng Nói Từ Biểu Đồ Này', 'Sync to Smart Voice Reminders')}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
