import { useState } from "react";
import { useTranslation } from "react-i18next";
import { areaRects, measureCells } from "../../content/area";
import { AreaGridPayloadSchema } from "../../content/payloads";
import type { AreaGridPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Lưới diện tích: chạm ô để tô / bỏ tô; dòng trạng thái đếm diện tích (số ô) và chu vi (số cạnh ở rìa). Xong: phải
 * đúng diện tích (`area.count`), là một hình chữ nhật đặc (`area.shape`) và — nếu đề có — đúng chu vi (`area.perimeter`).
 * Gợi ý bậc 3 làm sáng một hình chữ nhật đúng ở góc trên bên trái.
 */
function AreaGrid({ item, hintLevel, onAnswer }: MiniGameProps<AreaGridPayload>) {
  const { t } = useTranslation();
  const { cols, rows, area, perimeter } = item.payload;
  const [cells, setCells] = useState<Set<string>>(() => new Set());
  const [solved, setSolved] = useState(false);
  const m = measureCells(cells);
  const [hw, hh] = areaRects(cols, rows, area, perimeter)[0] ?? [0, 0];

  const tap = (key: string) => {
    if (solved) return;
    playSfx("pop");
    setCells((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  };
  const done = () => {
    if (solved) return;
    let tag: string | null = null;
    if (m.area !== area) tag = "area.count";
    else if (!m.rectangle) tag = "area.shape";
    else if (perimeter !== undefined && m.perimeter !== perimeter) tag = "area.perimeter";
    if (tag) {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: tag });
      return;
    }
    setSolved(true);
    onAnswer({ correct: true });
  };

  return (
    <div className="minigame area-grid" data-solved={solved ? "true" : undefined} data-answer={`${hw}x${hh}`}>
      <div className="ag-grid" role="group" aria-label={t("minigame.areaGrid")} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const key = `${r + 1}-${c + 1}`;
            return (
              <button
                key={key}
                type="button"
                className="ag-cell"
                aria-label={t("minigame.areaCell", { r: r + 1, c: c + 1 })}
                aria-pressed={cells.has(key)}
                data-hint={hintLevel >= 3 && r < hh && c < hw ? "true" : undefined}
                disabled={solved}
                onClick={() => tap(key)}
              />
            );
          }),
        )}
      </div>
      <p className="ag-readout" role="status">
        {t("minigame.areaNow", { n: m.area })}
        {perimeter !== undefined && <> · {t("minigame.perimeterNow", { n: m.perimeter })}</>}
      </p>
      <button type="button" className="btn btn-primary" disabled={solved || cells.size === 0} onClick={done}>
        {t("minigame.clockDone")}
      </button>
    </div>
  );
}

export const areaGridPlugin: MiniGamePlugin<AreaGridPayload> = {
  type: "area-grid",
  payloadSchema: AreaGridPayloadSchema,
  Component: AreaGrid,
};
