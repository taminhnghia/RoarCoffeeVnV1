import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CalendarCheck2, Check, Download, Share2, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { OFFICIAL_LOGOS } from '../lib/media';
import { copyShareText } from '../lib/socialShare';

interface HabitDay {
  day: number;
  titleVi: string;
  titleEn: string;
  taskVi: string;
  taskEn: string;
  tipVi: string;
  tipEn: string;
  rewardBeans: number;
}

const CHALLENGE_DAYS: HabitDay[] = [
  {
    day: 1,
    titleVi: 'Ngày 1 · Cảm Vị Đen Mộc Nguyên Bản',
    titleEn: 'Day 1 · Pure Black Tasting',
    taskVi: 'Thử 3 ngụm đầu tiên không đường, không sữa để lưỡi cảm nhận trọn vị ngọt tự nhiên và sô-cô-la của hạt rang mộc.',
    taskEn: 'Take your first 3 sips black with zero sugar to notice natural roast sweetness and dark cacao notes.',
    tipVi: 'Nhấm từng ngụm nhỏ và để cà phê lan đều 2 bên lưỡi 3 giây trước khi nuốt.',
    tipEn: 'Sip slowly and let the coffee coat your palate for 3 seconds.',
    rewardBeans: 15,
  },
  {
    day: 2,
    titleVi: 'Ngày 2 · Nghi Thức Ủ Bloom 30 Giây',
    titleEn: 'Day 2 · 30-Second Bloom Ritual',
    taskVi: 'Rót lượng nước nóng bằng 2 lần khối lượng bột (VD: 20g bột → 40ml nước 92°C) và đợi 30 giây cho khí CO₂ thoát ra.',
    taskEn: 'Pour 2x coffee weight in 92°C water (e.g., 40ml for 20g grounds) and wait 30 seconds for degassing.',
    tipVi: 'Ủ bloom đúng chuẩn giúp tách cà phê giảm hẳn vị chát gắt và dậy hương hạt dẻ rõ rệt.',
    tipEn: 'Proper blooming removes harsh astringency and unlocks nutty aromatics.',
    rewardBeans: 20,
  },
  {
    day: 3,
    titleVi: 'Ngày 3 · So Sánh Hương Khô & Hương Ướt',
    titleEn: 'Day 3 · Dry Fragrance vs. Wet Aroma',
    taskVi: 'Ngửi mùi bột cà phê ngay sau khi mở túi (Fragrance), sau đó ngửi lại lúc vừa rót nước nóng (Aroma) để thấy 2 tầng hương khác nhau.',
    taskEn: 'Smell freshly ground dry coffee first, then inhale the steam after pouring hot water to contrast both aroma layers.',
    tipVi: 'Cột mốc Ngày 3 mở khóa huy hiệu "Người Thưởng Thức Tinh Tế".',
    tipEn: 'Day 3 milestone unlocks the "Refined Palate" milestone.',
    rewardBeans: 25,
  },
  {
    day: 4,
    titleVi: 'Ngày 4 · Khung Giờ Vàng Trước 14:00',
    titleEn: 'Day 4 · Pre-2PM Caffeine Window',
    taskVi: 'Thưởng thức tách cà phê cuối cùng trong ngày trước 14:00 để tối ưu sự tỉnh táo chiều và giấc ngủ sâu ban đêm.',
    taskEn: 'Enjoy your final cup before 2:00 PM to maximize afternoon clarity while protecting deep sleep.',
    tipVi: 'Bạn có thể kiểm tra chi tiết chu kỳ đào thải tại tab Lịch Caffeine của ROAR Coffee Lab.',
    tipEn: 'Check your exact caffeine curve in ROAR Coffee Lab’s Caffeine Planner.',
    rewardBeans: 25,
  },
  {
    day: 5,
    titleVi: 'Ngày 5 · Thử Tỉ Lệ Vàng Chuẩn Barista',
    titleEn: 'Day 5 · Golden Ratio Calibration',
    taskVi: 'Dùng cân hoặc thìa định lượng pha chuẩn tỉ lệ: Phin 1:3.5 (25g : 90ml) hoặc Pour-Over 1:15 (15g : 225ml).',
    taskEn: 'Measure accurately: Vietnamese Phin 1:3.5 (25g:90ml) or Pour-Over 1:15 (15g:225ml).',
    tipVi: 'Định lượng chuẩn 1 lần giúp bạn pha ly nào cũng ngon đồng đều như quán specialty.',
    tipEn: 'Consistent ratio equals café-grade repeatability every morning.',
    rewardBeans: 30,
  },
  {
    day: 6,
    titleVi: 'Ngày 6 · Cảm Vị Khi Cà Phê Nguội Dần',
    titleEn: 'Day 6 · Temperature Tasting Curve',
    taskVi: 'Thử 1 ngụm lúc nóng (65°C), 1 ngụm lúc ấm (50°C) và 1 ngụm lúc nguội (35°C) — bạn sẽ bất ngờ vì vị ngọt hậu tăng mạnh lúc ấm!',
    taskEn: 'Taste at hot (65°C), warm (50°C), and cool (35°C) — notice sweetness blossoming as it cools!',
    tipVi: 'Hạt rang mộc chất lượng cao càng nguội càng sạch vị và ngọt hậu, không bị gắt cổ.',
    tipEn: 'High-grade clean roasts taste sweeter and cleaner as they cool down.',
    rewardBeans: 35,
  },
  {
    day: 7,
    titleVi: 'Ngày 7 · Pha 1 Tách Tặng Người Thân / Đồng Nghiệp',
    titleEn: 'Day 7 · Brew a Cup for Someone Else',
    taskVi: 'Tự tay pha 1 ly cà phê ROAR tặng người thân, bạn bè hoặc đồng nghiệp và ghi lại cảm nhận hoàn thành hành trình 7 ngày!',
    taskEn: 'Hand-brew a cup of ROAR Coffee for a loved one or teammate and celebrate completing all 7 days!',
    tipVi: 'Hoàn thành Ngày 7 để nhận +50 Bean & tải Chứng Nhận 9:16 "ROAR Coffee Connoisseur"!',
    tipEn: 'Complete Day 7 for +50 Beans and your 9:16 ROAR Coffee Connoisseur Certificate!',
    rewardBeans: 50,
  },
];

