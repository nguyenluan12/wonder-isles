import { describe, expect, it } from "vitest";
import type { Region } from "../content/types";
import { CHEST_SHELLS, chestAfter, chestState, openChest } from "./chest";
import { balance } from "./wallet";

const region = (n: number): Region => ({
  id: "r",
  islandId: "i",
  name: "Vùng",
  skills: ["s"],
  nodes: Array.from({ length: n }, (_, i) => ({ id: `r.n${i}`, kind: i === n - 1 ? ("challenge" as const) : ("practice" as const), title: `N${i}` })),
});
const empty = { earned: {}, spent: {} };

describe("mid-path chest", () => {
  it("sits after the middle stop of the path", () => {
    expect(chestAfter(region(5))).toBe(2);
    expect(chestAfter(region(4))).toBe(1);
    expect(chestAfter(region(2))).toBeNull();
  });

  it("is locked until the stop before it is done, then ready, then opened exactly once for a fixed amount", () => {
    const r = region(5);
    expect(chestState(r, {}, empty)).toBe("locked");
    const nodes = { "r.n2": { completed: true, stars: 2 as const } };
    expect(chestState(r, nodes, empty)).toBe("ready");
    const once = openChest(empty, r, nodes, 100);
    expect(balance(once)).toBe(CHEST_SHELLS);
    expect(chestState(r, nodes, once)).toBe("opened");
    expect(openChest(once, r, nodes, 200)).toBe(once);
    expect(openChest(empty, r, {}, 100)).toBe(empty);
  });
});
