import { describe, expect, it } from "vitest";
import { islandLayout, HOME_ID } from "./mapLayout";

const wide = { "so-hoc": { x: 22, y: 60 }, "ngon-tu": { x: 72, y: 30 }, [HOME_ID]: { x: 84, y: 66 } };

describe("islandLayout", () => {
  it("keeps the designed positions on wide screens", () => {
    expect(islandLayout(wide, false)).toEqual(wide);
  });

  it("stacks islands in a zigzag on narrow portrait phones, top to bottom in a fixed order, leaving no gaps", () => {
    const ids = ["so-hoc", "chu-viet", "ngon-tu", "nang-luong", "cuoc-song", HOME_ID];
    const layout = islandLayout(Object.fromEntries(ids.map((id) => [id, { x: 50, y: 50 }])), true);
    const order = [...ids].sort((a, b) => layout[a]!.y - layout[b]!.y);
    expect(order).toEqual(["cuoc-song", "chu-viet", "ngon-tu", "so-hoc", "nang-luong", HOME_ID]);
    expect(order.map((id) => layout[id]!.x)).toEqual([30, 70, 30, 70, 30, 70]);
    expect(layout[order[0]!]!.y).toBeGreaterThanOrEqual(12);
    expect(layout[order[order.length - 1]!]!.y).toBeLessThanOrEqual(86);
  });

  it("leaves room between islands in the same column even with seven islands", () => {
    const ids = ["cua-em", "cuoc-song", "chu-viet", "ngon-tu", "so-hoc", "nang-luong", HOME_ID];
    const layout = islandLayout(Object.fromEntries(ids.map((id) => [id, { x: 50, y: 50 }])), true);
    const ys = ids.map((id) => layout[id]!.y).sort((a, b) => a - b);
    for (let i = 2; i < ys.length; i++) expect(ys[i]! - ys[i - 2]!).toBeGreaterThanOrEqual(22);
  });

  it("puts islands it does not know after the known ones", () => {
    const layout = islandLayout({ "dao-moi": { x: 1, y: 1 }, "so-hoc": { x: 1, y: 1 } }, true);
    expect(layout["dao-moi"]!.y).toBeGreaterThan(layout["so-hoc"]!.y);
  });
});
