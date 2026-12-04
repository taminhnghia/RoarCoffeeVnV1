import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

export interface HourlyRevenuePoint {
  hour: string;
  revenue: number;
  profit: number;
  orders: number;
  cumulativeRevenue: number | null;
}

export interface DailyRevenuePoint {
  date: string;
  label: string;
  revenue: number;
  cogs: number;
  profit: number;
  orders: number;
}

export interface RawMaterialRow {
  id: number;
  code: string;
  name_vi: string;
  name_en: string;
  category: string;
  unit: string;
  current_stock: number;
  min_threshold: number;
  reorder_qty: number;
  unit_cost_vnd: number;
  supplier_name: string;
  warehouse_zone: string;
  daily_burn_rate: number;
  daysLeft: number | null;
  ratioPct: number;
  totalValueVnd: number;
  stockState: 'critical' | 'low' | 'healthy';
  alertKey: string;
  acknowledged: boolean;
  last_restocked_at: string;
  updated_at: string;
}

export interface FinishedProductRow {
  id: number;
  sku: string;
  slug: string;
  name_vi: string;
  name_en: string;
  category: string;
  price_vnd: number;
  inventory: number;
  low_stock_threshold: number;
  status: string;
  sold30d: number;
  daysLeft: number | null;
  totalValueVnd: number;
  stockState: 'critical' | 'low' | 'healthy';
  alertKey: string;
  acknowledged: boolean;
}

export interface StockAlertItem {
  alertKey: string;
  itemType: 'raw_material' | 'product';
  itemId: number;
  code: string;
  name_vi: string;
  name_en: string;
  category: string;
  unit: string;
  currentStock: number;
  minThreshold: number;
  reorderQty: number;
  deficit: number;
  daysLeft: number | null;
  severity: 'critical' | 'low';
  supplierName: string;
  warehouseZone: string;
  acknowledged: boolean;
}

export interface PeriodicReportSchedule {
  id: number;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  report_type: 'full' | 'revenue' | 'inventory';
  format: 'pdf' | 'excel' | 'both';
  recipient_email: string;
  active: number;
  last_run_at: string | null;
  next_run_at: string;
  created_at: string;
}

export interface ExportHistoryRow {
  id: number;
  report_title: string;
  period_label: string;
  report_type: string;
  format: string;
  record_count: number;
  total_revenue_vnd: number;
  low_stock_count: number;
  created_by: string;
  created_at: string;
}

export interface OpsRealtimePayload {
  generatedAt: string;
  period: {
    key: string;
    labelVi: string;
    labelEn: string;
  };
  kpis: {
    revenue: number;
    estimatedGrossProfit: number;
    grossMarginPct: number;
    orders: number;
    completedOrders: number;
    activeOrders: number;
    avgOrderValue: number;
    revenueToday: number;
    ordersToday: number;
    todayDeltaPct: number;
    rawMaterialValuationVnd: number;
    finishedValuationVnd: number;
    totalInventoryValuationVnd: number;
    totalRawMaterials: number;
    totalFinishedSkus: number;
    criticalMaterialsCount: number;
    lowMaterialsCount: number;
    criticalProductsCount: number;
    lowProductsCount: number;
    totalAlertsCount: number;
    unacknowledgedAlertsCount: number;
  };
  charts: {
    hourlySeries: HourlyRevenuePoint[];
    dailySeries: DailyRevenuePoint[];
    categoryRevenue: Array<{ category: string; revenue: number; unitsSold: number }>;
    paymentMix: Array<{ method: string; orders: number; revenue: number }>;
    topProducts: Array<{
      product_id: number;
      sku: string;
      product_name_vi: string;
      product_name_en: string;
      unitsSold: number;
      revenue: number;
    }>;
    materialHealthSeries: Array<{
      code: string;
      name: string;
      fullName: string;
      unit: string;
      currentStock: number;
      minThreshold: number;
      ratioPct: number;
      stockState: 'critical' | 'low' | 'healthy';
    }>;
  };
  rawMaterials: RawMaterialRow[];
  finishedProducts: FinishedProductRow[];
  alerts: StockAlertItem[];
  recentOrders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    total: number;
    payment_method: string;
    payment_status: string;
    order_status: string;
    created_at: string;
  }>;
  materialMovements: Array<{
    id: number;
    material_id: number;
    code: string;
    name_vi: string;
    delta: number;
    previous_qty: number;
    new_qty: number;
    movement_type: string;
    note: string;
    actor: string;
    created_at: string;
  }>;
  productMovements: Array<{
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    delta: number;
    previous_qty: number;
    new_qty: number;
    reason: string;
    note: string;
    actor_email: string;
    created_at: string;
  }>;
  reportSchedules: PeriodicReportSchedule[];
  exportHistory: ExportHistoryRow[];
}

