import { describe, expect, it } from "vitest";
import { factFor, FUN_FACTS } from "./facts";
import { SUBJECTS } from "./registry";

describe("fun facts", () => {
  it("has at least 5 facts for every region", () => {
    for (const s of SUBJECTS) for (const r of s.regions) expect(FUN_FACTS[r.id]?.length ?? 0, r.id).toBeGreaterThanOrEqual(5);
  });

  it("rotates through a region's facts without randomness", () => {
    const list = FUN_FACTS["vuon-thu"]!; // không có phép tính nên giữ nguyên
    expect(factFor("vuon-thu", 0)).toBe(list[0]);
    expect(factFor("vuon-thu", list.length + 1)).toBe(list[1]);
    expect(factFor("khong-co", 3)).toBeNull();
  });

  it("keeps a sum on one line", () => {
    expect(factFor("nui-nhan-chia", 2)).toContain("2\u00a0×\u00a07\u00a0=\u00a014");
  });
});
