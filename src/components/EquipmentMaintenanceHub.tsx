import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Droplets, RotateCcw, Settings, ShieldCheck, Wrench } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { AdaptiveLogo } from './AdaptiveLogo';

interface EquipmentProfile {
  machineModel: string;
  grinderModel: string;
  filterModel: string;
  dailyCups: number;
  lastBackflushDate: string;
  lastGasketDate: string;
  lastBurrDate: string;
  lastFilterDate: string;
}

const STORAGE_KEY = 'roar_cafe_equipment_care_v1';

function daysAgo(d: number): string {
  return new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
}

function diffDays(isoDate: string): number {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - dt.getTime()) / 86400000));
}

const DEFAULT_PROFILE: EquipmentProfile = {
  machineModel: 'Nuova Simonelli Appia Life 2G',
  grinderModel: 'Mahlkönig E65S (65mm Flat Steel)',
  filterModel: 'BWT Bestmax M (3.800L)',
  dailyCups: 140,
  lastBackflushDate: daysAgo(5),
  lastGasketDate: daysAgo(110),
  lastBurrDate: daysAgo(180),
  lastFilterDate: daysAgo(135),
};

export const EquipmentMaintenanceHub: React.FC = () => {
  const { t, localePath } = useI18n();
  const { showToast } = useStore();

  const [profile, setProfile] = useState<EquipmentProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const updateProfile = (patch: Partial<EquipmentProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const tasks = useMemo(() => {
    const dailyKg = (profile.dailyCups * 18) / 1000;
    const dailyLiters = profile.dailyCups * 0.14; // shot + flush + steam

    const bfDays = diffDays(profile.lastBackflushDate);
    const bfMax = 7;

    const gasketDays = diffDays(profile.lastGasketDate);
    const gasketMax = 180;

    const burrUsedKg = Math.round(diffDays(profile.lastBurrDate) * dailyKg);
    const burrMaxKg = 500;

    const filterUsedL = Math.round(diffDays(profile.lastFilterDate) * dailyLiters);
    const filterMaxL = 3800;

    return [
      {
        id: 'backflush',
        field: 'lastBackflushDate' as const,
        titleVi: 'Vệ Sinh Backflush Hóa Chất (Cafiza / Puly)',
        titleEn: 'Chemical Group Backflush',
        usedLabel: `${bfDays} / ${bfMax} ${t('ngày', 'days')}`,
        pct: Math.min(100, Math.round((bfDays / bfMax) * 100)),
        daysLeft: Math.max(0, bfMax - bfDays),
        adviceVi: 'Ngâm tay pha & backflush định kỳ mỗi 7 ngày giúp loại bỏ dầu cà phê khét, giữ crema sạch vị.',
        adviceEn: 'Chemical backflush weekly prevents rancid coffee oils from spoiling espresso flavor.',
      },
      {
        id: 'gasket',
        field: 'lastGasketDate' as const,
        titleVi: 'Thay Gioăng Cao Su Họng Pha (Group Gasket)',
        titleEn: 'Grouphead Gasket & Shower Screen',
        usedLabel: `${gasketDays} / ${gasketMax} ${t('ngày', 'days')}`,
        pct: Math.min(100, Math.round((gasketDays / gasketMax) * 100)),
        daysLeft: Math.max(0, gasketMax - gasketDays),
        adviceVi: 'Gioăng cao su chai cứng sau 6 tháng gây rò nước áp suất 9 bar khi chiết xuất.',
        adviceEn: 'Hardened gaskets leak at 9-bar pressure after 6 months of thermal cycling.',
      },
      {
        id: 'burrs',
        field: 'lastBurrDate' as const,
        titleVi: 'Tuổi Thọ Lưỡi Xay Thép (Grinder Burrs)',
        titleEn: 'Grinder Burr Wear Life',
        usedLabel: `${burrUsedKg} / ${burrMaxKg} kg`,
        pct: Math.min(100, Math.round((burrUsedKg / burrMaxKg) * 100)),
        daysLeft: Math.max(0, Math.round((burrMaxKg - burrUsedKg) / Math.max(0.1, dailyKg))),
        adviceVi: 'Lưỡi xay mòn tạo nhiều bột mịn (fines) gây tắc dòng chảy và vị đắng chát dù chỉnh cỡ xay.',
        adviceEn: 'Worn burrs generate excess fines causing channeling and harsh bitterness.',
      },
      {
        id: 'filter',
        field: 'lastFilterDate' as const,
        titleVi: 'Thay Lõi Lọc Nước Làm Mềm (Water Cartridge)',
        titleEn: 'Water Softener Cartridge',
        usedLabel: `${filterUsedL.toLocaleString('vi-VN')} / ${filterMaxL.toLocaleString('vi-VN')} L`,
        pct: Math.min(100, Math.round((filterUsedL / filterMaxL) * 100)),
        daysLeft: Math.max(0, Math.round((filterMaxL - filterUsedL) / Math.max(1, dailyLiters))),
        adviceVi: 'Lõi lọc quá tải làm đóng cặn vôi nồi hơi, giảm tuổi thọ thanh đốt & lệch vị chiết xuất.',
        adviceEn: 'Exhausted cartridges let limescale build inside boilers and flatten acidity.',
      },
    ];
  }, [profile, t]);

  const markCompletedToday = (field: keyof EquipmentProfile, label: string) => {
    updateProfile({ [field]: daysAgo(0) });
    showToast(t(`Đã ghi nhận hoàn tất bảo trì: ${label}!`, `Logged maintenance completed: ${label}!`));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#003D25] text-[#F8F5EF] border border-[#C6A667]/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <AdaptiveLogo variant="horizontal" surface="dark" darkTone="gold" size="2xs" />
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#E6C987] font-bold">
              CAFE EQUIPMENT & WATER FILTER CARE HUB
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            {t('Sổ Bảo Trì Máy Pha, Lưỡi Xay & Lịch Thay Lõi Lọc Nước Cho Quán', 'Espresso Machine, Grinder & Water Filter Maintenance Tracker')}
          </h2>
          <p className="text-xs text-[#F8F5EF]/80 max-w-2xl">
            {t(
              'Khai báo cấu hình máy pha & sản lượng ly/ngày — hệ thống tự động tính hao mòn lưỡi xay (kg), dung lượng lọc nước (lít) và nhắc lịch vệ sinh bảo dưỡng chuẩn kỹ thuật.',
              'Enter your espresso gear and daily cup volume to automatically track burr wear (kg), filter capacity (L), and backflush cycles.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to={localePath('/nuoc-pha-che')}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Droplets className="w-3.5 h-3.5 text-[#E6C987]" /> {t('Đo nước SCA', 'Water Lab')}
          </Link>
          <Link
            to={localePath('/ho-tro-don-hang')}
            className="px-3.5 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5" /> {t('Đặt lịch kỹ thuật ROAR', 'Book ROAR Tech')}
          </Link>
        </div>
      </div>

      {/* Equipment Profile Config */}
      <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/12 dark:border-white/12 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block font-semibold mb-1">{t('Máy pha Espresso', 'Espresso Machine')}</label>
          <input type="text" value={profile.machineModel} onChange={(e) => updateProfile({ machineModel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
        </div>
        <div>
          <label className="block font-semibold mb-1">{t('Máy xay cà phê', 'Coffee Grinder')}</label>
          <input type="text" value={profile.grinderModel} onChange={(e) => updateProfile({ grinderModel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
        </div>
        <div>
          <label className="block font-semibold mb-1">{t('Hệ thống lọc nước', 'Water Filtration')}</label>
          <input type="text" value={profile.filterModel} onChange={(e) => updateProfile({ filterModel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512]" />
        </div>
        <div>
          <label className="block font-semibold mb-1">{t('Sản lượng trung bình (ly/ngày)', 'Average Volume (cups/day)')}</label>
          <input type="number" min={10} max={2000} value={profile.dailyCups} onChange={(e) => updateProfile({ dailyCups: Math.max(10, Number(e.target.value) || 50) })} className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] font-mono font-bold" />
        </div>
      </div>

      {/* Live Maintenance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tasks.map((task) => {
          const urgent = task.pct >= 80;
          const warn = task.pct >= 55 && task.pct < 80;
          return (
            <div key={task.id} className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/12 dark:border-white/12 p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-1.5">
                    {urgent ? (
                      <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    ) : (
                      <Settings className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                    )}
                    <span>{t(task.titleVi, task.titleEn)}</span>
                  </h3>
                  <p className="font-mono text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/65 mt-0.5">
                    {t('Đã tiêu hao:', 'Wear:')} <strong>{task.usedLabel}</strong> · {t('Còn khoảng', 'Est.')} <strong>{task.daysLeft}</strong> {t('ngày', 'days')}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold shrink-0 ${
                    urgent
                      ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                      : warn
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {task.pct}%
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    urgent ? 'bg-red-500' : warn ? 'bg-amber-400' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${task.pct}%` }}
                />
              </div>

              <p className="text-[11px] text-[#202020]/75 dark:text-[#F1EFEA]/75 leading-relaxed">{t(task.adviceVi, task.adviceEn)}</p>

              <div className="flex items-center justify-between pt-2 border-t border-[#202020]/8 dark:border-white/10">
                <span className="text-[11px] font-mono text-[#202020]/55 dark:text-[#F1EFEA]/55">
                  {t('Lần gần nhất:', 'Last done:')} {profile[task.field]}
                </span>
                <button
                  type="button"
                  onClick={() => markCompletedToday(task.field, t(task.titleVi, task.titleEn))}
                  className="px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {t('Đánh dấu đã làm hôm nay', 'Mark Done Today')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setProfile(DEFAULT_PROFILE);
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // ignore
            }
          }}
          className="text-xs font-semibold text-[#202020]/60 dark:text-[#F1EFEA]/60 hover:text-[#00552B] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {t('Đặt lại dữ liệu mẫu', 'Reset Demo Equipment')}
        </button>
      </div>
    </div>
  );
};
