/** Lịch tháng kiểu Việt Nam: tuần bắt đầu từ thứ Hai (0) tới Chủ nhật (6). Tính theo UTC nên không lệch múi giờ. */
export const WEEKDAYS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"] as const;
export const WEEKDAYS_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
/** Tiếng Anh (đảo Ngôn Từ), cũng tuần từ thứ Hai. */
export const WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const WEEKDAYS_SHORT_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
export const weekdayOf = (year: number, month: number, day: number) => (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
export const firstWeekday = (year: number, month: number) => weekdayOf(year, month, 1);

/** Ngày của thứ `weekday` đầu tiên (hoặc cuối cùng) trong tháng. */
export function findDay(year: number, month: number, weekday: number, last = false): number {
  if (!last) return 1 + ((weekday - firstWeekday(year, month) + 7) % 7);
  const end = daysInMonth(year, month);
  return end - ((weekdayOf(year, month, end) - weekday + 7) % 7);
}

/** "Ngày mai", "3 ngày nữa", "Một tuần nữa", "Hôm qua", "2 ngày trước"… */
export function shiftPhrase(by: number): string {
  const n = Math.abs(by);
  const weeks = n % 7 === 0 ? ["", "Một", "Hai", "Ba", "Bốn"][n / 7] : undefined;
  if (by > 0) return n === 1 ? "Ngày mai" : weeks ? `${weeks} tuần nữa` : `${n} ngày nữa`;
  return n === 1 ? "Hôm qua" : weeks ? `${weeks} tuần trước` : `${n} ngày trước`;
}
