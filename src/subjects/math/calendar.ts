import { daysInMonth, findDay, shiftPhrase, weekdayOf, WEEKDAYS } from "../../content/calendar";
import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu Xem giờ của Chồi/Tán (khi xin 1 câu) là "Xem lịch". */
export const CALENDAR_SHARE = 0.2;

/**
 * Chồi: ngày này là thứ mấy, hoặc đếm tới/lùi (mức 1–2 một ngày, mức 3 hai–ba ngày, mức 4+ tới một tuần).
 * Tán: thêm "thứ … đầu tiên / cuối cùng của tháng" và đếm hai tuần.
 */
export function calendarItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const year = randInt(rng, 2026, 2028);
  const month = randInt(rng, 1, 12);
  const end = daysInMonth(year, month);
  const base = { skillId, tier, difficulty: d, minigame: "calendar-read" as const, promptLang: "vi-VN" as const };
  const r = rng();
  if (tier === "tan" && r < 0.3) {
    const weekday = randInt(rng, 0, 6);
    const last = d >= 3 && rng() < 0.5;
    const day = findDay(year, month, weekday, last);
    return {
      ...base,
      id: `${skillId}:${tier}:cal:find:${year}-${month}:${weekday}:${last ? "last" : "first"}`,
      prompt: `${WEEKDAYS[weekday]} ${last ? "cuối cùng" : "đầu tiên"} của tháng ${month} là ngày nào? Chạm vào ngày đó trên lịch.`,
      hints: [
        `Tìm cột ${WEEKDAYS[weekday]} ở hàng trên cùng.`,
        last ? "Dò cột đó xuống tới ô có số cuối cùng." : "Dò cột đó xuống tới ô có số đầu tiên.",
        `Đó là ngày ${day}.`,
      ],
      payload: { year, month, ask: { kind: "find", weekday, ...(last ? { last: true } : {}) } },
    };
  }
  if (r < 0.6) {
    const n = tier === "choi" ? (d <= 2 ? 1 : d === 3 ? randInt(rng, 2, 3) : pick(rng, [3, 4, 5, 7])) : d <= 2 ? randInt(rng, 2, 5) : pick(rng, [7, 10, 14]);
    const by = rng() < 0.6 ? n : -n;
    const from = by > 0 ? randInt(rng, 1, end - by) : randInt(rng, 1 - by, end);
    const to = from + by;
    return {
      ...base,
      id: `${skillId}:${tier}:cal:shift:${year}-${month}:${from}:${by}`,
      prompt: `Hôm nay là ngày ${from}. ${shiftPhrase(by)} là ngày nào? Chạm vào ngày đó trên lịch.`,
      hints: [
        "Đặt ngón tay lên ngày hôm nay (ô viền xanh).",
        by > 0 ? `Nhảy tới ${n} ô — không đếm ô hôm nay.${n % 7 === 0 ? " Một tuần là 7 ngày: ngay ô bên dưới!" : ""}` : `Nhảy lùi ${n} ô — không đếm ô hôm nay.${n % 7 === 0 ? " Một tuần là 7 ngày: ngay ô bên trên!" : ""}`,
        `Đó là ngày ${to}.`,
      ],
      payload: { year, month, ask: { kind: "shift", from, by } },
    };
  }
  const day = randInt(rng, 1, end);
  return {
    ...base,
    id: `${skillId}:${tier}:cal:weekday:${year}-${month}:${day}`,
    prompt: `Xem lịch tháng ${month}: ngày ${day} là thứ mấy? Chạm vào tên thứ ở hàng trên cùng.`,
    hints: ["Tìm ô ngày có viền xanh.", "Dò thẳng lên hàng trên cùng để đọc thứ.", `Ngày ${day} là ${WEEKDAYS[weekdayOf(year, month, day)]}.`],
    payload: { year, month, ask: { kind: "weekday", day } },
  };
}
