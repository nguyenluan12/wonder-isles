import { describe, expect, it } from "vitest";
import { buildCustomSubject, CUSTOM_MIN, exportQuestions, mergeQuestions, parseQuestionsFile, type CustomQuestion } from "./custom";
import type { MultipleChoicePayload } from "./types";
import { validateItem } from "./validate";

const q = (n: number): CustomQuestion => ({ id: `q${n}`, prompt: `Câu hỏi ${n}?`, answers: [`Đúng ${n}`, `Sai ${n}`, `Sai nữa ${n}`] });

describe("buildCustomSubject", () => {
  it("needs at least 6 questions", () => {
    expect(CUSTOM_MIN).toBe(6);
    expect(buildCustomSubject([1, 2, 3, 4, 5].map(q))).toBeNull();
  });

  it("builds one island with a practice-and-guardian region for every tier", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map(q))!;
    expect(s.island.name).toBe("Đảo Của Em");
    expect(s.regions[0].nodes.map((n) => n.kind)).toEqual(["practice", "practice", "practice", "challenge"]);
    expect(s.skills[0].tiers).toEqual(["mam", "choi", "tan"]);
    expect(s.items).toHaveLength(18);
  });

  it("turns each question into a valid multiple-choice item whose first answer is correct", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map(q))!;
    for (const item of s.items!) {
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      const p = item.payload as MultipleChoicePayload;
      expect(p.choices.find((c) => c.id === p.answerId)?.text).toMatch(/^Đúng/);
    }
  });

  it("shows the chosen picture above the question", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => ({ ...q(n), image: "cat" })))!;
    expect((s.items![0].payload as MultipleChoicePayload).visuals).toEqual([{ asset: "cat", count: 1 }]);
  });

  it("drops blank answers", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => ({ ...q(n), answers: [`Đúng ${n}`, " ", `Sai ${n}`, ""] })))!;
    expect((s.items![0].payload as MultipleChoicePayload).choices).toHaveLength(2);
  });
});

describe("question files", () => {
  it("round-trips questions through the export format", () => {
    const qs = [q(1), { ...q(2), image: "cat" }];
    const r = parseQuestionsFile(exportQuestions(qs));
    expect(r).toEqual({ ok: true, value: qs });
  });

  it("rejects files that are not question exports", () => {
    expect(parseQuestionsFile("not json").ok).toBe(false);
    expect(parseQuestionsFile(JSON.stringify({ format: "other", questions: [] })).ok).toBe(false);
    expect(parseQuestionsFile(JSON.stringify({ format: "qdtt-questions", version: 1, questions: [{ id: "x", prompt: "", answers: ["a"] }] })).ok).toBe(false);
  });

  it("merges imported questions without duplicating ids", () => {
    expect(mergeQuestions([q(1), q(2)], [q(2), q(3)]).map((x) => x.id)).toEqual(["q1", "q2", "q3"]);
  });
});
