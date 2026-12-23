import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../content/registry";
import { DAY_MS } from "../core/fog";
import { emptyProgress } from "../platform/storage/model";
import { assignmentStatus, suggestNext } from "./suggest";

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
    // Mầm không có Núi Nhân Chia → Chợ Đồng Hồ (so sánh nhiều/ít) → Xưởng Thước Đo (to/nhỏ), rồi sang Đảo Chữ Việt.
    expect(suggestNext(SUBJECTS, "mam", both, NOW)).toMatchObject({ regionId: "cho-dong-ho", nodeId: "cho-dong-ho.lesson" });
    const three = { ...both, nodes: { ...both.nodes, "cho-dong-ho.challenge": { completed: true, stars: 1 as const } } };
    expect(suggestNext(SUBJECTS, "mam", three, NOW)).toMatchObject({ regionId: "xuong-thuoc-do", nodeId: "xuong-thuoc-do.lesson" });
    const four = { ...three, nodes: { ...three.nodes, "xuong-thuoc-do.challenge": { completed: true, stars: 1 as const } } };
    expect(suggestNext(SUBJECTS, "mam", four, NOW)).toMatchObject({ regionId: "lang-chu-cai", nodeId: "lang-chu-cai.lesson" });
  });

  it("says everything is done when all regions are conquered and clear", () => {
    const nodes = Object.fromEntries(
      SUBJECTS.flatMap((s) => s.regions.map((r) => [r.nodes[r.nodes.length - 1].id, { completed: true, stars: 3 as const }])),
    );
    expect(suggestNext(SUBJECTS, "tan", { ...emptyProgress("p"), nodes }, NOW)).toEqual({ kind: "done" });
  });

  describe("with a region assigned by a parent or teacher", () => {
    it("goes there first, even before a foggy patrol", () => {
      const progress = { ...emptyProgress("p"), regions: { "rung-cong-tru": { intervalDays: 1, nextReviewAt: NOW - DAY_MS } } };
      expect(suggestNext(SUBJECTS, "choi", progress, NOW, "cho-cang")).toMatchObject({ kind: "node", regionId: "cho-cang", nodeId: "cho-cang.lesson", assigned: true });
    });

    it("leads along the island path when the assigned region is still locked", () => {
      expect(suggestNext(SUBJECTS, "choi", emptyProgress("p"), NOW, "vuon-thu")).toMatchObject({ regionId: "cho-cang", assigned: true });
    });

    it("falls back to the usual suggestion once it is conquered, or when it is not in the child's band", () => {
      const done = { ...emptyProgress("p"), nodes: { "cho-cang.challenge": { completed: true, stars: 2 as const } } };
      const usual = suggestNext(SUBJECTS, "choi", done, NOW, "cho-cang");
      expect(usual).toMatchObject({ regionId: "rung-cong-tru" });
      expect(usual).not.toHaveProperty("assigned");
      // Mầm không có Núi Nhân Chia
      expect(suggestNext(SUBJECTS, "mam", emptyProgress("p"), NOW, "nui-nhan-chia")).not.toHaveProperty("assigned");
    });
  });

  describe("assignmentStatus", () => {
    it("reports nothing, progress through the region, or done", () => {
      expect(assignmentStatus(SUBJECTS, "choi", emptyProgress("p"), null)).toBeNull();
      expect(assignmentStatus(SUBJECTS, "mam", emptyProgress("p"), "nui-nhan-chia")).toBeNull();
      const some = { ...emptyProgress("p"), nodes: { "cho-cang.lesson": { completed: true, stars: 3 as const } } };
      expect(assignmentStatus(SUBJECTS, "choi", some, "cho-cang")).toMatchObject({ regionName: "Chợ Cảng", done: 1, total: 5, conquered: false });
      const won = { ...some, nodes: { ...some.nodes, "cho-cang.challenge": { completed: true, stars: 1 as const } } };
      expect(assignmentStatus(SUBJECTS, "choi", won, "cho-cang")).toMatchObject({ conquered: true });
    });
  });
});
