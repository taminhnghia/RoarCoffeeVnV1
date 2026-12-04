import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  getFirebaseAuth,
  getFirebaseDb,
  handleFirestoreError,
  isFirebaseAdminUser,
  OperationType,
  testFirestoreConnection,
} from './firebaseClient';
import { fireAdminNotify } from './vietqr';

function safeId(raw: string, prefix: string, maxLen = 48): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned.length >= 4 ? cleaned : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return base.slice(0, maxLen);
}

function clampStr(raw: unknown, maxLen: number): string {
  return String(raw ?? '').trim().slice(0, maxLen);
}

function clampInt(raw: unknown, min: number, max: number): number {
  const n = Math.round(Number(raw || 0));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function toIsoString(ts: unknown): string {
  if (!ts) return new Date().toISOString();
  if (typeof ts === 'string') return ts;
  if (typeof (ts as Timestamp)?.toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

const VALID_INQUIRY_TYPES = new Set([
  'contact',
  'horeca',
  'wholesale_partner',
  'green_quotation',
  'oem_private_label',
  'export_inquiry',
  'sample_request',
  'corporate_gifting',
]);

export async function pushCloudInquiry(input: {
  inquiryType?: string;
  companyName?: string;
  contactName: string;
  email: string;
  phone: string;
  country?: string;
  businessType?: string;
  productSku?: string;
  estimatedVolume?: string;
  message: string;
}): Promise<string | null> {
  const online = await testFirestoreConnection();
  if (!online) return null;

  const inquiryId = safeId(`inq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, 'inq', 64);
  const normalizedType = VALID_INQUIRY_TYPES.has(String(input.inquiryType || ''))
    ? String(input.inquiryType)
    : 'contact';

  try {
    const db = getFirebaseDb();
    await setDoc(doc(db, 'cloud_inquiries', inquiryId), {
      inquiryId,
      inquiryType: normalizedType,
      companyName: clampStr(input.companyName, 140),
      contactName: clampStr(input.contactName || 'Khách hàng', 120),
      email: clampStr(input.email || 'guest@roarcoffee.vn', 120).toLowerCase(),
      phone: clampStr(input.phone || '00000000', 32),
      country: clampStr(input.country || 'Vietnam', 80),
      businessType: clampStr(input.businessType, 100),
      productSku: clampStr(input.productSku, 64),
      estimatedVolume: clampStr(input.estimatedVolume, 80),
      message: clampStr(input.message || 'Yêu cầu liên hệ', 2500),
      status: 'new',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    fireAdminNotify({
      eventType: 'inquiry',
      reference: inquiryId,
      title: `[${normalizedType}] ${clampStr(input.companyName || input.contactName, 80)}`,
      customerName: clampStr(input.contactName || 'Khách hàng', 120),
      contact: `${clampStr(input.phone, 32)} · ${clampStr(input.email, 120)}`,
      summary: clampStr(input.message, 400),
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cloud_inquiries/${inquiryId}`);
    return null;
  }
}

export async function pushCloudNewsletter(email: string, lang: 'vi' | 'en' = 'vi'): Promise<boolean> {
  const online = await testFirestoreConnection();
  if (!online) return false;
  const subId = safeId(`sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, 'sub', 64);
  try {
    const db = getFirebaseDb();
    await setDoc(doc(db, 'cloud_newsletter', subId), {
      subId,
      email: clampStr(email, 120).toLowerCase(),
      lang: lang === 'en' ? 'en' : 'vi',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cloud_newsletter/${subId}`);
    return false;
  }
}

export async function pushCloudOrder(order: {
  order_number: string;
  member_code?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  currency?: string;
  subtotal: number;
  discount_amount?: number;
  shipping_fee?: number;
  total: number;
  voucher_code?: string;
  payment_method?: string;
  payment_status?: string;
  tracking_code?: string;
  notes?: string;
  items: Array<Record<string, unknown>>;
}): Promise<boolean> {
  const online = await testFirestoreConnection();
  if (!online) return false;

  const orderNumber = safeId(order.order_number, 'RC', 48);
  const cleanItems = (Array.isArray(order.items) && order.items.length > 0 ? order.items : [{ sku: 'ITEM', quantity: 1 }])
    .slice(0, 50)
    .map((it) => ({
      sku: clampStr(it.sku || 'SKU', 64),
      name: clampStr(it.product_name_vi || it.name || it.productName || 'ROAR Coffee', 140),
      variant: clampStr(it.variant_label || it.variant || '', 80),
      quantity: clampInt(it.quantity ?? 1, 1, 9999),
      unitPriceVnd: clampInt(it.unit_price_vnd ?? it.unitPrice ?? 0, 0, 100000000),
      lineTotalVnd: clampInt(it.line_total_vnd ?? it.lineTotal ?? 0, 0, 500000000),
    }));

  const paymentStatus =
    order.payment_status === 'paid_wallet' || order.payment_status === 'pending_verification'
      ? order.payment_status
      : 'unpaid';

  try {
    const db = getFirebaseDb();
    await setDoc(doc(db, 'cloud_orders', orderNumber), {
      orderNumber,
      memberCode: clampStr(order.member_code, 48),
      customerName: clampStr(order.customer_name || 'Khách ROAR', 120),
      customerEmail: clampStr(order.customer_email || 'guest@roarcoffee.vn', 120).toLowerCase(),
      customerPhone: clampStr(order.customer_phone || '00000000', 32),
      shippingAddress: clampStr(order.shipping_address, 400),
      currency: order.currency === 'USD' ? 'USD' : 'VND',
      subtotalVnd: clampInt(order.subtotal, 0, 500000000),
      discountVnd: clampInt(order.discount_amount ?? 0, 0, 500000000),
      shippingFeeVnd: clampInt(order.shipping_fee ?? 0, 0, 50000000),
      totalVnd: clampInt(order.total, 0, 500000000),
      voucherCode: clampStr(order.voucher_code, 64),
      paymentMethod: clampStr(order.payment_method || 'bank_transfer', 40),
      paymentStatus,
      orderStatus: 'Pending',
      trackingCode: clampStr(order.tracking_code, 64),
      notes: clampStr(order.notes, 800),
      items: cleanItems,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Zero-PII public tracking projection
    await setDoc(doc(db, 'cloud_order_tracking', orderNumber), {
      orderNumber,
      orderStatus: 'Pending',
      paymentStatus,
      trackingCode: clampStr(order.tracking_code, 64),
      totalVnd: clampInt(order.total, 0, 500000000),
      itemCount: clampInt(cleanItems.reduce((sum, i) => sum + i.quantity, 0), 1, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    fireAdminNotify({
      eventType: 'order',
      reference: orderNumber,
      title: `Đơn ${orderNumber} (${cleanItems.length} SP · ${clampStr(order.payment_method || 'vietqr', 32)})`,
      customerName: clampStr(order.customer_name || 'Khách ROAR', 120),
      contact: `${clampStr(order.customer_phone, 32)} · ${clampStr(order.customer_email, 120)}`,
      amountVnd: clampInt(order.total, 0, 500000000),
      summary: `${cleanItems.map((i) => `${i.name} x${i.quantity}`).join(', ')} | ĐC: ${clampStr(order.shipping_address, 180)}`,
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cloud_orders/${orderNumber}`);
    return false;
  }
}

export async function lookupCloudOrderTracking(orderNumberRaw: string): Promise<{
  order_number: string;
  order_status: string;
  payment_status: string;
  tracking_code: string;
  total: number;
  item_count: number;
  created_at: string;
  updated_at: string;
} | null> {
  const orderNumber = safeId(orderNumberRaw.toUpperCase(), 'RC', 48);
  if (orderNumber.length < 4) return null;
  const online = await testFirestoreConnection();
  if (!online) return null;

  try {
    const db = getFirebaseDb();
    const snap = await getDoc(doc(db, 'cloud_order_tracking', orderNumber));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      order_number: String(d.orderNumber || orderNumber),
      order_status: String(d.orderStatus || 'Pending'),
      payment_status: String(d.paymentStatus || 'unpaid'),
      tracking_code: String(d.trackingCode || ''),
      total: Number(d.totalVnd || 0),
      item_count: Number(d.itemCount || 1),
      created_at: toIsoString(d.createdAt),
      updated_at: toIsoString(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `cloud_order_tracking/${orderNumber}`);
    return null;
  }
}

export async function pushCloudWalletTopup(req: {
  reference_code: string;
  member_code: string;
  full_name: string;
  email: string;
  amount_vnd: number;
  bonus_pct: number;
  bonus_vnd: number;
  total_credit_vnd: number;
  points_delta: number;
}): Promise<boolean> {
  const online = await testFirestoreConnection();
  if (!online) return false;

  const refCode = safeId(req.reference_code, 'TOPUP', 48);
  try {
    const db = getFirebaseDb();
    await setDoc(doc(db, 'cloud_wallet_topups', refCode), {
      refCode,
      memberCode: clampStr(req.member_code || 'RC-MEM-000', 48),
      fullName: clampStr(req.full_name || 'ROAR Member', 120),
      email: clampStr(req.email || 'member@roarcoffee.vn', 120).toLowerCase(),
      amountVnd: clampInt(req.amount_vnd, 50000, 100000000),
      bonusPct: clampInt(req.bonus_pct, 0, 50),
      bonusVnd: clampInt(req.bonus_vnd, 0, 50000000),
      totalCreditVnd: clampInt(req.total_credit_vnd, 50000, 150000000),
      pointsDelta: clampInt(req.points_delta, 0, 500000),
      status: 'pending',
      adminNote: '',
      processedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    fireAdminNotify({
      eventType: 'wallet_topup',
      reference: refCode,
      title: `Nạp Ví ROAR +${clampInt(req.bonus_pct, 0, 50)}% (${clampStr(req.member_code, 32)})`,
      customerName: clampStr(req.full_name || 'ROAR Member', 120),
      contact: clampStr(req.email, 120),
      amountVnd: clampInt(req.amount_vnd, 50000, 100000000),
      summary: `Mã CK: ${refCode} · Tổng cộng vào ví sau duyệt: ${clampInt(req.total_credit_vnd, 50000, 150000000).toLocaleString('vi-VN')}₫ (+${clampInt(req.points_delta, 0, 500000)} điểm)`,
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cloud_wallet_topups/${refCode}`);
    return false;
  }
}

export async function pushCloudMemberSignup(user: {
  memberCode: string;
  fullName: string;
  email: string;
  phone?: string;
  role?: string;
  companyName?: string;
}): Promise<boolean> {
  const online = await testFirestoreConnection();
  if (!online) return false;

  const memberCode = safeId(user.memberCode, 'RC-MEM', 48);
  const signupId = safeId(`reg_${memberCode}`, 'reg', 64);

  try {
    const db = getFirebaseDb();
    await setDoc(doc(db, 'cloud_member_signups', signupId), {
      signupId,
      memberCode,
      fullName: clampStr(user.fullName || 'ROAR Member', 120),
      email: clampStr(user.email, 120).toLowerCase(),
      phone: clampStr(user.phone, 32),
      role: user.role === 'b2b_partner' ? 'b2b_partner' : 'customer',
      tier: 'ROAR Member',
      companyName: clampStr(user.companyName, 140),
      createdAt: serverTimestamp(),
    });

    // Also initialize Zero-PII member sync ledger (wallet/points start at 0/50, admin-writable only)
    const syncRef = doc(db, 'cloud_member_sync', memberCode);
    const existing = await getDoc(syncRef);
    if (!existing.exists()) {
      await setDoc(syncRef, {
        memberCode,
        tier: 'ROAR Member',
        approvedWalletVnd: 0,
        approvedPoints: 50,
        lastPlayedGame: '',
        gameProgress: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cloud_member_signups/${signupId}`);
    return false;
  }
}

export async function fetchCloudMemberSync(memberCodeRaw: string): Promise<{
  memberCode: string;
  tier: string;
  approvedWalletVnd: number;
  approvedPoints: number;
  lastPlayedGame: string;
  gameProgress: Record<string, Record<string, unknown>>;
} | null> {
  const memberCode = safeId(memberCodeRaw, 'RC-MEM', 48);
  if (memberCode.length < 3) return null;
  const online = await testFirestoreConnection();
  if (!online) return null;

  try {
    const db = getFirebaseDb();
    const snap = await getDoc(doc(db, 'cloud_member_sync', memberCode));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      memberCode: String(d.memberCode || memberCode),
      tier: String(d.tier || 'ROAR Member'),
      approvedWalletVnd: Number(d.approvedWalletVnd || 0),
      approvedPoints: Number(d.approvedPoints || 0),
      lastPlayedGame: String(d.lastPlayedGame || ''),
      gameProgress: (d.gameProgress && typeof d.gameProgress === 'object' ? d.gameProgress : {}) as Record<
        string,
        Record<string, unknown>
      >,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `cloud_member_sync/${memberCode}`);
    return null;
  }
}

export async function syncMemberGameProgressToCloud(
  memberCodeRaw: string,
  lastPlayedGame: string,
  progressByGame: Record<string, Record<string, unknown>>
): Promise<boolean> {
  const memberCode = safeId(memberCodeRaw, 'RC-MEM', 48);
  if (memberCode.length < 3) return false;
  const online = await testFirestoreConnection();
  if (!online) return false;

  // Enforce strict map bound (<= 80 game keys) & clean primitive values
  const cleanProgress: Record<string, Record<string, number | string>> = {};
  const entries = Object.entries(progressByGame || {}).slice(0, 80);
  for (const [gKey, entry] of entries) {
    const k = clampStr(gKey, 48);
    if (!k || !entry || typeof entry !== 'object') continue;
    cleanProgress[k] = {
      current_level: clampInt(entry.current_level ?? 1, 1, 9999),
      max_level: clampInt(entry.max_level ?? 1, 1, 9999),
      best_score: clampInt(entry.best_score ?? 0, 0, 999999999),
      plays_count: clampInt(entry.plays_count ?? 0, 0, 999999),
      last_played_at: clampInt(entry.last_played_at ?? Date.now(), 0, 9999999999999),
    };
  }

  try {
    const db = getFirebaseDb();
    const ref = doc(db, 'cloud_member_sync', memberCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        memberCode,
        tier: 'ROAR Member',
        approvedWalletVnd: 0,
        approvedPoints: 50,
        lastPlayedGame: clampStr(lastPlayedGame, 64),
        gameProgress: cleanProgress,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingProgress = (snap.data()?.gameProgress || {}) as Record<string, Record<string, number>>;
      const merged: Record<string, Record<string, number | string>> = { ...existingProgress };
      for (const [k, nextVal] of Object.entries(cleanProgress)) {
        const prevVal = existingProgress[k] || {};
        merged[k] = {
          current_level: Math.max(Number(nextVal.current_level || 1), 1),
          max_level: Math.max(Number(prevVal.max_level || 1), Number(nextVal.max_level || 1)),
          best_score: Math.max(Number(prevVal.best_score || 0), Number(nextVal.best_score || 0)),
          plays_count: Math.max(Number(prevVal.plays_count || 0), Number(nextVal.plays_count || 0)),
          last_played_at: Math.max(Number(prevVal.last_played_at || 0), Number(nextVal.last_played_at || 0)),
        };
      }
      await updateDoc(ref, {
        lastPlayedGame: clampStr(lastPlayedGame, 64),
        gameProgress: merged,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cloud_member_sync/${memberCode}`);
    return false;
  }
}

/* ==================== CROSS-DEVICE ZERO-PII CLOUD MEMBER VAULT ==================== */

export async function deriveMemberVaultKey(identifier: string, password: string): Promise<string | null> {
  const cleanId = String(identifier || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (cleanId.length < 3 || cleanPass.length < 4) return null;
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;

  const raw = new TextEncoder().encode(`roar-vault-v1:${cleanId}:${cleanPass}`);
  const digest = await crypto.subtle.digest('SHA-256', raw);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function upsertCloudMemberVault(params: {
  identifier: string;
  password: string;
  memberCode: string;
  displayName: string;
  role?: string;
  addOrderNumber?: string;
}): Promise<boolean> {
  const vaultKey = await deriveMemberVaultKey(params.identifier, params.password);
  if (!vaultKey) return false;
  const online = await testFirestoreConnection();
  if (!online) return false;

  const memberCode = safeId(params.memberCode, 'RC-MEM', 48);
  const displayName = clampStr(params.displayName || 'ROAR Member', 120);
  const role = params.role === 'b2b_partner' ? 'b2b_partner' : 'customer';
  const orderToAdd = params.addOrderNumber ? safeId(params.addOrderNumber, 'RC', 48) : '';

  try {
    const db = getFirebaseDb();
    const ref = doc(db, 'cloud_member_vault', vaultKey);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        vaultKey,
        memberCode,
        displayName,
        role,
        linkedOrderNumbers: orderToAdd ? [orderToAdd] : [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      const prevOrders = Array.isArray(existingData?.linkedOrderNumbers)
        ? existingData.linkedOrderNumbers.map((x: unknown) => clampStr(x, 48)).filter(Boolean)
        : [];
      const nextOrders =
        orderToAdd && !prevOrders.includes(orderToAdd)
          ? [orderToAdd, ...prevOrders].slice(0, 30)
          : prevOrders.slice(0, 30);
      await updateDoc(ref, {
        displayName,
        linkedOrderNumbers: nextOrders,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cloud_member_vault/${vaultKey.slice(0, 12)}...`);
    return false;
  }
}

export async function recoverCloudMemberByCredentials(
  identifier: string,
  password: string
): Promise<{
  memberCode: string;
  displayName: string;
  role: 'customer' | 'b2b_partner';
  tier: string;
  approvedWalletVnd: number;
  approvedPoints: number;
  lastPlayedGame: string;
  gameProgress: Record<string, Record<string, unknown>>;
  linkedOrders: Array<{
    order_number: string;
    order_status: string;
    payment_status: string;
    tracking_code: string;
    total: number;
    item_count: number;
    created_at: string;
    updated_at: string;
  }>;
} | null> {
  const vaultKey = await deriveMemberVaultKey(identifier, password);
  if (!vaultKey) return null;
  const online = await testFirestoreConnection();
  if (!online) return null;

  try {
    const db = getFirebaseDb();
    const snap = await getDoc(doc(db, 'cloud_member_vault', vaultKey));
    if (!snap.exists()) return null;
    const v = snap.data();
    const memberCode = String(v.memberCode || '');
    if (!memberCode) return null;

    const sync = await fetchCloudMemberSync(memberCode);
    const orderCodes: string[] = Array.isArray(v.linkedOrderNumbers)
      ? v.linkedOrderNumbers.slice(0, 12).map((x: unknown) => String(x || '')).filter(Boolean)
      : [];

    const tracked = await Promise.all(orderCodes.map((code) => lookupCloudOrderTracking(code)));
    const linkedOrders = tracked.filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      memberCode,
      displayName: String(v.displayName || 'ROAR Member'),
      role: v.role === 'b2b_partner' ? 'b2b_partner' : 'customer',
      tier: sync?.tier || 'ROAR Member',
      approvedWalletVnd: sync?.approvedWalletVnd ?? 0,
      approvedPoints: sync?.approvedPoints ?? 50,
      lastPlayedGame: sync?.lastPlayedGame || '',
      gameProgress: sync?.gameProgress || {},
      linkedOrders,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `cloud_member_vault/${vaultKey.slice(0, 12)}...`);
    return null;
  }
}

/* ==================== ADMIN-ONLY LIVE HYDRATION & APPROVALS ON VERCEL ==================== */

export interface AdminCloudHydrationData {
  inquiries: Array<Record<string, unknown>>;
  orders: Array<Record<string, unknown>>;
  walletTopups: Array<Record<string, unknown>>;
  memberSignups: Array<Record<string, unknown>>;
  memberSyncs: Array<Record<string, unknown>>;
  newsletter: Array<Record<string, unknown>>;
}

export async function hydrateAdminDataFromFirestore(): Promise<AdminCloudHydrationData | null> {
  const fbUser = getFirebaseAuth().currentUser;
  if (!isFirebaseAdminUser(fbUser)) return null;
  const online = await testFirestoreConnection();
  if (!online) return null;

  const db = getFirebaseDb();
  const safeList = async (colName: string, orderField = 'createdAt'): Promise<Array<Record<string, unknown>>> => {
    try {
      const snap = await getDocs(query(collection(db, colName), orderBy(orderField, 'desc'), limit(100)));
      return snap.docs.map((d) => ({ _docId: d.id, ...d.data() }));
    } catch {
      try {
        const snap = await getDocs(query(collection(db, colName), limit(100)));
        return snap.docs.map((d) => ({ _docId: d.id, ...d.data() }));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, colName);
        return [];
      }
    }
  };

  const [inquiries, orders, walletTopups, memberSignups, memberSyncs, newsletter] = await Promise.all([
    safeList('cloud_inquiries'),
    safeList('cloud_orders'),
    safeList('cloud_wallet_topups'),
    safeList('cloud_member_signups'),
    safeList('cloud_member_sync', 'updatedAt'),
    safeList('cloud_newsletter'),
  ]);

  return {
    inquiries,
    orders,
    walletTopups,
    memberSignups,
    memberSyncs,
    newsletter,
  };
}

export async function adminApproveCloudWalletTopup(params: {
  refCode: string;
  memberCode: string;
  status: 'approved' | 'rejected';
  newWalletVnd?: number;
  newPoints?: number;
  tier?: string;
  adminNote?: string;
}): Promise<boolean> {
  const fbUser = getFirebaseAuth().currentUser;
  if (!isFirebaseAdminUser(fbUser) || !fbUser) return false;
  const online = await testFirestoreConnection();
  if (!online) return false;

  const db = getFirebaseDb();
  const refCode = safeId(params.refCode, 'TOPUP', 48);
  const memberCode = safeId(params.memberCode, 'RC-MEM', 48);

  try {
    const topupRef = doc(db, 'cloud_wallet_topups', refCode);
    const snap = await getDoc(topupRef);
    if (snap.exists()) {
      await updateDoc(topupRef, {
        status: params.status,
        adminNote: clampStr(params.adminNote, 400),
        processedBy: clampStr(fbUser.email || fbUser.uid, 128),
        updatedAt: serverTimestamp(),
      });
    }

    if (params.status === 'approved' && memberCode.length >= 3) {
      const syncRef = doc(db, 'cloud_member_sync', memberCode);
      const syncSnap = await getDoc(syncRef);
      const safeBalance = clampInt(params.newWalletVnd ?? 0, 0, 1000000000);
      const safePoints = clampInt(params.newPoints ?? 0, 0, 100000000);
      if (!syncSnap.exists()) {
        await setDoc(syncRef, {
          memberCode,
          tier: clampStr(params.tier || 'ROAR Member', 40),
          approvedWalletVnd: safeBalance,
          approvedPoints: safePoints,
          lastPlayedGame: '',
          gameProgress: {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(syncRef, {
          tier: clampStr(params.tier || syncSnap.data()?.tier || 'ROAR Member', 40),
          approvedWalletVnd: safeBalance,
          approvedPoints: safePoints,
          updatedAt: serverTimestamp(),
        });
      }
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cloud_wallet_topups/${refCode}`);
    return false;
  }
}

export async function adminSyncCloudWalletBalance(params: {
  memberCode: string;
  walletBalanceVnd: number;
  points: number;
  tier?: string;
}): Promise<boolean> {
  const fbUser = getFirebaseAuth().currentUser;
  if (!isFirebaseAdminUser(fbUser)) return false;
  const online = await testFirestoreConnection();
  if (!online) return false;

  const memberCode = safeId(params.memberCode, 'RC-MEM', 48);
  try {
    const db = getFirebaseDb();
    const syncRef = doc(db, 'cloud_member_sync', memberCode);
    const snap = await getDoc(syncRef);
    const safeBalance = clampInt(params.walletBalanceVnd, 0, 1000000000);
    const safePoints = clampInt(params.points, 0, 100000000);
    if (!snap.exists()) {
      await setDoc(syncRef, {
        memberCode,
        tier: clampStr(params.tier || 'ROAR Member', 40),
        approvedWalletVnd: safeBalance,
        approvedPoints: safePoints,
        lastPlayedGame: '',
        gameProgress: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(syncRef, {
        tier: clampStr(params.tier || snap.data()?.tier || 'ROAR Member', 40),
        approvedWalletVnd: safeBalance,
        approvedPoints: safePoints,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cloud_member_sync/${memberCode}`);
    return false;
  }
}

export async function adminUpdateCloudOrderStatus(params: {
  orderNumber: string;
  orderStatus?: string;
  paymentStatus?: string;
  trackingCode?: string;
  notes?: string;
}): Promise<boolean> {
  const fbUser = getFirebaseAuth().currentUser;
  if (!isFirebaseAdminUser(fbUser)) return false;
  const online = await testFirestoreConnection();
  if (!online) return false;

  const orderNumber = safeId(params.orderNumber, 'RC', 48);
  try {
    const db = getFirebaseDb();
    const orderRef = doc(db, 'cloud_orders', orderNumber);
    const snap = await getDoc(orderRef);
    if (snap.exists()) {
      const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (params.orderStatus) updates.orderStatus = params.orderStatus;
      if (params.paymentStatus) updates.paymentStatus = params.paymentStatus;
      if (params.trackingCode !== undefined) updates.trackingCode = clampStr(params.trackingCode, 64);
      if (params.notes !== undefined) updates.notes = clampStr(params.notes, 800);
      await updateDoc(orderRef, updates);
    }

    const trackRef = doc(db, 'cloud_order_tracking', orderNumber);
    const trackSnap = await getDoc(trackRef);
    if (trackSnap.exists()) {
      const tUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (params.orderStatus) tUpdates.orderStatus = params.orderStatus;
      if (params.paymentStatus) tUpdates.paymentStatus = params.paymentStatus;
      if (params.trackingCode !== undefined) tUpdates.trackingCode = clampStr(params.trackingCode, 64);
      await updateDoc(trackRef, tUpdates);
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cloud_orders/${orderNumber}`);
    return false;
  }
}
