import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GridCopyPayloadSchema } from "../../content/payloads";
import type { GridCopyPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm hình đúng trước khi chấm. */
export const GC_MS = 800;

const key = (r: number, c: number) => `${r},${c}`;

/**
 * Vẽ theo mẫu. Thường: lưới mẫu (hình, không bấm được) cạnh lưới trống — bé chạm ô để tô/bỏ tô cho giống mẫu.
 * `mirror`: một lưới, trục dọc ở giữa; nửa trái là mẫu (khóa), bé tô nửa phải đối xứng qua trục.
 * "Xong": đúng thì chấm đúng sau `GC_MS`; sai → `grid.copy` / `grid.mirror` (giữ nguyên để sửa).
 * Gợi ý bậc 3: sáng một ô cần sửa (thiếu hoặc thừa). `data-next="r,c"` cho E2E (trống khi đã khớp).
 */
function GridCopy({ item, hintLevel, onAnswer }: MiniGameProps<GridCopyPayload>) {
  const { t } = useTranslation();
  const { cols, rows, cells, mirror, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const model = new Set(cells.map(([r, c]) => key(r, c)));
  const target = new Set(cells.map(([r, c]) => (mirror ? key(r, cols - 1 - c) : key(r, c))));
  const [on, setOn] = useState<Set<string>>(() => new Set());
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), GC_MS);
    return () => clearTimeout(id);
  }, [done]);

  const all = Array.from({ length: rows * cols }, (_, i) => key(Math.floor(i / cols), i % cols));
  const next = all.find((k) => target.has(k) !== on.has(k));
  const toggle = (k: string) => {
    if (done) return;
    playSfx("pop");
    setOn((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  };
  const check = () => {
    if (done) return;
    if (next === undefined) setDone(true);
    else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: mirror ? "grid.mirror" : "grid.copy" });
    }
  };

  const yours = (
    <div
      className="gc-grid"
      data-mirror={mirror ? "true" : undefined}
      role="group"
      aria-label={t(`minigame.gcYours${en}`)}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {all.map((k, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const fixed = !!mirror && c < cols / 2;
        const filled = fixed ? model.has(k) : on.has(k);
        return (
          <button
            key={k}
            type="button"
            className="gc-cell"
            aria-label={t(`minigame.gcCell${en}`, { r: r + 1, c: c + 1 })}
            aria-pressed={fixed ? undefined : on.has(k)}
            data-model={fixed && model.has(k) ? "true" : undefined}
            data-on={filled ? "true" : undefined}
            data-hint={hintLevel >= 3 && !done && k === next ? "true" : undefined}
            disabled={fixed || done}
            onClick={() => toggle(k)}
          />
        );
      })}
    </div>
  );

  return (
    <div className="minigame grid-copy" data-done={done ? "true" : undefined} data-next={next ?? ""}>
      <div className="gc-boards">
        {!mirror && (
          <div className="gc-grid gc-model" role="img" aria-label={t(`minigame.gcModel${en}`)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {all.map((k) => (
              <span key={k} className="gc-cell" data-on={model.has(k) ? "true" : undefined} data-testid={model.has(k) ? "gc-on" : undefined} />
            ))}
          </div>
        )}
        {yours}
      </div>
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const gridCopyPlugin: MiniGamePlugin<GridCopyPayload> = {
  type: "grid-copy",
  payloadSchema: GridCopyPayloadSchema,
  Component: GridCopy,
};
