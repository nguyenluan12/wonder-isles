/** Buổi trong ngày theo giờ máy — bản đồ đổi màu trời, buổi tối thú nhắc đi ngủ sớm. */
export type DayPart = "morning" | "day" | "evening" | "night";

export function dayPart(date: Date): DayPart {
  const h = date.getHours();
  if (h >= 5 && h < 10) return "morning";
  if (h >= 10 && h < 17) return "day";
  if (h >= 17 && h < 19) return "evening";
  return "night";
}
