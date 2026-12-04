import type Database from 'better-sqlite3';
import type express from 'express';
import type { AuthedRequest } from './auth.ts';

export type OpsRealtimeEventType =
  | 'connected'
  | 'heartbeat'
  | 'order_recorded'
  | 'material_adjusted'
  | 'material_created'
  | 'product_adjusted'
  | 'bulk_restock'
  | 'low_stock_alert'
  | 'report_exported';

interface SseClient {
  id: string;
  res: express.Response;
}

const sseClients = new Set<SseClient>();

export function broadcastOpsRealtimeEvent(
  eventType: OpsRealtimeEventType,
  payload: Record<string, unknown>
): void {
  const data = JSON.stringify({
    type: eventType,
    timestamp: new Date().toISOString(),
    ...payload,
  });
  for (const client of sseClients) {
    try {
      client.res.write(`event: ${eventType}\ndata: ${data}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function initOpsAnalyticsTables(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS raw_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name_vi TEXT NOT NULL,
      name_en TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'green_bean',
      unit TEXT NOT NULL DEFAULT 'kg',
      current_stock REAL NOT NULL DEFAULT 0,
      min_threshold REAL NOT NULL DEFAULT 20,
      reorder_qty REAL NOT NULL DEFAULT 50,
      unit_cost_vnd INTEGER NOT NULL DEFAULT 0,
      supplier_name TEXT NOT NULL DEFAULT '',
      warehouse_zone TEXT NOT NULL DEFAULT 'Kho Rang Đắk Lắk',
      daily_burn_rate REAL NOT NULL DEFAULT 2,
      last_restocked_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS raw_material_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      material_id INTEGER NOT NULL REFERENCES raw_materials(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      name_vi TEXT NOT NULL,
      delta REAL NOT NULL,
      previous_qty REAL NOT NULL,
      new_qty REAL NOT NULL,
      movement_type TEXT NOT NULL DEFAULT 'restock',
      note TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT 'ops@roarcoffee.vn',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS periodic_report_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly', 'monthly')),
      report_type TEXT NOT NULL CHECK(report_type IN ('full', 'revenue', 'inventory')),
      format TEXT NOT NULL CHECK(format IN ('pdf', 'excel', 'both')),
      recipient_email TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      last_run_at TEXT,
      next_run_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS report_export_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_title TEXT NOT NULL,
      period_label TEXT NOT NULL,
      report_type TEXT NOT NULL DEFAULT 'full',
      format TEXT NOT NULL,
      record_count INTEGER NOT NULL DEFAULT 0,
      total_revenue_vnd INTEGER NOT NULL DEFAULT 0,
      low_stock_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL DEFAULT 'admin@roarcoffee.vn',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ops_alert_acks (
      alert_key TEXT PRIMARY KEY,
      acknowledged_by TEXT NOT NULL DEFAULT '',
      acknowledged_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedRawMaterialsIfEmpty(db);
  seedPeriodicSchedulesIfEmpty(db);
  seedRecentOperationalOrdersIfQuiet(db);
}

function seedRawMaterialsIfEmpty(db: Database.Database): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM raw_materials').get() as { c: number }).c;
  if (count > 0) return;

  const materials = [
    {
      code: 'RM-ROB-S18',
      name_vi: 'Cà phê nhân xanh Robusta S18 Natural Đắk Lắk',
      name_en: 'Dak Lak Robusta S18 Natural Green Beans',
      category: 'green_bean',
      unit: 'kg',
      current_stock: 42,
      min_threshold: 80,
      reorder_qty: 200,
      unit_cost_vnd: 128000,
      supplier_name: 'HTX Nông sản Cư M’gar',
      warehouse_zone: 'Kho Nhân Xanh A1',
      daily_burn_rate: 18.5,
    },
    {
      code: 'RM-ARA-CD',
      name_vi: 'Cà phê nhân xanh Arabica Cầu Đất Washed S16',
      name_en: 'Cau Dat Washed Arabica S16 Green Beans',
      category: 'green_bean',
      unit: 'kg',
      current_stock: 19,
      min_threshold: 45,
      reorder_qty: 120,
      unit_cost_vnd: 235000,
      supplier_name: 'Trang trại Cầu Đất Đà Lạt',
      warehouse_zone: 'Kho Nhân Xanh A2',
      daily_burn_rate: 9.2,
    },
    {
      code: 'RM-CUL-HON',
      name_vi: 'Cà phê nhân xanh Culi Honey Buôn Ma Thuột',
      name_en: 'Buon Ma Thuot Honey Peaberry Green Beans',
      category: 'green_bean',
      unit: 'kg',
      current_stock: 135,
      min_threshold: 50,
      reorder_qty: 100,
      unit_cost_vnd: 162000,
      supplier_name: 'Nông hộ Krông Pắk',
      warehouse_zone: 'Kho Nhân Xanh A1',
      daily_burn_rate: 7.5,
    },
    {
      code: 'RM-ROA-ESP',
      name_vi: 'Hạt rang Espresso Signature Blend (Bulk)',
      name_en: 'Roasted Espresso Signature Blend (Bulk)',
      category: 'roasted_bulk',
      unit: 'kg',
      current_stock: 14,
      min_threshold: 30,
      reorder_qty: 80,
      unit_cost_vnd: 290000,
      supplier_name: 'Xưởng Rang ROAR TP.HCM',
      warehouse_zone: 'Kho Thành Phẩm B1',
      daily_burn_rate: 11.0,
    },
    {
      code: 'RM-ROA-PHIN',
      name_vi: 'Hạt rang Phin Truyền Thống Dark Roast',
      name_en: 'Traditional Phin Dark Roast Bulk',
      category: 'roasted_bulk',
      unit: 'kg',
      current_stock: 86,
      min_threshold: 35,
      reorder_qty: 90,
      unit_cost_vnd: 245000,
      supplier_name: 'Xưởng Rang ROAR TP.HCM',
      warehouse_zone: 'Kho Thành Phẩm B1',
      daily_burn_rate: 12.4,
    },
    {
      code: 'RM-PKG-500G',
      name_vi: 'Túi Kraft 500g có van thoát khí 1 chiều',
      name_en: '500g Kraft Coffee Bag with One-Way Valve',
      category: 'packaging',
      unit: 'túi',
      current_stock: 115,
      min_threshold: 300,
      reorder_qty: 1000,
      unit_cost_vnd: 4800,
      supplier_name: 'Bao bì Minh Phúc',
      warehouse_zone: 'Kho Bao Bì C1',
      daily_burn_rate: 65,
    },
    {
      code: 'RM-PKG-DRIP',
      name_vi: 'Túi lọc phin giấy Nhật Bản (Fuso)',
      name_en: 'Japanese Drip Coffee Filter Bags',
      category: 'packaging',
      unit: 'túi',
      current_stock: 1850,
      min_threshold: 600,
      reorder_qty: 2000,
      unit_cost_vnd: 1450,
      supplier_name: 'Fuso Packaging VN',
      warehouse_zone: 'Kho Bao Bì C2',
      daily_burn_rate: 140,
    },
    {
      code: 'RM-PKG-GIFT',
      name_vi: 'Hộp quà cứng Signature ROAR ép kim vàng',
      name_en: 'Signature Gold-Foil Rigid Gift Box',
      category: 'packaging',
      unit: 'hộp',
      current_stock: 18,
      min_threshold: 40,
      reorder_qty: 150,
      unit_cost_vnd: 42000,
      supplier_name: 'In ấn Á Đông',
      warehouse_zone: 'Kho Bao Bì C1',
      daily_burn_rate: 6,
    },
    {
      code: 'RM-LBL-QR',
      name_vi: 'Cuộn tem nhãn truy xuất mẻ rang QR (1000 tem)',
      name_en: 'QR Traceability Label Roll (1000 pcs)',
      category: 'packaging',
      unit: 'cuộn',
      current_stock: 3,
      min_threshold: 6,
      reorder_qty: 20,
      unit_cost_vnd: 165000,
      supplier_name: 'Tem nhãn Tân Tiến',
      warehouse_zone: 'Kho Bao Bì C2',
      daily_burn_rate: 0.8,
    },
    {
      code: 'RM-BAR-MILK',
      name_vi: 'Sữa tươi thanh trùng DalatMilk (Quầy Showroom)',
      name_en: 'DalatMilk Pasteurized Fresh Milk (Showroom)',
      category: 'barista_supply',
      unit: 'lít',
      current_stock: 11,
      min_threshold: 24,
      reorder_qty: 48,
      unit_cost_vnd: 39000,
      supplier_name: 'DalatMilk Distribution',
      warehouse_zone: 'Tủ Mát Quầy Bar',
      daily_burn_rate: 10.5,
    },
    {
      code: 'RM-BAR-SYRUP',
      name_vi: 'Syrup Muối Biển & Caramel Muối (Chai 750ml)',
      name_en: 'Salted Caramel & Sea Salt Syrup (750ml)',
      category: 'barista_supply',
      unit: 'chai',
      current_stock: 22,
      min_threshold: 10,
      reorder_qty: 24,
      unit_cost_vnd: 185000,
      supplier_name: 'Torani Vietnam',
      warehouse_zone: 'Quầy Pha Chế',
      daily_burn_rate: 1.5,
    },
    {
      code: 'RM-EXP-JUTE',
      name_vi: 'Bao đay xuất khẩu 60kg chuẩn GrainPro',
      name_en: '60kg Export Jute & GrainPro Liner Bag',
      category: 'consumable',
      unit: 'bao',
      current_stock: 94,
      min_threshold: 40,
      reorder_qty: 100,
      unit_cost_vnd: 68000,
      supplier_name: 'Vật tư Xuất khẩu Tây Nguyên',
      warehouse_zone: 'Kho Xuất Khẩu D1',
      daily_burn_rate: 4.0,
    },
  ];

  const insertMat = db.prepare(`
    INSERT INTO raw_materials
      (code, name_vi, name_en, category, unit, current_stock, min_threshold, reorder_qty, unit_cost_vnd, supplier_name, warehouse_zone, daily_burn_rate, last_restocked_at)
    VALUES
      (@code, @name_vi, @name_en, @category, @unit, @current_stock, @min_threshold, @reorder_qty, @unit_cost_vnd, @supplier_name, @warehouse_zone, @daily_burn_rate, datetime('now', '-2 days'))
  `);

  const insertMov = db.prepare(`
    INSERT INTO raw_material_movements
      (material_id, code, name_vi, delta, previous_qty, new_qty, movement_type, note, actor, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  const tx = db.transaction(() => {
    for (let i = 0; i < materials.length; i++) {
      const m = materials[i];
      const info = insertMat.run(m);
      const id = Number(info.lastInsertRowid);
      const consumed = Number((m.daily_burn_rate * 1.4).toFixed(1));
      insertMov.run(
        id,
        m.code,
        m.name_vi,
        -consumed,
        Number((m.current_stock + consumed).toFixed(1)),
        m.current_stock,
        'production_consume',
        'Xuất nguyên liệu cho mẻ rang & đóng gói định kỳ',
        'roast-master@roarcoffee.vn',
        `-${(i + 1) * 3} hours`
      );
    }
  });
  tx();
}

function seedPeriodicSchedulesIfEmpty(db: Database.Database): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM periodic_report_schedules').get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(`
    INSERT INTO periodic_report_schedules (name, frequency, report_type, format, recipient_email, active, last_run_at, next_run_at)
    VALUES (?, ?, ?, ?, ?, 1, datetime('now', ?), datetime('now', ?))
  `);

  const tx = db.transaction(() => {
    insert.run(
      'Báo cáo Doanh thu & Cảnh báo Kho cuối ngày',
      'daily',
      'full',
      'pdf',
      'ops-director@roarcoffee.vn',
      '-1 day',
      '+6 hours'
    );
    insert.run(
      'Bảng Xuất - Nhập - Tồn Nguyên liệu & SKU hàng tuần',
      'weekly',
      'inventory',
      'excel',
      'warehouse@roarcoffee.vn',
      '-4 days',
      '+3 days'
    );
    insert.run(
      'Tổng kết Doanh thu, Lợi nhuận & Định giá Tồn kho tháng',
      'monthly',
      'full',
      'both',
      'finance@roarcoffee.vn',
      '-18 days',
      '+12 days'
    );
  });
  tx();

  const expCount = (db.prepare('SELECT COUNT(*) as c FROM report_export_history').get() as { c: number }).c;
  if (expCount === 0) {
    db.prepare(`
      INSERT INTO report_export_history (report_title, period_label, report_type, format, record_count, total_revenue_vnd, low_stock_count, created_by, created_at)
      VALUES
        ('Báo cáo Tổng hợp Vận hành Tháng 11', '30 ngày gần nhất', 'full', 'pdf', 86, 52945000, 15, 'admin@roarcoffee.vn', datetime('now', '-2 days')),
        ('Sổ Xuất - Nhập - Tồn Kho Nguyên Liệu & SKU', '7 ngày gần nhất', 'inventory', 'excel', 86, 18420000, 12, 'warehouse@roarcoffee.vn', datetime('now', '-1 day'))
    `).run();
  }
}

function seedRecentOperationalOrdersIfQuiet(db: Database.Database): void {
  const recentCount = (
    db
      .prepare("SELECT COUNT(*) as c FROM orders WHERE created_at >= datetime('now', '-6 days') AND order_status != 'Cancelled'")
      .get() as { c: number }
  ).c;
  if (recentCount >= 8) return;

  const sampleProducts = db
    .prepare("SELECT id, sku, name_vi, name_en, price_vnd FROM products WHERE status = 'active' AND price_vnd > 0 ORDER BY id ASC LIMIT 12")
    .all() as Array<{ id: number; sku: string; name_vi: string; name_en: string; price_vnd: number }>;

  if (sampleProducts.length === 0) return;

  const customers = [
    { name: 'Nguyễn Minh Quân', email: 'minhquan.cafe@gmail.com', phone: '0908123456', addr: 'Quận 1, TP. Hồ Chí Minh', method: 'bank_transfer' },
    { name: 'Trần Thảo Vy', email: 'thaovy.bistro@gmail.com', phone: '0912456789', addr: 'Quận 3, TP. Hồ Chí Minh', method: 'wallet' },
    { name: 'Lê Hoàng Nam (B2B)', email: 'nam.le@highlandroast.vn', phone: '0987654321', addr: 'TP. Thủ Đức, TP.HCM', method: 'bank_transfer' },
    { name: 'Phạm Bảo Ngọc', email: 'baongoc.p@gmail.com', phone: '0933889900', addr: 'Hải Châu, Đà Nẵng', method: 'cod' },
    { name: 'Võ Thành Đạt', email: 'dat.vo@officecoffee.vn', phone: '0977112233', addr: 'Cầu Giấy, Hà Nội', method: 'vnpay' },
    { name: 'Showroom POS — Khách lẻ', email: 'pos@roarcoffee.vn', phone: '0900000001', addr: 'Showroom ROAR Flagship', method: 'bank_transfer' },
  ];

  const insertOrder = db.prepare(`
    INSERT OR IGNORE INTO orders (
      order_number, customer_name, customer_email, customer_phone, shipping_address,
      currency, subtotal, discount_amount, shipping_fee, total, payment_method,
      payment_status, order_status, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'VND', ?, 0, 0, ?, ?, 'paid', ?, ?, datetime('now', ?), datetime('now', ?))
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, sku, product_name_vi, product_name_en,
      variant_label, quantity, unit_price_vnd, line_total_vnd
    ) VALUES (?, ?, ?, ?, ?, 'Tiêu chuẩn 500g', ?, ?, ?)
  `);

  const offsets = [
    { mod: '-6 days', qty: 3, status: 'Completed' },
    { mod: '-5 days', qty: 4, status: 'Completed' },
    { mod: '-4 days', qty: 5, status: 'Completed' },
    { mod: '-3 days', qty: 4, status: 'Completed' },
    { mod: '-2 days', qty: 6, status: 'Completed' },
    { mod: '-1 days', qty: 5, status: 'Completed' },
    { mod: '-1 days', qty: 3, status: 'Shipping' },
    { mod: '-5 hours', qty: 2, status: 'Completed' },
    { mod: '-3 hours', qty: 4, status: 'Completed' },
    { mod: '-2 hours', qty: 3, status: 'Processing' },
    { mod: '-48 minutes', qty: 2, status: 'Confirmed' },
    { mod: '-14 minutes', qty: 3, status: 'Completed' },
  ];

  const tx = db.transaction(() => {
    offsets.forEach((entry, idx) => {
      const cust = customers[idx % customers.length];
      const p1 = sampleProducts[idx % sampleProducts.length];
      const p2 = sampleProducts[(idx + 3) % sampleProducts.length];
      const q1 = entry.qty;
      const q2 = idx % 2 === 0 ? 1 : 2;
      const subtotal = p1.price_vnd * q1 + p2.price_vnd * q2;
      const orderNum = `ROAR-OPS-${261200 + idx}`;

      const info = insertOrder.run(
        orderNum,
        cust.name,
        cust.email,
        cust.phone,
        cust.addr,
        subtotal,
        subtotal,
        cust.method,
        entry.status,
        'Đơn vận hành chuẩn ROAR V2.1',
        entry.mod,
        entry.mod
      );

      if (info.changes > 0) {
        const orderId = Number(info.lastInsertRowid);
        insertItem.run(orderId, p1.id, p1.sku, p1.name_vi, p1.name_en, q1, p1.price_vnd, p1.price_vnd * q1);
        insertItem.run(orderId, p2.id, p2.sku, p2.name_vi, p2.name_en, q2, p2.price_vnd, p2.price_vnd * q2);
      }
    });
  });
  tx();
}

function resolvePeriodDates(period: string, fromParam?: string, toParam?: string): {
  periodKey: string;
  periodLabelVi: string;
  periodLabelEn: string;
  days: number;
  startSqlExpr: string;
  customFrom?: string;
  customTo?: string;
} {
  if (period === 'custom' && fromParam && toParam) {
    const safeFrom = String(fromParam).slice(0, 10);
    const safeTo = String(toParam).slice(0, 10);
    return {
      periodKey: 'custom',
      periodLabelVi: `Từ ${safeFrom} đến ${safeTo}`,
      periodLabelEn: `${safeFrom} to ${safeTo}`,
      days: 30,
      startSqlExpr: safeFrom,
      customFrom: safeFrom,
      customTo: safeTo,
    };
  }
  switch (period) {
    case 'today':
      return {
        periodKey: 'today',
        periodLabelVi: 'Hôm nay (Thời gian thực)',
        periodLabelEn: 'Today (Real-Time)',
        days: 1,
        startSqlExpr: "date('now')",
      };
    case '7d':
      return {
        periodKey: '7d',
        periodLabelVi: '7 ngày gần nhất',
        periodLabelEn: 'Last 7 Days',
        days: 7,
        startSqlExpr: "date('now', '-6 days')",
      };
    case '90d':
      return {
        periodKey: '90d',
        periodLabelVi: '90 ngày (Quý)',
        periodLabelEn: 'Last 90 Days (Quarter)',
        days: 90,
        startSqlExpr: "date('now', '-89 days')",
      };
    case '30d':
    default:
      return {
        periodKey: '30d',
        periodLabelVi: '30 ngày gần nhất',
        periodLabelEn: 'Last 30 Days',
        days: 30,
        startSqlExpr: "date('now', '-29 days')",
      };
  }
}

function buildRealtimeAnalyticsSnapshot(
  db: Database.Database,
  periodParam = '30d',
  fromParam?: string,
  toParam?: string
) {
  const period = resolvePeriodDates(periodParam, fromParam, toParam);

  const dateFilterWhere =
    period.customFrom && period.customTo
      ? `date(o.created_at) >= ? AND date(o.created_at) <= ?`
      : `date(o.created_at) >= ${period.startSqlExpr}`;
  const dateFilterParams = period.customFrom && period.customTo ? [period.customFrom, period.customTo] : [];

  const summaryRow = db
    .prepare(
      `
      SELECT
        COALESCE(SUM(total), 0) AS revenue,
        COUNT(*) AS orders,
        COALESCE(AVG(total), 0) AS aov,
        SUM(CASE WHEN order_status = 'Completed' THEN 1 ELSE 0 END) AS completedOrders,
        SUM(CASE WHEN order_status IN ('Pending', 'Confirmed', 'Processing') THEN 1 ELSE 0 END) AS activeOrders
      FROM orders o
      WHERE o.order_status != 'Cancelled' AND ${dateFilterWhere}
    `
    )
    .get(...dateFilterParams) as {
    revenue: number;
    orders: number;
    aov: number;
    completedOrders: number;
    activeOrders: number;
  };

  const todayRow = db
    .prepare(
      `
      SELECT
        COALESCE(SUM(total), 0) AS revenueToday,
        COUNT(*) AS ordersToday
      FROM orders
      WHERE order_status != 'Cancelled' AND date(created_at) = date('now')
    `
    )
    .get() as { revenueToday: number; ordersToday: number };

  const yesterdayRow = db
    .prepare(
      `
      SELECT
        COALESCE(SUM(total), 0) AS revenueYesterday,
        COUNT(*) AS ordersYesterday
      FROM orders
      WHERE order_status != 'Cancelled' AND date(created_at) = date('now', '-1 day')
    `
    )
    .get() as { revenueYesterday: number; ordersYesterday: number };

  // Intraday hourly breakdown (00:00 -> 23:00 for today)
  const rawHourly = db
    .prepare(
      `
      SELECT
        CAST(strftime('%H', created_at) AS INTEGER) AS hourNum,
        COALESCE(SUM(total), 0) AS revenue,
        COUNT(*) AS orders
      FROM orders
      WHERE order_status != 'Cancelled' AND date(created_at) = date('now')
      GROUP BY hourNum
      ORDER BY hourNum ASC
    `
    )
    .all() as Array<{ hourNum: number; revenue: number; orders: number }>;

  const hourlyMap = new Map(rawHourly.map((r) => [Number(r.hourNum), r]));
  let cumulativeRevenue = 0;
  const currentHour = new Date().getHours();
  const hourlySeries = Array.from({ length: 24 }, (_, hr) => {
    const row = hourlyMap.get(hr);
    const rev = Number(row?.revenue || 0);
    const ord = Number(row?.orders || 0);
    cumulativeRevenue += rev;
    return {
      hour: `${String(hr).padStart(2, '0')}:00`,
      revenue: rev,
      profit: Math.round(rev * 0.42),
      orders: ord,
      cumulativeRevenue: hr <= currentHour ? cumulativeRevenue : null,
    };
  });

  // Daily series for selected period (up to 90 days)
  const rawDaily = db
    .prepare(
      `
      SELECT
        date(o.created_at) AS day,
        COALESCE(SUM(o.total), 0) AS revenue,
        COUNT(*) AS orders
      FROM orders o
      WHERE o.order_status != 'Cancelled' AND ${dateFilterWhere}
      GROUP BY day
      ORDER BY day ASC
    `
    )
    .all(...dateFilterParams) as Array<{ day: string; revenue: number; orders: number }>;

  const dailyMap = new Map(rawDaily.map((r) => [r.day, r]));
  const spanDays = Math.min(90, Math.max(7, period.days));
  const dailySeries: Array<{
    date: string;
    label: string;
    revenue: number;
    cogs: number;
    profit: number;
    orders: number;
  }> = [];
  const todayDate = new Date();
  for (let i = spanDays - 1; i >= 0; i--) {
    const d = new Date(todayDate);
    d.setDate(todayDate.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const hit = dailyMap.get(iso);
    const rev = Number(hit?.revenue || 0);
    const cogs = Math.round(rev * 0.58);
    const profit = rev - cogs;
    dailySeries.push({
      date: iso,
      label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      revenue: rev,
      cogs,
      profit,
      orders: Number(hit?.orders || 0),
    });
  }

  // Category revenue mix
  const categoryRevenue = db
    .prepare(
      `
      SELECT
        COALESCE(p.category, 'roasted') AS category,
        COALESCE(SUM(oi.line_total_vnd), 0) AS revenue,
        COALESCE(SUM(oi.quantity), 0) AS unitsSold
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE o.order_status != 'Cancelled' AND ${dateFilterWhere}
      GROUP BY p.category
      ORDER BY revenue DESC
    `
    )
    .all(...dateFilterParams) as Array<{ category: string; revenue: number; unitsSold: number }>;

  // Payment breakdown
  const paymentMix = db
    .prepare(
      `
      SELECT
        o.payment_method AS method,
        COUNT(*) AS orders,
        COALESCE(SUM(o.total), 0) AS revenue
      FROM orders o
      WHERE o.order_status != 'Cancelled' AND ${dateFilterWhere}
      GROUP BY o.payment_method
      ORDER BY revenue DESC
    `
    )
    .all(...dateFilterParams) as Array<{ method: string; orders: number; revenue: number }>;

  // Top selling products
  const topProducts = db
    .prepare(
      `
      SELECT
        oi.product_id,
        oi.sku,
        oi.product_name_vi,
        oi.product_name_en,
        COALESCE(SUM(oi.quantity), 0) AS unitsSold,
        COALESCE(SUM(oi.line_total_vnd), 0) AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status != 'Cancelled' AND ${dateFilterWhere}
      GROUP BY oi.product_id, oi.sku
      ORDER BY revenue DESC
      LIMIT 10
    `
    )
    .all(...dateFilterParams) as Array<{
    product_id: number;
    sku: string;
    product_name_vi: string;
    product_name_en: string;
    unitsSold: number;
    revenue: number;
  }>;

  // Raw materials
  const rawMaterialsRows = db
    .prepare('SELECT * FROM raw_materials ORDER BY (current_stock / CASE WHEN min_threshold > 0 THEN min_threshold ELSE 1 END) ASC, id ASC')
    .all() as Array<any>;

  const ackRows = db.prepare('SELECT alert_key, acknowledged_at FROM ops_alert_acks').all() as Array<{
    alert_key: string;
    acknowledged_at: string;
  }>;
  const ackSet = new Set(ackRows.map((a) => a.alert_key));

  let rawMaterialValuationVnd = 0;
  let criticalMaterialsCount = 0;
  let lowMaterialsCount = 0;

  const rawMaterials = rawMaterialsRows.map((m) => {
    const stock = Number(m.current_stock || 0);
    const threshold = Number(m.min_threshold || 1);
    const burn = Number(m.daily_burn_rate || 0);
    const daysLeft = burn > 0 ? Number((stock / burn).toFixed(1)) : null;
    const ratioPct = Math.round((stock / Math.max(threshold, 0.001)) * 100);
    const stockState: 'critical' | 'low' | 'healthy' =
      stock <= 0 || stock <= threshold * 0.5 ? 'critical' : stock <= threshold ? 'low' : 'healthy';

    rawMaterialValuationVnd += Math.round(stock * Number(m.unit_cost_vnd || 0));
    if (stockState === 'critical') criticalMaterialsCount += 1;
    else if (stockState === 'low') lowMaterialsCount += 1;

    return {
      ...m,
      current_stock: stock,
      min_threshold: threshold,
      reorder_qty: Number(m.reorder_qty || 0),
      unit_cost_vnd: Number(m.unit_cost_vnd || 0),
      daily_burn_rate: burn,
      daysLeft,
      ratioPct,
      totalValueVnd: Math.round(stock * Number(m.unit_cost_vnd || 0)),
      stockState,
      alertKey: `mat:${m.id}`,
      acknowledged: ackSet.has(`mat:${m.id}`),
    };
  });

  // Finished SKU inventory
  const productsRows = db
    .prepare('SELECT id, sku, slug, name_vi, name_en, category, price_vnd, inventory, low_stock_threshold, status FROM products ORDER BY inventory ASC, id ASC')
    .all() as Array<any>;

  const velocityRows = db
    .prepare(
      `
      SELECT oi.product_id, COALESCE(SUM(oi.quantity), 0) AS sold30d
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status != 'Cancelled' AND o.created_at >= datetime('now', '-30 days')
      GROUP BY oi.product_id
    `
    )
    .all() as Array<{ product_id: number; sold30d: number }>;
  const velocityMap = new Map(velocityRows.map((v) => [Number(v.product_id), Number(v.sold30d || 0)]));

  let finishedValuationVnd = 0;
  let criticalProductsCount = 0;
  let lowProductsCount = 0;

  const finishedProducts = productsRows.map((p) => {
    const qty = Number(p.inventory || 0);
    const threshold = Number(p.low_stock_threshold || 15);
    const sold30d = velocityMap.get(Number(p.id)) || 0;
    const dailyRate = sold30d / 30;
    const daysLeft = dailyRate > 0 ? Number((qty / dailyRate).toFixed(1)) : null;
    const stockState: 'critical' | 'low' | 'healthy' =
      qty <= 0 || qty <= Math.floor(threshold * 0.4) ? 'critical' : qty <= threshold ? 'low' : 'healthy';

    finishedValuationVnd += qty * Number(p.price_vnd || 0);
    if (stockState === 'critical') criticalProductsCount += 1;
    else if (stockState === 'low') lowProductsCount += 1;

    return {
      ...p,
      inventory: qty,
      low_stock_threshold: threshold,
      sold30d,
      daysLeft,
      totalValueVnd: qty * Number(p.price_vnd || 0),
      stockState,
      alertKey: `prod:${p.id}`,
      acknowledged: ackSet.has(`prod:${p.id}`),
    };
  });

  // Unified low-stock alerts (materials first, then finished SKUs)
  const alerts = [
    ...rawMaterials
      .filter((m) => m.stockState !== 'healthy')
      .map((m) => ({
        alertKey: m.alertKey,
        itemType: 'raw_material' as const,
        itemId: m.id,
        code: m.code,
        name_vi: m.name_vi,
        name_en: m.name_en,
        category: m.category,
        unit: m.unit,
        currentStock: m.current_stock,
        minThreshold: m.min_threshold,
        reorderQty: m.reorder_qty,
        deficit: Math.max(0, Number((m.min_threshold - m.current_stock).toFixed(1))),
        daysLeft: m.daysLeft,
        severity: m.stockState as 'critical' | 'low',
        supplierName: m.supplier_name,
        warehouseZone: m.warehouse_zone,
        acknowledged: m.acknowledged,
      })),
    ...finishedProducts
      .filter((p) => p.stockState !== 'healthy')
      .map((p) => ({
        alertKey: p.alertKey,
        itemType: 'product' as const,
        itemId: p.id,
        code: p.sku,
        name_vi: p.name_vi,
        name_en: p.name_en,
        category: p.category,
        unit: 'gói/sp',
        currentStock: p.inventory,
        minThreshold: p.low_stock_threshold,
        reorderQty: Math.max(30, p.low_stock_threshold * 2),
        deficit: Math.max(0, p.low_stock_threshold - p.inventory),
        daysLeft: p.daysLeft,
        severity: p.stockState as 'critical' | 'low',
        supplierName: 'Xưởng Rang ROAR',
        warehouseZone: 'Kho Thành Phẩm',
        acknowledged: p.acknowledged,
      })),
  ].sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    if (a.itemType !== b.itemType) return a.itemType === 'raw_material' ? -1 : 1;
    return (a.daysLeft ?? 999) - (b.daysLeft ?? 999);
  });

  // Recent orders & stock movements
  const recentOrders = db
    .prepare(
      `
      SELECT id, order_number, customer_name, total, payment_method, payment_status, order_status, created_at
      FROM orders
      ORDER BY id DESC
      LIMIT 15
    `
    )
    .all();

  const materialMovements = db
    .prepare('SELECT * FROM raw_material_movements ORDER BY id DESC LIMIT 40')
    .all();

  const productMovements = db
    .prepare('SELECT * FROM inventory_logs ORDER BY id DESC LIMIT 40')
    .all();

  const reportSchedules = db
    .prepare('SELECT * FROM periodic_report_schedules ORDER BY id ASC')
    .all();

  const exportHistory = db
    .prepare('SELECT * FROM report_export_history ORDER BY id DESC LIMIT 20')
    .all();

  const revenue = Number(summaryRow.revenue || 0);
  const estimatedGrossProfit = Math.round(revenue * 0.42);
  const grossMarginPct = revenue > 0 ? 42.0 : 0;
  const revToday = Number(todayRow.revenueToday || 0);
  const revYesterday = Number(yesterdayRow.revenueYesterday || 0);
  const todayDeltaPct =
    revYesterday > 0 ? Number((((revToday - revYesterday) / revYesterday) * 100).toFixed(1)) : revToday > 0 ? 100 : 0;

  return {
    generatedAt: new Date().toISOString(),
    period: {
      key: period.periodKey,
      labelVi: period.periodLabelVi,
      labelEn: period.periodLabelEn,
    },
    kpis: {
      revenue,
      estimatedGrossProfit,
      grossMarginPct,
      orders: Number(summaryRow.orders || 0),
      completedOrders: Number(summaryRow.completedOrders || 0),
      activeOrders: Number(summaryRow.activeOrders || 0),
      avgOrderValue: Math.round(Number(summaryRow.aov || 0)),
      revenueToday: revToday,
      ordersToday: Number(todayRow.ordersToday || 0),
      todayDeltaPct,
      rawMaterialValuationVnd,
      finishedValuationVnd,
      totalInventoryValuationVnd: rawMaterialValuationVnd + finishedValuationVnd,
      totalRawMaterials: rawMaterials.length,
      totalFinishedSkus: finishedProducts.length,
      criticalMaterialsCount,
      lowMaterialsCount,
      criticalProductsCount,
      lowProductsCount,
      totalAlertsCount: alerts.length,
      unacknowledgedAlertsCount: alerts.filter((a) => !a.acknowledged).length,
    },
    charts: {
      hourlySeries,
      dailySeries,
      categoryRevenue,
      paymentMix,
      topProducts,
      materialHealthSeries: rawMaterials.slice(0, 10).map((m) => ({
        code: m.code,
        name: m.name_vi.length > 26 ? `${m.name_vi.slice(0, 24)}…` : m.name_vi,
        fullName: m.name_vi,
        unit: m.unit,
        currentStock: m.current_stock,
        minThreshold: m.min_threshold,
        ratioPct: m.ratioPct,
        stockState: m.stockState,
      })),
    },
    rawMaterials,
    finishedProducts,
    alerts,
    recentOrders,
    materialMovements,
    productMovements,
    reportSchedules,
    exportHistory,
  };
}

export function registerRealtimeInventoryRevenueRoutes(
  app: express.Express,
  db: Database.Database,
  deps: {
    scheduleSnapshotSync?: (database: Database.Database) => void;
  } = {}
): void {
  initOpsAnalyticsTables(db);

  // 1. Server-Sent Events (SSE) Real-Time Stream
  app.get('/api/ops-analytics/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const clientId = `ops-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const client: SseClient = { id: clientId, res };
    sseClients.add(client);

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        type: 'connected',
        clientId,
        timestamp: new Date().toISOString(),
      })}\n\n`
    );

    const heartbeat = setInterval(() => {
      try {
        res.write(
          `event: heartbeat\ndata: ${JSON.stringify({
            type: 'heartbeat',
            timestamp: new Date().toISOString(),
          })}\n\n`
        );
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(client);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(client);
    });
  });

  // 2. Unified Real-Time Inventory & Revenue Snapshot
  app.get('/api/ops-analytics/realtime', (req, res) => {
    const period = String(req.query.period || '30d');
    const from = req.query.from ? String(req.query.from) : undefined;
    const to = req.query.to ? String(req.query.to) : undefined;
    const snapshot = buildRealtimeAnalyticsSnapshot(db, period, from, to);
    res.json(snapshot);
  });

  // 3. Create Raw Material
  app.post('/api/ops-analytics/materials', (req: AuthedRequest, res) => {
    const b = req.body || {};
    const code = String(b.code || '').trim().toUpperCase().slice(0, 32);
    const nameVi = String(b.name_vi || '').trim().slice(0, 140);
    const nameEn = String(b.name_en || nameVi).trim().slice(0, 140);
    if (!code || !nameVi) {
      res.status(400).json({ error: 'Vui lòng nhập mã nguyên liệu và tên nguyên liệu.' });
      return;
    }

    const allowedCats = ['green_bean', 'roasted_bulk', 'packaging', 'barista_supply', 'consumable'];
    const category = allowedCats.includes(String(b.category)) ? String(b.category) : 'green_bean';
    const unit = String(b.unit || 'kg').trim().slice(0, 20) || 'kg';
    const currentStock = Math.max(0, Number(b.current_stock || 0));
    const minThreshold = Math.max(1, Number(b.min_threshold || 20));
    const reorderQty = Math.max(1, Number(b.reorder_qty || 50));
    const unitCost = Math.max(0, Math.round(Number(b.unit_cost_vnd || 0)));
    const dailyBurn = Math.max(0.1, Number(b.daily_burn_rate || 2));
    const supplierName = String(b.supplier_name || '').trim().slice(0, 120);
    const warehouseZone = String(b.warehouse_zone || 'Kho Trung Tâm').trim().slice(0, 80);
    const actor = req.authUser?.email || 'ops-manager@roarcoffee.vn';

    try {
      const info = db
        .prepare(
          `
          INSERT INTO raw_materials
            (code, name_vi, name_en, category, unit, current_stock, min_threshold, reorder_qty, unit_cost_vnd, supplier_name, warehouse_zone, daily_burn_rate)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
        )
        .run(
          code,
          nameVi,
          nameEn,
          category,
          unit,
          currentStock,
          minThreshold,
          reorderQty,
          unitCost,
          supplierName,
          warehouseZone,
          dailyBurn
        );

      const newId = Number(info.lastInsertRowid);
      db.prepare(
        `
        INSERT INTO raw_material_movements (material_id, code, name_vi, delta, previous_qty, new_qty, movement_type, note, actor)
        VALUES (?, ?, ?, ?, 0, ?, 'initial_stock', 'Khởi tạo nguyên liệu mới', ?)
      `
      ).run(newId, code, nameVi, currentStock, currentStock, actor);

      broadcastOpsRealtimeEvent('material_created', { materialId: newId, code, nameVi });
      if (currentStock <= minThreshold) {
        broadcastOpsRealtimeEvent('low_stock_alert', {
          code,
          name_vi: nameVi,
          currentStock,
          minThreshold,
          unit,
          severity: currentStock <= minThreshold * 0.5 ? 'critical' : 'low',
        });
      }

      res.status(201).json({ ok: true, id: newId });
    } catch (err: any) {
      if (String(err?.message || '').includes('UNIQUE')) {
        res.status(409).json({ error: `Mã nguyên liệu ${code} đã tồn tại.` });
        return;
      }
      res.status(500).json({ error: 'Không thể tạo nguyên liệu mới.' });
    }
  });

  // 4. Adjust Raw Material Stock / Threshold
  app.post('/api/ops-analytics/materials/:id/adjust', (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const mat = db.prepare('SELECT * FROM raw_materials WHERE id = ?').get(id) as any;
    if (!mat) {
      res.status(404).json({ error: 'Không tìm thấy nguyên liệu.' });
      return;
    }

    const b = req.body || {};
    const prevQty = Number(mat.current_stock || 0);
    let nextQty = prevQty;
    if (b.exactQty !== undefined && b.exactQty !== '' && b.exactQty !== null) {
      nextQty = Math.max(0, Number(Number(b.exactQty).toFixed(2)));
    } else {
      const delta = Number(b.delta || 0);
      nextQty = Math.max(0, Number((prevQty + delta).toFixed(2)));
    }

    const actualDelta = Number((nextQty - prevQty).toFixed(2));
    const nextThreshold =
      b.minThreshold !== undefined && b.minThreshold !== ''
        ? Math.max(1, Number(Number(b.minThreshold).toFixed(2)))
        : Number(mat.min_threshold || 20);
    const movementType = ['restock', 'production_consume', 'audit_adjust', 'wastage'].includes(String(b.movementType))
      ? String(b.movementType)
      : actualDelta >= 0
        ? 'restock'
        : 'production_consume';
    const note = String(b.note || '').trim().slice(0, 240);
    const actor = req.authUser?.email || 'ops-manager@roarcoffee.vn';

    db.prepare(
      `
      UPDATE raw_materials
      SET current_stock = ?,
          min_threshold = ?,
          last_restocked_at = CASE WHEN ? > 0 THEN datetime('now') ELSE last_restocked_at END,
          updated_at = datetime('now')
      WHERE id = ?
    `
    ).run(nextQty, nextThreshold, actualDelta, id);

    if (actualDelta !== 0 || note) {
      db.prepare(
        `
        INSERT INTO raw_material_movements (material_id, code, name_vi, delta, previous_qty, new_qty, movement_type, note, actor)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      ).run(
        id,
        mat.code,
        mat.name_vi,
        actualDelta,
        prevQty,
        nextQty,
        movementType,
        note || (actualDelta > 0 ? 'Nhập bổ sung nguyên liệu' : 'Xuất kho pha chế / rang xay'),
        actor
      );
    }

    // Clear ack if back above threshold or dropped again
    if (nextQty > nextThreshold) {
      db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`mat:${id}`);
    } else if (actualDelta < 0) {
      db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`mat:${id}`);
      broadcastOpsRealtimeEvent('low_stock_alert', {
        alertKey: `mat:${id}`,
        code: mat.code,
        name_vi: mat.name_vi,
        currentStock: nextQty,
        minThreshold: nextThreshold,
        unit: mat.unit,
        severity: nextQty <= nextThreshold * 0.5 ? 'critical' : 'low',
      });
    }

    broadcastOpsRealtimeEvent('material_adjusted', {
      materialId: id,
      code: mat.code,
      name_vi: mat.name_vi,
      delta: actualDelta,
      newQty: nextQty,
    });

    res.json({ ok: true, id, current_stock: nextQty, min_threshold: nextThreshold });
  });

  // 5. Bulk Restock Low Raw Materials
  app.post('/api/ops-analytics/materials/bulk-restock', (req: AuthedRequest, res) => {
    const actor = req.authUser?.email || 'ops-manager@roarcoffee.vn';
    const lowMats = db
      .prepare('SELECT * FROM raw_materials WHERE current_stock <= min_threshold')
      .all() as Array<any>;

    if (lowMats.length === 0) {
      res.json({ ok: true, restockedCount: 0 });
      return;
    }

    const tx = db.transaction(() => {
      for (const m of lowMats) {
        const prev = Number(m.current_stock || 0);
        const add = Math.max(10, Number(m.reorder_qty || m.min_threshold * 2));
        const next = Number((prev + add).toFixed(2));
        db.prepare("UPDATE raw_materials SET current_stock = ?, last_restocked_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(
          next,
          m.id
        );
        db.prepare(
          `
          INSERT INTO raw_material_movements (material_id, code, name_vi, delta, previous_qty, new_qty, movement_type, note, actor)
          VALUES (?, ?, ?, ?, ?, ?, 'restock', ?, ?)
        `
        ).run(m.id, m.code, m.name_vi, add, prev, next, `Nhập kho tự động theo định mức (+${add} ${m.unit})`, actor);
        db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`mat:${m.id}`);
      }
    });
    tx();

    broadcastOpsRealtimeEvent('bulk_restock', { restockedCount: lowMats.length });
    res.json({ ok: true, restockedCount: lowMats.length });
  });

  // 6. Quick Adjust Finished Product Stock
  app.post('/api/ops-analytics/products/:id/adjust', (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const prod = db
      .prepare('SELECT id, sku, name_vi, inventory, low_stock_threshold, status FROM products WHERE id = ?')
      .get(id) as any;
    if (!prod) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm SKU.' });
      return;
    }

    const b = req.body || {};
    const prevQty = Number(prod.inventory || 0);
    let nextQty = prevQty;
    if (b.exactQty !== undefined && b.exactQty !== '' && b.exactQty !== null) {
      nextQty = Math.max(0, Math.round(Number(b.exactQty)));
    } else {
      nextQty = Math.max(0, prevQty + Math.round(Number(b.delta || 0)));
    }
    const actualDelta = nextQty - prevQty;
    const nextThreshold =
      b.minThreshold !== undefined && b.minThreshold !== ''
        ? Math.max(1, Math.round(Number(b.minThreshold)))
        : Number(prod.low_stock_threshold || 15);
    const actor = req.authUser?.email || 'ops-manager@roarcoffee.vn';
    const note = String(b.note || '').trim().slice(0, 240);
    const nextStatus = nextQty === 0 && prod.status === 'active' ? 'out_of_stock' : nextQty > 0 && prod.status === 'out_of_stock' ? 'active' : prod.status;

    db.prepare('UPDATE products SET inventory = ?, low_stock_threshold = ?, status = ? WHERE id = ?').run(
      nextQty,
      nextThreshold,
      nextStatus,
      id
    );

    if (actualDelta !== 0 || note) {
      db.prepare(
        `
        INSERT INTO inventory_logs (product_id, sku, product_name, delta, previous_qty, new_qty, reason, note, actor_email)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      ).run(
        id,
        prod.sku,
        prod.name_vi,
        actualDelta,
        prevQty,
        nextQty,
        actualDelta >= 0 ? 'restock' : 'audit_adjust',
        note || 'Cập nhật từ Trung tâm Tồn kho Thời gian thực',
        actor
      );
    }

    if (nextQty > nextThreshold) {
      db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`prod:${id}`);
    } else if (actualDelta < 0) {
      db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`prod:${id}`);
      broadcastOpsRealtimeEvent('low_stock_alert', {
        alertKey: `prod:${id}`,
        code: prod.sku,
        name_vi: prod.name_vi,
        currentStock: nextQty,
        minThreshold: nextThreshold,
        unit: 'sp',
        severity: nextQty <= Math.floor(nextThreshold * 0.4) ? 'critical' : 'low',
      });
    }

    deps.scheduleSnapshotSync?.(db);
    broadcastOpsRealtimeEvent('product_adjusted', { productId: id, sku: prod.sku, delta: actualDelta, newQty: nextQty });
    res.json({ ok: true, id, inventory: nextQty, low_stock_threshold: nextThreshold });
  });

  // 7. Acknowledge / Unacknowledge Low-Stock Alert
  app.post('/api/ops-analytics/alerts/ack', (req: AuthedRequest, res) => {
    const alertKey = String(req.body?.alertKey || '').trim().slice(0, 64);
    const unack = Boolean(req.body?.unack);
    if (!alertKey) {
      res.status(400).json({ error: 'Thiếu mã cảnh báo.' });
      return;
    }
    if (unack) {
      db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(alertKey);
    } else {
      db.prepare(
        `
        INSERT INTO ops_alert_acks (alert_key, acknowledged_by, acknowledged_at)
        VALUES (?, ?, datetime('now'))
        ON CONFLICT(alert_key) DO UPDATE SET acknowledged_at = datetime('now')
      `
      ).run(alertKey, req.authUser?.email || 'ops-manager@roarcoffee.vn');
    }
    res.json({ ok: true, alertKey, acknowledged: !unack });
  });

  // 8. Record Live POS Order (updates revenue + deducts product & raw materials + pushes SSE alert)
  app.post('/api/ops-analytics/live-order', (req: AuthedRequest, res) => {
    const b = req.body || {};
    const productId = Number(b.productId);
    const quantity = Math.max(1, Math.min(200, Math.round(Number(b.quantity || 1))));
    const customerName = String(b.customerName || 'Khách Showroom ROAR').trim().slice(0, 100);
    const paymentMethod = ['bank_transfer', 'cod', 'wallet', 'vnpay'].includes(String(b.paymentMethod))
      ? String(b.paymentMethod)
      : 'bank_transfer';
    const actor = req.authUser?.email || 'pos-live@roarcoffee.vn';

    const product = productId
      ? (db.prepare('SELECT id, sku, name_vi, name_en, category, price_vnd, inventory, low_stock_threshold FROM products WHERE id = ?').get(productId) as any)
      : (db.prepare("SELECT id, sku, name_vi, name_en, category, price_vnd, inventory, low_stock_threshold FROM products WHERE status = 'active' AND price_vnd > 0 ORDER BY RANDOM() LIMIT 1").get() as any);

    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm để ghi nhận đơn.' });
      return;
    }

    const unitPrice = Number(product.price_vnd || 150000);
    const lineTotal = unitPrice * quantity;
    const orderNumber = `ROAR-LIVE-${Date.now().toString().slice(-6)}`;

    const triggeredAlerts: Array<{ code: string; name_vi: string; currentStock: number; minThreshold: number; unit: string }> = [];

    const tx = db.transaction(() => {
      const orderInfo = db
        .prepare(
          `
          INSERT INTO orders (
            order_number, customer_name, customer_email, customer_phone, shipping_address,
            currency, subtotal, discount_amount, shipping_fee, total, payment_method,
            payment_status, order_status, notes, created_at, updated_at
          ) VALUES (?, ?, 'pos@roarcoffee.vn', '0900000001', 'Showroom ROAR Flagship',
            'VND', ?, 0, 0, ?, ?, 'paid', 'Completed', 'Đơn POS thời gian thực', datetime('now'), datetime('now'))
        `
        )
        .run(orderNumber, customerName, lineTotal, lineTotal, paymentMethod);

      const orderId = Number(orderInfo.lastInsertRowid);
      db.prepare(
        `
        INSERT INTO order_items (
          order_id, product_id, sku, product_name_vi, product_name_en,
          variant_label, quantity, unit_price_vnd, line_total_vnd
        ) VALUES (?, ?, ?, ?, ?, 'Tiêu chuẩn', ?, ?, ?)
      `
      ).run(orderId, product.id, product.sku, product.name_vi, product.name_en, quantity, unitPrice, lineTotal);

      // Deduct finished product stock
      const prevProdQty = Number(product.inventory || 0);
      const nextProdQty = Math.max(0, prevProdQty - quantity);
      db.prepare('UPDATE products SET inventory = ? WHERE id = ?').run(nextProdQty, product.id);
      db.prepare(
        `
        INSERT INTO inventory_logs (product_id, sku, product_name, delta, previous_qty, new_qty, reason, note, actor_email)
        VALUES (?, ?, ?, ?, ?, ?, 'order_deduct', ?, ?)
      `
      ).run(product.id, product.sku, product.name_vi, -quantity, prevProdQty, nextProdQty, `Xuất bán tự động đơn ${orderNumber}`, actor);

      if (nextProdQty <= Number(product.low_stock_threshold || 15)) {
        triggeredAlerts.push({
          code: product.sku,
          name_vi: product.name_vi,
          currentStock: nextProdQty,
          minThreshold: Number(product.low_stock_threshold || 15),
          unit: 'sp',
        });
      }

      // Proportionally deduct linked raw materials (beans + packaging bag)
      const beanCode = product.category === 'drip_bag' ? 'RM-ARA-CD' : 'RM-ROB-S18';
      const pkgCode = product.category === 'drip_bag' ? 'RM-PKG-DRIP' : 'RM-PKG-500G';
      const deductions = [
        { code: beanCode, amount: Number((quantity * 0.5).toFixed(2)) },
        { code: pkgCode, amount: quantity },
      ];

      for (const ded of deductions) {
        const mat = db.prepare('SELECT * FROM raw_materials WHERE code = ?').get(ded.code) as any;
        if (!mat) continue;
        const prevM = Number(mat.current_stock || 0);
        const nextM = Math.max(0, Number((prevM - ded.amount).toFixed(2)));
        db.prepare("UPDATE raw_materials SET current_stock = ?, updated_at = datetime('now') WHERE id = ?").run(nextM, mat.id);
        db.prepare(
          `
          INSERT INTO raw_material_movements (material_id, code, name_vi, delta, previous_qty, new_qty, movement_type, note, actor)
          VALUES (?, ?, ?, ?, ?, ?, 'production_consume', ?, ?)
        `
        ).run(mat.id, mat.code, mat.name_vi, -ded.amount, prevM, nextM, `Khấu trừ nguyên liệu cho đơn ${orderNumber}`, actor);

        if (nextM <= Number(mat.min_threshold || 10)) {
          db.prepare('DELETE FROM ops_alert_acks WHERE alert_key = ?').run(`mat:${mat.id}`);
          triggeredAlerts.push({
            code: mat.code,
            name_vi: mat.name_vi,
            currentStock: nextM,
            minThreshold: Number(mat.min_threshold || 10),
            unit: mat.unit,
          });
        }
      }

      return orderId;
    });

    const orderId = tx();
    deps.scheduleSnapshotSync?.(db);

    broadcastOpsRealtimeEvent('order_recorded', {
      orderId,
      orderNumber,
      customerName,
      total: lineTotal,
      sku: product.sku,
      productName: product.name_vi,
      quantity,
    });

    for (const al of triggeredAlerts) {
      broadcastOpsRealtimeEvent('low_stock_alert', {
        ...al,
        severity: al.currentStock <= al.minThreshold * 0.5 ? 'critical' : 'low',
      });
    }

    res.status(201).json({
      ok: true,
      orderId,
      orderNumber,
      total: lineTotal,
      triggeredAlerts,
    });
  });

  // 9. Periodic Report Schedules & Export History
  app.post('/api/ops-analytics/report-schedules', (req, res) => {
    const b = req.body || {};
    const name = String(b.name || '').trim().slice(0, 140);
    const frequency = ['daily', 'weekly', 'monthly'].includes(String(b.frequency)) ? String(b.frequency) : 'weekly';
    const reportType = ['full', 'revenue', 'inventory'].includes(String(b.report_type)) ? String(b.report_type) : 'full';
    const format = ['pdf', 'excel', 'both'].includes(String(b.format)) ? String(b.format) : 'both';
    const recipientEmail = String(b.recipient_email || '').trim().slice(0, 120);

    if (!name) {
      res.status(400).json({ error: 'Vui lòng nhập tên lịch báo cáo định kỳ.' });
      return;
    }

    const nextMod = frequency === 'daily' ? '+1 day' : frequency === 'weekly' ? '+7 days' : '+30 days';
    const info = db
      .prepare(
        `
        INSERT INTO periodic_report_schedules (name, frequency, report_type, format, recipient_email, active, next_run_at)
        VALUES (?, ?, ?, ?, ?, 1, datetime('now', ?))
      `
      )
      .run(name, frequency, reportType, format, recipientEmail, nextMod);

    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  });

  app.patch('/api/ops-analytics/report-schedules/:id', (req, res) => {
    const id = Number(req.params.id);
    const active = req.body?.active ? 1 : 0;
    db.prepare('UPDATE periodic_report_schedules SET active = ? WHERE id = ?').run(active, id);
    res.json({ ok: true, id, active });
  });

  app.delete('/api/ops-analytics/report-schedules/:id', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM periodic_report_schedules WHERE id = ?').run(id);
    res.json({ ok: true, id });
  });

  app.post('/api/ops-analytics/report-exports', (req: AuthedRequest, res) => {
    const b = req.body || {};
    const reportTitle = String(b.reportTitle || 'Báo cáo Vận hành ROAR COFFEE').trim().slice(0, 160);
    const periodLabel = String(b.periodLabel || '30 ngày gần nhất').trim().slice(0, 80);
    const reportType = String(b.reportType || 'full').slice(0, 32);
    const format = String(b.format || 'pdf').slice(0, 20);
    const recordCount = Math.max(0, Math.round(Number(b.recordCount || 0)));
    const totalRevenueVnd = Math.max(0, Math.round(Number(b.totalRevenueVnd || 0)));
    const lowStockCount = Math.max(0, Math.round(Number(b.lowStockCount || 0)));
    const scheduleId = b.scheduleId ? Number(b.scheduleId) : null;
    const actor = req.authUser?.email || 'ops-manager@roarcoffee.vn';

    const info = db
      .prepare(
        `
        INSERT INTO report_export_history
          (report_title, period_label, report_type, format, record_count, total_revenue_vnd, low_stock_count, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(reportTitle, periodLabel, reportType, format, recordCount, totalRevenueVnd, lowStockCount, actor);

    if (scheduleId) {
      db.prepare("UPDATE periodic_report_schedules SET last_run_at = datetime('now') WHERE id = ?").run(scheduleId);
    }

    broadcastOpsRealtimeEvent('report_exported', {
      id: Number(info.lastInsertRowid),
      reportTitle,
      format,
    });

    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  });
}
