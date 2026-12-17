import { useState } from "react";
import { useTranslation } from "react-i18next";

type Day = { date: string; seconds: number };

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const weekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00`).getDay()];
const minutes = (s: number) => Math.round(s / 60);

/** Thời gian chơi 7 ngày: một chuỗi, một màu; chạm cột để xem số phút (thay cho tooltip trên cảm ứng). */
export function WeekChart({ week, limitMinutes }: { week: Day[]; limitMinutes: number | null }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(week.length - 1);
  const maxMinutes = Math.max(1, limitMinutes ?? 0, ...week.map((d) => minutes(d.seconds)));
  const total = week.reduce((sum, d) => sum + minutes(d.seconds), 0);
  const sel = week[selected];

  return (
    <figure className="week-chart">
      <figcaption>
        <span className="week-total">{t("parent.weekTotal", { count: total })}</span>
        <span className="week-selected" aria-live="polite">
          {sel && t("parent.dayValue", { day: weekday(sel.date), count: minutes(sel.seconds) })}
        </span>
      </figcaption>
      <div className="week-plot">
        {limitMinutes !== null && (
          <div className="week-limit" style={{ bottom: `${(limitMinutes / maxMinutes) * 100}%` }}>
            <span>{t("parent.limitLine", { count: limitMinutes })}</span>
          </div>
        )}
        {week.map((d, i) => (
          <button
            type="button"
            key={d.date}
            className={`week-bar-slot ${i === selected ? "selected" : ""}`}
            aria-label={t("parent.dayValue", { day: weekday(d.date), count: minutes(d.seconds) })}
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
          >
            <span className="week-bar" style={{ height: `${(minutes(d.seconds) / maxMinutes) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="week-axis" aria-hidden>
        {week.map((d) => (
          <span key={d.date}>{weekday(d.date)}</span>
        ))}
      </div>
    </figure>
  );
}
