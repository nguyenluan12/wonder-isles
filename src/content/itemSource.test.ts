import { describe, expect, it, vi } from "vitest";
import { createItemSource } from "./itemSource";
import type { Difficulty, GenerateRequest, Item, SubjectModule, Tier } from "./types";

const item = (id: string, tier: Tier, difficulty: Difficulty, skillId = "s"): Item => ({
  id,
  skillId,
  tier,
  difficulty,
  minigame: "number-input",
  payload: { answer: 1 },
  prompt: "?",
  hints: ["a", "b", "c"],
});

const base: Omit<SubjectModule, "items" | "generate"> = {
  id: "x",
  island: { id: "i", name: "Đảo", icon: "i", color: "#000000", mapPosition: { x: 0, y: 0 } },
  regions: [],
  skills: [],
  lessons: [],
};

describe("createItemSource with a bank", () => {
  const subject: SubjectModule = {
    ...base,
    items: [
      item("m1", "mam", 1),
      item("c1", "choi", 1),
      item("c3", "choi", 3),
      item("c5", "choi", 5),
      item("other", "choi", 3, "t"),
    ],
  };

  it("picks the item with the nearest difficulty for the tier and skill", () => {
    const src = createItemSource(subject, "choi", 1);
    expect(src({ skillId: "s", difficulty: 4, excludeIds: new Set(["c5"]) })?.id).toBe("c3");
    expect(src({ skillId: "s", difficulty: 2, excludeIds: new Set(["c3"]) })?.id).toBe("c1");
  });

  it("never returns items from another tier or skill", () => {
    const src = createItemSource(subject, "mam", 1);
    expect(src({ skillId: "s", difficulty: 5, excludeIds: new Set() })?.id).toBe("m1");
  });

  it("returns null when everything is excluded", () => {
    const src = createItemSource(subject, "mam", 1);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set(["m1"]) })).toBeNull();
  });
});

describe("createItemSource on a device that cannot play some items", () => {
  const listen = (id: string): Item => ({ ...item(id, "mam", 1), minigame: "listen-choose" });
  const subject: SubjectModule = { ...base, items: [listen("l1"), listen("l2"), item("n1", "mam", 3)] };
  const noListening = (i: Item) => i.minigame !== "listen-choose";

  it("prefers items the device can play, even at a less fitting difficulty", () => {
    const src = createItemSource(subject, "mam", 1, noListening);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set() })?.id).toBe("n1");
  });

  it("still gives an item rather than none when only unplayable ones are left", () => {
    const src = createItemSource(subject, "mam", 1, noListening);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set(["n1"]) })?.id).toMatch(/^l/);
  });
});

describe("createItemSource with a generator", () => {
  it("asks the generator for one item at the requested difficulty", () => {
    const generate = vi.fn((req: GenerateRequest) => [item(`g-${req.seed}`, req.tier, req.difficulty)]);
    const src = createItemSource({ ...base, generate }, "tan", 7);
    const got = src({ skillId: "s", difficulty: 3, excludeIds: new Set() });
    expect(got?.difficulty).toBe(3);
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ skillId: "s", tier: "tan", difficulty: 3, count: 1 }),
    );
  });

  it("retries when the generator repeats an excluded item, then gives up", () => {
    const generate = vi.fn(() => [item("same", "tan", 1)]);
    const src = createItemSource({ ...base, generate }, "tan", 7);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set(["same"]) })).toBeNull();
    expect(generate).toHaveBeenCalledTimes(10);
  });
});
