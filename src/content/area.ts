/** Lưới diện tích: tìm hình chữ nhật (rộng × cao) vừa lưới có diện tích (và chu vi) cho trước; đo hình đã tô. */
export function areaRects(cols: number, rows: number, area: number, perimeter?: number): [number, number][] {
  const out: [number, number][] = [];
  for (let w = 1; w <= cols; w++) {
    if (area % w !== 0) continue;
    const h = area / w;
    if (h > rows) continue;
    if (perimeter !== undefined && 2 * (w + h) !== perimeter) continue;
    out.push([w, h]);
  }
  return out;
}

/** Diện tích (số ô), chu vi (số cạnh ô nằm ở rìa hình) và hình có phải một hình chữ nhật đặc không. */
export function measureCells(cells: ReadonlySet<string>): { area: number; perimeter: number; rectangle: boolean } {
  const list = [...cells].map((k) => k.split("-").map(Number) as [number, number]);
  let perimeter = 0;
  for (const [r, c] of list) {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!cells.has(`${r + dr}-${c + dc}`)) perimeter++;
  }
  if (list.length === 0) return { area: 0, perimeter: 0, rectangle: false };
  const rs = list.map((x) => x[0]);
  const cs = list.map((x) => x[1]);
  const w = Math.max(...cs) - Math.min(...cs) + 1;
  const h = Math.max(...rs) - Math.min(...rs) + 1;
  return { area: list.length, perimeter, rectangle: w * h === list.length };
}
