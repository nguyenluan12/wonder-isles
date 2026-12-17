/**
 * Ví vỏ sò dạng sổ cái: mỗi khoản thu/chi có id riêng, số dư = tổng thu − tổng chi.
 * Gộp giữa các thiết bị = hợp theo id (giao hoán, lũy đẳng) nên không bao giờ mất vỏ hay đồ đã mua.
 * Khóa vật phẩm có tiền tố theo nơi bán: "acc:<id>" (phụ kiện), "home:<id>" (đồ nhà), "house:<cấp>" (nâng cấp nhà).
 */
export type Earning = { amount: number; reason: string; at: number };
export type Purchase = { item: string; price: number; at: number };
export type Ledger = { earned: Record<string, Earning>; spent: Record<string, Purchase> };

export const EMPTY_LEDGER: Ledger = { earned: {}, spent: {} };

export function balance(l: Ledger): number {
  let total = 0;
  for (const e of Object.values(l.earned)) total += e.amount;
  for (const s of Object.values(l.spent)) total -= s.price;
  return total;
}

export function earn(l: Ledger, id: string, amount: number, reason: string, at: number): Ledger {
  if (amount <= 0 || l.earned[id]) return l;
  return { ...l, earned: { ...l.earned, [id]: { amount, reason, at } } };
}

export type SpendError = "not-enough-shells";

export function spend(l: Ledger, id: string, item: string, price: number, at: number): { ok: true; ledger: Ledger } | { ok: false; error: SpendError } {
  if (balance(l) < price) return { ok: false, error: "not-enough-shells" };
  return { ok: true, ledger: { ...l, spent: { ...l.spent, [id]: { item, price, at } } } };
}

/** Số lần đã mua một món (đồ nhà có thể mua nhiều cái). */
export function countOwned(l: Ledger, item: string): number {
  let n = 0;
  for (const s of Object.values(l.spent)) if (s.item === item) n++;
  return n;
}

/** Chọn tất định khi hai bản ghi cùng id khác nhau (hiếm: chỉ xảy ra với id "legacy"). */
function pick<T>(x: T, y: T): T {
  return JSON.stringify(x) >= JSON.stringify(y) ? x : y;
}

function union<T>(a: Record<string, T>, b: Record<string, T>, choose: (x: T, y: T) => T = pick): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    out[k] = k in a && k in b ? choose(a[k], b[k]) : (a[k] ?? b[k]);
  }
  return out;
}

/** Cùng id thu khác số (vd. "legacy" chuyển trên hai máy lệch nhau): lấy khoản lớn hơn — không làm bé mất vỏ. */
const pickEarning = (x: Earning, y: Earning): Earning => (x.amount !== y.amount ? (x.amount > y.amount ? x : y) : pick(x, y));

export function mergeLedger(a: Ledger, b: Ledger): Ledger {
  return { earned: union(a.earned, b.earned, pickEarning), spent: union(a.spent, b.spent) };
}

/** Tổng thu theo nguồn (cho báo cáo phụ huynh). */
export function earnedByReason(l: Ledger): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of Object.values(l.earned)) out[e.reason] = (out[e.reason] ?? 0) + e.amount;
  return out;
}

export function totalSpent(l: Ledger): number {
  let n = 0;
  for (const s of Object.values(l.spent)) n += s.price;
  return n;
}
