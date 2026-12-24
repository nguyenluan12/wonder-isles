import { describe, expect, it } from "vitest";
import { previewItem, questionProblem } from "../../../content/custom";
import { SUBJECTS } from "../../../content/registry";
import type { MultipleChoicePayload } from "../../../content/types";
import { bankQuestions, bankRegions } from "./bankSet";

describe("bankQuestions", () => {
  it("lists the regions whose ready-made multiple-choice questions can be copied, per band", () => {
    const regions = bankRegions(SUBJECTS, "choi").map((r) => r.region.id);
    expect(regions).toContain("vuon-thu");
    expect(regions).toContain("ho-chim-noi");
    expect(regions).not.toContain("rung-cong-tru");
  });

  it("copies picture questions as picture-only answers, keeping the right answer first and playable", () => {
    const qs = bankQuestions(SUBJECTS, "vuon-thu", "choi", 10, 1);
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.prompt)).size).toBe(10);
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      const p = previewItem({ id: "x", ...q })!.payload as MultipleChoicePayload;
      expect(p.choices.length).toBe(q.answers.length);
    }
    const pictured = qs.find((q) => q.pictureOnly);
    expect(pictured?.answerImages?.every(Boolean)).toBe(true);
  });

  it("copies thermometer readings too, keeping the scale and a hint picture the studio knows", () => {
    const qs = bankQuestions(SUBJECTS, "vuon-nhiet-do", "tan", 40, 2);
    const thermo = qs.filter((q) => q.kind === "thermo");
    expect(thermo.length).toBeGreaterThan(2);
    for (const q of thermo) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.minigame).toBe("thermometer-read");
    }
    expect(thermo.some((q) => q.thermo!.context)).toBe(true);
  });

  it("copies clock questions as clock questions, keeping whether the child sets both hands", () => {
    const qs = bankQuestions(SUBJECTS, "lop-hoc-vui", "tan", 60, 3).filter((q) => q.kind === "clock");
    expect(qs.length).toBeGreaterThanOrEqual(3);
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.payload).toMatchObject({ move: "both" });
    }
    expect(qs.some((q) => q.prompt.startsWith("Set the clock"))).toBe(true);
  });

  it("gives what there is when asking for more than the bank has", () => {
    const inBank = bankRegions(SUBJECTS, "mam").find((r) => r.region.id === "doi-am-thanh")!.count;
    expect(inBank).toBeLessThan(20);
    expect(bankQuestions(SUBJECTS, "doi-am-thanh", "mam", 20, 1)).toHaveLength(inBank);
  });

  it("keeps the reading passage of reading questions (Thư Viện Truyện)", () => {
    const qs = bankQuestions(SUBJECTS, "thu-vien-truyen", "tan", 20, 1);
    expect(qs.length).toBeGreaterThanOrEqual(6);
    expect(qs.every((q) => q.passage && q.passage.length > 20)).toBe(true);
  });
});
