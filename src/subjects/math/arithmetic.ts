/** Các chữ số, hàng đơn vị trước: 305 → [5, 0, 3]. */
export function digits(n: number): number[] {
  const out: number[] = [];
  let x = Math.abs(n);
  do {
    out.push(x % 10);
    x = Math.floor(x / 10);
  } while (x > 0);
  return out;
}

function columns(a: number, b: number): [number, number][] {
  const da = digits(a);
  const db = digits(b);
  const len = Math.max(da.length, db.length);
  return Array.from({ length: len }, (_, i) => [da[i] ?? 0, db[i] ?? 0]);
}

export function hasCarry(a: number, b: number): boolean {
  return columns(a, b).some(([x, y]) => x + y >= 10);
}

export function hasBorrow(a: number, b: number): boolean {
  return columns(a, b).some(([x, y]) => x < y);
}

/** Lỗi thường gặp: cộng từng hàng nhưng quên nhớ. */
export function addWithoutCarry(a: number, b: number): number {
  return columns(a, b).reduce((sum, [x, y], i) => sum + ((x + y) % 10) * 10 ** i, 0);
}

/** Lỗi thường gặp: mỗi hàng lấy số lớn trừ số bé thay vì mượn. */
export function subtractSmallerFromLarger(a: number, b: number): number {
  return columns(a, b).reduce((sum, [x, y], i) => sum + Math.abs(x - y) * 10 ** i, 0);
}
