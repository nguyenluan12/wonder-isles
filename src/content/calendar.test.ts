import { describe, expect, it } from "vitest";
import { daysInMonth, findDay, firstWeekday, weekdayOf, WEEKDAYS } from "./calendar";

describe("calendar", () => {
  it("knows month lengths, leap years included", () => {
    expect(daysInMonth(2027, 1)).toBe(31);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 4)).toBe(30);
  });

  it("counts weekdays from Monday (0) to Sunday (6)", () => {
    // 1/1/2027 là thứ Sáu; 29/12/2026 là thứ Ba.
    expect(firstWeekday(2027, 1)).toBe(4);
    expect(weekdayOf(2026, 12, 29)).toBe(1);
    expect(WEEKDAYS[weekdayOf(2026, 12, 29)]).toBe("Thứ Ba");
    expect(WEEKDAYS[6]).toBe("Chủ nhật");
  });

  it("finds the first or last given weekday of a month", () => {
    expect(findDay(2027, 1, 0)).toBe(4); // thứ Hai đầu tiên của tháng 1/2027
    expect(findDay(2027, 1, 6, true)).toBe(31); // Chủ nhật cuối cùng
  });
});
