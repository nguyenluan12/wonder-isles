import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { PictureGraphPayloadSchema, GRAPH_MAX } from "../../content/payloads";
import type { PictureGraphPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

const COLS = 8;
const ROWS = 4;

/**
 * Biểu đồ tranh: các đồ vật nằm lẫn lộn trong cảnh (chạm để đánh dấu đã đếm), bé tô số ô ở mỗi hàng của biểu đồ cho
 * bằng số đồ vật loại đó rồi bấm Xong. Chạm ô thứ k → hàng có k ô; chạm lại ô cuối → bớt một. Sai hàng nào →
 * `graph.count`. Gợi ý bậc 2 đánh dấu hàng đã đúng, bậc 3 làm sáng đúng số ô cần tô.
 */
function PictureGraph({ item, hintLevel, onAnswer }: MiniGameProps<PictureGraphPayload>) {
  const { t } = useTranslation();
  const { rows, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const [filled, setFilled] = useState<number[]>(() => rows.map(() => 0));
  const [ticked, setTicked] = useState<Set<number>>(() => new Set());
  const [solved, setSolved] = useState(false);

  // Vị trí cố định theo câu: mỗi đồ vật một ô của lưới 8 × 4, lệch nhẹ cho tự nhiên.
  const things = useMemo(() => {
    const rng = mulberry32(hashString(item.id));
    const cells = shuffle(rng, Array.from({ length: COLS * ROWS }, (_, i) => i));
    const list = rows.flatMap((r, ri) => Array.from({ length: r.count }, () => ri));
    return list.map((row, i) => {
      const cell = cells[i]!;
      // Đồ vật rộng 10% khung (cao 20% vì khung 2 : 1): chừa chỗ để không lòi ra mép phải/dưới.
      const x = ((cell % COLS) + 0.1 + rng() * 0.3) * (90 / COLS);
      const y = (Math.floor(cell / COLS) + 0.05 + rng() * 0.15) * (80 / ROWS);
      return { row, x, y };
    });
  }, [item.id, rows]);

  const tapCell = (ri: number, k: number) => {
    if (solved) return;
    playSfx("pop");
    setFilled((f) => f.map((n, i) => (i === ri ? (n === k ? k - 1 : k) : n)));
  };
  const done = () => {
    if (solved) return;
    if (rows.every((r, i) => filled[i] === r.count)) {
      setSolved(true);
      onAnswer({ correct: true });
      return;
    }
    playSfx("boing");
    onAnswer({ correct: false, errorTag: "graph.count" });
  };

  return (
    <div className="minigame picture-graph" data-solved={solved ? "true" : undefined}>
      <div className="pg-scene" role="group" aria-label={t(`minigame.graphScene${en}`)}>
        {things.map((th, i) => (
          <button
            key={i}
            type="button"
            className="pg-thing"
            style={{ left: `${th.x}%`, top: `${th.y}%` }}
            aria-label={`${rows[th.row]!.name} ${i + 1}`}
            aria-pressed={ticked.has(i)}
            onClick={() =>
              setTicked((s) => {
                const n = new Set(s);
                if (n.has(i)) n.delete(i);
                else n.add(i);
                return n;
              })
            }
          >
            <Asset k={rows[th.row]!.asset} size="sm" decorative />
          </button>
        ))}
      </div>
      <div className="pg-chart">
        {rows.map((r, ri) => (
          <div
            key={r.asset}
            className="pg-row"
            role="group"
            aria-label={t(`minigame.graphRow${en}`, { name: r.name })}
            data-filled={filled[ri]}
            data-ok={hintLevel >= 2 && filled[ri] === r.count ? "true" : undefined}
          >
            <span className="pg-label">
              <Asset k={r.asset} size="sm" decorative />
              <span>{r.name}</span>
            </span>
            {Array.from({ length: GRAPH_MAX }, (_, k) => (
              <button
                key={k}
                type="button"
                className="pg-cell"
                aria-label={t(`minigame.graphCell${en}`, { n: k + 1 })}
                data-on={k < filled[ri]! ? "true" : undefined}
                data-hint={hintLevel >= 3 && k < r.count ? "true" : undefined}
                disabled={solved}
                onClick={() => tapCell(ri, k + 1)}
              >
                {k < filled[ri]! && <Asset k={r.asset} size="sm" decorative />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-primary" disabled={solved} onClick={done}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const pictureGraphPlugin: MiniGamePlugin<PictureGraphPayload> = {
  type: "picture-graph",
  payloadSchema: PictureGraphPayloadSchema,
  Component: PictureGraph,
};
