/**
 * Hình học đi lại trong phòng (tọa độ % của khung cảnh): thú đi trên sàn, ngồi/nằm lên đồ,
 * và cửa sang phòng kế bên. Thuần, không React: test ở walk.test.ts.
 */
import type { CompanionAction, HomeItem, RoomDef, RoomId, Spot } from "../../../core/home";

export type Point = { x: number; y: number };

/** Dải sàn đi được: trong nhà sàn chiếm ~41% dưới; ngoài trời bãi cỏ rộng hơn. */
export function floorBounds(outdoor: boolean): { minY: number; maxY: number } {
  return outdoor ? { minY: 50, maxY: 96 } : { minY: 66, maxY: 97 };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Điểm chạm (%) → điểm đứng hợp lệ trên sàn. */
export function walkTarget(px: number, py: number, outdoor: boolean): Point {
  const b = floorBounds(outdoor);
  return { x: Math.round(clamp(px, 6, 94)), y: Math.round(clamp(py, b.minY, b.maxY)) };
}

/** Thời gian đi (ms): tỉ lệ quãng đường; khung 16:10 nên một % chiều dọc ngắn hơn chiều ngang. */
export function walkMs(from: Point, to: Point): number {
  const d = Math.hypot(to.x - from.x, (to.y - from.y) * 0.62);
  return Math.round(clamp(300 + d * 12, 350, 1400));
}

/** Chỗ thú đứng để dùng một món: ngồi/nằm thì lên hẳn món đặt trên sàn, còn lại đứng cạnh. */
export function standAt(spot: Spot, item: HomeItem, floorY: number): Point & { on: boolean } {
  if (spot.kind === "floor" && (item.action === "sit" || item.action === "sleep")) {
    return { x: spot.x, y: spot.y - (item.big ? 5 : 4), on: true };
  }
  if (spot.kind === "wall") return { x: spot.x, y: floorY, on: false };
  const side = spot.x < 50 ? 1 : -1;
  return { x: spot.x + side * (item.big ? 16 : 11), y: Math.min(96, spot.y + 2), on: false };
}

/** Thứ tự đi bộ qua các cửa: ngoài trời (ao – sân chơi – vườn) → cửa chính → các phòng trong nhà. */
export const WALK_ORDER: readonly RoomId[] = ["pond", "playground", "garden", "living", "bedroom", "kitchen", "bath", "study", "pet", "attic"];

/** Cửa hai bên: phòng đã mở liền trước (trái) và liền sau (phải) theo WALK_ORDER. */
export function doorsFor(room: RoomId, open: readonly RoomDef[]): { left?: RoomDef; right?: RoomDef } {
  const chain = WALK_ORDER.map((id) => open.find((r) => r.id === id)).filter((r): r is RoomDef => !!r);
  const i = chain.findIndex((r) => r.id === room);
  if (i < 0) return {};
  return { left: chain[i - 1], right: chain[i + 1] };
}

/** Phòng trong nhà: tường chiếm 59% trên, sàn 41% dưới. Khung cao (điện thoại dọc) dời ranh giới lên 40%. */
const WALL = 59;
const TALL_WALL = 40;

/** Tọa độ dọc logic (theo khung 16:10) → vị trí hiển thị (%) trong khung đang vẽ. */
export function viewY(y: number, tall: boolean): number {
  if (!tall) return y;
  return y <= WALL ? (y * TALL_WALL) / WALL : TALL_WALL + ((y - WALL) * (100 - TALL_WALL)) / (100 - WALL);
}

/** Ngược của viewY: điểm chạm trên màn hình → tọa độ logic. */
export function logicalY(v: number, tall: boolean): number {
  if (!tall) return v;
  return v <= TALL_WALL ? (v * WALL) / TALL_WALL : WALL + ((v - TALL_WALL) * (100 - WALL)) / (100 - TALL_WALL);
}

export type WanderPlan = { kind: "use"; spotId: string; itemId: string } | { kind: "stroll" } | { kind: "stay" };

/**
 * Thú tự chơi khi bé để yên: ban ngày thỉnh thoảng dùng một món, không thì đi dạo.
 * Ban đêm: có giường thì lên giường ngủ và ngủ yên; không có giường thì phần lớn đứng nghỉ.
 * `items`: [chỗ, món, hành động] của các món dùng được trong phòng.
 */
export function wanderPlan(
  items: readonly (readonly [string, string, CompanionAction])[],
  night: boolean,
  current: CompanionAction | null,
  rand: () => number,
): WanderPlan {
  if (night) {
    const bed = items.find(([, , action]) => action === "sleep");
    if (bed) return current === "sleep" ? { kind: "stay" } : { kind: "use", spotId: bed[0], itemId: bed[1] };
    if (rand() < 0.7) return { kind: "stay" };
  }
  if (items.length && rand() < 0.6) {
    const [spotId, itemId] = items[Math.floor(rand() * items.length) % items.length]!;
    return { kind: "use", spotId, itemId };
  }
  return { kind: "stroll" };
}