export const MATERIAL_CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  green_bean: { vi: 'Nhân xanh nguyên liệu', en: 'Green Coffee Beans' },
  roasted_bulk: { vi: 'Hạt rang thành phẩm (Bulk)', en: 'Roasted Bulk Beans' },
  packaging: { vi: 'Bao bì & Tem nhãn', en: 'Packaging & Labels' },
  barista_supply: { vi: 'Nguyên liệu pha chế Quầy Bar', en: 'Barista Consumables' },
  consumable: { vi: 'Vật tư xuất khẩu & kho', en: 'Export & Warehouse Supplies' },
};

export const PRODUCT_CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  roasted: { vi: 'Cà phê Rang xay', en: 'Roasted Ground' },
  roasted_beans: { vi: 'Cà phê Hạt rang', en: 'Roasted Beans' },
  drip_bag: { vi: 'Cà phê Phin giấy', en: 'Drip Bag Coffee' },
  green_bean: { vi: 'Nhân xanh B2B', en: 'B2B Green Beans' },
  instant: { vi: 'Cà phê Hòa tan', en: 'Instant Coffee' },
  pepper: { vi: 'Tiêu Tây Nguyên', en: 'Highland Pepper' },
  nuts_snacks_cacao: { vi: 'Hạt, Đồ ăn nhẹ & Cacao', en: 'Nuts, Snacks & Cacao' },
  gift_voucher: { vi: 'Quà tặng & Voucher', en: 'Gifts & Vouchers' },
};

export const PAYMENT_METHOD_LABELS: Record<string, { vi: string; en: string }> = {
  bank_transfer: { vi: 'Chuyển khoản / VietQR', en: 'Bank Transfer / VietQR' },
  cod: { vi: 'Thanh toán COD', en: 'Cash on Delivery' },
  wallet: { vi: 'Ví ROAR Pay', en: 'ROAR Wallet' },
  vnpay: { vi: 'VNPay / Thẻ', en: 'VNPay / Card' },
};

const fmtVnd = (n: number): string => `${Math.round(Number(n || 0)).toLocaleString('vi-VN')} ₫`;

