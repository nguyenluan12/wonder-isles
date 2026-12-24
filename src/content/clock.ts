/** Dùng chung cho câu "Chỉnh đồng hồ" (kiểu chơi clock-set): bộ sinh Toán và Xưởng câu hỏi. */

export type ClockTime = { hour: number; minute: number };

export const clockText = ({ hour, minute }: ClockTime) => `${hour} giờ${minute ? ` ${minute} phút` : ""}`;
export const clockPrompt = (t: ClockTime) => `Chỉnh đồng hồ chỉ ${clockText(t)}.`;
/** Số trên mặt đồng hồ kim dài chỉ vào (0 phút → số 12). */
export const minuteMark = (minute: number) => minute / 5 || 12;
export const clockOk = (t: ClockTime | undefined): t is ClockTime =>
  !!t && Number.isInteger(t.hour) && t.hour >= 1 && t.hour <= 12 && Number.isInteger(t.minute) && t.minute >= 0 && t.minute <= 55 && t.minute % 5 === 0;

/** Ba bậc gợi ý: `both` = bé đặt cả hai kim; không thì kim dài đứng sẵn, chỉ đặt kim ngắn. */
export function clockHints({ hour, minute }: ClockTime, both: boolean): [string, string, string] {
  const mark = minuteMark(minute);
  return both
    ? ["Kim ngắn chỉ giờ, kim dài chỉ phút. Chọn kim rồi chạm vào số.", `Kim dài: mỗi số là 5 phút — ${minute} phút là số ${mark}.`, `Kim ngắn chạm số ${hour}, kim dài chạm số ${mark}.`]
    : [
        "Kim ngắn chỉ giờ — chạm vào một số để đặt kim ngắn.",
        minute ? "Kim ngắn nhích qua số giờ một chút — chạm vào số giờ đã qua." : "Kim dài đã chỉ số 12 rồi, chỉ cần đặt kim ngắn.",
        `Chạm vào số ${hour}.`,
      ];
}
