const pad = (n: number) => String(n).padStart(2, "0");

/** Khóa ngày theo giờ địa phương, vd. "2026-01-05". */
export function dateKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isOverLimit(secondsToday: number, limitMinutes: number | null): boolean {
  return limitMinutes !== null && secondsToday >= limitMinutes * 60;
}

/** Khóa ngày của `n` ngày gần nhất, cũ → mới, kết thúc ở hôm nay. */
export function lastNDays(now: number, n: number): string[] {
  const d = new Date(now);
  return Array.from({ length: n }, (_, i) => dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1 - i), 12).getTime()));
}

/** Khóa phụ đếm riêng thời gian ở khu nhà trong ngày (vẫn cộng vào tổng của ngày). */
export const homeTimeKey = (date: string) => `${date}:home`;
