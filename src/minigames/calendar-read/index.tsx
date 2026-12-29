import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { daysInMonth, findDay, firstWeekday, MONTHS_EN, weekdayOf, WEEKDAYS, WEEKDAYS_EN, WEEKDAYS_SHORT, WEEKDAYS_SHORT_EN } from "../../content/calendar";
import { CalendarReadPayloadSchema } from "../../content/payloads";
import type { CalendarReadPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem đáp án đúng sáng xanh trước khi chấm. */
export const CAL_MS = 800;

/**
 * Xem lịch: tờ lịch một tháng (tuần từ thứ Hai). `weekday` — ngày `day` có viền, bé chạm tên thứ ở hàng đầu;
 * `shift` — ngày `from` có viền xanh ("hôm nay"), bé chạm ngày cách đó `by` ngày; `find` — bé chạm thứ … đầu tiên
 * (hoặc cuối cùng) của tháng. Lỗi: lệch một ngày `calendar.off-by-one`, đếm ngược chiều `calendar.direction`, đúng thứ
 * nhưng sai tuần `calendar.nth`, còn lại `calendar.weekday` / `calendar.shift`. Nút sai bị khóa; đúng → sáng xanh rồi chấm.
 */
function CalendarRead({ item, hintLevel, onAnswer }: MiniGameProps<CalendarReadPayload>) {
  const { t } = useTranslation();
  const { year, month, ask, lang } = item.payload;
  const en = lang === "en-US";
  const names = en ? WEEKDAYS_EN : WEEKDAYS;
  const shorts = en ? WEEKDAYS_SHORT_EN : WEEKDAYS_SHORT;
  const title = en ? `${MONTHS_EN[month - 1]} ${year}` : t("minigame.calTitle", { month, year });
  const days = daysInMonth(year, month);
  const lead = firstWeekday(year, month);
  const answerDay = ask.kind === "shift" ? ask.from + ask.by : ask.kind === "find" ? findDay(year, month, ask.weekday, ask.last) : null;
  const answerWeekday = ask.kind === "weekday" ? weekdayOf(year, month, ask.day) : null;
  const marked = ask.kind === "weekday" ? ask.day : ask.kind === "shift" ? ask.from : null;
  const [tried, setTried] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), CAL_MS);
    return () => clearTimeout(id);
  }, [done]);

  const miss = (key: string, errorTag: string) => {
    playSfx("boing");
    setTried((x) => [...x, key]);
    onAnswer({ correct: false, errorTag });
  };
  const hit = () => {
    playSfx("pop");
    setDone(true);
  };
  const pickWeekday = (w: number) => {
    if (done || answerWeekday === null || tried.includes(`w${w}`)) return;
    if (w === answerWeekday) hit();
    else miss(`w${w}`, Math.abs(w - answerWeekday) === 1 || Math.abs(w - answerWeekday) === 6 ? "calendar.off-by-one" : "calendar.weekday");
  };
  const pickDay = (d: number) => {
    if (done || answerDay === null || tried.includes(`d${d}`)) return;
    if (d === answerDay) return hit();
    if (ask.kind === "shift") miss(`d${d}`, d === ask.from - ask.by ? "calendar.direction" : Math.abs(d - answerDay) === 1 ? "calendar.off-by-one" : "calendar.shift");
    else if (ask.kind === "find") miss(`d${d}`, weekdayOf(year, month, d) === ask.weekday ? "calendar.nth" : "calendar.weekday");
  };

  const tapDays = ask.kind !== "weekday";
  return (
    <div className="minigame calendar-read" data-done={done ? "true" : undefined}>
      <div className="cal-sheet">
        <p className="cal-title">{title}</p>
        <div className="cal-grid" role="group" aria-label={title}>
          {shorts.map((w, i) =>
            ask.kind === "weekday" ? (
              <button
                key={w}
                type="button"
                className="cal-head"
                aria-label={names[i]}
                data-sunday={i === 6 ? "true" : undefined}
                data-hint={hintLevel >= 3 && i === answerWeekday ? "true" : undefined}
                data-right={done && i === answerWeekday ? "true" : undefined}
                data-tried={tried.includes(`w${i}`) ? "true" : undefined}
                disabled={done || tried.includes(`w${i}`)}
                onClick={() => pickWeekday(i)}
              >
                {w}
              </button>
            ) : (
              <span key={w} className="cal-head" data-sunday={i === 6 ? "true" : undefined} title={names[i]}>
                {w}
              </span>
            ),
          )}
          {Array.from({ length: lead }, (_, k) => (
            <span key={`b${k}`} className="cal-blank" aria-hidden="true" />
          ))}
          {Array.from({ length: days }, (_, k) => {
            const d = k + 1;
            const common = {
              className: "cal-day",
              "data-sunday": (lead + k) % 7 === 6 ? "true" : undefined,
              "data-marked": d === marked ? "true" : undefined,
            };
            return tapDays ? (
              <button
                key={d}
                type="button"
                {...common}
                aria-label={en ? `${MONTHS_EN[month - 1]} ${d}` : t("minigame.calDay", { day: d })}
                data-hint={hintLevel >= 3 && d === answerDay ? "true" : undefined}
                data-right={done && d === answerDay ? "true" : undefined}
                data-tried={tried.includes(`d${d}`) ? "true" : undefined}
                disabled={done || tried.includes(`d${d}`)}
                onClick={() => pickDay(d)}
              >
                {d}
              </button>
            ) : (
              <span key={d} {...common}>
                {d}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const calendarReadPlugin: MiniGamePlugin<CalendarReadPayload> = {
  type: "calendar-read",
  payloadSchema: CalendarReadPayloadSchema,
  Component: CalendarRead,
};
