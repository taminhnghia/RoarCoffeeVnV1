import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Bell,
  Boxes,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../context/StoreContext';
import {
  exportOpsPeriodicExcel,
  exportOpsPeriodicPdf,
  MATERIAL_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  PRODUCT_CATEGORY_LABELS,
  type FinishedProductRow,
  type OpsRealtimePayload,
  type RawMaterialRow,
  type StockAlertItem,
} from '../../lib/opsReportExporter';

interface RealtimeInventoryRevenueHubProps {
  embeddedInAdmin?: boolean;
  onInventoryMutated?: () => Promise<void> | void;
}

type PeriodKey = 'today' | '7d' | '30d' | '90d' | 'custom';
type ActiveTab = 'analytics' | 'inventory' | 'alerts' | 'reports';
type InventorySubTab = 'materials' | 'products' | 'movements';

const CHART_COLORS = ['#00552B', '#C6A667', '#2E7D5B', '#0284C7', '#7C5A3C', '#D97706', '#64748B'];

const formatCompact = (val: number): string => {
  const n = Number(val || 0);
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.round(n));
};

const formatVnd = (val: number): string => `${Math.round(Number(val || 0)).toLocaleString('vi-VN')} ₫`;

export const RealtimeInventoryRevenueHub: React.FC<RealtimeInventoryRevenueHubProps> = ({
  embeddedInAdmin = false,
  onInventoryMutated,
}) => {
  const { lang, t } = useI18n();
  const { apiFetch, showToast } = useStore();

  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const [activeTab, setActiveTab] = useState<ActiveTab>('analytics');
  const [inventorySubTab, setInventorySubTab] = useState<InventorySubTab>('materials');
  const [chartGranularity, setChartGranularity] = useState<'daily' | 'hourly'>('daily');

  const [data, setData] = useState<OpsRealtimePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Real-time SSE connection status & live banner
  const [sseConnected, setSseConnected] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string>('');
  const [liveAlertFlash, setLiveAlertFlash] = useState<{
    title: string;
    detail: string;
    severity: 'critical' | 'low' | 'info';
  } | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  // Inventory filters
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<'all' | 'critical' | 'low' | 'healthy'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Export state
  const [reportScope, setReportScope] = useState<'full' | 'revenue' | 'inventory'>('full');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'excel' | null>(null);

  // Modals
  const [adjustMaterial, setAdjustMaterial] = useState<RawMaterialRow | null>(null);
  const [adjustProduct, setAdjustProduct] = useState<FinishedProductRow | null>(null);
  const [exactQtyDraft, setExactQtyDraft] = useState('');
  const [thresholdDraft, setThresholdDraft] = useState('');
  const [movementTypeDraft, setMovementTypeDraft] = useState<'restock' | 'production_consume' | 'audit_adjust' | 'wastage'>('restock');
  const [noteDraft, setNoteDraft] = useState('');

  const [createMatOpen, setCreateMatOpen] = useState(false);
  const [newMat, setNewMat] = useState({
    code: '',
    name_vi: '',
    category: 'green_bean',
    unit: 'kg',
    current_stock: '50',
    min_threshold: '25',
    reorder_qty: '100',
    unit_cost_vnd: '150000',
    daily_burn_rate: '5',
    supplier_name: '',
    warehouse_zone: 'Kho Trung Tâm A1',
  });

  const [liveOrderOpen, setLiveOrderOpen] = useState(false);
  const [liveOrderForm, setLiveOrderForm] = useState({
    productId: '',
    quantity: '3',
    customerName: 'Khách Showroom ROAR',
    paymentMethod: 'bank_transfer',
  });

  const [scheduleForm, setScheduleForm] = useState({
    name: '',
    frequency: 'weekly' as 'daily' | 'weekly' | 'monthly',
    report_type: 'full' as 'full' | 'revenue' | 'inventory',
    format: 'both' as 'pdf' | 'excel' | 'both',
    recipient_email: 'ops-director@roarcoffee.vn',
  });

  const triggerFlash = useCallback((title: string, detail: string, severity: 'critical' | 'low' | 'info') => {
    setLiveAlertFlash({ title, detail, severity });
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setLiveAlertFlash(null), 6500);
  }, []);

  const loadSnapshot = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const params = new URLSearchParams({ period });
        if (period === 'custom') {
          params.set('from', customFrom);
          params.set('to', customTo);
        }
        const res = await apiFetch(`/api/ops-analytics/realtime?${params.toString()}`);
        if (!res.ok) {
          throw new Error(t('Không thể tải dữ liệu tồn kho & doanh thu thời gian thực.', 'Failed to load real-time ops data.'));
        }
        const payload: OpsRealtimePayload = await res.json();
        setData(payload);
        setLastSyncAt(new Date().toLocaleTimeString('vi-VN'));
        setErrorMsg('');
      } catch (err: any) {
        setErrorMsg(err?.message || t('Lỗi kết nối máy chủ.', 'Server connection error.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiFetch, customFrom, customTo, period, t]
  );

  useEffect(() => {
    loadSnapshot(false);
  }, [loadSnapshot]);

  // Connect real Server-Sent Events stream + 25s fallback sync
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/ops-analytics/stream');
      es.addEventListener('connected', () => {
        setSseConnected(true);
      });
      es.addEventListener('heartbeat', () => {
        setSseConnected(true);
        setLastSyncAt(new Date().toLocaleTimeString('vi-VN'));
      });
      es.addEventListener('order_recorded', (evt) => {
        try {
          const parsed = JSON.parse((evt as MessageEvent).data);
          triggerFlash(
            t(`Đơn mới ${parsed.orderNumber}`, `New Order ${parsed.orderNumber}`),
            `${parsed.customerName} · +${formatVnd(parsed.total)}`,
            'info'
          );
        } catch {
          // ignore parse error
        }
        loadSnapshot(true);
      });
      es.addEventListener('low_stock_alert', (evt) => {
        try {
          const parsed = JSON.parse((evt as MessageEvent).data);
          triggerFlash(
            t(`Cảnh báo sắp hết: ${parsed.name_vi || parsed.code}`, `Low Stock Alert: ${parsed.name_vi || parsed.code}`),
            `${t('Còn', 'Left')} ${parsed.currentStock} ${parsed.unit || ''} / ${t('Ngưỡng', 'Min')} ${parsed.minThreshold}`,
            parsed.severity === 'critical' ? 'critical' : 'low'
          );
        } catch {
          // ignore
        }
        loadSnapshot(true);
      });
      const refreshEvents = ['material_adjusted', 'material_created', 'product_adjusted', 'bulk_restock', 'report_exported'];
      refreshEvents.forEach((evName) => {
        es?.addEventListener(evName, () => {
          loadSnapshot(true);
        });
      });
      es.onerror = () => {
        setSseConnected(false);
      };
    } catch {
      setSseConnected(false);
    }

    const pollInterval = window.setInterval(() => {
      loadSnapshot(true);
    }, 30000);

    return () => {
      es?.close();
      window.clearInterval(pollInterval);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, [loadSnapshot, t, triggerFlash]);

  // Filtered raw materials & finished products
  const filteredMaterials = useMemo(() => {
    const list = data?.rawMaterials || [];
    const q = search.trim().toLowerCase();
    return list.filter((m) => {
      if (stateFilter !== 'all' && m.stockState !== stateFilter) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (!q) return true;
      return `${m.code} ${m.name_vi} ${m.name_en} ${m.supplier_name} ${m.warehouse_zone}`.toLowerCase().includes(q);
    });
  }, [categoryFilter, data?.rawMaterials, search, stateFilter]);

  const filteredProducts = useMemo(() => {
    const list = data?.finishedProducts || [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (stateFilter !== 'all' && p.stockState !== stateFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return `${p.sku} ${p.name_vi} ${p.name_en} ${p.category}`.toLowerCase().includes(q);
    });
  }, [categoryFilter, data?.finishedProducts, search, stateFilter]);

  const unackAlerts = useMemo(() => (data?.alerts || []).filter((a) => !a.acknowledged), [data?.alerts]);

  // Quick stock adjustment handlers
  const handleQuickMaterialDelta = async (mat: RawMaterialRow, delta: number, note?: string) => {
    setBusyKey(`mat:${mat.id}`);
    try {
      const res = await apiFetch(`/api/ops-analytics/materials/${mat.id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delta,
          movementType: delta > 0 ? 'restock' : 'production_consume',
          note: note || (delta > 0 ? `Nhập nhanh +${delta} ${mat.unit}` : `Xuất nhanh ${delta} ${mat.unit}`),
        }),
      });
      if (res.ok) {
        showToast(
          delta > 0
            ? t(`Đã nhập +${delta} ${mat.unit} cho ${mat.code}`, `Restocked +${delta} ${mat.unit} for ${mat.code}`)
            : t(`Đã xuất ${Math.abs(delta)} ${mat.unit} cho ${mat.code}`, `Deducted ${Math.abs(delta)} ${mat.unit} for ${mat.code}`)
        );
        await loadSnapshot(true);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickProductDelta = async (prod: FinishedProductRow, delta: number, note?: string) => {
    setBusyKey(`prod:${prod.id}`);
    try {
      const res = await apiFetch(`/api/ops-analytics/products/${prod.id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delta,
          note: note || (delta > 0 ? `Nhập nhanh +${delta} SKU` : `Xuất nhanh ${delta} SKU`),
        }),
      });
      if (res.ok) {
        showToast(t(`Đã cập nhật tồn kho ${prod.sku}`, `Updated stock for ${prod.sku}`));
        await loadSnapshot(true);
        await onInventoryMutated?.();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkRestockMaterials = async () => {
    setBusyKey('bulk-restock');
    try {
      const res = await apiFetch('/api/ops-analytics/materials/bulk-restock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const d = await res.json();
        showToast(
          t(
            `Đã nhập bổ sung định mức cho ${d.restockedCount} nguyên liệu sắp hết.`,
            `Restocked ${d.restockedCount} low raw materials.`
          )
        );
        await loadSnapshot(true);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleAckAlert = async (alert: StockAlertItem) => {
    setBusyKey(`ack:${alert.alertKey}`);
    try {
      await apiFetch('/api/ops-analytics/alerts/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertKey: alert.alertKey, unack: alert.acknowledged }),
      });
      await loadSnapshot(true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveAdjustModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adjustMaterial) {
      setBusyKey(`mat:${adjustMaterial.id}`);
      try {
        const res = await apiFetch(`/api/ops-analytics/materials/${adjustMaterial.id}/adjust`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exactQty: exactQtyDraft !== '' ? Number(exactQtyDraft) : undefined,
            minThreshold: thresholdDraft !== '' ? Number(thresholdDraft) : undefined,
            movementType: movementTypeDraft,
            note: noteDraft,
          }),
        });
        if (res.ok) {
          showToast(t(`Đã lưu kiểm kê ${adjustMaterial.code}`, `Saved stock audit for ${adjustMaterial.code}`));
          setAdjustMaterial(null);
          await loadSnapshot(true);
        }
      } finally {
        setBusyKey(null);
      }
    } else if (adjustProduct) {
      setBusyKey(`prod:${adjustProduct.id}`);
      try {
        const res = await apiFetch(`/api/ops-analytics/products/${adjustProduct.id}/adjust`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exactQty: exactQtyDraft !== '' ? Number(exactQtyDraft) : undefined,
            minThreshold: thresholdDraft !== '' ? Number(thresholdDraft) : undefined,
            note: noteDraft,
          }),
        });
        if (res.ok) {
          showToast(t(`Đã lưu kiểm kê ${adjustProduct.sku}`, `Saved stock audit for ${adjustProduct.sku}`));
          setAdjustProduct(null);
          await loadSnapshot(true);
          await onInventoryMutated?.();
        }
      } finally {
        setBusyKey(null);
      }
    }
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('create-mat');
    try {
      const res = await apiFetch('/api/ops-analytics/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newMat,
          current_stock: Number(newMat.current_stock || 0),
          min_threshold: Number(newMat.min_threshold || 10),
          reorder_qty: Number(newMat.reorder_qty || 50),
          unit_cost_vnd: Number(newMat.unit_cost_vnd || 0),
          daily_burn_rate: Number(newMat.daily_burn_rate || 2),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error || t('Không thể thêm nguyên liệu.', 'Failed to create material.'));
        return;
      }
      showToast(t(`Đã thêm nguyên liệu ${newMat.code.toUpperCase()}`, `Added raw material ${newMat.code.toUpperCase()}`));
      setCreateMatOpen(false);
      setNewMat({
        code: '',
        name_vi: '',
        category: 'green_bean',
        unit: 'kg',
        current_stock: '50',
        min_threshold: '25',
        reorder_qty: '100',
        unit_cost_vnd: '150000',
        daily_burn_rate: '5',
        supplier_name: '',
        warehouse_zone: 'Kho Trung Tâm A1',
      });
      await loadSnapshot(true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleRecordLiveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('live-order');
    try {
      const res = await apiFetch('/api/ops-analytics/live-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: liveOrderForm.productId ? Number(liveOrderForm.productId) : undefined,
          quantity: Number(liveOrderForm.quantity || 1),
          customerName: liveOrderForm.customerName,
          paymentMethod: liveOrderForm.paymentMethod,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        showToast(
          t(
            `Đã ghi nhận ${d.orderNumber} (+${formatVnd(d.total)}) và trừ kho nguyên liệu tự động.`,
            `Recorded ${d.orderNumber} (+${formatVnd(d.total)}) and deducted stock.`
          )
        );
        setLiveOrderOpen(false);
        await loadSnapshot(true);
        await onInventoryMutated?.();
      } else {
        showToast(d.error || t('Lỗi ghi nhận đơn.', 'Failed to record order.'));
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportReport = async (
    format: 'pdf' | 'excel' | 'both',
    scope: 'full' | 'revenue' | 'inventory' = reportScope,
    scheduleId?: number,
    customTitle?: string
  ) => {
    if (!data) return;
    setExportingFormat(format === 'both' ? 'pdf' : format);
    try {
      let recordCount = 0;
      const filenames: string[] = [];
      if (format === 'excel' || format === 'both') {
        const ex = exportOpsPeriodicExcel(data, scope, lang);
        recordCount = Math.max(recordCount, ex.recordCount);
        filenames.push(ex.filename);
      }
      if (format === 'pdf' || format === 'both') {
        const pd = exportOpsPeriodicPdf(data, scope, lang);
        recordCount = Math.max(recordCount, pd.recordCount);
        filenames.push(pd.filename);
      }

      const defaultTitle =
        scope === 'revenue'
          ? t('Báo cáo Doanh thu & Lợi nhuận Định kỳ', 'Periodic Revenue & Profit Report')
          : scope === 'inventory'
            ? t('Báo cáo Tồn kho & Cảnh báo Nguyên liệu', 'Periodic Inventory & Alerts Report')
            : t('Báo cáo Tổng hợp Kho & Doanh thu ROAR', 'ROAR Full Operations Periodic Report');

      await apiFetch('/api/ops-analytics/report-exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportTitle: customTitle || defaultTitle,
          periodLabel: lang === 'en' ? data.period.labelEn : data.period.labelVi,
          reportType: scope,
          format,
          recordCount,
          totalRevenueVnd: data.kpis.revenue,
          lowStockCount: data.kpis.totalAlertsCount,
          scheduleId,
        }),
      });

      showToast(t(`Đã xuất thành công: ${filenames.join(', ')}`, `Exported successfully: ${filenames.join(', ')}`));
      await loadSnapshot(true);
    } catch {
      showToast(t('Có lỗi khi tạo tệp báo cáo.', 'Error while exporting report.'));
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleForm.name.trim()) return;
    setBusyKey('create-sched');
    try {
      const res = await apiFetch('/api/ops-analytics/report-schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scheduleForm),
      });
      if (res.ok) {
        showToast(t('Đã tạo lịch xuất báo cáo định kỳ.', 'Created periodic report schedule.'));
        setScheduleForm({ ...scheduleForm, name: '' });
        await loadSnapshot(true);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleSchedule = async (id: number, active: boolean) => {
    setBusyKey(`sched:${id}`);
    try {
      await apiFetch(`/api/ops-analytics/report-schedules/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active }),
      });
      await loadSnapshot(true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    setBusyKey(`sched-del:${id}`);
    try {
      await apiFetch(`/api/ops-analytics/report-schedules/${id}`, { method: 'DELETE' });
      showToast(t('Đã xóa lịch báo cáo.', 'Deleted report schedule.'));
      await loadSnapshot(true);
    } finally {
      setBusyKey(null);
    }
  };

  // Donut data for categories
  const categoryChartData = useMemo(() => {
    return (data?.charts.categoryRevenue || []).map((row, idx) => ({
      name: PRODUCT_CATEGORY_LABELS[row.category]?.[lang] || row.category,
      value: Number(row.revenue || 0),
      unitsSold: Number(row.unitsSold || 0),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [data?.charts.categoryRevenue, lang]);

  if (loading && !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-16 rounded-xl bg-slate-200/70 dark:bg-[#16221D]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200/70 dark:bg-[#16221D]" />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-slate-200/70 dark:bg-[#16221D]" />
      </div>
    );
  }

  if (errorMsg && !data) {
    return (
      <div className="bg-white dark:bg-[#16221D] border border-red-200 dark:border-red-900/50 rounded-xl p-6 space-y-3">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">{errorMsg}</p>
        <button
          type="button"
          onClick={() => loadSnapshot(false)}
          className="px-4 py-2 bg-[#00552B] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          {t('Thử tải lại', 'Retry')}
        </button>
      </div>
    );
  }

  const kpis = data!.kpis;

  return (
    <div className="space-y-6">
      {/* Live SSE Notification Flash Banner */}
      {liveAlertFlash && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border text-xs transition-all ${
            liveAlertFlash.severity === 'critical'
              ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-100'
              : liveAlertFlash.severity === 'low'
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-100'
                : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {liveAlertFlash.severity === 'info' ? (
              <Zap className="w-4 h-4 shrink-0 text-[#00552B] dark:text-[#6EE7A8]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            )}
            <div className="truncate">
              <span className="font-bold">{liveAlertFlash.title}</span>
              <span className="mx-2 opacity-50">·</span>
              <span className="font-mono tabular-nums">{liveAlertFlash.detail}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLiveAlertFlash(null)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            aria-label={t('Đóng thông báo', 'Dismiss notification')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header & Real-Time Controls Strip */}
      <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    sseConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {sseConnected
                  ? t('Đang đồng bộ thời gian thực (SSE)', 'Real-time stream connected')
                  : t('Đồng bộ định kỳ 30 giây', 'Periodic 30s sync')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {t('Cập nhật', 'Synced')} {lastSyncAt || '--:--:--'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'en' ? data!.period.labelEn : data!.period.labelVi}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t(
                'Trung tâm Quản lý Tồn kho & Thống kê Doanh thu Thời gian thực',
                'Real-Time Inventory & Revenue Analytics Hub'
              )}
            </h1>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLiveOrderOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {t('Ghi nhận đơn POS Live', 'Record Live POS Order')}
            </button>

            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => handleExportReport('pdf', reportScope)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#344E42] bg-white dark:bg-[#1E2E27] hover:bg-slate-50 dark:hover:bg-[#253931] text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              {exportingFormat === 'pdf' ? t('Đang tạo PDF...', 'Generating PDF...') : t('Xuất PDF', 'Export PDF')}
            </button>

            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => handleExportReport('excel', reportScope)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#344E42] bg-white dark:bg-[#1E2E27] hover:bg-slate-50 dark:hover:bg-[#253931] text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              {exportingFormat === 'excel' ? t('Đang tạo Excel...', 'Exporting Excel...') : t('Xuất Excel', 'Export Excel')}
            </button>

            <button
              type="button"
              onClick={() => loadSnapshot(false)}
              disabled={refreshing}
              className="p-2 rounded-lg border border-slate-200 dark:border-[#2C4238] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#22342C] cursor-pointer transition-colors"
              title={t('Làm mới dữ liệu ngay', 'Refresh live data')}
              aria-label={t('Làm mới dữ liệu', 'Refresh')}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs + Period Selector */}
        <div className="pt-3 border-t border-slate-100 dark:border-[#23362E] flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Interactive View Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg overflow-x-auto no-scrollbar">
            {[
              { id: 'analytics' as ActiveTab, label: t('Biểu đồ Doanh thu', 'Revenue Charts'), icon: TrendingUp },
              { id: 'inventory' as ActiveTab, label: t('Kho Nguyên liệu & SKU', 'Inventory Ledger'), icon: Boxes },
              {
                id: 'alerts' as ActiveTab,
                label: `${t('Cảnh báo sắp hết', 'Low-Stock Alerts')} (${kpis.totalAlertsCount})`,
                icon: Bell,
              },
              { id: 'reports' as ActiveTab, label: t('Báo cáo Định kỳ PDF/Excel', 'Periodic Reports'), icon: CalendarClock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Period Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg">
              {(
                [
                  { id: 'today', label: t('Hôm nay', 'Today') },
                  { id: '7d', label: t('7 ngày', '7D') },
                  { id: '30d', label: t('30 ngày', '30D') },
                  { id: '90d', label: t('90 ngày', '90D') },
                  { id: 'custom', label: t('Tùy chọn', 'Custom') },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPeriod(p.id);
                    if (p.id === 'today') setChartGranularity('hourly');
                    else setChartGranularity('daily');
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    period === p.id
                      ? 'bg-[#00552B] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {period === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#1E2E27] font-mono text-xs"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#1E2E27] font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Persistent Low-Stock Action Alert Banner (Shown across tabs when unacknowledged alerts exist) */}
      {unackAlerts.length > 0 && activeTab !== 'alerts' && (
        <div className="bg-amber-50/90 dark:bg-[#241B10] border border-amber-200 dark:border-amber-800/60 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
                {t(
                  `Cảnh báo tồn kho: ${unackAlerts.length} nguyên liệu & SKU dưới ngưỡng an toàn`,
                  `Stock Alert: ${unackAlerts.length} raw materials & SKUs below safety threshold`
                )}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-amber-900/80 dark:text-amber-200/85">
                {unackAlerts.slice(0, 3).map((a, idx) => (
                  <React.Fragment key={a.alertKey}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span className="font-medium">
                      {lang === 'en' ? a.name_en : a.name_vi}{' '}
                      <span className="font-mono tabular-nums font-bold text-red-700 dark:text-red-300">
                        ({a.currentStock}/{a.minThreshold} {a.unit})
                      </span>
                    </span>
                  </React.Fragment>
                ))}
                {unackAlerts.length > 3 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>+{unackAlerts.length - 3} {t('mặt hàng khác', 'more items')}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyKey === 'bulk-restock'}
              onClick={handleBulkRestockMaterials}
              className="px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'bulk-restock'
                ? t('Đang nhập kho...', 'Restocking...')
                : t('Nhập nhanh toàn bộ nguyên liệu thiếu', 'Bulk Restock Low Materials')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('Xem tất cả cảnh báo', 'View All Alerts')}
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{t('Doanh thu kỳ chọn', 'Period Revenue')}</span>
            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
              {kpis.todayDeltaPct >= 0 ? '+' : ''}
              {kpis.todayDeltaPct}% {t('hôm nay', 'today')}
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatVnd(kpis.revenue)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('Hôm nay', 'Today')}: {formatVnd(kpis.revenueToday)} · {kpis.ordersToday} {t('đơn', 'orders')}
          </p>
        </div>

        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{t('Lợi nhuận gộp ước tính', 'Estimated Gross Profit')}</span>
            <span className="font-mono tabular-nums text-[#00552B] dark:text-[#6EE7A8] font-semibold">
              {kpis.grossMarginPct}% {t('biên LN', 'margin')}
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#00552B] dark:text-[#6EE7A8]">
            {formatVnd(kpis.estimatedGrossProfit)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {kpis.orders} {t('đơn', 'orders')} · AOV {formatVnd(kpis.avgOrderValue)}
          </p>
        </div>

        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{t('Tổng giá trị tồn kho', 'Total Inventory Value')}</span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {kpis.totalRawMaterials} NL · {kpis.totalFinishedSkus} SKU
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatVnd(kpis.totalInventoryValuationVnd)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('Nguyên liệu', 'Raw')}: {formatCompact(kpis.rawMaterialValuationVnd)} ₫ · SKU: {formatCompact(kpis.finishedValuationVnd)} ₫
          </p>
        </div>

        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{t('Cảnh báo nguyên liệu & kho', 'Low-Stock & Material Alerts')}</span>
            <span
              className={`font-semibold ${
                kpis.totalAlertsCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {kpis.totalAlertsCount > 0 ? t('Cần nhập bổ sung', 'Action Required') : t('An toàn', 'Healthy')}
            </span>
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums ${
              kpis.totalAlertsCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {kpis.totalAlertsCount} {t('mặt hàng', 'items')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {kpis.criticalMaterialsCount + kpis.criticalProductsCount} {t('nguy cấp', 'critical')} ·{' '}
            {kpis.lowMaterialsCount + kpis.lowProductsCount} {t('sắp hết', 'warning')}
          </p>
        </div>
      </div>

      {/* ==================== TAB 1: REAL-TIME REVENUE & VISUAL CHARTS ==================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Primary Row: Revenue & Profit Trend Chart (8 cols) + Category Mix Donut (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {chartGranularity === 'hourly'
                      ? t('Biểu đồ Doanh thu theo giờ hôm nay (00:00 – 23:00)', 'Intraday Real-Time Revenue by Hour')
                      : t('Biểu đồ Doanh thu & Lợi nhuận gộp theo ngày', 'Daily Revenue & Gross Profit Trend')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      'Tự động cập nhật ngay khi có đơn hàng mới hoặc thanh toán POS',
                      'Automatically updates on every live checkout or POS order'
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setChartGranularity('daily')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      chartGranularity === 'daily'
                        ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t('Theo ngày', 'Daily')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartGranularity('hourly')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      chartGranularity === 'hourly'
                        ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t('Theo giờ (Hôm nay)', 'Hourly (Today)')}
                  </button>
                </div>
              </div>

              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={
                      chartGranularity === 'hourly'
                        ? data!.charts.hourlySeries.map((pt) => ({
                            xLabel: pt.hour,
                            revenue: pt.revenue,
                            profit: pt.profit,
                            orders: pt.orders,
                          }))
                        : data!.charts.dailySeries.map((pt) => ({
                            xLabel: pt.label,
                            revenue: pt.revenue,
                            profit: pt.profit,
                            orders: pt.orders,
                          }))
                    }
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="roarRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00552B" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#00552B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.22)" vertical={false} />
                    <XAxis
                      dataKey="xLabel"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompact(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '10px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                      formatter={(value: any, name: any) => {
                        if (name === 'orders') return [`${value} ${t('đơn', 'orders')}`, t('Số đơn', 'Orders')];
                        return [formatVnd(Number(value || 0)), name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name={t('Doanh thu (VND)', 'Revenue (VND)')}
                      stroke="#00552B"
                      strokeWidth={2.5}
                      fill="url(#roarRevGrad)"
                    />
                    <Bar
                      dataKey="profit"
                      name={t('Lợi nhuận gộp (VND)', 'Est. Gross Profit (VND)')}
                      fill="#C6A667"
                      radius={[4, 4, 0, 0]}
                      barSize={chartGranularity === 'hourly' ? 12 : 16}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Revenue Mix */}
            <div className="lg:col-span-4 bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('Cơ cấu Doanh thu theo Danh mục', 'Revenue Mix by Category')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('Phân bổ nguồn thu và phương thức thanh toán', 'Category share & payment channels')}
                </p>
              </div>

              <div className="h-[200px] w-full my-2">
                {categoryChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    {t('Chưa có giao dịch trong kỳ chọn.', 'No transactions in selected period.')}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={2}
                      >
                        {categoryChartData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => formatVnd(Number(val || 0))}
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#1E293B',
                          borderRadius: '10px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 dark:border-[#23362E] pt-3">
                {categoryChartData.slice(0, 5).map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="truncate text-slate-700 dark:text-slate-200">{cat.name}</span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                      {formatCompact(cat.value)} ₫
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Second Row: Raw Materials Stock vs Threshold Chart + Live Order Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Raw Material Health Bar Chart */}
            <div className="lg:col-span-7 bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {t('Biểu đồ Tồn kho Nguyên liệu so với Ngưỡng An toàn', 'Raw Material Stock vs. Safety Threshold')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t('Tỷ lệ % tồn kho so với định mức tối thiểu (dưới 100% sẽ bật cảnh báo)', '% of minimum safety threshold (below 100% triggers alert)')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#6EE7A8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('Quản lý chi tiết →', 'Manage stock →')}
                </button>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data!.charts.materialHealthSeries}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.22)" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={92}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '10px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                      formatter={(_val: any, _name: any, item: any) => {
                        const p = item?.payload;
                        if (!p) return ['', ''];
                        return [
                          `${p.currentStock} / ${p.minThreshold} ${p.unit} (${p.ratioPct}%)`,
                          p.fullName,
                        ];
                      }}
                    />
                    <Bar dataKey="ratioPct" radius={[0, 5, 5, 0]} barSize={18}>
                      {data!.charts.materialHealthSeries.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.stockState === 'critical'
                              ? '#DC2626'
                              : entry.stockState === 'low'
                                ? '#D97706'
                                : '#16A34A'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Live Order & Payment Stream */}
            <div className="lg:col-span-5 bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {t('Giao dịch Doanh thu gần nhất', 'Latest Revenue Transactions')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t('Cập nhật trực tiếp từ Website & POS Showroom', 'Live feed from storefront & POS')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveOrderOpen(true)}
                  className="text-xs font-semibold text-[#00552B] dark:text-[#6EE7A8] hover:underline whitespace-nowrap cursor-pointer"
                >
                  + {t('Tạo đơn', 'Add Order')}
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#23362E] overflow-y-auto max-h-[300px] custom-scroll pr-1">
                {data!.recentOrders.slice(0, 10).map((ord) => (
                  <div key={ord.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {ord.customer_name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                        {ord.order_number} · {PAYMENT_METHOD_LABELS[ord.payment_method]?.[lang] || ord.payment_method}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold font-mono tabular-nums text-[#00552B] dark:text-[#6EE7A8]">
                        +{formatVnd(ord.total)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {new Date(ord.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: DUAL INVENTORY LEDGER (RAW MATERIALS + FINISHED SKUs + LOGS) ==================== */}
      {activeTab === 'inventory' && (
        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl overflow-hidden">
          {/* Sub-navigation & Filters */}
          <div className="p-4 border-b border-slate-200 dark:border-[#2C4238] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setInventorySubTab('materials');
                    setCategoryFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    inventorySubTab === 'materials'
                      ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('Nguyên liệu Sản xuất & Pha chế', 'Raw Materials')} ({data!.rawMaterials.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInventorySubTab('products');
                    setCategoryFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    inventorySubTab === 'products'
                      ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('Thành phẩm SKU', 'Finished SKUs')} ({data!.finishedProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInventorySubTab('movements')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    inventorySubTab === 'movements'
                      ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('Nhật ký Xuất - Nhập - Tồn', 'Stock Movements')}
                </button>
              </div>

              {inventorySubTab === 'materials' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBulkRestockMaterials}
                    disabled={busyKey === 'bulk-restock'}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#344E42] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#22342C] cursor-pointer whitespace-nowrap"
                  >
                    {t('Nhập bù tất cả hàng thiếu', 'Bulk Restock Low')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateMatOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('Thêm nguyên liệu', 'Add Material')}
                  </button>
                </div>
              )}
            </div>

            {inventorySubTab !== 'movements' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('Tìm theo mã, tên, nhà cung cấp...', 'Search code, name, supplier...')}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg">
                  {(
                    [
                      { id: 'all', label: t('Tất cả', 'All') },
                      { id: 'critical', label: t('Nguy cấp', 'Critical') },
                      { id: 'low', label: t('Sắp hết', 'Low') },
                      { id: 'healthy', label: t('Ổn định', 'Healthy') },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStateFilter(st.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        stateFilter === st.id
                          ? 'bg-white dark:bg-[#1E2E27] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16] text-slate-800 dark:text-slate-200"
                >
                  <option value="all">{t('Tất cả nhóm hàng', 'All Categories')}</option>
                  {Object.entries(
                    inventorySubTab === 'materials' ? MATERIAL_CATEGORY_LABELS : PRODUCT_CATEGORY_LABELS
                  ).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v[lang]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Sub-Tab 2A: Raw Materials Table */}
          {inventorySubTab === 'materials' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#101A16] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#2C4238]">
                    <th className="text-left font-semibold px-4 py-3">{t('Mã & Nguyên liệu', 'Code & Material')}</th>
                    <th className="text-left font-semibold px-3 py-3">{t('Kho / NCC', 'Zone / Supplier')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Tồn hiện tại', 'Stock')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Ngưỡng tối thiểu', 'Min Threshold')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Dự kiến còn', 'Days Left')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Giá trị tồn', 'Valuation')}</th>
                    <th className="text-left font-semibold px-3 py-3">{t('Trạng thái', 'Status')}</th>
                    <th className="text-right font-semibold px-4 py-3">{t('Thao tác nhanh', 'Quick Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#23362E]">
                  {filteredMaterials.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                        {t('Không tìm thấy nguyên liệu phù hợp bộ lọc.', 'No raw materials match the current filter.')}
                      </td>
                    </tr>
                  ) : (
                    filteredMaterials.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1B2B24] transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {lang === 'en' ? m.name_en : m.name_vi}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            {m.code} · {MATERIAL_CATEGORY_LABELS[m.category]?.[lang] || m.category}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                          <p>{m.warehouse_zone}</p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[170px]">{m.supplier_name || '—'}</p>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {m.current_stock} {m.unit}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {m.min_threshold} {m.unit}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          <span
                            className={
                              m.daysLeft !== null && m.daysLeft <= 3
                                ? 'font-bold text-red-600 dark:text-red-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }
                          >
                            {m.daysLeft !== null ? `${m.daysLeft} ${t('ngày', 'd')}` : '—'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {formatVnd(m.totalValueVnd)}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`font-semibold ${
                              m.stockState === 'critical'
                                ? 'text-red-600 dark:text-red-400'
                                : m.stockState === 'low'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {m.stockState === 'critical'
                              ? t('Nguy cấp', 'Critical')
                              : m.stockState === 'low'
                                ? t('Sắp hết', 'Low Stock')
                                : t('Ổn định', 'Healthy')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyKey === `mat:${m.id}`}
                              onClick={() => handleQuickMaterialDelta(m, -5)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-[#2C4238] hover:bg-slate-100 dark:hover:bg-[#23362E] font-mono tabular-nums cursor-pointer"
                              title={t('Xuất kho -5', 'Deduct 5')}
                            >
                              -5
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `mat:${m.id}`}
                              onClick={() => handleQuickMaterialDelta(m, m.reorder_qty)}
                              className="px-2 py-1 rounded bg-[#00552B] hover:bg-[#003D25] text-white font-mono tabular-nums cursor-pointer"
                              title={t(`Nhập theo định mức +${m.reorder_qty}`, `Restock +${m.reorder_qty}`)}
                            >
                              +{m.reorder_qty}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustMaterial(m);
                                setAdjustProduct(null);
                                setExactQtyDraft(String(m.current_stock));
                                setThresholdDraft(String(m.min_threshold));
                                setMovementTypeDraft('restock');
                                setNoteDraft('');
                              }}
                              className="p-1.5 rounded border border-slate-200 dark:border-[#2C4238] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#23362E] cursor-pointer"
                              title={t('Kiểm kê / Đặt ngưỡng', 'Audit / Edit threshold')}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Sub-Tab 2B: Finished SKUs Table */}
          {inventorySubTab === 'products' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#101A16] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#2C4238]">
                    <th className="text-left font-semibold px-4 py-3">{t('SKU & Thành phẩm', 'SKU & Product')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Giá bán', 'Price')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Tồn kho', 'In Stock')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Ngưỡng cảnh báo', 'Low Alert ≤')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Bán 30 ngày', 'Sold 30d')}</th>
                    <th className="text-right font-semibold px-3 py-3">{t('Định giá bán lẻ', 'Retail Value')}</th>
                    <th className="text-left font-semibold px-3 py-3">{t('Trạng thái', 'Status')}</th>
                    <th className="text-right font-semibold px-4 py-3">{t('Điều chỉnh', 'Adjust')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#23362E]">
                  {filteredProducts.slice(0, 50).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1B2B24] transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {lang === 'en' ? p.name_en : p.name_vi}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {p.sku} · {PRODUCT_CATEGORY_LABELS[p.category]?.[lang] || p.category}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatVnd(p.price_vnd)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {p.inventory}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {p.low_stock_threshold}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {p.sold30d}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatVnd(p.totalValueVnd)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`font-semibold ${
                            p.stockState === 'critical'
                              ? 'text-red-600 dark:text-red-400'
                              : p.stockState === 'low'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {p.stockState === 'critical'
                            ? t('Nguy cấp', 'Critical')
                            : p.stockState === 'low'
                              ? t('Sắp hết', 'Low Stock')
                              : t('Ổn định', 'Healthy')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyKey === `prod:${p.id}`}
                            onClick={() => handleQuickProductDelta(p, -1)}
                            className="px-2 py-1 rounded border border-slate-200 dark:border-[#2C4238] hover:bg-slate-100 dark:hover:bg-[#23362E] font-mono tabular-nums cursor-pointer"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `prod:${p.id}`}
                            onClick={() => handleQuickProductDelta(p, 25)}
                            className="px-2 py-1 rounded bg-[#00552B] hover:bg-[#003D25] text-white font-mono tabular-nums cursor-pointer"
                          >
                            +25
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustProduct(p);
                              setAdjustMaterial(null);
                              setExactQtyDraft(String(p.inventory));
                              setThresholdDraft(String(p.low_stock_threshold));
                              setNoteDraft('');
                            }}
                            className="p-1.5 rounded border border-slate-200 dark:border-[#2C4238] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#23362E] cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Sub-Tab 2C: Stock Movements Ledger */}
          {inventorySubTab === 'movements' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#2C4238]">
              <div className="p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('Nhật ký Kho Nguyên liệu', 'Raw Materials Ledger')}
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-[#23362E] max-h-[420px] overflow-y-auto custom-scroll">
                  {data!.materialMovements.map((mv) => (
                    <div key={mv.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                      <div className="flex items-start gap-2 min-w-0">
                        {mv.delta >= 0 ? (
                          <ArrowUpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <ArrowDownCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">{mv.name_vi}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {mv.code} · {mv.note}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <p className={`font-bold ${mv.delta >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {mv.delta >= 0 ? `+${mv.delta}` : mv.delta}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {mv.previous_qty} → {mv.new_qty}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('Nhật ký Kho Thành phẩm SKU', 'Finished Products Ledger')}
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-[#23362E] max-h-[420px] overflow-y-auto custom-scroll">
                  {data!.productMovements.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      {t('Chưa có lịch sử xuất nhập SKU.', 'No SKU movement logs yet.')}
                    </p>
                  ) : (
                    data!.productMovements.map((lg) => (
                      <div key={lg.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div className="flex items-start gap-2 min-w-0">
                          {lg.delta >= 0 ? (
                            <ArrowUpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <ArrowDownCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">{lg.product_name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {lg.sku} · {lg.note}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 font-mono tabular-nums">
                          <p className={`font-bold ${lg.delta >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {lg.delta >= 0 ? `+${lg.delta}` : lg.delta}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {lg.previous_qty} → {lg.new_qty}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: LOW-STOCK & RAW MATERIAL ALERT CENTER ==================== */}
      {activeTab === 'alerts' && (
        <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#2C4238] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Trung tâm Cảnh báo Nguyên liệu & Hàng sắp hết', 'Low-Stock & Ingredient Alert Center')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t(
                  'Tự động xếp ưu tiên theo mức độ nguy cấp và số ngày tồn kho dự kiến còn lại',
                  'Prioritized by severity and projected days of supply remaining'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyKey === 'bulk-restock'}
                onClick={handleBulkRestockMaterials}
                className="px-3.5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {t('Nhập bù toàn bộ nguyên liệu thiếu', 'Restock All Low Materials')}
              </button>
              <button
                type="button"
                onClick={() => handleExportReport('pdf', 'inventory')}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-[#344E42] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#22342C] cursor-pointer"
              >
                {t('Xuất PDF danh sách cần nhập', 'Export Restock PDF')}
              </button>
            </div>
          </div>

          {data!.alerts.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('Tất cả nguyên liệu và thành phẩm đều ở ngưỡng an toàn', 'All inventory levels are healthy')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('Hệ thống sẽ lập tức phát thông báo nếu có nguyên liệu giảm xuống dưới ngưỡng tối thiểu.', 'Real-time alerts will trigger automatically whenever stock drops below threshold.')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#23362E]">
              {data!.alerts.map((al) => (
                <div
                  key={al.alertKey}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    al.acknowledged ? 'opacity-65' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span
                        className={`font-bold ${
                          al.severity === 'critical'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {al.severity === 'critical' ? t('NGUY CẤP', 'CRITICAL') : t('SẮP HẾT', 'LOW STOCK')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">{al.code}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {al.itemType === 'raw_material' ? t('Nguyên liệu', 'Raw Material') : t('Thành phẩm SKU', 'Finished SKU')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{al.supplierName}</span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'en' ? al.name_en : al.name_vi}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <span>
                        {t('Tồn hiện tại', 'Stock')}:{' '}
                        <strong className="text-red-600 dark:text-red-400">
                          {al.currentStock} {al.unit}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span>
                        {t('Ngưỡng an toàn', 'Min')}: {al.minThreshold} {al.unit}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span>
                        {t('Dự kiến hết sau', 'Est. runway')}:{' '}
                        <strong>{al.daysLeft !== null ? `${al.daysLeft} ${t('ngày', 'days')}` : '—'}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyKey === `${al.itemType === 'raw_material' ? 'mat' : 'prod'}:${al.itemId}`}
                      onClick={() => {
                        if (al.itemType === 'raw_material') {
                          const target = data!.rawMaterials.find((m) => m.id === al.itemId);
                          if (target) handleQuickMaterialDelta(target, al.reorderQty, `Nhập khẩn theo cảnh báo (+${al.reorderQty} ${al.unit})`);
                        } else {
                          const target = data!.finishedProducts.find((p) => p.id === al.itemId);
                          if (target) handleQuickProductDelta(target, al.reorderQty, `Nhập khẩn SKU (+${al.reorderQty})`);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold font-mono tabular-nums whitespace-nowrap cursor-pointer"
                    >
                      {t('Nhập ngay', 'Restock')} +{al.reorderQty} {al.unit}
                    </button>

                    <button
                      type="button"
                      disabled={busyKey === `ack:${al.alertKey}`}
                      onClick={() => handleAckAlert(al)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2C4238] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#22342C] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {al.acknowledged ? t('Hiện lại', 'Unmute') : t('Đã xem', 'Acknowledge')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: PERIODIC PDF & EXCEL REPORTS + SCHEDULER ==================== */}
      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 5 cols: On-Demand Exporter + Create Schedule */}
          <div className="lg:col-span-5 space-y-5">
            {/* On-demand Export Box */}
            <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('Xuất Báo cáo Dữ liệu Ngay (PDF & Excel)', 'On-Demand Periodic Report Export')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t(
                    'File PDF tiếng Việt chuẩn in ấn kèm biểu đồ trực quan; File Excel 5 sheet đầy đủ công thức & bảng kê.',
                    'Print-ready Vietnamese PDF with charts; 5-sheet Excel workbook with KPIs, revenue, inventory & alerts.'
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t('Phạm vi dữ liệu báo cáo', 'Report Scope')}
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-[#101A16] rounded-lg">
                  {(
                    [
                      { id: 'full', label: t('Tổng hợp', 'Full Ops') },
                      { id: 'revenue', label: t('Doanh thu', 'Revenue') },
                      { id: 'inventory', label: t('Tồn kho', 'Inventory') },
                    ] as const
                  ).map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setReportScope(sc.id)}
                      className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        reportScope === sc.id
                          ? 'bg-white dark:bg-[#1E2E27] text-[#00552B] dark:text-[#E2C585] shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={exportingFormat !== null}
                  onClick={() => handleExportReport('pdf', reportScope)}
                  className="py-2.5 px-3 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  {t('Tải file PDF (.pdf)', 'Download PDF')}
                </button>
                <button
                  type="button"
                  disabled={exportingFormat !== null}
                  onClick={() => handleExportReport('excel', reportScope)}
                  className="py-2.5 px-3 rounded-lg border border-[#00552B] dark:border-[#6EE7A8] text-[#00552B] dark:text-[#6EE7A8] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  {t('Tải file Excel (.xlsx)', 'Download Excel')}
                </button>
              </div>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExportReport('both', reportScope)}
                className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-[#2C4238] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2E27] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t('Xuất trọn bộ cả 2 định dạng (PDF + Excel)', 'Export Both PDF & Excel')}
              </button>
            </div>

            {/* Add Periodic Schedule Form */}
            <form
              onSubmit={handleCreateSchedule}
              className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('Tạo Lịch xuất Báo cáo Định kỳ mới', 'Create Periodic Report Schedule')}
              </h3>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  {t('Tên lịch báo cáo', 'Schedule Name')}
                </label>
                <input
                  type="text"
                  required
                  value={scheduleForm.name}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, name: e.target.value })}
                  placeholder={t('VD: Tổng kết doanh thu & kho cuối tuần', 'e.g. Weekly Revenue & Inventory Digest')}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16] text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{t('Chu kỳ', 'Cadence')}</label>
                  <select
                    value={scheduleForm.frequency}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, frequency: e.target.value as any })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                  >
                    <option value="daily">{t('Hàng ngày', 'Daily')}</option>
                    <option value="weekly">{t('Hàng tuần', 'Weekly')}</option>
                    <option value="monthly">{t('Hàng tháng', 'Monthly')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{t('Nội dung', 'Scope')}</label>
                  <select
                    value={scheduleForm.report_type}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, report_type: e.target.value as any })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                  >
                    <option value="full">{t('Tổng hợp', 'Full')}</option>
                    <option value="revenue">{t('Doanh thu', 'Revenue')}</option>
                    <option value="inventory">{t('Tồn kho', 'Inventory')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{t('Định dạng', 'Format')}</label>
                  <select
                    value={scheduleForm.format}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, format: e.target.value as any })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                  >
                    <option value="both">PDF + Excel</option>
                    <option value="pdf">PDF</option>
                    <option value="excel">Excel (.xlsx)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                  {t('Email người nhận định kỳ', 'Recipient Email')}
                </label>
                <input
                  type="email"
                  value={scheduleForm.recipient_email}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, recipient_email: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16] text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={busyKey === 'create-sched'}
                className="w-full py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer"
              >
                {t('Lưu lịch báo cáo định kỳ', 'Save Report Schedule')}
              </button>
            </form>
          </div>

          {/* Right 7 cols: Active Schedules + Export History */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-[#2C4238]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('Lịch Báo cáo Định kỳ đang cấu hình', 'Configured Periodic Schedules')} ({data!.reportSchedules.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-[#23362E]">
                {data!.reportSchedules.map((sc) => (
                  <div key={sc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{sc.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sc.frequency === 'daily'
                          ? t('Hàng ngày', 'Daily')
                          : sc.frequency === 'weekly'
                            ? t('Hàng tuần', 'Weekly')
                            : t('Hàng tháng', 'Monthly')}{' '}
                        · {sc.format.toUpperCase()} · {sc.recipient_email || 'Internal'}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-400">
                        {t('Chạy kế tiếp', 'Next run')}: {new Date(sc.next_run_at).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportReport(sc.format, sc.report_type, sc.id, sc.name)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        {t('Chạy & Tải ngay', 'Run & Download')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSchedule(sc.id, Boolean(sc.active))}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2C4238] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {sc.active ? t('Đang bật', 'Active') : t('Tạm dừng', 'Paused')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSchedule(sc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={t('Xóa lịch', 'Delete schedule')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Export History Table */}
            <div className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-[#2C4238]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('Lịch sử Xuất Báo cáo gần đây', 'Recent Report Export History')}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#101A16] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#2C4238]">
                      <th className="text-left font-semibold px-4 py-2.5">{t('Tên báo cáo', 'Report')}</th>
                      <th className="text-left font-semibold px-3 py-2.5">{t('Định dạng', 'Format')}</th>
                      <th className="text-right font-semibold px-3 py-2.5">{t('Doanh thu kỳ', 'Revenue')}</th>
                      <th className="text-right font-semibold px-4 py-2.5">{t('Thời điểm', 'Exported At')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#23362E]">
                    {data!.exportHistory.map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-900 dark:text-white">{h.report_title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {h.period_label} · {h.low_stock_count} {t('cảnh báo kho', 'alerts')}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 font-mono uppercase font-semibold text-[#00552B] dark:text-[#6EE7A8]">
                          {h.format}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {formatVnd(h.total_revenue_vnd)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {new Date(h.created_at).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADJUST STOCK / THRESHOLD ==================== */}
      {(adjustMaterial || adjustProduct) && (
        <div className="fixed inset-0 z-[110] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAdjustModal}
            className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('Kiểm kê & Cập nhật Ngưỡng Cảnh báo', 'Stock Audit & Alert Threshold')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {adjustMaterial
                    ? `${adjustMaterial.code} · ${adjustMaterial.name_vi}`
                    : `${adjustProduct!.sku} · ${adjustProduct!.name_vi}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAdjustMaterial(null);
                  setAdjustProduct(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('Số lượng tồn mới', 'New Exact Stock')}
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  required
                  value={exactQtyDraft}
                  onChange={(e) => setExactQtyDraft(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('Ngưỡng cảnh báo ≤', 'Low Alert Threshold ≤')}
                </label>
                <input
                  type="number"
                  step="any"
                  min={1}
                  required
                  value={thresholdDraft}
                  onChange={(e) => setThresholdDraft(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
            </div>

            {adjustMaterial && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('Phân loại phiếu kho', 'Movement Reason')}
                </label>
                <select
                  value={movementTypeDraft}
                  onChange={(e) => setMovementTypeDraft(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                >
                  <option value="restock">{t('Nhập kho từ nhà cung cấp', 'Supplier Restock')}</option>
                  <option value="production_consume">{t('Xuất pha chế / Mẻ rang', 'Roast / Barista Usage')}</option>
                  <option value="audit_adjust">{t('Kiểm kê điều chỉnh định kỳ', 'Periodic Audit Adjustment')}</option>
                  <option value="wastage">{t('Hao hụt / Hủy hỏng', 'Wastage / Damaged')}</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('Ghi chú chứng từ', 'Audit Note')}
              </label>
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={t('VD: Nhập lô Đắk Lắk phiếu #NK-2026', 'e.g. Batch restock #PO-2026')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAdjustMaterial(null);
                  setAdjustProduct(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] text-xs font-semibold cursor-pointer"
              >
                {t('Hủy', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer"
              >
                {t('Lưu thay đổi', 'Save Changes')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: ADD NEW RAW MATERIAL ==================== */}
      {createMatOpen && (
        <div className="fixed inset-0 z-[110] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMaterial}
            className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Thêm Nguyên liệu mới vào Kho', 'Add New Raw Material')}
              </h3>
              <button type="button" onClick={() => setCreateMatOpen(false)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Mã nguyên liệu *', 'Material Code *')}</label>
                <input
                  type="text"
                  required
                  value={newMat.code}
                  onChange={(e) => setNewMat({ ...newMat, code: e.target.value })}
                  placeholder="RM-ARA-S18"
                  className="w-full px-3 py-2 font-mono rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Nhóm nguyên liệu', 'Category')}</label>
                <select
                  value={newMat.category}
                  onChange={(e) => setNewMat({ ...newMat, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                >
                  {Object.entries(MATERIAL_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v[lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Tên nguyên liệu *', 'Material Name *')}</label>
                <input
                  type="text"
                  required
                  value={newMat.name_vi}
                  onChange={(e) => setNewMat({ ...newMat, name_vi: e.target.value })}
                  placeholder="Cà phê nhân xanh Arabica Sơn La S18"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Đơn vị tính', 'Unit')}</label>
                <input
                  type="text"
                  value={newMat.unit}
                  onChange={(e) => setNewMat({ ...newMat, unit: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Đơn giá nhập (VND)', 'Unit Cost (VND)')}</label>
                <input
                  type="number"
                  min={0}
                  value={newMat.unit_cost_vnd}
                  onChange={(e) => setNewMat({ ...newMat, unit_cost_vnd: e.target.value })}
                  className="w-full px-3 py-2 font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Tồn ban đầu', 'Opening Stock')}</label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={newMat.current_stock}
                  onChange={(e) => setNewMat({ ...newMat, current_stock: e.target.value })}
                  className="w-full px-3 py-2 font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Ngưỡng cảnh báo ≤', 'Min Threshold ≤')}</label>
                <input
                  type="number"
                  step="any"
                  min={1}
                  value={newMat.min_threshold}
                  onChange={(e) => setNewMat({ ...newMat, min_threshold: e.target.value })}
                  className="w-full px-3 py-2 font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Nhà cung cấp', 'Supplier')}</label>
                <input
                  type="text"
                  value={newMat.supplier_name}
                  onChange={(e) => setNewMat({ ...newMat, supplier_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Vị trí kho', 'Warehouse Zone')}</label>
                <input
                  type="text"
                  value={newMat.warehouse_zone}
                  onChange={(e) => setNewMat({ ...newMat, warehouse_zone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateMatOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] text-xs font-semibold cursor-pointer"
              >
                {t('Hủy', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={busyKey === 'create-mat'}
                className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer"
              >
                {t('Thêm nguyên liệu', 'Save Material')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: RECORD LIVE POS ORDER ==================== */}
      {liveOrderOpen && (
        <div className="fixed inset-0 z-[110] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordLiveOrder}
            className="bg-white dark:bg-[#16221D] border border-slate-200 dark:border-[#2C4238] rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('Ghi nhận Đơn bán Thời gian thực (POS Live)', 'Record Real-Time POS Order')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t(
                    'Tự động cộng doanh thu, khấu trừ tồn SKU & nguyên liệu hạt/bao bì và phát cảnh báo nếu chạm ngưỡng.',
                    'Instantly updates revenue charts, deducts SKU & raw materials, and triggers low-stock alerts.'
                  )}
                </p>
              </div>
              <button type="button" onClick={() => setLiveOrderOpen(false)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Sản phẩm bán', 'Product SKU')}</label>
                <select
                  value={liveOrderForm.productId}
                  onChange={(e) => setLiveOrderForm({ ...liveOrderForm, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                >
                  <option value="">{t('Chọn nhanh tự động (SP bán chạy)', 'Auto-select bestselling SKU')}</option>
                  {data!.finishedProducts.slice(0, 30).map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.sku}] {p.name_vi} — {formatVnd(p.price_vnd)} ({t('Tồn', 'Stock')}: {p.inventory})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Số lượng', 'Quantity')}</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={liveOrderForm.quantity}
                    onChange={(e) => setLiveOrderForm({ ...liveOrderForm, quantity: e.target.value })}
                    className="w-full px-3 py-2 font-mono tabular-nums rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Thanh toán', 'Payment')}</label>
                  <select
                    value={liveOrderForm.paymentMethod}
                    onChange={(e) => setLiveOrderForm({ ...liveOrderForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                  >
                    <option value="bank_transfer">Chuyển khoản / VietQR</option>
                    <option value="wallet">Ví ROAR Pay</option>
                    <option value="cod">Tiền mặt / COD</option>
                    <option value="vnpay">VNPay / Thẻ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 mb-1">{t('Khách hàng', 'Customer Name')}</label>
                <input
                  type="text"
                  required
                  value={liveOrderForm.customerName}
                  onChange={(e) => setLiveOrderForm({ ...liveOrderForm, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] bg-white dark:bg-[#101A16]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLiveOrderOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#2C4238] text-xs font-semibold cursor-pointer"
              >
                {t('Hủy', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={busyKey === 'live-order'}
                className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold cursor-pointer"
              >
                {busyKey === 'live-order' ? t('Đang ghi nhận...', 'Recording...') : t('Xác nhận & Cập nhật Live', 'Record Live Order')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Footer note if standalone */}
      {!embeddedInAdmin && (
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {t('Dữ liệu đồng bộ trực tiếp với cơ sở dữ liệu ROAR COFFEE V2.1', 'Synced directly with ROAR COFFEE V2.1 SQLite database')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" />
            {t('Hỗ trợ xuất báo cáo PDF & Excel định kỳ', 'Supports periodic PDF & Excel exports')}
          </span>
        </div>
      )}
    </div>
  );
};
