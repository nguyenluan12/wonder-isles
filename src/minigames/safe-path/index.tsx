import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SafePathPayloadSchema } from "../../content/payloads";
import { adjacent, nextSafeStep, stepTag, type Cell } from "../../content/safepath";
import type { SafePathPayload } from "../../content/types";
import { hashString } from "../../lib/random";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm bé đã tới đích trước khi chấm đúng. */
export const PATH_FINISH_MS = 900;

const ARROWS: Record<string, Cell> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const CHAR_CLASS: Record<string, string> = { ".": "walk", Z: "zebra", R: "road", W: "water", X: "works" };

/**
 * Đường an toàn: bé chạm ô liền kề (trên/dưới/trái/phải) để đi từng bước tới đích, chỉ trên vỉa hè và vạch kẻ đường.
 * Bước xuống lòng đường → `path.road`, xuống nước/công trường → `path.hazard` (bé đứng yên, chơi tiếp). Chạm ô không liền kề: không đi.
 * Phím mũi tên cũng đi được (khi đang ở trong bản đồ).
 * Gợi ý bậc 2 viền đỏ mọi ô nguy hiểm; bậc 3 làm sáng bước kế tiếp. `data-next` luôn ghi bước kế tiếp (cho E2E).
 */
function SafePath({ item, hintLevel, onAnswer }: MiniGameProps<SafePathPayload>) {
  const { t } = useTranslation();
  const { rows, start, goal, goalAsset = "school" } = item.payload;
  const [here, setHere] = useState<Cell>(start);
  const [trail, setTrail] = useState<string[]>([start.join("-")]);
  const [oops, setOops] = useState<{ cell: string; tag: "path.road" | "path.hazard" } | null>(null);
  const done = here[0] === goal[0] && here[1] === goal[1];
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  const walker = hashString(item.id) % 2 ? "girl" : "boy";

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), PATH_FINISH_MS);
    return () => clearTimeout(id);
  }, [done]);

  const next = done ? null : nextSafeStep(rows, here, goal);
  const nextKey = next?.join("-");

  const tap = (cell: Cell) => {
    if (done || !adjacent(here, cell) || rows[cell[0]]?.[cell[1]] === undefined) return;
    const tag = stepTag(rows[cell[0]]![cell[1]]!);
    if (tag) {
      setOops({ cell: cell.join("-"), tag });
      onAnswer({ correct: false, errorTag: tag });
      return;
    }
    playSfx(cell[0] === goal[0] && cell[1] === goal[1] ? "star" : "tap");
    setOops(null);
    setHere(cell);
    setTrail((tr) => [...tr, cell.join("-")]);
  };

  return (
    <div className="minigame safe-path" data-solved={done ? "true" : undefined} data-next={nextKey}>
      <div
        className="sp-grid"
        role="group"
        aria-label={t("minigame.pathMap")}
        style={{ gridTemplateColumns: `repeat(${rows[0]!.length}, minmax(0, 1fr))` }}
        onKeyDown={(e) => {
          const d = ARROWS[e.key];
          if (!d) return;
          e.preventDefault();
          tap([here[0] + d[0], here[1] + d[1]]);
        }}
      >
        {rows.flatMap((row, r) =>
          [...row].map((ch, c) => {
            const k = `${r}-${c}`;
            const isHere = here[0] === r && here[1] === c;
            const isGoal = goal[0] === r && goal[1] === c;
            const lit = hintLevel >= 3 && k === nextKey;
            const label = [t("minigame.pathCell", { r: r + 1, c: c + 1, kind: t(`minigame.pathCell_${ch}`) }), isHere && t("minigame.pathHere"), isGoal && t("minigame.pathGoal")].filter(Boolean).join(" — ");
            return (
              <button
                key={k}
                type="button"
                className={`sp-cell sp-${CHAR_CLASS[ch]}${lit ? " hint-glow" : ""}`}
                data-cell={k}
                data-here={isHere ? "true" : undefined}
                data-trail={trail.includes(k) && !isHere ? "true" : undefined}
                data-danger={hintLevel >= 2 && stepTag(ch) ? "true" : undefined}
                data-hint={lit ? "true" : undefined}
                data-shaking={oops?.cell === k ? "true" : undefined}
                aria-label={label}
                disabled={done}
                onClick={() => tap([r, c])}
              >
                {isGoal && <Asset k={goalAsset} size="md" decorative />}
                {isHere && (
                  <span className="sp-walker">
                    <Asset k={walker} size="md" decorative />
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>
      {(done || oops) && (
        <p className="lab-result" role="status">
          {done ? t("minigame.pathDone") : t(oops!.tag === "path.road" ? "minigame.pathOops_road" : "minigame.pathOops_hazard")}
        </p>
      )}
    </div>
  );
}

export const safePathPlugin: MiniGamePlugin<SafePathPayload> = {
  type: "safe-path",
  payloadSchema: SafePathPayloadSchema,
  Component: SafePath,
};
