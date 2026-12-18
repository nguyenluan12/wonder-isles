/** Vị trí đảo trên bản đồ, theo % khung bản đồ. */
export type MapPos = { x: number; y: number };

export const HOME_ID = "home";

/** Thứ tự từ trên xuống khi xếp dọc (điện thoại dọc). Đảo không có trong danh sách xếp sau cùng. */
const PORTRAIT_ORDER = ["cua-em", "cuoc-song", "chu-viet", "ngon-tu", "so-hoc", "nang-luong", HOME_ID];
const TOP = 13;
const BOTTOM = 85;
const COLUMNS = [30, 70];

/**
 * Màn rộng: giữ vị trí đã thiết kế. Điện thoại dọc (khung hẹp, 6–7 đảo): xếp zíc-zắc hai cột, cách đều từ trên xuống,
 * chỉ tính các đảo đang hiện nên không có chỗ trống — hai đảo cùng cột luôn cách nhau đủ để không chồng lên nhau.
 */
export function islandLayout(designed: Record<string, MapPos>, portrait: boolean): Record<string, MapPos> {
  if (!portrait) return designed;
  const rank = (id: string) => {
    const i = PORTRAIT_ORDER.indexOf(id);
    return i === -1 ? PORTRAIT_ORDER.length : i;
  };
  const ids = Object.keys(designed).sort((a, b) => rank(a) - rank(b));
  const step = ids.length > 1 ? (BOTTOM - TOP) / (ids.length - 1) : 0;
  return Object.fromEntries(ids.map((id, i) => [id, { x: COLUMNS[i % 2]!, y: Math.round((TOP + step * i) * 10) / 10 }]));
}
