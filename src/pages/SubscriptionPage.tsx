import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  Coffee,
  FastForward,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { SmartRestockBirthdayHub } from '../components/SmartRestockBirthdayHub';
import { type Product, useStore } from '../context/StoreContext';
import { useI18n } from '../i18n/I18nContext';

interface SubscriptionRow {
  id: number;
  product_slug: string;
  product_name_vi: string;
  product_name_en: string;
  variant_label: string;
  grind_type: string;
  quantity: number;
  frequency_days: number;
  unit_price_vnd: number;
  discount_pct: number;
  status: 'active' | 'paused' | 'cancelled';
  shipping_address: string;
  notes: string;
  next_delivery_date: string;
  total_deliveries: number;
  image_key?: string;
}

const GRIND_OPTIONS = [
  { id: 'whole_bean', vi: 'Nguyên hạt (Giữ hương lâu nhất)', en: 'Whole Bean (Peak freshness)' },
  { id: 'phin', vi: 'Xay Phin Truyền Thống (Vừa)', en: 'Vietnamese Phin Grind (Medium)' },
  { id: 'espresso', vi: 'Xay Máy Espresso (Mịn)', en: 'Espresso Machine (Fine)' },
  { id: 'pourover', vi: 'Xay Pour-Over / V60 (Trung bình thô)', en: 'Pour-Over / V60 (Medium-Coarse)' },
  { id: 'coldbrew', vi: 'Xay Cold Brew (Thô)', en: 'Cold Brew (Coarse)' },
];

const FREQUENCY_OPTIONS = [
  { days: 14, discountPct: 15, vi: 'Mỗi 14 ngày', en: 'Every 14 Days', noteVi: 'Tiết kiệm cao nhất · Phù hợp uống mỗi ngày', noteEn: 'Highest savings · Best for daily drinkers' },
  { days: 30, discountPct: 12, vi: 'Mỗi 30 ngày', en: 'Every 30 Days', noteVi: 'Phổ biến nhất · Giao định kỳ hàng tháng', noteEn: 'Most popular · Monthly fresh drop' },
  { days: 45, discountPct: 10, vi: 'Mỗi 45 ngày', en: 'Every 45 Days', noteVi: 'Thong thả · Thưởng thức cuối tuần', noteEn: 'Relaxed pace · Weekend ritual' },
];

