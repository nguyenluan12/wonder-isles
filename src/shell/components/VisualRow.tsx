import { motion } from "motion/react";
import type { Visual } from "../../content/types";
import { Asset } from "./Asset";

const STAGGER_S = 0.18;

/**
 * Các nhóm hình, vd. [3 táo] [2 táo] — mỗi nhóm một khung để trẻ đếm.
 * `animated`: các hình lần lượt xuất hiện (dùng trong bài Khám phá để trẻ đếm theo).
 */
export function VisualRow({ visuals, animated = false }: { visuals: Visual[]; animated?: boolean }) {
  // Chỉ có ô đỏ + ô trắng → một băng giấy chia phần bằng nhau (phân số), các ô liền nhau.
  if (visuals.length > 0 && visuals.every((v) => v.asset === "red" || v.asset === "white") && visuals.some((v) => v.asset === "red")) {
    const cells = visuals.flatMap((v) => Array<string>(v.count).fill(v.asset));
    const red = cells.filter((c) => c === "red").length;
    return (
      <div className="visual-row">
        <div className="fraction-strip" role="img" aria-label={`Băng giấy ${cells.length} phần bằng nhau, tô đỏ ${red} phần`}>
          {cells.map((c, i) => (
            <span key={i} data-cell={c} />
          ))}
        </div>
      </div>
    );
  }
  let order = 0;
  return (
    <div className="visual-row">
      {visuals.map((v, i) => (
        <div className="visual-group" key={i} data-testid="visual-group">
          {Array.from({ length: v.count }, (_, j) => {
            const delay = order++ * STAGGER_S;
            return animated ? (
              <motion.span key={j} initial={{ scale: 0, y: -20 }} animate={{ scale: 1, y: 0 }} transition={{ delay, type: "spring", stiffness: 300 }}>
                <Asset k={v.asset} />
              </motion.span>
            ) : (
              <Asset k={v.asset} key={j} />
            );
          })}
        </div>
      ))}
    </div>
  );
}
