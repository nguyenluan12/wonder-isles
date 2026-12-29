import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { chartSkipAnswers, HundredChartPayloadSchema } from "../../content/payloads";
import type { HundredChartPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm ô vừa điền trước khi chấm đúng. */
export const CHART_FINISH_MS = 700;

type Tag = "chart.tens" | "chart.ones" | "chart.place" | "chart.skip";

/** Nhầm khi chạm ô `n` thay vì `target`: cùng cột (lệch hàng) → chục; cùng hàng → đơn vị. */
function findTag(n: number, target: number): Tag {
  if ((n - target) % 10 === 0) return "chart.tens";
  if (Math.floor((n - 1) / 10) === Math.floor((target - 1) / 10)) return "chart.ones";
  return "chart.place";
}

/**
 * Bảng số (bảng 100). `find`: các số hiện sẵn, vài ô trống — bé chạm ô trống của `target` (lệch hàng → `chart.tens`,
 * lệch trong hàng → `chart.ones`, khác → `chart.place`); gợi ý 2 làm sáng hàng, 3 làm sáng ô. `skip`: chạm để tô mọi số
 * đếm thêm `step` từ `start`, rồi "Xong" (sai → `chart.skip`, sửa tiếp được); gợi ý 2 tô sẵn hai số đầu, 3 làm sáng số kế.
 */
function HundredChart({ item, hintLevel, onAnswer }: MiniGameProps<HundredChartPayload>) {
  const { t } = useTranslation();
  const p = item.payload;
  const numbers = Array.from({ length: p.rows * 10 }, (_, i) => p.from + i);
  const answers = p.skip ? chartSkipAnswers({ ...p, skip: p.skip }) : [];
  const given = hintLevel >= 2 ? answers.slice(0, 2) : [];
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [filled, setFilled] = useState(false);
  const [oops, setOops] = useState<{ n?: number; tag: Tag } | null>(null);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;

  useEffect(() => {
    if (!filled) return;
    const id = setTimeout(() => answer.current({ correct: true }), CHART_FINISH_MS);
    return () => clearTimeout(id);
  }, [filled]);

  const isMarked = (n: number) => marked.has(n) || given.includes(n);
  const nextHint = hintLevel >= 3 ? (p.find ? p.find.target : answers.find((n) => !isMarked(n))) : undefined;
  const hintRow = hintLevel >= 2 && p.find ? Math.floor((p.find.target - 1) / 10) : undefined;

  const tapGap = (n: number) => {
    if (filled || !p.find) return;
    if (n === p.find.target) {
      playSfx("pop");
      setOops(null);
      setFilled(true);
      return;
    }
    const tag = findTag(n, p.find.target);
    setOops({ n, tag });
    onAnswer({ correct: false, errorTag: tag });
  };
  const toggle = (n: number) => {
    if (given.includes(n)) return;
    playSfx("tap");
    setOops(null);
    setMarked((m) => {
      const next = new Set(m);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };
  const done = () => {
    const chosen = numbers.filter(isMarked);
    if (chosen.length === answers.length && answers.every(isMarked)) {
      playSfx("star");
      onAnswer({ correct: true });
      return;
    }
    setOops({ tag: "chart.skip" });
    onAnswer({ correct: false, errorTag: "chart.skip" });
  };

  return (
    <div className="minigame hundred-chart" data-solved={filled ? "true" : undefined} data-target={p.find?.target}>
      <div className="hc-grid" role="group" aria-label={t("minigame.chartLabel", { from: p.from, to: p.from + p.rows * 10 - 1 })}>
        {numbers.map((n, i) => {
          const row = Math.floor((n - 1) / 10);
          const common = {
            "data-cell": n,
            "data-row-hint": hintRow === row ? "true" : undefined,
            "data-hint": nextHint === n ? "true" : undefined,
          };
          const lit = nextHint === n ? " hint-glow" : "";
          if (p.find) {
            if (!p.find.blanks.includes(n)) return <span key={n} className="hc-cell" {...common}>{n}</span>;
            const showN = filled && n === p.find.target;
            return (
              <button
                key={n}
                type="button"
                className={`hc-cell hc-gap${lit}`}
                {...common}
                data-filled={showN ? "true" : undefined}
                data-shaking={oops?.n === n ? "true" : undefined}
                aria-label={showN ? String(n) : t("minigame.chartBlank", { r: Math.floor(i / 10) + 1, c: (i % 10) + 1 })}
                disabled={filled}
                onClick={() => tapGap(n)}
              >
                {showN ? n : ""}
              </button>
            );
          }
          return (
            <button
              key={n}
              type="button"
              className={`hc-cell hc-toggle${lit}`}
              {...common}
              data-answer={answers.includes(n) ? "true" : undefined}
              aria-pressed={isMarked(n)}
              onClick={() => toggle(n)}
            >
              {n}
            </button>
          );
        })}
      </div>
      {oops && (
        <p className="lab-result" role="status">
          {t(`minigame.chartOops_${oops.tag.slice(6)}`)}
        </p>
      )}
      {p.skip && (
        <button type="button" className="btn btn-primary" onClick={done}>
          {t("minigame.clockDone")}
        </button>
      )}
    </div>
  );
}

export const hundredChartPlugin: MiniGamePlugin<HundredChartPayload> = {
  type: "hundred-chart",
  payloadSchema: HundredChartPayloadSchema,
  Component: HundredChart,
};
