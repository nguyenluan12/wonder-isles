import { describe, expect, it } from "vitest";
import { validateItem, validateLesson } from "./validate";

const validMc = {
  id: "t1",
  skillId: "math.add",
  tier: "mam",
  difficulty: 1,
  minigame: "multiple-choice",
  prompt: "Có mấy quả táo?",
  hints: ["Đếm nhé", "Đếm từng quả", "Là 2"],
  payload: {
    visuals: [{ asset: "apple", count: 2 }],
    choices: [
      { id: "a", text: "1" },
      { id: "b", text: "2" },
    ],
    answerId: "b",
  },
};

describe("validateItem", () => {
  it("accepts a valid item", () => {
    const r = validateItem(validMc);
    expect(r.ok).toBe(true);
  });

  it("rejects a payload whose answerId matches no choice", () => {
    const r = validateItem({ ...validMc, payload: { ...validMc.payload, answerId: "zzz" } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("t1.payload");
  });

  it("rejects an unknown minigame type", () => {
    expect(validateItem({ ...validMc, minigame: "tetris" }).ok).toBe(false);
  });

  it("rejects a choice with neither text nor asset", () => {
    const payload = { ...validMc.payload, choices: [{ id: "a" }, { id: "b", text: "2" }] };
    expect(validateItem({ ...validMc, payload }).ok).toBe(false);
  });

  it("requires exactly three hints", () => {
    expect(validateItem({ ...validMc, hints: ["a", "b"] }).ok).toBe(false);
  });

  it("requires an integer answer for number-input", () => {
    const item = { ...validMc, minigame: "number-input", payload: { answer: 2.5 } };
    expect(validateItem(item).ok).toBe(false);
    expect(validateItem({ ...item, payload: { answer: 3, expression: "1 + 2 = ?" } }).ok).toBe(true);
  });

  it("validates float-sink-lab payloads", () => {
    const item = {
      ...validMc,
      minigame: "float-sink-lab",
      payload: { object: { asset: "stone", name: "Hòn đá" }, floats: false },
    };
    expect(validateItem(item).ok).toBe(true);
  });
});

describe("sort-bins payload", () => {
  const item = (payload: unknown) => ({ ...validMc, minigame: "sort-bins", payload });
  const bins = [{ id: "a", label: "A" }, { id: "b", label: "B" }];

  it("accepts items that point to known bins", () => {
    expect(validateItem(item({ bins, items: [{ card: { text: "x" }, bin: "a" }, { card: { asset: "apple" }, bin: "b" }] })).ok).toBe(true);
  });

  it("rejects items pointing to unknown bins", () => {
    expect(validateItem(item({ bins, items: [{ card: { text: "x" }, bin: "a" }, { card: { text: "y" }, bin: "z" }] })).ok).toBe(false);
  });
});

describe("validateLesson", () => {
  const lesson = {
    id: "l1",
    regionId: "rung-cong-tru",
    tier: "mam",
    steps: [
      { type: "say", text: "Chào bạn!" },
      { type: "show", visuals: [{ asset: "apple", count: 3 }], caption: "Ba quả táo" },
      { type: "try", item: validMc },
    ],
  };

  it("accepts a valid lesson", () => {
    expect(validateLesson(lesson).ok).toBe(true);
  });

  it("validates the payload of try steps", () => {
    const bad = {
      ...lesson,
      steps: [{ type: "try", item: { ...validMc, payload: { choices: [], answerId: "x" } } }],
    };
    const r = validateLesson(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("l1");
  });
});