const STORAGE_KEY = 'roar_7day_habit_challenge_v1';

interface HabitStorage {
  completedDays: number[];
  notes: Record<number, string>;
  participantName: string;
}

function loadHabitStorage(): HabitStorage {
  if (typeof window === 'undefined') {
    return { completedDays: [], notes: {}, participantName: '' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedDays: [], notes: {}, participantName: '' };
    const parsed = JSON.parse(raw);
    return {
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      participantName: typeof parsed.participantName === 'string' ? parsed.participantName : '',
    };
  } catch {
    return { completedDays: [], notes: {}, participantName: '' };
  }
}

export const SevenDayHabitChallenge: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { user, showToast } = useStore();
  const isVi = lang === 'vi';

  const [store, setStore] = useState<HabitStorage>(() => loadHabitStorage());
  const [nameInput, setNameInput] = useState(store.participantName || user?.fullName || '');
  const [pageCopied, setPageCopied] = useState(false);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLogoImg(img);
    img.src = OFFICIAL_LOGOS.horizontal;
  }, []);

  const persist = (next: HabitStorage) => {
    setStore(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleDayComplete = (dayObj: HabitDay) => {
    const already = store.completedDays.includes(dayObj.day);
    if (already) return;
    const next: HabitStorage = {
      ...store,
      participantName: nameInput.trim() || store.participantName,
      completedDays: [...store.completedDays, dayObj.day].sort((a, b) => a - b),
    };
    persist(next);
    try {
      const prev = Number(window.localStorage.getItem('roar_bonus_beans_v1') || '0');
      window.localStorage.setItem('roar_bonus_beans_v1', String(prev + dayObj.rewardBeans));
    } catch {
      // ignore
    }
    showToast(
      t(
        `Hoàn thành Ngày ${dayObj.day}! +${dayObj.rewardBeans} ROAR Bean đã cộng vào hành trình của bạn.`,
        `Day ${dayObj.day} completed! +${dayObj.rewardBeans} ROAR Beans awarded.`
      )
    );
  };

  const updateDayNote = (day: number, value: string) => {
    persist({
      ...store,
      notes: { ...store.notes, [day]: value },
    });
  };

  const completedCount = store.completedDays.length;
  const totalBeansEarned = CHALLENGE_DAYS.filter((d) => store.completedDays.includes(d.day)).reduce(
    (sum, d) => sum + d.rewardBeans,
    0
  );
  const progressPct = Math.round((completedCount / 7) * 100);
  const displayName = nameInput.trim() || user?.fullName || (isVi ? 'Người Yêu Cà Phê ROAR' : 'ROAR Coffee Enthusiast');

  const drawCertificate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1920;
    canvas.width = W;
    canvas.height = H;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#003D25');
    grad.addColorStop(0.55, '#072217');
    grad.addColorStop(1, '#04120C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.055;
      const wmW = 480;
      const wmH = (logoImg.height / logoImg.width) * wmW;
      ctx.drawImage(logoImg, (W - wmW) / 2, (H - wmH) / 2, wmW, wmH);
      ctx.restore();

      const crestW = 240;
      const crestH = (logoImg.height / logoImg.width) * crestW;
      ctx.drawImage(logoImg, (W - crestW) / 2, 130, crestW, crestH);
    }

    ctx.strokeStyle = 'rgba(198, 166, 103, 0.58)';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 58, W - 116, H - 116);
    ctx.strokeStyle = 'rgba(198, 166, 103, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(78, 78, W - 156, H - 156);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#C6A667';
    ctx.font = '600 30px "Be Vietnam Pro", sans-serif';
    ctx.fillText(isVi ? 'CHỨNG NHẬN HÀNH TRÌNH 7 NGÀY' : '7-DAY COFFEE RITUAL CERTIFICATE', W / 2, 330);

    ctx.fillStyle = '#F8F5EF';
    ctx.font = '700 68px "Playfair Display", serif';
    ctx.fillText(
      completedCount === 7
        ? isVi
          ? 'Bậc Thầy Gu Cà Phê'
          : 'ROAR Coffee Connoisseur'
        : isVi
        ? `Tiến Độ ${completedCount}/7 Ngày`
        : `${completedCount}/7 Days Progress`,
      W / 2,
      480
    );

    ctx.fillStyle = 'rgba(248, 245, 239, 0.72)';
    ctx.font = '500 30px "Be Vietnam Pro", sans-serif';
    ctx.fillText(isVi ? 'TRAO TẶNG CHO' : 'AWARDED TO', W / 2, 620);

    ctx.fillStyle = '#C6A667';
    ctx.font = '700 66px "Playfair Display", serif';
    ctx.fillText(displayName, W / 2, 725, W - 180);

    // 7-day dots strip
    const startX = 210;
    const gap = 110;
    CHALLENGE_DAYS.forEach((d, idx) => {
      const cx = startX + idx * gap;
      const cy = 920;
      const done = store.completedDays.includes(d.day);
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#C6A667' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = '#C6A667';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = done ? '#111111' : '#F8F5EF';
      ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
      ctx.fillText(`D${d.day}`, cx, cy + 10);
    });

    ctx.fillStyle = '#F8F5EF';
    ctx.font = '500 34px "Be Vietnam Pro", sans-serif';
    ctx.fillText(
      isVi
        ? `Hoàn thành ${completedCount}/7 nghi thức thưởng thức chuẩn gu`
        : `Completed ${completedCount}/7 specialty coffee rituals`,
      W / 2,
      1100
    );

    ctx.fillStyle = '#C6A667';
    ctx.font = '700 42px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`+${totalBeansEarned} ROAR BEANS`, W / 2, 1210);

    ctx.fillStyle = 'rgba(248, 245, 239, 0.78)';
    ctx.font = 'italic 32px "Playfair Display", serif';
    ctx.fillText(
      isVi ? '“Mỗi tách cà phê sáng là một nghi thức của bản lĩnh.”' : '“Every morning pour is a ritual of character.”',
      W / 2,
      1410,
      W - 180
    );

    ctx.fillStyle = '#C6A667';
    ctx.font = '600 30px "Be Vietnam Pro", sans-serif';
    ctx.fillText('roarcoffee.vn/thu-thach-7-ngay', W / 2, 1730);
  }, [completedCount, displayName, logoImg, isVi, store.completedDays, totalBeansEarned]);

  useEffect(() => {
    void document.fonts?.ready.then(() => drawCertificate());
    drawCertificate();
  }, [drawCertificate]);

  const sharePageUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${localePath('/thu-thach-7-ngay')}`;
  }, [localePath]);

  return (
    <section className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#202020]/10 dark:border-white/10 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
            <CalendarCheck2 className="w-4 h-4" />
            <span>{t('7-Day Coffee Connoisseur Challenge · Tổng thưởng 200 ROAR Bean', '7-Day Coffee Connoisseur Challenge · Up to 200 ROAR Beans')}</span>
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
            {t('Thử Thách 7 Ngày Uống Cà Phê Chuẩn Gu', '7-Day Specialty Coffee Habit Challenge')}
          </h2>
          <p className="text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70">
            {t(
              'Mỗi ngày thực hiện 1 nghi thức thưởng thức nhỏ để nâng trình cảm vị cà phê rang mộc, ghi lại cảm nhận và mở khóa Chứng Nhận 9:16 khoe Story.',
              'Complete 1 simple tasting ritual each day to sharpen your specialty palate, log tasting notes, and unlock your 9:16 Certificate.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await copyShareText(sharePageUrl);
            setPageCopied(true);
            showToast(t('Đã sao chép đường dẫn riêng /thu-thach-7-ngay', 'Copied dedicated link /thu-thach-7-ngay'));
            window.setTimeout(() => setPageCopied(false), 2200);
          }}
          className="px-3.5 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          {pageCopied ? <Check className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{pageCopied ? t('Đã chép link', 'Copied') : t('Chia sẻ trang này', 'Share Page Link')}</span>
        </button>
      </div>

      {/* Progress Banner */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="text-[#202020] dark:text-[#F1EFEA]">
            {t('Tiến độ thử thách:', 'Challenge Progress:')}{' '}
            <strong className="text-[#00552B] dark:text-[#C6A667] tabular-nums">{completedCount}/7 ngày ({progressPct}%)</strong>
          </span>
          <span className="font-mono text-[#00552B] dark:text-[#C6A667] tabular-nums">
            +{totalBeansEarned} / 200 ROAR Bean
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#00552B] dark:bg-[#C6A667] transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Main Split: 7 Days Checklist + Live Certificate Card */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          {CHALLENGE_DAYS.map((d) => {
            const done = store.completedDays.includes(d.day);
            return (
              <div
                key={d.day}
                className={`p-4 sm:p-5 rounded-xl border transition-colors space-y-3 ${
                  done
                    ? 'bg-[#00552B]/6 dark:bg-[#00552B]/20 border-[#00552B]/40 dark:border-[#C6A667]/40'
                    : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/10 dark:border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-xl">
                    <h3 className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA]">
                      {isVi ? d.titleVi : d.titleEn}
                    </h3>
                    <p className="text-xs text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed">
                      {isVi ? d.taskVi : d.taskEn}
                    </p>
                    <p className="text-[11px] text-[#00552B] dark:text-[#C6A667]">
                      {t('Mẹo Roaster:', 'Roaster Tip:')} {isVi ? d.tipVi : d.tipEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={done}
                    onClick={() => toggleDayComplete(d)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                      done
                        ? 'bg-[#00552B]/15 text-[#00552B] dark:text-[#C6A667] cursor-default'
                        : 'bg-[#00552B] hover:bg-[#003D25] text-white cursor-pointer'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-[#C6A667]" />}
                    <span>
                      {done
                        ? t('Đã hoàn thành', 'Completed')
                        : t(`Tick xong (+${d.rewardBeans} Bean)`, `Complete (+${d.rewardBeans} Beans)`)}
                    </span>
                  </button>
                </div>

                <input
                  type="text"
                  value={store.notes[d.day] || ''}
                  onChange={(e) => updateDayNote(d.day, e.target.value)}
                  placeholder={t('Ghi nhanh cảm nhận vị hôm nay (VD: hậu ngọt thanh, thơm cacao)...', 'Log a quick tasting note for today...')}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 text-xs text-[#202020] dark:text-[#F1EFEA]"
                />
              </div>
            );
          })}
        </div>

        {/* Certificate Exporter */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-xl bg-[#003D25] text-[#F8F5EF] space-y-4 border border-[#C6A667]/30">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#C6A667] flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                <span>{t('Chứng Nhận 9:16 Của Bạn', 'Your 9:16 Certificate')}</span>
              </p>
              <p className="text-xs text-white/75">
                {t('Nhập tên muốn in trên chứng nhận rồi tải ảnh 1080×1920 đăng Story khoe thành tích.', 'Enter your name and download your 1080×1920 certificate card.')}
              </p>
            </div>

            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={t('Tên in trên Chứng Nhận...', 'Name on certificate...')}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50"
            />

            <div className="flex justify-center">
              <canvas
                ref={canvasRef}
                className="w-full max-w-[230px] rounded-xl border border-[#C6A667]/40 shadow-lg"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (!canvasRef.current) return;
                const a = document.createElement('a');
                a.download = `roar-7-ngay-chuan-gu-${completedCount}of7.png`;
                a.href = canvasRef.current.toDataURL('image/png');
                a.click();
                showToast(t('Đã tải Chứng Nhận 7 Ngày 9:16!', 'Downloaded 9:16 7-Day Certificate!'));
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8ba7a] text-[#111111] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{t('Tải Chứng Nhận 9:16', 'Download 9:16 Certificate')}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
