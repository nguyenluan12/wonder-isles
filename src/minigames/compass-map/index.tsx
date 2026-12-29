import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ALL_DIRS, DIRS, directionOf, opposite, STRAIGHT, walkTo, type Dir } from "../../content/compass";
import { CompassMapPayloadSchema } from "../../content/payloads";
import type { CompassMapPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem đáp án đúng (mũi tên / đường đi) trước khi chấm. */
export const MAP_MS = 900;

/** Vị trí 8 nút hướng trong hoa gió 3×3 (ô giữa là chữ "la bàn"). */
const ROSE: Record<Dir, [number, number]> = { nw: [1, 1], n: [1, 2], ne: [1, 3], w: [2, 1], e: [2, 3], sw: [3, 1], s: [3, 2], se: [3, 3] };

/**
 * Bản đồ phương hướng: Bắc trên, Nam dưới, Đông phải, Tây trái (có hoa gió nhỏ ở góc bản đồ).
 * `ask.kind = "dir"`: nơi `from` sáng viền, bé chạm hướng của nơi `to` trên hoa gió (4 hướng, hoặc 8 nếu `eight`).
 * `ask.kind = "walk"`: đi từ nơi `from` theo các chặng, bé chạm ô đến. Chọn ngược hướng → `map.opposite`, sai khác →
 * `map.direction` / `map.walk`; nút/ô sai bị khóa. Đúng → hiện đáp án rồi chấm sau `MAP_MS`.
 */
function CompassMap({ item, hintLevel, onAnswer }: MiniGameProps<CompassMapPayload>) {
  const { t } = useTranslation();
  const { cols, rows, places, ask } = item.payload;
  const from = places[ask.from]!;
  const rightDir = ask.kind === "dir" ? directionOf(from.at, places[ask.to]!.at)! : null;
  const end = ask.kind === "walk" ? walkTo(from.at, ask.steps, cols, rows)! : null;
  const mirror = ask.kind === "walk" ? walkTo(from.at, ask.steps.map((s) => ({ dir: opposite(s.dir), n: s.n })), cols, rows) : null;
  const dirs = ask.kind === "dir" ? (ask.eight ? ALL_DIRS : STRAIGHT) : [];
  // Gợi ý bậc 2: bỏ một hướng sai (không phải hướng ngược — đó là lỗi đáng học).
  const hidden = hintLevel >= 2 && rightDir ? dirs.find((d) => d !== rightDir && d !== opposite(rightDir)) : undefined;
  const [tried, setTried] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), MAP_MS);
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
  const pickDir = (d: Dir) => {
    if (done || tried.includes(d)) return;
    if (d === rightDir) hit();
    else miss(d, d === opposite(rightDir!) ? "map.opposite" : "map.direction");
  };
  const pickCell = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (done || tried.includes(key) || !end) return;
    if (r === end[0] && c === end[1]) hit();
    else miss(key, mirror && r === mirror[0] && c === mirror[1] ? "map.opposite" : "map.walk");
  };

  const placeAt = (r: number, c: number) => places.find((p) => p.at[0] === r && p.at[1] === c);
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const p = placeAt(r, c);
      const isFrom = p === from;
      const isTo = ask.kind === "dir" && p === places[ask.to];
      const isEnd = !!end && end[0] === r && end[1] === c;
      const content = p ? (
        <>
          <Asset k={p.asset} size="sm" decorative />
          <span className="cm-name">{p.name}</span>
        </>
      ) : null;
      const key = `${r},${c}`;
      const common = { className: "cm-cell", "data-from": isFrom ? "true" : undefined, "data-to": isTo ? "true" : undefined };
      cells.push(
        ask.kind === "walk" ? (
          <button
            key={key}
            {...common}
            type="button"
            aria-label={`${t("minigame.mapCell", { r: r + 1, c: c + 1 })}${p ? `: ${p.name}` : ""}`}
            data-end={done && isEnd ? "true" : undefined}
            data-hint={hintLevel >= 3 && isEnd ? "true" : undefined}
            data-tried={tried.includes(`${r},${c}`) ? "true" : undefined}
            disabled={done || tried.includes(`${r},${c}`)}
            onClick={() => pickCell(r, c)}
          >
            {content}
          </button>
        ) : (
          <div key={key} {...common} {...(p ? { role: "img", "aria-label": t("minigame.mapPlace", { name: p.name, r: r + 1, c: c + 1 }) } : { "aria-hidden": true })}>
            {content}
          </div>
        ),
      );
    }

  return (
    <div className="minigame compass-map" data-done={done ? "true" : undefined}>
      <div className="cm-board">
        <span className="cm-edge cm-edge-n">{t("minigame.mapNorth")}</span>
        <span className="cm-edge cm-edge-s">{t("minigame.mapSouth")}</span>
        <span className="cm-edge cm-edge-w">{t("minigame.mapWest")}</span>
        <span className="cm-edge cm-edge-e">{t("minigame.mapEast")}</span>
        <div className="cm-grid" role="group" aria-label={t("minigame.mapLabel")} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {cells}
        </div>
      </div>
      {ask.kind === "walk" && (
        <ol className="cm-steps">
          {ask.steps.map((s, k) => (
            <li key={k}>
              <span aria-hidden="true">{DIRS[s.dir].arrow}</span> {t("minigame.mapStep", { n: s.n, dir: DIRS[s.dir].vi })}
            </li>
          ))}
        </ol>
      )}
      {ask.kind === "dir" && (
        <div className="cm-rose" data-eight={ask.eight ? "true" : undefined}>
          <span className="cm-rose-center" aria-hidden="true">
            <Asset k="compass" size="sm" decorative />
          </span>
          {dirs
            .filter((d) => d !== hidden)
            .map((d) => (
              <button
                key={d}
                type="button"
                className="cm-dir"
                style={{ gridRow: ROSE[d][0], gridColumn: ROSE[d][1] }}
                aria-label={t("minigame.mapSide", { dir: DIRS[d].vi })}
                data-hint={hintLevel >= 3 && d === rightDir ? "true" : undefined}
                data-right={done && d === rightDir ? "true" : undefined}
                data-tried={tried.includes(d) ? "true" : undefined}
                disabled={done || tried.includes(d)}
                onClick={() => pickDir(d)}
              >
                <span aria-hidden="true">{DIRS[d].arrow}</span>
                <small>{DIRS[d].vi}</small>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export const compassMapPlugin: MiniGamePlugin<CompassMapPayload> = {
  type: "compass-map",
  payloadSchema: CompassMapPayloadSchema,
  Component: CompassMap,
};
