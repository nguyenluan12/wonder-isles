import type { Visual } from "../../content/types";
import { Asset } from "./Asset";

/** Các nhóm hình, vd. [3 táo] [2 táo] — mỗi nhóm một khung để trẻ đếm. */
export function VisualRow({ visuals }: { visuals: Visual[] }) {
  return (
    <div className="visual-row">
      {visuals.map((v, i) => (
        <div className="visual-group" key={i} data-testid="visual-group">
          {Array.from({ length: v.count }, (_, j) => (
            <Asset k={v.asset} key={j} />
          ))}
        </div>
      ))}
    </div>
  );
}
