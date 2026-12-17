const pad = (n: number) => String(n).padStart(2, "0");

/** Khóa ngày theo giờ địa phương, vd. "2026-01-05". */
export function dateKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isOverLimit(secondsToday: number, limitMinutes: number | null): boolean {
  return limitMinutes !== null && secondsToday >= limitMinutes * 60;
}
