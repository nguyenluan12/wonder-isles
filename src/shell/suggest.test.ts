import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../content/registry";
import { DAY_MS } from "../core/fog";
import { emptyProgress } from "../platform/storage/model";
import { suggestNext } from "./suggest";

const NOW = 1_000_000_000_000;

describe("suggestNext", () => {
  it("starts with the first lesson of the first island", () => {
    const s = suggestNext(SUBJECTS, "mam", emptyProgress("p"), NOW);
    expect(s).toMatchObject({ kind: "node", regionId: "rung-cong-tru", nodeId: "rung-cong-tru.lesson" });
  });

  it("continues with the next unlocked node of a region in progress", () => {
    const progress = { ...emptyProgress("p"), nodes: { "rung-cong-tru.lesson": { completed: true, stars: 0 as const } } };
    expect(suggestNext(SUBJECTS, "mam", progress, NOW)).toMatchObject({ nodeId: "rung-cong-tru.practice-1" });
  });

  it("prefers a patrol when a region is foggy", () => {
    const progress = { ...emptyProgress("p"), regions: { "cho-cang": { intervalDays: 1, nextReviewAt: NOW - DAY_MS } } };
    expect(suggestNext(SUBJECTS, "mam", progress, NOW)).toMatchObject({ kind: "patrol", regionId: "cho-cang" });
  });

  it("moves on to the next region, then the next island", () => {
    const one = { ...emptyProgress("p"), nodes: { "rung-cong-tru.challenge": { completed: true, stars: 1 as const } } };
    expect(suggestNext(SUBJECTS, "mam", one, NOW)).toMatchObject({ regionId: "bai-hinh-khoi", nodeId: "bai-hinh-khoi.lesson" });
    const both = { ...one, nodes: { ...one.nodes, "bai-hinh-khoi.challenge": { completed: true, stars: 1 as const } } };
    // Mầm không có Núi Nhân Chia → sang đảo tiếp theo.
    expect(suggestNext(SUBJECTS, "mam", both, NOW)).toMatchObject({ regionId: "cho-cang", nodeId: "cho-cang.lesson" });
  });

  it("says everything is done when all regions are conquered and clear", () => {
    const nodes = Object.fromEntries(
      SUBJECTS.flatMap((s) => s.regions.map((r) => [r.nodes[r.nodes.length - 1].id, { completed: true, stars: 3 as const }])),
    );
    expect(suggestNext(SUBJECTS, "tan", { ...emptyProgress("p"), nodes }, NOW)).toEqual({ kind: "done" });
  });
});
