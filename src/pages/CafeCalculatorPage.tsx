import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Share2, Table2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product } from '../context/StoreContext';
import { fetchProductsWithFallback } from '../lib/staticFallback';
import { CafeMarginCalculator } from '../components/CafeMarginCalculator';

export const CafeCalculatorPage: React.FC = () => {
  const { t, localePath } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProductsWithFallback(new URLSearchParams())
      .then((list) => setProducts(Array.isArray(list) ? list : []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#202020]/10 dark:border-white/10 pb-3.5">
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667] font-bold flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            <span>{t('Chủ Quán & HORECA · Công Cụ Dự Toán Trực Tiếp', 'Café & HORECA Live Profit Simulator')}</span>
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA]">
            {t('Ước Tính Cost Ly, Điểm Hòa Vốn & Xuất PDF Dự Toán', 'Cup COGS, Break-Even & Shareable PDF Profit Plan')}
          </h1>
          <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 max-w-2xl">
            {t(
              'Điều chỉnh số ly/ngày, định lượng gram, giá menu và chi phí cố định — bấm "Chia sẻ link dự toán" để gửi nguyên cấu hình này qua Zalo cho cộng sự hoặc xuất file PDF.',
              'Adjust daily cups, gram dose, menu price, and fixed costs — click "Share Plan Link" to send your exact scenario or export a branded PDF.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to={localePath('/dat-nhanh')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#00552B]/30 dark:border-[#C6A667]/40 text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B]/5"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{t('Bảng đặt sỉ 1 trang', 'Quick Bulk Order')}</span>
          </Link>
          <Link
            to={localePath('/b2b')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold"
          >
            <span>{t('Chính sách HORECA', 'HORECA Portal')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-white/10 p-8 text-center text-xs text-[#202020]/60 dark:text-[#F1EFEA]/60">
          {t('Đang tải bảng giá hạt rang HORECA...', 'Loading HORECA roasted bean pricing...')}
        </div>
      ) : (
        <CafeMarginCalculator products={products} standalone />
      )}

      <div className="rounded-xl bg-[#F8F5EF] dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#202020]/75 dark:text-[#F1EFEA]/75">
          <Share2 className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
          <span>
            {t(
              'Mọi thông số bạn nhập đều được mã hóa trên đường link chia sẻ — đối tác mở link sẽ thấy đúng bài toán lãi lỗ của quán ngay lập tức.',
              'Every input encodes directly into the share link — partners opening your URL see your exact P&L scenario instantly.'
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
