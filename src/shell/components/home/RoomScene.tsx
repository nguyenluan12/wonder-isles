import { useState, type ReactNode } from "react";
import type { CSSProperties } from "react";
import { homeItem, isOutdoor, paintDef, roomTheme, type RoomDef, type Spot } from "../../../core/home";
import { viewY } from "./walk";
import { Asset } from "../Asset";
import { Ambient } from "./Ambient";
import { dayPart } from "../../daypart";

type Props = {
  room: RoomDef;
  layout: Record<string, string>;
  /** Mẫu sơn tường / lát sàn (id trong PAINTS). */
  wall?: string;
  floor?: string;
  /** Thu nhỏ (thẻ phòng trong nhà búp bê): không tương tác. */
  mini?: boolean;
  /** Vẽ thêm nội dung cho từng điểm đặt (nút trang trí, món thử). */
  renderSpot?: (spot: Spot, itemId: string | undefined) => ReactNode;
  /** Bấm vào món đã đặt (chế độ xem). */
  onItem?: (spot: Spot, itemId: string) => void;
  /** Khung cao (điện thoại dọc): phòng trong nhà dời ranh giới tường/sàn lên để có nhiều sàn hơn. */
  tall?: boolean;
  /** Điểm đặt của món thú đang dùng: món đó tỏa sáng theo hành động (xem tivi → chớp xanh…). */
  activeSpot?: string;
  children?: ReactNode;
};

/** Một khung cảnh phòng/vườn; vị trí món theo % nên co giãn theo khung (container query). */
export function RoomScene({ room, layout, wall, floor, mini = false, renderSpot, onItem, tall = false, activeSpot, children }: Props) {
  const remap = tall && !isOutdoor(room.id);
  // Món vừa được chạm: nhún như thạch (nén – giãn) — chạy lại mỗi lần chạm nhờ `key`.
  const [jelly, setJelly] = useState<{ spot: string; k: number } | null>(null);
  const theme = roomTheme(layout);
  const night = !mini && dayPart(new Date()) === "night";
  const w = paintDef(wall);
  const f = paintDef(floor);
  const style = {
    ...(w ? { "--wallc": w.colors[0], "--walld": w.colors[1] } : {}),
    ...(f ? { "--floor": f.colors[0], "--floord": f.colors[1] } : {}),
  } as CSSProperties;
  return (
    <div className={`room-scene scene-${room.id} ${mini ? "room-mini" : ""} ${remap ? "room-tall" : ""}`} data-night={night || undefined} data-room={room.id} data-floor={f?.id} data-theme={theme?.id} style={style}>
      <div className="scene-back" aria-hidden />
      {!mini && <Ambient room={room.id} night={night} />}
      {room.spots.map((spot) => {
        const id = layout[spot.id];
        const it = id ? homeItem(id) : undefined;
        return (
          <div
            key={spot.id}
            className={`room-spot spot-${spot.kind}`}
            style={{ left: `${spot.x}%`, top: `${viewY(spot.y, remap)}%`, zIndex: Math.round(spot.y) }}
          >
            {it &&
              (onItem && !mini ? (
                <button
                  type="button"
                  className={`room-item ${it.big ? "item-big" : ""}`}
                  data-active={activeSpot === spot.id || undefined}
                  data-act={activeSpot === spot.id ? it.action : undefined}
                  data-light={LIGHTS.has(it.id) || undefined}
                  aria-label={it.name}
                  onClick={() => {
                    setJelly({ spot: spot.id, k: (jelly?.k ?? 0) + 1 });
                    onItem(spot, it.id);
                  }}
                >
                  <span key={jelly?.spot === spot.id ? jelly.k : 0} className={jelly?.spot === spot.id ? "item-jelly" : "item-still"}>
                    <Asset k={it.asset} size="xl" decorative />
                  </span>
                </button>
              ) : (
                <span className={`room-item ${it.big ? "item-big" : ""}`} data-light={LIGHTS.has(it.id) || undefined}>
                  <Asset k={it.asset} size="xl" decorative={mini} />
                </span>
              ))}
            {renderSpot?.(spot, id)}
          </div>
        );
      })}
      {theme && (
        <div className="theme-sparkles" aria-hidden>
          {SPARKLES.map(([x, y, d], i) => (
            <span key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
          ))}
        </div>
      )}
      {theme && !mini && <p className="theme-banner">✨ {theme.name} ✨</p>}
      {children}
    </div>
  );
}

/** Vị trí lấp lánh cố định (x%, y%, trễ s). */
const SPARKLES: readonly [number, number, number][] = [
  [8, 12, 0], [28, 22, 0.6], [46, 8, 1.2], [66, 18, 0.3], [88, 10, 0.9], [18, 50, 1.5], [78, 46, 0.45], [56, 40, 1.8],
];

/** Đồ phát sáng: ban đêm tỏa sáng ấm. */
const LIGHTS = new Set(["den-ngu", "den-sao", "den-long", "tivi"]);
