import type { ReactNode } from "react";
import type { CSSProperties } from "react";
import { homeItem, paintDef, type RoomDef, type Spot } from "../../../core/home";
import { Asset } from "../Asset";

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
  children?: ReactNode;
};

/** Một khung cảnh phòng/vườn; vị trí món theo % nên co giãn theo khung (container query). */
export function RoomScene({ room, layout, wall, floor, mini = false, renderSpot, onItem, children }: Props) {
  const w = paintDef(wall);
  const f = paintDef(floor);
  const style = {
    ...(w ? { "--wallc": w.colors[0], "--walld": w.colors[1] } : {}),
    ...(f ? { "--floor": f.colors[0], "--floord": f.colors[1] } : {}),
  } as CSSProperties;
  return (
    <div className={`room-scene scene-${room.id} ${mini ? "room-mini" : ""}`} data-room={room.id} data-floor={f?.id} style={style}>
      <div className="scene-back" aria-hidden />
      {room.spots.map((spot) => {
        const id = layout[spot.id];
        const it = id ? homeItem(id) : undefined;
        return (
          <div
            key={spot.id}
            className={`room-spot spot-${spot.kind}`}
            style={{ left: `${spot.x}%`, top: `${spot.y}%`, zIndex: Math.round(spot.y) }}
          >
            {it &&
              (onItem && !mini ? (
                <button type="button" className={`room-item ${it.big ? "item-big" : ""}`} aria-label={it.name} onClick={() => onItem(spot, it.id)}>
                  <Asset k={it.asset} size="xl" decorative />
                </button>
              ) : (
                <span className={`room-item ${it.big ? "item-big" : ""}`}>
                  <Asset k={it.asset} size="xl" decorative={mini} />
                </span>
              ))}
            {renderSpot?.(spot, id)}
          </div>
        );
      })}
      {children}
    </div>
  );
}
