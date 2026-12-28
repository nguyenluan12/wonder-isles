/** Tiền Việt Nam dùng chung: mệnh giá, cách trả đúng một số tiền bằng các tờ có trong ví. */

export const VN_NOTES = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000] as const;
export const MONEY_MAX = 500000;

/** "7.000 đồng" — dấu chấm ngăn nghìn như cách viết tiền ở Việt Nam. */
export const moneyText = (n: number) => `${n.toLocaleString("de-DE")} đồng`;

/**
 * Ít tờ nhất để trả đúng `price` với các mệnh giá `notes` (mỗi loại dùng bao nhiêu tờ cũng được), từ tờ lớn tới nhỏ.
 * Không trả được đúng thì `null`.
 */
export function payWith(price: number, notes: readonly number[]): number[] | null {
  const unit = 500;
  if (price <= 0 || price % unit !== 0 || price > MONEY_MAX) return null;
  const n = price / unit;
  const coins = notes.filter((v) => v % unit === 0).map((v) => v / unit);
  const best: (number | null)[] = [0, ...Array<number | null>(n).fill(null)];
  const last: number[] = Array(n + 1).fill(0);
  for (let a = 1; a <= n; a++) {
    for (const c of coins) {
      const prev = a - c >= 0 ? best[a - c] : null;
      if (prev !== null && prev !== undefined && (best[a] === null || prev + 1 < best[a]!)) {
        best[a] = prev + 1;
        last[a] = c;
      }
    }
  }
  if (best[n] === null) return null;
  const out: number[] = [];
  for (let a = n; a > 0; a -= last[a]!) out.push(last[a]! * unit);
  return out.sort((x, y) => y - x);
}

/** Tờ tiền in trên phiếu "khoanh tiền để trả": mỗi loại trong ví ít nhất 2 tờ, đủ cho cách trả ít tờ nhất; từ nhỏ tới lớn. */
export function sheetNotes(price: number, notes: readonly number[]): number[] {
  const plan = payWith(price, notes) ?? [];
  return [...notes].sort((a, b) => a - b).flatMap((v) => Array<number>(Math.max(2, plan.filter((x) => x === v).length)).fill(v));
}
