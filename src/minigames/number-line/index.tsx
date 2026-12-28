import { motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NumberLinePayloadSchema } from "../../content/payloads";
import type { NumberLinePayload } from "../../content/types";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Tia số: các vạch cách đều từ `min` tới `max` (mỗi vạch `step`), chỉ vạch là bội của `labelEvery` có ghi số.
 * Bé chạm vạch của số `target`. Vạch sai bị khóa và hiện số của nó (lệch một vạch → `numberline.off-by-one`,
 * xa hơn → `numberline.place`). Gợi ý bậc 2 khóa các vạch ngoài đoạn giữa hai số đã ghi bao quanh đáp án; bậc 3 làm nổi bật vạch đúng.
 */
export function NumberLine({ item, hintLevel, onAnswer }: Pick<MiniGameProps<NumberLinePayload>, "item" | "hintLevel" | "onAnswer">) {
  const { t } = useTranslation();
  const { min, max, step, labelEvery, target } = item.payload;
  const values = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, k) => min + k * step);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const lo = Math.floor(target / labelEvery) * labelEvery;
  const hi = Math.min(max, lo + labelEvery);
  const labelled = (v: number) => v === min || v === max || v % labelEvery === 0;

  const tap = (v: number) => {
    if (solved || wrong.includes(v)) return;
    if (v === target) {
      setSolved(true);
      onAnswer({ correct: true });
      return;
    }
    setWrong((w) => [...w, v]);
    onAnswer({ correct: false, errorTag: Math.abs(v - target) === step ? "numberline.off-by-one" : "numberline.place" });
  };

  return (
    <div className="minigame number-line">
      <div className="nl-track" role="group" aria-label={t("minigame.numberLine")}>
        <div className="nl-axis" aria-hidden="true" />
        {values.map((v, k) => {
          const pos = (k / (values.length - 1)) * 100;
          const isWrong = wrong.includes(v);
          const outside = hintLevel >= 2 && (v < lo || v > hi);
          const show = labelled(v) || isWrong || (solved && v === target);
          return (
            <button
              key={v}
              type="button"
              className="nl-tick"
              style={{ left: `${pos}%` }}
              data-choice="true"
              data-value={v}
              data-wrong={isWrong ? "true" : undefined}
              data-outside={outside && !solved ? "true" : undefined}
              data-solved={solved && v === target ? "true" : undefined}
              data-hint={hintLevel >= 3 && v === target ? "true" : undefined}
              disabled={isWrong || outside || solved}
              aria-label={labelled(v) ? t("minigame.tickNumber", { n: v }) : t("minigame.tick", { k: k + 1 })}
              onClick={() => tap(v)}
            >
              <span className="nl-mark" aria-hidden="true" />
              {show && <span className="nl-label">{v}</span>}
              {solved && v === target && (
                <motion.span className="nl-star" initial={{ scale: 0, y: 6 }} animate={{ scale: 1, y: 0 }} aria-hidden="true">
                  ⭐
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tia số tĩnh cho phiếu in: vạch, số ghi sẵn, không có đáp án. */
export function NumberLineSketch({ min, max, step, labelEvery, blank }: Omit<NumberLinePayload, "target"> & { blank?: number }) {
  const n = Math.round((max - min) / step);
  const x = (k: number) => 12 + (k / n) * 296;
  return (
    <svg className="nl-sketch" viewBox={`0 0 330 ${blank === undefined ? 46 : 60}`} aria-hidden="true">
      <line x1="4" y1="16" x2="322" y2="16" stroke="#334155" strokeWidth="2" />
      <path d="M322 11 L330 16 L322 21 Z" fill="#334155" />
      {Array.from({ length: n + 1 }, (_, k) => {
        const v = min + k * step;
        return (
          <g key={k}>
            <line x1={x(k)} y1="9" x2={x(k)} y2="23" stroke="#334155" strokeWidth="2" />
            {v === blank && <rect className="nl-blank" x={x(k) - 15} y="28" width="30" height="24" rx="3" fill="#fff" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 2" />}
            {v !== blank && (k === 0 || k === n || v % labelEvery === 0) && (
              <text x={x(k)} y="40" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                {v}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const numberLinePlugin: MiniGamePlugin<NumberLinePayload> = {
  type: "number-line",
  payloadSchema: NumberLinePayloadSchema,
  Component: NumberLine,
};
