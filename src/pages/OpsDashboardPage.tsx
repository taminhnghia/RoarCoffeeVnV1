import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { RealtimeInventoryRevenueHub } from '../components/ops/RealtimeInventoryRevenueHub';

export const OpsDashboardPage: React.FC = () => {
  const { localePath, t } = useI18n();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Link
            to={localePath('/')}
            className="inline-flex items-center gap-1 hover:text-[#00552B] dark:hover:text-[#6EE7A8] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('Trang chủ ROAR COFFEE', 'ROAR COFFEE Home')}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {t('Quản lý Tồn kho & Doanh thu Thời gian thực', 'Real-Time Inventory & Revenue')}
          </span>
        </div>

        <Link
          to="/admin?section=realtime_ops"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00552B] dark:text-[#6EE7A8] hover:underline"
        >
          <Shield className="w-3.5 h-3.5" />
          {t('Mở trong Admin CMS đầy đủ →', 'Open inside Full Admin CMS →')}
        </Link>
      </div>

      <RealtimeInventoryRevenueHub />
    </div>
  );
};
