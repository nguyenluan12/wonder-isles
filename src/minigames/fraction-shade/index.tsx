import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FractionShadePayloadSchema } from "../../content/payloads";
import type { FractionShadePayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Số phần cần tô để được num/den của hình chia `parts` phần bằng nhau. */
export const partsNeeded = (p: Pick<FractionShadePayload, "parts" | "num" | "den">) => (p.num * p.parts) / p.den;

/** Đường viền một miếng bánh: hình quạt thứ k trong n, tâm (50,50), bán kính 44. */
function slice(k: number, n: number): string {
  if (n === 1) return "M50 6 A44 44 0 1 1 49.99 6 Z";
  const a0 = (k / n) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
  const p = (a: number) => `${(50 + 44 * Math.cos(a)).toFixed(2)} ${(50 + 44 * Math.sin(a)).toFixed(2)}`;
  return `M50 50 L${p(a0)} A44 44 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
}

/**
 * Tô phân số: bánh tròn hoặc băng giấy chia `parts` phần bằng nhau; bé chạm để tô / bỏ tô từng phần rồi bấm "Xong".
 * Đúng khi số phần tô = num/den của cả hình (có thể `parts` là bội của `den`: tô 1/2 trên bánh 8 phần là 4 phần).
 * Sai: tô đúng bằng tử số trong khi hình có nhiều phần hơn mẫu số → `fraction.equivalent`; còn lại → `fraction.shade`.
 * Gợi ý bậc 3 làm nổi bật các phần còn phải tô (hoặc phải bỏ tô).
 */
function FractionShade({ item, hintLevel, onAnswer }: MiniGameProps<FractionShadePayload>) {
  const { t } = useTranslation();
  const { parts, num, den, shape } = item.payload;
  const need = partsNeeded(item.payload);
  const [shaded, setShaded] = useState<boolean[]>(() => Array<boolean>(parts).fill(false));
  const [solved, setSolved] = useState(false);
  const count = shaded.filter(Boolean).length;

  const toggle = (k: number) => {
    if (solved) return;
    playSfx("pop");
    setShaded((s) => s.map((v, i) => (i === k ? !v : v)));
  };
  const check = () => {
    if (count === need) {
      setSolved(true);
      onAnswer({ correct: true });
    } else onAnswer({ correct: false, errorTag: count === num && parts !== den ? "fraction.equivalent" : "fraction.shade" });
  };

  // Gợi ý bậc 3: còn thiếu thì sáng các phần chưa tô đầu tiên, thừa thì sáng các phần đã tô cuối cùng.
  const hinted = new Set<number>();
  if (hintLevel >= 3 && !solved) {
    const idx = shaded.map((v, i) => [v, i] as const);
    if (count < need) idx.filter(([v]) => !v).slice(0, need - count).forEach(([, i]) => hinted.add(i));
    else idx.filter(([v]) => v).slice(need - count).forEach(([, i]) => hinted.add(i));
  }
  const partProps = (k: number) => ({
    role: "button",
    tabIndex: solved ? -1 : 0,
    "aria-label": t("minigame.fractionPart", { k: k + 1 }),
    "aria-pressed": shaded[k],
    "aria-disabled": solved || undefined,
    "data-choice": "true",
    "data-shaded": shaded[k] ? "true" : undefined,
    "data-hint": hinted.has(k) ? "true" : undefined,
    className: "fs-part",
    onClick: () => toggle(k),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle(k);
      }
    },
  });

  return (
    <div className="minigame fraction-shade" data-need={need} data-count={count} data-solved={solved ? "true" : undefined}>
      <p className="fs-fraction" aria-hidden="true">
        <span>{num}</span>
        <span className="fs-bar" />
        <span>{den}</span>
      </p>
      {shape === "circle" ? (
        <svg className="fs-cake" viewBox="0 0 100 100" aria-label={t("minigame.fractionShape", { parts })}>
          {shaded.map((_, k) => (
            <path key={k} d={slice(k, parts)} {...partProps(k)} />
          ))}
        </svg>
      ) : (
        <svg className="fs-strip" viewBox={`0 0 ${parts * 40} 60`} aria-label={t("minigame.fractionShape", { parts })}>
          {shaded.map((_, k) => (
            <rect key={k} x={k * 40 + 1} y="1" width="38" height="58" rx="4" {...partProps(k)} />
          ))}
        </svg>
      )}
      <p className="fs-count" role="status">
        {t("minigame.fractionCount", { count, parts })}
      </p>
      <button type="button" className="btn btn-primary" disabled={count === 0 || solved} onClick={check}>
        {t("minigame.clockDone")}
      </button>
    </div>
  );
}

/** Hình tĩnh cho phiếu in: chỉ có đường chia phần, bé tô bằng bút màu. */
export function FractionSketch({ parts, shape }: Pick<FractionShadePayload, "parts" | "shape">) {
  return shape === "circle" ? (
    <svg className="fs-sketch fs-sketch-circle" viewBox="0 0 100 100" aria-hidden="true">
      {Array.from({ length: parts }, (_, k) => (
        <path key={k} d={slice(k, parts)} fill="#fff" stroke="#334155" strokeWidth="1.5" />
      ))}
    </svg>
  ) : (
    <svg className="fs-sketch" viewBox={`0 0 ${parts * 40} 60`} aria-hidden="true">
      {Array.from({ length: parts }, (_, k) => (
        <rect key={k} x={k * 40 + 1} y="1" width="38" height="58" fill="#fff" stroke="#334155" strokeWidth="2" />
      ))}
    </svg>
  );
}

export const fractionShadePlugin: MiniGamePlugin<FractionShadePayload> = {
  type: "fraction-shade",
  payloadSchema: FractionShadePayloadSchema,
  Component: FractionShade,
};