export const SubscriptionPage: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { user, apiFetch, formatPrice, showToast, refreshUser } = useStore();
  const [searchParams] = useSearchParams();
  const requestedProduct = searchParams.get('product') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [selectedSlug, setSelectedSlug] = useState(requestedProduct);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [grindType, setGrindType] = useState('whole_bean');
  const [quantity, setQuantity] = useState(1);
  const [frequencyDays, setFrequencyDays] = useState(30);
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  const retailCoffees = useMemo(
    () =>
      products.filter(
        (p) =>
          (p.category === 'roasted' || p.category === 'roasted_beans' || p.category === 'instant') &&
          p.status === 'active'
      ),
    [products]
  );

  const selectedProduct = useMemo(
    () => retailCoffees.find((p) => p.slug === selectedSlug) || retailCoffees[0] || null,
    [retailCoffees, selectedSlug]
  );

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/products?limit=60')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list: Product[] = Array.isArray(d?.products) ? d.products : [];
        setProducts(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  const loadSubscriptions = async () => {
    if (!user) {
      setSubscriptions([]);
      return;
    }
    try {
      const res = await apiFetch('/api/subscriptions');
      if (res.ok) {
        const d = await res.json();
        setSubscriptions(Array.isArray(d?.subscriptions) ? d.subscriptions : []);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadSubscriptions();
  }, [user]);

  useEffect(() => {
    if (retailCoffees.length === 0) return;
    const match = requestedProduct ? retailCoffees.find((p) => p.slug === requestedProduct) : null;
    if (match) {
      setSelectedSlug(match.slug);
    } else if (!selectedSlug) {
      setSelectedSlug(retailCoffees[0].slug);
    }
  }, [retailCoffees, requestedProduct]);

  useEffect(() => {
    if (!selectedProduct) return;
    const variants = Array.isArray(selectedProduct.variants) ? selectedProduct.variants : [];
    if (variants.length > 0 && !variants.some((v) => v.label === selectedVariant)) {
      setSelectedVariant(variants[0].label);
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (user?.addresses && user.addresses.length > 0 && !shippingAddress) {
      const first = user.addresses[0];
      const composed = [first.street, first.ward, first.district, first.city].filter(Boolean).join(', ');
      if (composed) setShippingAddress(composed);
    }
  }, [user]);

  const selectedFreqObj = FREQUENCY_OPTIONS.find((f) => f.days === frequencyDays) || FREQUENCY_OPTIONS[1];
  const matchedVariantObj = selectedProduct?.variants?.find((v) => v.label === selectedVariant) || selectedProduct?.variants?.[0];
  const unitPriceVnd = Number(matchedVariantObj?.priceVnd || selectedProduct?.price_vnd || 0);
  const regularSubtotal = unitPriceVnd * quantity;
  const discountedSubtotal = Math.round(regularSubtotal * (1 - selectedFreqObj.discountPct / 100));
  const perDeliverySaving = regularSubtotal - discountedSubtotal;
  const deliveriesPerYear = Math.round(365 / frequencyDays);
  const annualSaving = perDeliverySaving * deliveriesPerYear + 30000 * deliveriesPerYear;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedProduct) return;
    if (!shippingAddress.trim()) {
      showToast(t('Vui lòng nhập địa chỉ giao hàng định kỳ.', 'Please enter your delivery address.'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: selectedProduct.slug,
          variantLabel: selectedVariant || matchedVariantObj?.label || '250g',
          grindType,
          quantity,
          frequencyDays,
          shippingAddress: shippingAddress.trim(),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || t('Không thể tạo gói giao định kỳ.', 'Could not activate subscription.'));
        return;
      }
      showToast(
        t(
          `Kích hoạt gói giao định kỳ -${selectedFreqObj.discountPct}% thành công (+25 điểm ROAR)!`,
          `ROAR Subscription (-${selectedFreqObj.discountPct}%) activated (+25 ROAR pts)!`
        )
      );
      setNotes('');
      await Promise.all([loadSubscriptions(), refreshUser()]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubAction = async (
    id: number,
    payload: { status?: string; action?: 'skip_cycle' | 'deliver_now' },
    successMsg: string
  ) => {
    setBusyId(id);
    try {
      const res = await apiFetch(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast(successMsg);
        await loadSubscriptions();
      }
    } finally {
      setBusyId(null);
    }
  };

  const grindLabel = (code: string) => {
    const found = GRIND_OPTIONS.find((g) => g.id === code);
    return found ? (lang === 'vi' ? found.vi : found.en) : code;
  };

  return (
    <div className="min-h-screen bg-[#F8F5EF] dark:bg-[#0E1512] pb-20">
      {/* Editorial Hero */}
      <section className="bg-[#003D25] text-[#F8F5EF] border-b border-[#C6A667]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-3xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C6A667]">
              {t('ROAR COFFEE SUBSCRIPTION · RANG MỚI THEO LỊCH', 'ROAR COFFEE SUBSCRIPTION · ROASTED TO YOUR SCHEDULE')}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-white leading-tight">
              {t('Không bao giờ hết cà phê tươi vào sáng thứ Hai.', 'Never run out of freshly roasted coffee again.')}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-white/80 leading-relaxed max-w-2xl">
              {t(
                'Chọn dòng hạt yêu thích, độ xay chuẩn dụng cụ pha và chu kỳ giao hàng. ROAR rang mới trong 48 giờ, giảm cố định đến 15% kèm Freeship toàn quốc.',
                'Choose your signature roast, grind size, and cadence. Roasted within 48 hours with up to 15% off and free nationwide shipping.'
              )}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-white/15">
            {[
              { icon: Sparkles, title: t('Giảm cố định 10–15%', 'Save 10–15% Always'), sub: t('Trừ trực tiếp mọi kỳ giao', 'Applied automatically every cycle') },
              { icon: Truck, title: t('Freeship Toàn Quốc', 'Free Nationwide Shipping'), sub: t('Không giới hạn giá trị đơn', 'No minimum order threshold') },
              { icon: Coffee, title: t('Rang Mới Trước 48h', 'Roasted Within 48h'), sub: t('Kèm mã lô truy xuất mẻ rang', 'Includes traceable roast batch code') },
              { icon: ShieldCheck, title: t('Linh Hoạt 100%', 'Full Control Anytime'), sub: t('Bỏ qua kỳ, tạm dừng hoặc hủy 1 chạm', 'Skip, pause, or cancel in one tap') },
            ].map((item) => (
              <div key={item.title} className="bg-white/5 border border-white/10 rounded-lg p-3">
                <div className="flex items-center gap-1.5">
                  <item.icon className="w-3.5 h-3.5 text-[#C6A667] shrink-0" />
                  <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                </div>
                <p className="text-[11px] text-white/65 mt-0.5 line-clamp-1">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Configurator */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Step-by-step configurator */}
          <form onSubmit={handleSubscribe} className="lg:col-span-7 space-y-4">
            {/* Step 1: Select Coffee */}
            <div className="bg-white dark:bg-[#131D19] border border-[#202020]/10 dark:border-white/10 rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#00552B] dark:text-[#C6A667]">
                    {t('Bước 01', 'Step 01')}
                  </span>
                  <h2 className="text-lg font-serif font-semibold text-[#202020] dark:text-white">
                    {t('Chọn dòng cà phê yêu thích', 'Choose your coffee')}
                  </h2>
                </div>
                <Link
                  to={localePath('/trace')}
                  className="text-xs font-medium text-[#00552B] dark:text-[#C6A667] hover:underline"
                >
                  {t('Xem lịch rang mới nhất →', 'View fresh roast schedule →')}
                </Link>
              </div>

              {loading ? (
                <div className="py-10 text-center text-sm text-[#202020]/60 dark:text-white/60">
                  {t('Đang tải danh mục hạt rang...', 'Loading coffee catalog...')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {retailCoffees.slice(0, 12).map((p) => {
                    const active = selectedProduct?.slug === p.slug;
                    return (
                      <button
                        type="button"
                        key={p.slug}
                        onClick={() => setSelectedSlug(p.slug)}
                        className={`flex items-center gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/5 dark:bg-[#C6A667]/10'
                            : 'border-[#202020]/10 dark:border-white/10 hover:border-[#00552B]/40'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F3EFE6] dark:bg-white/5 shrink-0">
                          <MediaImage imageKey={p.image_key} alt={p.name_vi} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#202020] dark:text-white truncate">
                            {lang === 'vi' ? p.name_vi : p.name_en}
                          </p>
                          <p className="text-xs text-[#202020]/60 dark:text-white/60 truncate">
                            {lang === 'vi' ? p.tasting_notes_vi : p.tasting_notes_en}
                          </p>
                          <p className="text-xs font-mono font-semibold text-[#00552B] dark:text-[#C6A667] mt-1 tabular-nums">
                            {formatPrice(p.price_vnd, p.price_usd)}
                          </p>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: Weight, Grind & Quantity */}
            <div className="bg-white dark:bg-[#131D19] border border-[#202020]/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00552B] dark:text-[#C6A667]">
                  {t('Bước 02', 'Step 02')}
                </span>
                <h2 className="text-lg font-serif font-semibold text-[#202020] dark:text-white">
                  {t('Tùy chỉnh quy cách & độ xay chuẩn dụng cụ', 'Customize weight, grind & quantity')}
                </h2>
              </div>

              {selectedProduct && selectedProduct.variants && selectedProduct.variants.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-white/70 mb-2">
                    {t('Quy cách đóng gói', 'Pack Size')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v) => (
                      <button
                        type="button"
                        key={v.label}
                        onClick={() => setSelectedVariant(v.label)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition cursor-pointer tabular-nums ${
                          selectedVariant === v.label
                            ? 'bg-[#00552B] text-white border-[#00552B]'
                            : 'bg-transparent text-[#202020] dark:text-white border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]'
                        }`}
                      >
                        {v.label} · {formatPrice(v.priceVnd, v.priceUsd)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-white/70 mb-2">
                    {t('Độ xay hạt (Xay ngay trước khi đóng gói)', 'Grind Setting (Ground fresh before sealing)')}
                  </label>
                  <select
                    value={grindType}
                    onChange={(e) => setGrindType(e.target.value)}
                    className="w-full rounded-xl border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-3.5 py-2.5 text-sm text-[#202020] dark:text-white focus:outline-none focus:border-[#00552B]"
                  >
                    {GRIND_OPTIONS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'vi' ? g.vi : g.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-white/70 mb-2">
                    {t('Số lượng mỗi kỳ', 'Qty per Delivery')}
                  </label>
                  <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 text-base font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center text-sm font-mono font-semibold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-10 h-10 text-base font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Cadence & Address */}
            <div className="bg-white dark:bg-[#131D19] border border-[#202020]/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00552B] dark:text-[#C6A667]">
                  {t('Bước 03', 'Step 03')}
                </span>
                <h2 className="text-lg font-serif font-semibold text-[#202020] dark:text-white">
                  {t('Chọn chu kỳ giao & địa chỉ nhận', 'Select delivery cadence & address')}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {FREQUENCY_OPTIONS.map((opt) => {
                  const active = frequencyDays === opt.days;
                  return (
                    <button
                      type="button"
                      key={opt.days}
                      onClick={() => setFrequencyDays(opt.days)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/5 dark:bg-[#C6A667]/10'
                          : 'border-[#202020]/15 dark:border-white/15 hover:border-[#00552B]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#202020] dark:text-white">
                          {lang === 'vi' ? opt.vi : opt.en}
                        </span>
                        <span className="text-xs font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                          -{opt.discountPct}%
                        </span>
                      </div>
                      <p className="text-xs text-[#202020]/65 dark:text-white/65 mt-1.5 leading-snug">
                        {lang === 'vi' ? opt.noteVi : opt.noteEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-white/70 mb-1.5">
                    {t('Địa chỉ giao định kỳ *', 'Delivery Address *')}
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder={t('Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố...', 'Street address, district, city...')}
                    className="w-full rounded-xl border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-3.5 py-2.5 text-sm text-[#202020] dark:text-white focus:outline-none focus:border-[#00552B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#202020]/70 dark:text-white/70 mb-1.5">
                    {t('Ghi chú rang / giờ giao ưa thích (tuỳ chọn)', 'Roast / delivery time note (optional)')}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t('Ví dụ: Giao giờ hành chính, gửi kèm phiếu thông số mẻ rang...', 'e.g., Deliver weekday mornings, include brew card...')}
                    className="w-full rounded-xl border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-3.5 py-2.5 text-sm text-[#202020] dark:text-white focus:outline-none focus:border-[#00552B]"
                  />
                </div>
              </div>
            </div>
          </form>

          {/* Right 5 cols: Sticky Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-2xl p-6 space-y-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#202020]/10 dark:border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-[#C6A667]">
                    {t('Tóm tắt gói định kỳ', 'Subscription Summary')}
                  </p>
                  <h3 className="text-lg font-serif font-semibold text-[#202020] dark:text-white mt-0.5">
                    {selectedProduct ? (lang === 'vi' ? selectedProduct.name_vi : selectedProduct.name_en) : '—'}
                  </h3>
                </div>
                {selectedProduct && (
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#202020]/10 dark:border-white/10 shrink-0">
                    <MediaImage imageKey={selectedProduct.image_key} alt={selectedProduct.name_vi} className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#202020]/65 dark:text-white/65">{t('Quy cách × Số lượng', 'Pack × Qty')}</dt>
                  <dd className="font-medium text-[#202020] dark:text-white tabular-nums">
                    {selectedVariant || '250g'} × {quantity}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#202020]/65 dark:text-white/65">{t('Độ xay', 'Grind')}</dt>
                  <dd className="font-medium text-[#202020] dark:text-white text-right">{grindLabel(grindType)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#202020]/65 dark:text-white/65">{t('Chu kỳ giao', 'Cadence')}</dt>
                  <dd className="font-medium text-[#00552B] dark:text-[#C6A667]">
                    {lang === 'vi' ? selectedFreqObj.vi : selectedFreqObj.en} (-{selectedFreqObj.discountPct}%)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#202020]/65 dark:text-white/65">{t('Vận chuyển', 'Shipping')}</dt>
                  <dd className="font-semibold text-[#00552B] dark:text-[#7CE0A8]">{t('Miễn phí (0 ₫)', 'Free (0 ₫)')}</dd>
                </div>
              </dl>

              <div className="border-t border-[#202020]/10 dark:border-white/10 pt-4 space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#202020]/60 dark:text-white/60">{t('Giá niêm yết mỗi kỳ', 'Regular price')}</span>
                  <span className="text-sm line-through text-[#202020]/45 dark:text-white/45 tabular-nums">
                    {formatPrice(regularSubtotal)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-[#202020] dark:text-white">
                    {t('Giá gói định kỳ mỗi kỳ', 'Subscriber price')}
                  </span>
                  <span className="text-2xl font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                    {formatPrice(discountedSubtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#00552B] dark:text-[#7CE0A8] font-medium tabular-nums">
                  {t(
                    `Tiết kiệm ước tính ~${formatPrice(annualSaving)}/năm + Tặng ngay +25 điểm ROAR`,
                    `Estimated savings ~${formatPrice(annualSaving)}/year + Instant +25 ROAR points`
                  )}
                </p>
              </div>

              {user ? (
                <button
                  type="button"
                  disabled={submitting || !selectedProduct}
                  onClick={handleSubscribe}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#00552B] hover:bg-[#003D25] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                  {submitting
                    ? t('Đang kích hoạt gói...', 'Activating plan...')
                    : t(`Kích hoạt Gói Giao Định Kỳ (-${selectedFreqObj.discountPct}%)`, `Start Subscription (-${selectedFreqObj.discountPct}%)`)}
                </button>
              ) : (
                <Link
                  to={localePath('/account')}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  {t('Đăng nhập thành viên để đăng ký gói →', 'Sign in to activate subscription →')}
                </Link>
              )}

              <p className="text-[11px] text-[#202020]/55 dark:text-white/55 text-center leading-relaxed">
                {t(
                  'Thanh toán linh hoạt COD hoặc Chuyển khoản khi mẻ rang xuất kho. Có thể tạm dừng, đổi hạt hoặc hủy bất cứ lúc nào trong Tài khoản.',
                  'Pay flexibly on dispatch (COD or Bank Transfer). Pause, swap roasts, or cancel anytime from your Account.'
                )}
              </p>
            </div>
          </aside>
        </div>

        {/* Logged-in User's Active Subscriptions */}
        {user && (
          <div className="mt-14 pt-10 border-t border-[#202020]/10 dark:border-white/10">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#00552B] dark:text-[#C6A667]">
                  {t('Quản lý gói của bạn', 'Your Active Plans')}
                </p>
                <h2 className="text-2xl font-serif font-semibold text-[#202020] dark:text-white mt-1">
                  {t('Lịch giao cà phê định kỳ của', 'Subscriptions for')} {user.fullName}
                </h2>
              </div>
              <span className="text-xs font-mono text-[#202020]/60 dark:text-white/60 tabular-nums">
                {subscriptions.filter((s) => s.status === 'active').length} {t('gói đang hoạt động', 'active plans')}
              </span>
            </div>

            {subscriptions.length === 0 ? (
              <div className="bg-white dark:bg-[#131D19] border border-[#202020]/10 dark:border-white/10 rounded-2xl p-8 text-center">
                <Calendar className="w-8 h-8 text-[#C6A667] mx-auto mb-2" />
                <p className="text-sm text-[#202020]/70 dark:text-white/70">
                  {t(
                    'Bạn chưa có gói giao định kỳ nào. Hãy chọn hạt ở trên để nhận ưu đãi -15% & Freeship trọn đời!',
                    'No active subscriptions yet. Configure your first plan above for up to 15% off & Free Shipping!'
                  )}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subscriptions.map((sub) => {
                  const netPerDelivery = Math.round(sub.unit_price_vnd * sub.quantity * (1 - sub.discount_pct / 100));
                  const isBusy = busyId === sub.id;
                  return (
                    <div
                      key={sub.id}
                      className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {sub.image_key && (
                            <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#202020]/10 dark:border-white/10 shrink-0">
                              <MediaImage imageKey={sub.image_key} alt={sub.product_name_vi} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-[#202020] dark:text-white truncate">
                              {lang === 'vi' ? sub.product_name_vi : sub.product_name_en}
                            </h3>
                            <p className="text-xs text-[#202020]/65 dark:text-white/65">
                              {sub.variant_label} × {sub.quantity} · {grindLabel(sub.grind_type)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded border shrink-0 ${
                            sub.status === 'active'
                              ? 'border-[#00552B]/30 text-[#00552B] dark:border-[#7CE0A8]/30 dark:text-[#7CE0A8]'
                              : sub.status === 'paused'
                              ? 'border-[#C6A667]/40 text-[#9B7830] dark:text-[#C6A667]'
                              : 'border-red-500/30 text-red-600 dark:text-red-400'
                          }`}
                        >
                          {sub.status === 'active'
                            ? t('Đang chạy', 'Active')
                            : sub.status === 'paused'
                            ? t('Tạm dừng', 'Paused')
                            : t('Đã hủy', 'Cancelled')}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs bg-[#F8F5EF] dark:bg-[#0E1512] rounded-xl p-3">
                        <div>
                          <p className="text-[#202020]/55 dark:text-white/55">{t('Kỳ tiếp theo', 'Next drop')}</p>
                          <p className="font-mono font-semibold text-[#202020] dark:text-white tabular-nums mt-0.5">
                            {sub.next_delivery_date}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#202020]/55 dark:text-white/55">{t('Chu kỳ / Giảm', 'Cadence')}</p>
                          <p className="font-mono font-semibold text-[#00552B] dark:text-[#C6A667] tabular-nums mt-0.5">
                            {sub.frequency_days}d · -{sub.discount_pct}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[#202020]/55 dark:text-white/55">{t('Mỗi kỳ', 'Per drop')}</p>
                          <p className="font-mono font-semibold text-[#202020] dark:text-white tabular-nums mt-0.5">
                            {formatPrice(netPerDelivery)}
                          </p>
                        </div>
                      </div>

                      {sub.status !== 'cancelled' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleSubAction(
                                sub.id,
                                { action: 'deliver_now' },
                                t('Đã đặt lệnh rang giao sớm ngay cho kỳ này!', 'Immediate roast & dispatch scheduled!')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#00552B] text-white text-xs font-medium hover:bg-[#003D25] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            {t('Giao sớm ngay', 'Deliver Now')}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleSubAction(
                                sub.id,
                                { action: 'skip_cycle' },
                                t('Đã dời kỳ giao kế tiếp thêm 1 chu kỳ.', 'Skipped one delivery cycle.')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-medium hover:border-[#00552B] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <FastForward className="w-3.5 h-3.5" />
                            {t('Bỏ qua kỳ này', 'Skip Cycle')}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleSubAction(
                                sub.id,
                                { status: sub.status === 'active' ? 'paused' : 'active' },
                                sub.status === 'active'
                                  ? t('Đã tạm dừng gói giao định kỳ.', 'Subscription paused.')
                                  : t('Đã kích hoạt lại gói giao định kỳ.', 'Subscription resumed.')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A667] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {sub.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {sub.status === 'active' ? t('Tạm dừng', 'Pause') : t('Tiếp tục', 'Resume')}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleSubAction(
                                sub.id,
                                { status: 'cancelled' },
                                t('Đã hủy gói giao định kỳ.', 'Subscription cancelled.')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {t('Hủy gói', 'Cancel')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Smart Bean Restock & Birthday Club */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <SmartRestockBirthdayHub />
      </section>
    </div>
  );
};
