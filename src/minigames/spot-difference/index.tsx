import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpotDifferencePayloadSchema } from "../../content/payloads";
import type { SpotDifferencePayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem các vòng tròn đã tìm trước khi chấm. */
export const SPOT_MS = 900;

/**
 * Tìm điểm khác nhau: hai tranh lưới `cols × rows` (mỗi ô một hình hoặc trống). Bé chạm ô ở tranh bên phải: ô khác tranh
 * trái → khoanh tròn ở cả hai tranh; ô giống → `spot.miss`. Tìm hết thì chấm đúng sau `SPOT_MS`. Gợi ý bậc 3 làm sáng một
 * chỗ khác chưa tìm.
 */
function SpotDifference({ item, hintLevel, onAnswer }: MiniGameProps<SpotDifferencePayload>) {
  const { t } = useTranslation();
  const { cols, left, right, lang, glyphs } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const diffs = left.flatMap((a, k) => (a !== right[k] ? [k] : []));
  const [found, setFound] = useState<number[]>([]);
  const done = found.length === diffs.length;
  const left1 = diffs.length - found.length === 1;
  const hintAt = hintLevel >= 3 ? diffs.find((k) => !found.includes(k)) : undefined;
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), SPOT_MS);
    return () => clearTimeout(id);
  }, [done]);

  const tap = (k: number) => {
    if (done || found.includes(k)) return;
    if (diffs.includes(k)) {
      playSfx("pop");
      setFound((f) => [...f, k]);
    } else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "spot.miss" });
    }
  };

  const panel = (cells: (string | null)[], side: "left" | "right") => (
    <div className="sd-panel" role="group" aria-label={t(side === "left" ? `minigame.spotLeft${en}` : `minigame.spotRight${en}`)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {cells.map((a, k) => {
        const pic = a ? (
          glyphs ? (
            <span className="sd-glyph" lang="vi">
              {a}
            </span>
          ) : (
            <Asset k={a} size="md" decorative />
          )
        ) : null;
        const mark = found.includes(k) ? "true" : undefined;
        return side === "right" ? (
          <button
            key={k}
            type="button"
            className="sd-cell"
            aria-label={t(`minigame.spotCell${en}`, { n: k + 1 })}
            data-found={mark}
            data-hint={k === hintAt ? "true" : undefined}
            disabled={done || !!mark}
            onClick={() => tap(k)}
          >
            {pic}
          </button>
        ) : (
          <span key={k} className="sd-cell" data-found={mark} aria-hidden="true">
            {pic}
          </span>
        );
      })}
    </div>
  );

  return (
    <div className="minigame spot-difference" data-done={done ? "true" : undefined}>
      <p className="sd-left-count" role="status">
        {done ? t(`minigame.spotAll${en}`) : t(`minigame.spotLeftCount${en}${en && left1 ? "One" : ""}`, { n: diffs.length - found.length })}
      </p>
      <div className="sd-pics">
        {panel(left, "left")}
        {panel(right, "right")}
      </div>
    </div>
  );
}

export const spotDifferencePlugin: MiniGamePlugin<SpotDifferencePayload> = {
  type: "spot-difference",
  payloadSchema: SpotDifferencePayloadSchema,
  Component: SpotDifference,
};