const fmtShortVnd = (n: number): string => {
  const v = Number(n || 0);
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}K`;
  return String(Math.round(v));
};

const fmtDateStamp = (): string => new Date().toISOString().slice(0, 10);

/**
 * Generates a structured 5-sheet Excel (.xlsx) periodic report with KPIs,
 * daily revenue, raw materials inventory, finished SKU inventory, and low-stock alerts.
 */
export function exportOpsPeriodicExcel(
  data: OpsRealtimePayload,
  reportType: 'full' | 'revenue' | 'inventory' = 'full',
  lang: 'vi' | 'en' = 'vi'
): { filename: string; recordCount: number } {
  const wb = XLSX.utils.book_new();
  const isEn = lang === 'en';
  const periodLabel = isEn ? data.period.labelEn : data.period.labelVi;

  // Sheet 1: Executive Summary KPIs
  const summaryRows = [
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Report Title' : 'Tên báo cáo',
      [isEn ? 'Value' : 'Giá trị']:
        reportType === 'revenue'
          ? isEn
            ? 'ROAR COFFEE — Periodic Revenue & Profit Report'
            : 'ROAR COFFEE — Báo cáo Doanh thu & Lợi nhuận Định kỳ'
          : reportType === 'inventory'
            ? isEn
              ? 'ROAR COFFEE — Periodic Inventory & Low-Stock Alert Report'
              : 'ROAR COFFEE — Báo cáo Tồn kho Nguyên liệu & Cảnh báo Định kỳ'
            : isEn
              ? 'ROAR COFFEE — Full Real-Time Operations Report'
              : 'ROAR COFFEE — Báo cáo Tổng hợp Tồn kho & Doanh thu Định kỳ',
      [isEn ? 'Notes' : 'Ghi chú']: `${isEn ? 'Period' : 'Kỳ báo cáo'}: ${periodLabel}`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Generated At' : 'Thời điểm xuất báo cáo',
      [isEn ? 'Value' : 'Giá trị']: new Date(data.generatedAt).toLocaleString('vi-VN'),
      [isEn ? 'Notes' : 'Ghi chú']: 'ROAR COFFEE V2.1 Real-Time Ops',
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Period Revenue (VND)' : 'Tổng doanh thu kỳ (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.revenue,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.orders} ${isEn ? 'orders' : 'đơn hàng'}`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Estimated Gross Profit (VND)' : 'Lợi nhuận gộp ước tính (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.estimatedGrossProfit,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.grossMarginPct}% ${isEn ? 'margin' : 'biên lợi nhuận'}`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Today Revenue (VND)' : 'Doanh thu hôm nay (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.revenueToday,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.ordersToday} ${isEn ? 'orders today' : 'đơn hôm nay'} (${data.kpis.todayDeltaPct >= 0 ? '+' : ''}${data.kpis.todayDeltaPct}%)`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Average Order Value (VND)' : 'Giá trị trung bình/đơn (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.avgOrderValue,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.completedOrders} ${isEn ? 'completed' : 'đã hoàn tất'}`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Raw Materials Valuation (VND)' : 'Tổng định giá Kho nguyên liệu (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.rawMaterialValuationVnd,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.totalRawMaterials} ${isEn ? 'materials' : 'mã nguyên liệu'}`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Finished SKU Valuation (VND)' : 'Tổng định giá Thành phẩm SKU (VND)',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.finishedValuationVnd,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.totalFinishedSkus} SKUs`,
    },
    {
      [isEn ? 'Indicator' : 'Chỉ tiêu vận hành']: isEn ? 'Active Low-Stock Alerts' : 'Tổng cảnh báo sắp hết hàng',
      [isEn ? 'Value' : 'Giá trị']: data.kpis.totalAlertsCount,
      [isEn ? 'Notes' : 'Ghi chú']: `${data.kpis.criticalMaterialsCount + data.kpis.criticalProductsCount} ${isEn ? 'critical' : 'mức nguy cấp'}`,
    },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 46 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Quan_KPI');

  let recordCount = 0;

  // Sheet 2: Revenue Daily Series
  if (reportType === 'full' || reportType === 'revenue') {
    const revRows = data.charts.dailySeries.map((d) => ({
      [isEn ? 'Date' : 'Ngày']: d.date,
      [isEn ? 'Orders' : 'Số đơn']: d.orders,
      [isEn ? 'Revenue (VND)' : 'Doanh thu (VND)']: d.revenue,
      [isEn ? 'Est. COGS (VND)' : 'Giá vốn ước tính (VND)']: d.cogs,
      [isEn ? 'Est. Gross Profit (VND)' : 'Lợi nhuận gộp (VND)']: d.profit,
    }));
    recordCount += revRows.length;
    const wsRev = XLSX.utils.json_to_sheet(revRows);
    wsRev['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 20 }, { wch: 22 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, wsRev, 'Doanh_Thu_Theo_Ngay');

    const topProdRows = data.charts.topProducts.map((p, idx) => ({
      '#': idx + 1,
      SKU: p.sku,
      [isEn ? 'Product Name' : 'Tên sản phẩm']: isEn ? p.product_name_en : p.product_name_vi,
      [isEn ? 'Units Sold' : 'SL đã bán']: p.unitsSold,
      [isEn ? 'Revenue (VND)' : 'Doanh thu (VND)']: p.revenue,
    }));
    const wsTop = XLSX.utils.json_to_sheet(topProdRows);
    wsTop['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 40 }, { wch: 14 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, wsTop, 'Top_San_Pham');
  }

  // Sheet 3 & 4: Raw Materials & Finished Products + Alerts
  if (reportType === 'full' || reportType === 'inventory') {
    const matRows = data.rawMaterials.map((m, idx) => ({
      STT: idx + 1,
      [isEn ? 'Code' : 'Mã NL']: m.code,
      [isEn ? 'Material Name' : 'Tên nguyên liệu']: isEn ? m.name_en : m.name_vi,
      [isEn ? 'Category' : 'Nhóm']: MATERIAL_CATEGORY_LABELS[m.category]?.[lang] || m.category,
      [isEn ? 'Unit' : 'ĐVT']: m.unit,
      [isEn ? 'Current Stock' : 'Tồn hiện tại']: m.current_stock,
      [isEn ? 'Safety Threshold' : 'Ngưỡng tối thiểu']: m.min_threshold,
      [isEn ? 'Reorder Qty' : 'Đề xuất nhập']: m.reorder_qty,
      [isEn ? 'Daily Burn' : 'Tiêu hao/ngày']: m.daily_burn_rate,
      [isEn ? 'Days Left' : 'Ngày còn lại']: m.daysLeft ?? '-',
      [isEn ? 'Unit Cost (VND)' : 'Đơn giá (VND)']: m.unit_cost_vnd,
      [isEn ? 'Valuation (VND)' : 'Giá trị tồn (VND)']: m.totalValueVnd,
      [isEn ? 'Status' : 'Trạng thái']:
        m.stockState === 'critical'
          ? isEn
            ? 'Critical'
            : 'Nguy cấp'
          : m.stockState === 'low'
            ? isEn
              ? 'Low Stock'
              : 'Sắp hết'
            : isEn
              ? 'Healthy'
              : 'Ổn định',
      [isEn ? 'Supplier' : 'Nhà cung cấp']: m.supplier_name,
    }));
    recordCount += matRows.length;
    const wsMat = XLSX.utils.json_to_sheet(matRows);
    wsMat['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 38 },
      { wch: 22 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
      { wch: 26 },
    ];
    XLSX.utils.book_append_sheet(wb, wsMat, 'Ton_Kho_Nguyen_Lieu');

    const skuRows = data.finishedProducts.map((p, idx) => ({
      STT: idx + 1,
      SKU: p.sku,
      [isEn ? 'Product Name' : 'Tên thành phẩm']: isEn ? p.name_en : p.name_vi,
      [isEn ? 'Category' : 'Danh mục']: PRODUCT_CATEGORY_LABELS[p.category]?.[lang] || p.category,
      [isEn ? 'Stock' : 'Tồn kho']: p.inventory,
      [isEn ? 'Threshold' : 'Ngưỡng cảnh báo']: p.low_stock_threshold,
      [isEn ? 'Sold 30d' : 'Bán 30 ngày']: p.sold30d,
      [isEn ? 'Unit Price (VND)' : 'Giá bán (VND)']: p.price_vnd,
      [isEn ? 'Valuation (VND)' : 'Định giá (VND)']: p.totalValueVnd,
      [isEn ? 'Status' : 'Trạng thái']:
        p.stockState === 'critical'
          ? isEn
            ? 'Critical'
            : 'Nguy cấp'
          : p.stockState === 'low'
            ? isEn
              ? 'Low Stock'
              : 'Sắp hết'
            : isEn
              ? 'Healthy'
              : 'Ổn định',
    }));
    recordCount += skuRows.length;
    const wsSku = XLSX.utils.json_to_sheet(skuRows);
    wsSku['!cols'] = [
      { wch: 6 },
      { wch: 18 },
      { wch: 38 },
      { wch: 20 },
      { wch: 10 },
      { wch: 16 },
      { wch: 12 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSku, 'Ton_Kho_Thanh_Pham');

    const alertRows = data.alerts.map((a, idx) => ({
      STT: idx + 1,
      [isEn ? 'Type' : 'Phân loại']: a.itemType === 'raw_material' ? (isEn ? 'Raw Material' : 'Nguyên liệu') : 'SKU Thành phẩm',
      [isEn ? 'Code' : 'Mã']: a.code,
      [isEn ? 'Item Name' : 'Tên mặt hàng']: isEn ? a.name_en : a.name_vi,
      [isEn ? 'Severity' : 'Mức độ']: a.severity === 'critical' ? (isEn ? 'Critical' : 'Nguy cấp') : isEn ? 'Low Stock' : 'Sắp hết',
      [isEn ? 'Current' : 'Tồn hiện tại']: a.currentStock,
      [isEn ? 'Min Threshold' : 'Ngưỡng an toàn']: a.minThreshold,
      [isEn ? 'Deficit' : 'Thiếu hụt']: a.deficit,
      [isEn ? 'Suggested Restock' : 'Đề xuất nhập']: a.reorderQty,
      [isEn ? 'Unit' : 'ĐVT']: a.unit,
      [isEn ? 'Days Left' : 'Dự kiến hết (ngày)']: a.daysLeft ?? '-',
      [isEn ? 'Supplier' : 'Nhà cung cấp']: a.supplierName,
    }));
    const wsAlerts = XLSX.utils.json_to_sheet(
      alertRows.length > 0
        ? alertRows
        : [{ [isEn ? 'Status' : 'Trạng thái']: isEn ? 'All inventory items are healthy.' : 'Tất cả nguyên liệu và sản phẩm đều ở mức an toàn.' }]
    );
    wsAlerts['!cols'] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 14 },
      { wch: 38 },
      { wch: 14 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 14 },
      { wch: 10 },
      { wch: 16 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, wsAlerts, 'Canh_Bao_Sap_Het');
  }

  const filename = `ROAR_BaoCao_${reportType}_${data.period.key}_${fmtDateStamp()}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, recordCount };
}

/**
 * Helper to draw a rounded rectangle on Canvas 2D
 */
function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

/**
 * Renders a crisp, high-DPI multi-page Vietnamese PDF report using offscreen HTML5 Canvas + jsPDF
 * so all Vietnamese diacritics, KPI cards, bar charts, and inventory tables render cleanly without garbled glyphs.
 */
export function exportOpsPeriodicPdf(
  data: OpsRealtimePayload,
  reportType: 'full' | 'revenue' | 'inventory' = 'full',
  lang: 'vi' | 'en' = 'vi'
): { filename: string; recordCount: number } {
  const isEn = lang === 'en';
  const PAGE_W = 1654; // A4 @ 200 DPI
  const PAGE_H = 2339;
  const PAD = 84;
  const CONTENT_W = PAGE_W - PAD * 2;
  const FONT_SANS = '"Plus Jakarta Sans", "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

  const makePageCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    return { canvas, ctx };
  };

  const drawHeader = (ctx: CanvasRenderingContext2D, pageNum: number, totalPages: number) => {
    // Top Forest Green brand strip
    ctx.fillStyle = '#00552B';
    ctx.fillRect(0, 0, PAGE_W, 188);
    ctx.fillStyle = '#C6A667';
    ctx.fillRect(0, 188, PAGE_W, 8);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 40px ${FONT_SANS}`;
    ctx.fillText('ROAR COFFEE®', PAD, 84);

    ctx.fillStyle = '#D9EFE2';
    ctx.font = `500 22px ${FONT_SANS}`;
    const title =
      reportType === 'revenue'
        ? isEn
          ? 'Periodic Real-Time Revenue & Profit Analytics Report'
          : 'Báo Cáo Thống Kê Doanh Thu & Lợi Nhuận Định Kỳ'
        : reportType === 'inventory'
          ? isEn
            ? 'Periodic Inventory & Low-Stock Alert Report'
            : 'Báo Cáo Quản Lý Tồn Kho & Cảnh Báo Nguyên Liệu Định Kỳ'
          : isEn
            ? 'Periodic Inventory, Low-Stock Alert & Revenue Operations Report'
            : 'Báo Cáo Định Kỳ Tồn Kho Nguyên Liệu & Doanh Thu Thời Gian Thực';
    ctx.fillText(title, PAD, 134);

    // Right metadata block
    ctx.textAlign = 'right';
    ctx.fillStyle = '#C6A667';
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillText(isEn ? data.period.labelEn : data.period.labelVi, PAGE_W - PAD, 80);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 18px ${FONT_MONO}`;
    ctx.fillText(new Date(data.generatedAt).toLocaleString('vi-VN'), PAGE_W - PAD, 116);
    ctx.fillText(`${isEn ? 'Page' : 'Trang'} ${pageNum} / ${totalPages}`, PAGE_W - PAD, 148);
    ctx.textAlign = 'left';
  };

  const drawFooter = (ctx: CanvasRenderingContext2D, pageNum: number, totalPages: number) => {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, PAGE_H - 96);
    ctx.lineTo(PAGE_W - PAD, PAGE_H - 96);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillText(
      'ROAR COFFEE® Operations Intelligence · roarcoffee.vn · Dữ liệu đồng bộ thời gian thực từ SQLite',
      PAD,
      PAGE_H - 54
    );
    ctx.textAlign = 'right';
    ctx.font = `600 17px ${FONT_MONO}`;
    ctx.fillText(`${pageNum} / ${totalPages}`, PAGE_W - PAD, PAGE_H - 54);
    ctx.textAlign = 'left';
  };

  // ==================== PAGE 1: KPI + VISUAL CHARTS + CRITICAL ALERTS ====================
  const totalPages = 2;
  const page1 = makePageCanvas();
  const c1 = page1.ctx;
  drawHeader(c1, 1, totalPages);

  let y = 248;

  // Section 1: 4 Executive KPI Cards
  const kpiCards = [
    {
      label: isEn ? 'Period Revenue' : 'Tổng doanh thu kỳ',
      value: fmtVnd(data.kpis.revenue),
      sub: `${data.kpis.orders} ${isEn ? 'orders' : 'đơn hàng'} · AOV ${fmtShortVnd(data.kpis.avgOrderValue)} ₫`,
      accent: '#00552B',
    },
    {
      label: isEn ? 'Est. Gross Profit' : 'Lợi nhuận gộp ước tính',
      value: fmtVnd(data.kpis.estimatedGrossProfit),
      sub: `${isEn ? 'Margin' : 'Biên LN'}: ${data.kpis.grossMarginPct}% · ${isEn ? 'Today' : 'Hôm nay'}: ${fmtShortVnd(data.kpis.revenueToday)} ₫`,
      accent: '#15803D',
    },
    {
      label: isEn ? 'Total Inventory Value' : 'Tổng giá trị tồn kho',
      value: fmtVnd(data.kpis.totalInventoryValuationVnd),
      sub: `${data.kpis.totalRawMaterials} ${isEn ? 'materials' : 'nguyên liệu'} · ${data.kpis.totalFinishedSkus} SKUs`,
      accent: '#854D0E',
    },
    {
      label: isEn ? 'Low-Stock Alerts' : 'Cảnh báo sắp hết',
      value: `${data.kpis.totalAlertsCount} ${isEn ? 'items' : 'mục'}`,
      sub: `${data.kpis.criticalMaterialsCount + data.kpis.criticalProductsCount} ${isEn ? 'critical' : 'nguy cấp'} · ${data.kpis.lowMaterialsCount + data.kpis.lowProductsCount} ${isEn ? 'warning' : 'cảnh báo'}`,
      accent: data.kpis.totalAlertsCount > 0 ? '#DC2626' : '#16A34A',
    },
  ];

  const cardGap = 24;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 158;
  kpiCards.forEach((card, idx) => {
    const cx = PAD + idx * (cardW + cardGap);
    roundRectPath(c1, cx, y, cardW, cardH, 16);
    c1.fillStyle = '#F8FAFC';
    c1.fill();
    c1.strokeStyle = '#E2E8F0';
    c1.lineWidth = 2;
    c1.stroke();

    c1.fillStyle = '#64748B';
    c1.font = `600 18px ${FONT_SANS}`;
    c1.fillText(card.label, cx + 24, y + 42);

    c1.fillStyle = card.accent;
    c1.font = `700 30px ${FONT_MONO}`;
    c1.fillText(truncateText(c1, card.value, cardW - 44), cx + 24, y + 96);

    c1.fillStyle = '#475569';
    c1.font = `500 16px ${FONT_SANS}`;
    c1.fillText(truncateText(c1, card.sub, cardW - 44), cx + 24, y + 132);
  });

  y += cardH + 54;

  // Section 2: Revenue Trend Bar Chart
  c1.fillStyle = '#0F172A';
  c1.font = `700 26px ${FONT_SANS}`;
  c1.fillText(
    isEn ? '1. Visual Revenue & Profit Trend' : '1. Biểu đồ Doanh thu & Lợi nhuận trực quan',
    PAD,
    y
  );
  y += 26;

  const chartBoxH = 440;
  roundRectPath(c1, PAD, y, CONTENT_W, chartBoxH, 16);
  c1.fillStyle = '#FFFFFF';
  c1.fill();
  c1.strokeStyle = '#E2E8F0';
  c1.lineWidth = 2;
  c1.stroke();

  const recentDays = data.charts.dailySeries.slice(-14);
  const maxRev = Math.max(1_000_000, ...recentDays.map((d) => d.revenue));
  const plotLeft = PAD + 110;
  const plotRight = PAD + CONTENT_W - 40;
  const plotTop = y + 48;
  const plotBottom = y + chartBoxH - 68;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  // Grid lines
  for (let g = 0; g <= 4; g++) {
    const gy = plotBottom - (plotH * g) / 4;
    c1.strokeStyle = '#F1F5F9';
    c1.lineWidth = 1.5;
    c1.beginPath();
    c1.moveTo(plotLeft, gy);
    c1.lineTo(plotRight, gy);
    c1.stroke();

    c1.fillStyle = '#64748B';
    c1.font = `500 16px ${FONT_MONO}`;
    c1.textAlign = 'right';
    c1.fillText(fmtShortVnd((maxRev * g) / 4), plotLeft - 14, gy + 5);
    c1.textAlign = 'left';
  }

  // Bars (Revenue + Gross Profit nested side-by-side)
  const slotW = plotW / Math.max(1, recentDays.length);
  const barW = Math.min(34, slotW * 0.36);
  recentDays.forEach((d, idx) => {
    const xCenter = plotLeft + idx * slotW + slotW / 2;
    const revH = (d.revenue / maxRev) * plotH;
    const profH = (d.profit / maxRev) * plotH;

    // Revenue bar
    c1.fillStyle = '#00552B';
    roundRectPath(c1, xCenter - barW - 2, plotBottom - revH, barW, Math.max(2, revH), 5);
    c1.fill();

    // Profit bar
    c1.fillStyle = '#C6A667';
    roundRectPath(c1, xCenter + 2, plotBottom - profH, barW, Math.max(2, profH), 5);
    c1.fill();

    // Date label
    c1.fillStyle = '#475569';
    c1.font = `500 15px ${FONT_MONO}`;
    c1.textAlign = 'center';
    c1.fillText(d.label, xCenter, plotBottom + 28);
    c1.textAlign = 'left';
  });

  // Chart legend
  c1.fillStyle = '#00552B';
  c1.fillRect(plotLeft, y + 18, 18, 12);
  c1.fillStyle = '#334155';
  c1.font = `600 16px ${FONT_SANS}`;
  c1.fillText(isEn ? 'Revenue (VND)' : 'Doanh thu (VND)', plotLeft + 26, y + 30);

  c1.fillStyle = '#C6A667';
  c1.fillRect(plotLeft + 220, y + 18, 18, 12);
  c1.fillStyle = '#334155';
  c1.fillText(isEn ? 'Est. Gross Profit (VND)' : 'Lợi nhuận gộp ước tính (VND)', plotLeft + 246, y + 30);

  y += chartBoxH + 54;

  // Section 3: Critical & Low-Stock Alerts Action Table
  c1.fillStyle = '#0F172A';
  c1.font = `700 26px ${FONT_SANS}`;
  c1.fillText(
    isEn ? '2. Priority Low-Stock & Raw Material Alerts' : '2. Danh sách Cảnh báo Nguyên liệu & Hàng sắp hết ưu tiên',
    PAD,
    y
  );
  y += 28;

  const alertSlice = data.alerts.slice(0, 12);
  const colsA = [
    { label: isEn ? 'Code' : 'Mã hàng', x: PAD + 16, w: 155, align: 'left' as const },
    { label: isEn ? 'Item Name' : 'Tên nguyên liệu / SKU', x: PAD + 178, w: 515, align: 'left' as const },
    { label: isEn ? 'Severity' : 'Mức độ', x: PAD + 705, w: 145, align: 'left' as const },
    { label: isEn ? 'Stock / Min' : 'Tồn / Ngưỡng', x: PAD + 990, w: 150, align: 'right' as const },
    { label: isEn ? 'Days Left' : 'Còn (ngày)', x: PAD + 1140, w: 130, align: 'right' as const },
    { label: isEn ? 'Reorder' : 'Đề xuất nhập', x: PAD + 1465, w: 170, align: 'right' as const },
  ];

  // Table header
  roundRectPath(c1, PAD, y, CONTENT_W, 50, 10);
  c1.fillStyle = '#F1F5F9';
  c1.fill();
  c1.fillStyle = '#334155';
  c1.font = `700 17px ${FONT_SANS}`;
  colsA.forEach((col) => {
    c1.textAlign = col.align;
    c1.fillText(col.label, col.x, y + 32);
  });
  c1.textAlign = 'left';
  y += 58;

  if (alertSlice.length === 0) {
    c1.fillStyle = '#15803D';
    c1.font = `600 20px ${FONT_SANS}`;
    c1.fillText(
      isEn ? 'All raw materials and finished SKUs are above safety thresholds.' : 'Tất cả nguyên liệu và thành phẩm hiện đều ở mức tồn kho an toàn.',
      PAD + 20,
      y + 38
    );
  } else {
    alertSlice.forEach((a, idx) => {
      if (idx % 2 === 1) {
        c1.fillStyle = '#F8FAFC';
        c1.fillRect(PAD, y, CONTENT_W, 56);
      }
      c1.fillStyle = '#0F172A';
      c1.font = `600 17px ${FONT_MONO}`;
      c1.fillText(a.code, colsA[0].x, y + 36);

      c1.font = `500 18px ${FONT_SANS}`;
      c1.fillText(truncateText(c1, isEn ? a.name_en : a.name_vi, colsA[1].w), colsA[1].x, y + 36);

      c1.fillStyle = a.severity === 'critical' ? '#DC2626' : '#D97706';
      c1.font = `700 17px ${FONT_SANS}`;
      c1.fillText(
        a.severity === 'critical' ? (isEn ? 'CRITICAL' : 'NGUY CẤP') : isEn ? 'LOW STOCK' : 'SẮP HẾT',
        colsA[2].x,
        y + 36
      );

      c1.fillStyle = '#0F172A';
      c1.font = `600 17px ${FONT_MONO}`;
      c1.textAlign = 'right';
      c1.fillText(`${a.currentStock} / ${a.minThreshold} ${a.unit}`, colsA[3].x, y + 36);
      c1.fillText(a.daysLeft !== null ? `${a.daysLeft}d` : '-', colsA[4].x, y + 36);

      c1.fillStyle = '#00552B';
      c1.fillText(`+${a.reorderQty} ${a.unit}`, colsA[5].x, y + 36);
      c1.textAlign = 'left';

      c1.strokeStyle = '#E2E8F0';
      c1.lineWidth = 1;
      c1.beginPath();
      c1.moveTo(PAD, y + 56);
      c1.lineTo(PAD + CONTENT_W, y + 56);
      c1.stroke();
      y += 56;
    });
  }

  drawFooter(c1, 1, totalPages);

  // ==================== PAGE 2: FULL RAW MATERIALS LEDGER & TOP REVENUE PRODUCTS ====================
  const page2 = makePageCanvas();
  const c2 = page2.ctx;
  drawHeader(c2, 2, totalPages);

  let y2 = 248;

  c2.fillStyle = '#0F172A';
  c2.font = `700 26px ${FONT_SANS}`;
  c2.fillText(
    isEn ? '3. Raw Materials Inventory Valuation Ledger' : '3. Bảng Kê Chi Tiết Tồn Kho & Định Giá Nguyên Liệu',
    PAD,
    y2
  );
  y2 += 28;

  const colsM = [
    { label: isEn ? 'Code' : 'Mã NL', x: PAD + 14, w: 150, align: 'left' as const },
    { label: isEn ? 'Material' : 'Tên nguyên liệu', x: PAD + 170, w: 460, align: 'left' as const },
    { label: isEn ? 'Zone' : 'Kho', x: PAD + 640, w: 190, align: 'left' as const },
    { label: isEn ? 'Stock' : 'Tồn', x: PAD + 955, w: 110, align: 'right' as const },
    { label: isEn ? 'Min' : 'Ngưỡng', x: PAD + 1075, w: 100, align: 'right' as const },
    { label: isEn ? 'Valuation' : 'Giá trị tồn', x: PAD + 1295, w: 180, align: 'right' as const },
    { label: isEn ? 'Status' : 'Trạng thái', x: PAD + 1465, w: 145, align: 'right' as const },
  ];

  roundRectPath(c2, PAD, y2, CONTENT_W, 50, 10);
  c2.fillStyle = '#F1F5F9';
  c2.fill();
  c2.fillStyle = '#334155';
  c2.font = `700 17px ${FONT_SANS}`;
  colsM.forEach((col) => {
    c2.textAlign = col.align;
    c2.fillText(col.label, col.x, y2 + 32);
  });
  c2.textAlign = 'left';
  y2 += 56;

  data.rawMaterials.slice(0, 14).forEach((m, idx) => {
    if (idx % 2 === 1) {
      c2.fillStyle = '#F8FAFC';
      c2.fillRect(PAD, y2, CONTENT_W, 54);
    }
    c2.fillStyle = '#0F172A';
    c2.font = `600 16px ${FONT_MONO}`;
    c2.fillText(m.code, colsM[0].x, y2 + 34);

    c2.font = `500 17px ${FONT_SANS}`;
    c2.fillText(truncateText(c2, isEn ? m.name_en : m.name_vi, colsM[1].w), colsM[1].x, y2 + 34);

    c2.fillStyle = '#64748B';
    c2.font = `500 16px ${FONT_SANS}`;
    c2.fillText(truncateText(c2, m.warehouse_zone, colsM[2].w), colsM[2].x, y2 + 34);

    c2.fillStyle = '#0F172A';
    c2.font = `600 16px ${FONT_MONO}`;
    c2.textAlign = 'right';
    c2.fillText(`${m.current_stock} ${m.unit}`, colsM[3].x, y2 + 34);
    c2.fillText(`${m.min_threshold}`, colsM[4].x, y2 + 34);
    c2.fillText(fmtVnd(m.totalValueVnd), colsM[5].x, y2 + 34);

    c2.fillStyle = m.stockState === 'critical' ? '#DC2626' : m.stockState === 'low' ? '#D97706' : '#16A34A';
    c2.font = `700 16px ${FONT_SANS}`;
    c2.fillText(
      m.stockState === 'critical'
        ? isEn
          ? 'Critical'
          : 'Nguy cấp'
        : m.stockState === 'low'
          ? isEn
            ? 'Low'
            : 'Sắp hết'
          : isEn
            ? 'Healthy'
            : 'Ổn định',
      colsM[6].x,
      y2 + 34
    );
    c2.textAlign = 'left';

    c2.strokeStyle = '#E2E8F0';
    c2.lineWidth = 1;
    c2.beginPath();
    c2.moveTo(PAD, y2 + 54);
    c2.lineTo(PAD + CONTENT_W, y2 + 54);
    c2.stroke();
    y2 += 54;
  });

  y2 += 54;

  // Section 4: Top Revenue Products & Category Breakdown
  c2.fillStyle = '#0F172A';
  c2.font = `700 26px ${FONT_SANS}`;
  c2.fillText(
    isEn ? '4. Top Selling Products by Revenue' : '4. Top Sản Phẩm Dẫn Đầu Doanh Thu',
    PAD,
    y2
  );
  y2 += 28;

  const colsP = [
    { label: '#', x: PAD + 16, align: 'left' as const },
    { label: 'SKU', x: PAD + 70, align: 'left' as const },
    { label: isEn ? 'Product' : 'Sản phẩm', x: PAD + 260, align: 'left' as const },
    { label: isEn ? 'Units Sold' : 'Số lượng bán', x: PAD + 1160, align: 'right' as const },
    { label: isEn ? 'Revenue (VND)' : 'Doanh thu (VND)', x: PAD + 1465, align: 'right' as const },
  ];

  roundRectPath(c2, PAD, y2, CONTENT_W, 50, 10);
  c2.fillStyle = '#F1F5F9';
  c2.fill();
  c2.fillStyle = '#334155';
  c2.font = `700 17px ${FONT_SANS}`;
  colsP.forEach((col) => {
    c2.textAlign = col.align;
    c2.fillText(col.label, col.x, y2 + 32);
  });
  c2.textAlign = 'left';
  y2 += 56;

  data.charts.topProducts.slice(0, 8).forEach((p, idx) => {
    if (idx % 2 === 1) {
      c2.fillStyle = '#F8FAFC';
      c2.fillRect(PAD, y2, CONTENT_W, 52);
    }
    c2.fillStyle = '#64748B';
    c2.font = `600 16px ${FONT_MONO}`;
    c2.fillText(String(idx + 1).padStart(2, '0'), colsP[0].x, y2 + 33);

    c2.fillStyle = '#0F172A';
    c2.fillText(p.sku, colsP[1].x, y2 + 33);

    c2.font = `500 17px ${FONT_SANS}`;
    c2.fillText(truncateText(c2, isEn ? p.product_name_en : p.product_name_vi, 780), colsP[2].x, y2 + 33);

    c2.textAlign = 'right';
    c2.font = `600 17px ${FONT_MONO}`;
    c2.fillText(String(p.unitsSold), colsP[3].x, y2 + 33);
    c2.fillStyle = '#00552B';
    c2.fillText(fmtVnd(p.revenue), colsP[4].x, y2 + 33);
    c2.textAlign = 'left';

    c2.strokeStyle = '#E2E8F0';
    c2.lineWidth = 1;
    c2.beginPath();
    c2.moveTo(PAD, y2 + 52);
    c2.lineTo(PAD + CONTENT_W, y2 + 52);
    c2.stroke();
    y2 += 52;
  });

  // Signature block near bottom
  const sigY = Math.min(PAGE_H - 250, Math.max(y2 + 64, PAGE_H - 270));
  c2.fillStyle = '#475569';
  c2.font = `600 18px ${FONT_SANS}`;
  c2.fillText(isEn ? 'Prepared by (Operations)' : 'Người lập báo cáo (Vận hành)', PAD + 40, sigY);
  c2.textAlign = 'right';
  c2.fillText(isEn ? 'Approved by (Store Director)' : 'Phê duyệt (Giám đốc vận hành)', PAGE_W - PAD - 40, sigY);
  c2.textAlign = 'left';

  drawFooter(c2, 2, totalPages);

  // Assemble PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(page1.canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.addPage();
  pdf.addImage(page2.canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');

  const filename = `ROAR_BaoCao_${reportType}_${data.period.key}_${fmtDateStamp()}.pdf`;
  pdf.save(filename);

  return {
    filename,
    recordCount: data.rawMaterials.length + data.finishedProducts.length + data.charts.dailySeries.length,
  };
}
