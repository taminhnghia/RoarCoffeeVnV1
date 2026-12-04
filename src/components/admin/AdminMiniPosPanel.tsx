import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Camera,
  CheckCircle2,
  Coins,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../context/StoreContext';
import { BarcodeScannerModal } from '../BarcodeScannerModal';
import { AdminOrderReceiptModal, type PrintableOrder } from './AdminOrderReceiptModal';

interface PosProduct {
  id: number;
  sku: string;
  barcode?: string;
  name_vi: string;
  name_en: string;
  category: string;
  price_vnd: number;
  inventory?: number;
  stock_qty?: number;
  variants?: Array<{ label: string; priceVnd: number; sku?: string }>;
}

interface PosCartItem {
  productId: number;
  sku: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

interface PosMember {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  memberCode: string;
  tier: string;
  walletBalanceVnd: number;
  availablePoints: number;
}

export const AdminMiniPosPanel: React.FC<{
  products: PosProduct[];
  onOrderCompleted?: () => void;
}> = ({ products, onOrderCompleted }) => {
  const { t } = useI18n();
  const { apiFetch, showToast } = useStore();

  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [memberQuery, setMemberQuery] = useState('');
  const [member, setMember] = useState<PosMember | null>(null);
  const [lookingUpMember, setLookingUpMember] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'vietqr' | 'wallet' | 'points'>('cash');
  const [voucherCode, setVoucherCode] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [notes, setNotes] = useState('');

  const [scannerMode, setScannerMode] = useState<'product' | 'member' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<PrintableOrder | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const sellableProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => Number(p.price_vnd || 0) > 0 && p.category !== 'green_bean')
      .filter((p) => {
        if (!q) return true;
        return (
          String(p.name_vi || '').toLowerCase().includes(q) ||
          String(p.name_en || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q) ||
          String(p.barcode || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 24);
  }, [products, search]);

  const addProductToCart = (prod: PosProduct) => {
    const firstVar = Array.isArray(prod.variants) && prod.variants.length > 0 ? prod.variants[0] : null;
    const variantLabel = firstVar?.label || 'Tiêu chuẩn';
    const unitPrice = Number(firstVar?.priceVnd || prod.price_vnd || 0);
    const sku = firstVar?.sku || prod.sku;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id && i.variantLabel === variantLabel);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { productId: prod.id, sku, name: prod.name_vi, variantLabel, unitPrice, quantity: 1 }];
    });
  };

  const updateQty = (index: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((it, idx) => (idx === index ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0)
    );
  };

  const lookupMember = async (queryOverride?: string) => {
    const q = (queryOverride ?? memberQuery).trim();
    if (!q) return;
    setLookingUpMember(true);
    try {
      const res = await apiFetch(`/api/admin/pos/member-lookup?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const d = await res.json();
        if (d.member) {
          setMember(d.member);
          setMemberQuery(d.member.memberCode);
          showToast(t(`Đã nhận diện hội viên ${d.member.fullName}`, `Matched member ${d.member.fullName}`));
        } else {
          setMember(null);
          showToast(t('Không tìm thấy hội viên với mã/SĐT/email này.', 'Member not found.'));
        }
      }
    } finally {
      setLookingUpMember(false);
    }
  };

  const handleBarcodeDetected = (rawCode: string) => {
    const clean = rawCode.trim();
    const mode = scannerMode;
    setScannerMode(null);
    if (!clean) return;

    if (mode === 'member') {
      const extracted = clean.replace(/^.*member=/i, '').replace(/^ROAR-MEM:/i, '').trim();
      setMemberQuery(extracted);
      void lookupMember(extracted);
      return;
    }

    const found = products.find(
      (p) =>
        String(p.barcode || '').trim() === clean ||
        String(p.sku || '').trim().toUpperCase() === clean.toUpperCase() ||
        (Array.isArray(p.variants) && p.variants.some((v) => String(v.sku || '').toUpperCase() === clean.toUpperCase()))
    );
    if (found) {
      addProductToCart(found);
      showToast(t(`Đã thêm ${found.name_vi} vào giỏ POS`, `Added ${found.name_vi} to POS cart`));
    } else {
      showToast(t(`Không tìm thấy sản phẩm có mã ${clean}`, `No product matched code ${clean}`));
    }
  };

  const subtotal = cart.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  const cashChange = Math.max(0, Math.round(Number(cashReceived || 0)) - subtotal);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showToast(t('Vui lòng thêm sản phẩm vào hóa đơn POS.', 'Add at least one item to POS bill.'));
      return;
    }
    if ((paymentMethod === 'wallet' || paymentMethod === 'points') && !member) {
      showToast(t('Vui lòng tra cứu hoặc quét QR hội viên trước khi trừ Ví/Điểm.', 'Select a member for Wallet/Points payment.'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/admin/pos/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.productId,
            variantLabel: c.variantLabel,
            quantity: c.quantity,
          })),
          memberId: member?.id || null,
          customerName: member?.fullName || customerName || 'Khách mua tại Showroom',
          customerPhone: member?.phone || customerPhone,
          paymentMethod,
          voucherCode: voucherCode.trim(),
          cashReceivedVnd: Number(cashReceived || 0),
          notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error || t('Không thể thanh toán đơn POS.', 'POS checkout failed.'));
        return;
      }

      setCart([]);
      setVoucherCode('');
      setCashReceived('');
      setNotes('');
      if (d.member) setMember(d.member);
      setLastOrder(d.order);
      setShowReceiptModal(true);
      showToast(
        t(
          `Đã xuất đơn ${d.order?.order_number || ''}${d.pointsEarned ? ` (+${d.pointsEarned} điểm)` : ''}!`,
          `Completed POS order ${d.order?.order_number || ''}!`
        )
      );
      onOrderCompleted?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header Bar */}
      <div className="bg-white dark:bg-[#16221D] rounded-xl border border-slate-200 dark:border-[#2C4238] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#00552B] dark:text-[#6EE7A8]" />
            {t('Mini POS Bán Hàng Tại Quầy Showroom', 'Showroom Counter Mini POS')}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5">
            {t(
              'Quét mã vạch sản phẩm, tra cứu QR hội viên để trừ Ví / tích điểm tự động và in hóa đơn nhiệt 80mm tức thì.',
              'Scan product barcodes & member QR cards to settle via Cash/VietQR/Wallet/Points and print 80mm thermal receipts.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setScannerMode('product')}
            className="min-h-[40px] px-3 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('Quét mã vạch SP', 'Scan Product')}</span>
          </button>
          <button
            type="button"
            onClick={() => setScannerMode('member')}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-[#00552B]/35 text-[#00552B] dark:text-[#6EE7A8] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#00552B]/5"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('Quét QR Hội viên', 'Scan Member')}</span>
          </button>
          {lastOrder && (
            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="col-span-2 sm:col-span-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-[#3E5C4E] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>{t('In lại hóa đơn gần nhất', 'Reprint Last Bill')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: Product Grid */}
        <div className="lg:col-span-7 bg-white dark:bg-[#16221D] rounded-xl border border-slate-200 dark:border-[#2C4238] p-3.5 sm:p-4 space-y-3.5 sm:space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Tìm theo tên sản phẩm, SKU hoặc mã EAN-13...', 'Search by name, SKU, or EAN-13...')}
              className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[480px] sm:max-h-[540px] overflow-y-auto pr-0.5">
            {sellableProducts.map((p) => {
              const stockCount = Number(p.inventory ?? p.stock_qty ?? 0);
              const outOfStock = stockCount <= 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addProductToCart(p)}
                  className="text-left p-3 rounded-xl border border-slate-200 dark:border-[#2C4238] hover:border-[#00552B] dark:hover:border-[#C6A667] bg-slate-50/70 dark:bg-[#0E1512] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-50 line-clamp-2 leading-snug">{p.name_vi}</p>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">{p.sku}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-[#2C4238]">
                    <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                      {Number(p.price_vnd || 0).toLocaleString('vi-VN')}₫
                    </span>
                    <span className={`text-[10px] font-mono ${stockCount <= 5 ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                      Kho: {stockCount}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Member + Cart + Payment */}
        <div className="lg:col-span-5 bg-white dark:bg-[#16221D] rounded-xl border border-slate-200 dark:border-[#2C4238] p-4 space-y-4">
          {/* Member Lookup */}
          <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-[#2C4238]">
            <label className="block font-semibold text-slate-700 dark:text-slate-200">
              {t('Hội viên ROAR (Tích điểm & Ví)', 'ROAR Member (Loyalty & Wallet)')}
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void lookupMember();
                  }
                }}
                placeholder={t('Nhập Mã hội viên, SĐT hoặc Email...', 'Member code, phone, or email...')}
                className="flex-1 border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-3 py-2"
              />
              <button
                type="button"
                disabled={lookingUpMember}
                onClick={() => void lookupMember()}
                className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-[#00552B] text-white font-semibold cursor-pointer"
              >
                {t('Tìm', 'Find')}
              </button>
            </div>

            {member ? (
              <div className="p-3 rounded-lg bg-[#00552B]/8 dark:bg-[#00552B]/25 border border-[#00552B]/25 flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#00552B] dark:text-[#6EE7A8]" />
                    {member.fullName} ({member.memberCode})
                  </p>
                  <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                    Ví: <strong>{member.walletBalanceVnd.toLocaleString('vi-VN')}₫</strong> · Điểm: <strong>{member.availablePoints.toLocaleString('vi-VN')}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMember(null);
                    setMemberQuery('');
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t('Tên khách lẻ (tuỳ chọn)', 'Walk-in name')}
                  className="border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-2.5 py-1.5 text-[11px]"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={t('SĐT khách lẻ', 'Walk-in phone')}
                  className="border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-2.5 py-1.5 text-[11px]"
                />
              </div>
            )}
          </div>

          {/* Cart Items */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <p className="text-center py-6 text-slate-400">
                {t('Chọn sản phẩm bên trái hoặc quét mã vạch để lên bill.', 'Tap products or scan a barcode to start a bill.')}
              </p>
            ) : (
              cart.map((it, idx) => (
                <div
                  key={`${it.productId}-${it.variantLabel}`}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1512] border border-slate-200/70 dark:border-[#2C4238] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-50 truncate">{it.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      {it.variantLabel} · {it.unitPrice.toLocaleString('vi-VN')}₫
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(idx, -1)}
                      className="w-6 h-6 rounded border border-slate-300 dark:border-[#3E5C4E] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono font-bold tabular-nums">{it.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(idx, 1)}
                      className="w-6 h-6 rounded border border-slate-300 dark:border-[#3E5C4E] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQty(idx, -it.quantity)}
                      className="p-1 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-[#2C4238]">
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'cash', vi: 'Tiền mặt', en: 'Cash', icon: Banknote },
                { id: 'vietqr', vi: 'VietQR Quầy', en: 'VietQR', icon: QrCode },
                { id: 'wallet', vi: 'Trừ Ví ROAR', en: 'ROAR Wallet', icon: Wallet },
                { id: 'points', vi: 'Trừ Điểm', en: 'ROAR Points', icon: Coins },
              ].map((pm) => {
                const Icon = pm.icon;
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as any)}
                    className={`px-3 py-2 rounded-lg border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#00552B] text-white border-[#00552B]'
                        : 'border-slate-200 dark:border-[#2C4238] text-slate-700 dark:text-slate-200 hover:border-[#00552B]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t(pm.vi, pm.en)}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                placeholder={t('Mã giảm giá (tuỳ chọn)', 'Promo code')}
                className="border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-2.5 py-2 font-mono uppercase text-[11px]"
              />
              {paymentMethod === 'cash' ? (
                <input
                  type="number"
                  min={0}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={t('Tiền khách đưa (VNĐ)', 'Cash received')}
                  className="border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-2.5 py-2 font-mono text-[11px]"
                />
              ) : (
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('Ghi chú hóa đơn', 'Bill note')}
                  className="border border-slate-200 dark:border-[#2C4238] dark:bg-[#0E1512] rounded-lg px-2.5 py-2 text-[11px]"
                />
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1512] border border-slate-200 dark:border-[#2C4238] space-y-1">
              <div className="flex justify-between text-sm font-extrabold text-[#00552B] dark:text-[#C6A667]">
                <span>{t('TẠM TÍNH THANH TOÁN', 'TOTAL DUE')}</span>
                <span className="font-mono tabular-nums">{subtotal.toLocaleString('vi-VN')}₫</span>
              </div>
              {paymentMethod === 'cash' && Number(cashReceived) > 0 && (
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                  <span>{t('Tiền thối lại:', 'Change due:')}</span>
                  <strong>{cashChange.toLocaleString('vi-VN')}₫</strong>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={submitting || cart.length === 0}
              onClick={handleCheckout}
              className="w-full py-3 bg-[#00552B] hover:bg-[#003D25] text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? t('Đang xuất hóa đơn...', 'Processing...') : t('Thanh toán & In hóa đơn 80mm', 'Settle & Print 80mm Receipt')}
            </button>
          </div>
        </div>
      </div>

      {scannerMode && (
        <BarcodeScannerModal
          open={Boolean(scannerMode)}
          onClose={() => setScannerMode(null)}
          onDetected={handleBarcodeDetected}
        />
      )}

      {showReceiptModal && lastOrder && (
        <AdminOrderReceiptModal order={lastOrder} onClose={() => setShowReceiptModal(false)} />
      )}
    </div>
  );
};
