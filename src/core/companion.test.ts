import { describe, expect, it } from "vitest";
import type { CompanionSpecies } from "./companion";
import { COMPANION_SPECIES, leastUsedSpecies } from "./companion";

describe("leastUsedSpecies", () => {
  it("spreads companions across a class so neighbours rarely share one", () => {
    const taken: CompanionSpecies[] = [];
    for (let i = 0; i < COMPANION_SPECIES.length; i++) taken.push(leastUsedSpecies(taken, () => 0.5));
    expect(new Set(taken).size).toBe(COMPANION_SPECIES.length);
    const next = leastUsedSpecies([...taken, "rong-lua"], () => 0);
    expect(next).not.toBe("rong-lua");
  });
});
