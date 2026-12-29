import { describe, expect, it } from "vitest";
import { previewItem, questionProblem } from "../../../content/custom";
import { AREA_SKILL, BALANCE_SKILL, CALENDAR_SKILL, SHARE_SKILL, SIZE_SKILL, SPOT_SKILL, CODE_SKILL, FRAME_SKILL, COPY_SKILL, BUILD_SKILL, CHART_SKILL, CLOCK_SKILL, FRACTION_SKILL, GRAPH_SKILL, MATH_LEVELS, mathQuestions, MONEY_SKILL, RULER_SKILL } from "./mathSet";

describe("mathQuestions", () => {
  it("makes ready-to-play number questions at the chosen level, all different", () => {
    const qs = mathQuestions({ skillId: "math.add", level: 0, count: 10, kind: "number", seed: 7 });
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.prompt)).size).toBe(10);
    for (const q of qs) {
      expect(q.kind).toBe("number");
      expect(q.prompt).toMatch(/^\d+ \+ \d+ = \?$/);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      const [a, b] = q.prompt.match(/\d+/g)!.map(Number);
      expect(Number(q.answers[0])).toBe(a! + b!);
    }
  });

  it("makes multiple-choice questions whose wrong answers are near misses, never the answer itself", () => {
    for (const level of MATH_LEVELS.keys()) {
      const qs = mathQuestions({ skillId: "math.mul", level, count: 6, kind: "choice", seed: level });
      for (const q of qs) {
        expect(q.kind).toBe("choice");
        expect(questionProblem({ id: "x", ...q })).toBeNull();
        expect(q.answers).toHaveLength(4);
        expect(new Set(q.answers).size).toBe(4);
        for (const a of q.answers) expect(Number(a)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("is repeatable for the same seed and changes with another", () => {
    const a = mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 1 }).map((q) => q.prompt);
    expect(mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 1 }).map((q) => q.prompt)).toEqual(a);
    expect(mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 2 }).map((q) => q.prompt)).not.toEqual(a);
  });

  it("writes measuring questions with the unit after the question mark", () => {
    const qs = mathQuestions({ skillId: "math.length", level: 3, count: 6, kind: "number", seed: 4 });
    expect(qs).toHaveLength(6);
    for (const q of qs.filter((x) => x.kind !== "ruler")) expect(q.prompt).toMatch(/ = \? (cm|m|km|kg|g|l|ml)$/);
    // Câu đọc thước trong đề đo lường thành câu "Đọc thước" thật (bé thấy thước), không thành câu chữ.
    const mixed = [1, 2, 3, 4].flatMap((seed) => mathQuestions({ skillId: "math.length", level: 1, count: 10, kind: "number", seed }));
    const rulers = mixed.filter((q) => q.kind === "ruler");
    expect(rulers.length).toBeGreaterThan(0);
    for (const q of rulers) expect(questionProblem({ id: "x", ...q })).toBeNull();
  });

  it("makes ruler-reading questions: from mark 0 at the first level, moved along the ruler later, never the same twice", () => {
    const easy = mathQuestions({ skillId: RULER_SKILL, level: 0, count: 10, kind: "number", seed: 3 });
    expect(easy).toHaveLength(10);
    for (const q of easy) {
      expect(q).toMatchObject({ kind: "ruler", answers: [] });
      expect(q.ruler!.start).toBe(0);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    const hard = mathQuestions({ skillId: RULER_SKILL, level: 4, count: 10, kind: "choice", seed: 3 });
    for (const q of hard) {
      expect(q.ruler!.start).toBeGreaterThan(0);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    const keys = hard.map((q) => JSON.stringify(q.ruler));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("makes paying questions with prices that grow by level and a picture of what is bought", () => {
    const easy = mathQuestions({ skillId: MONEY_SKILL, level: 0, count: 8, kind: "number", seed: 5 });
    expect(easy).toHaveLength(8);
    for (const q of easy) {
      expect(q).toMatchObject({ kind: "money", answers: [] });
      expect(q.money!.price).toBeLessThanOrEqual(10000);
      expect(q.image).toBeTruthy();
      expect(q.prompt).toMatch(/giá [\d.]+ đồng/);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    const hard = mathQuestions({ skillId: MONEY_SKILL, level: 4, count: 10, kind: "choice", seed: 5 });
    expect(hard.some((q) => q.money!.price > 50000)).toBe(true);
    expect(hard.every((q) => questionProblem({ id: "x", ...q }) === null)).toBe(true);
    expect(new Set(hard.map((q) => q.money!.price)).size).toBe(10);
  });

  it("makes balance questions: kilograms at the first levels, grams for the top ones, never the same thing and mass twice", () => {
    const easy = mathQuestions({ skillId: BALANCE_SKILL, level: 0, count: 6, kind: "number", seed: 5 });
    expect(easy).toHaveLength(6);
    for (const q of easy) {
      expect(q).toMatchObject({ kind: "balance", answers: [], balance: { unit: "kg" } });
      expect(q.image).toBeTruthy();
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    const hard = mathQuestions({ skillId: BALANCE_SKILL, level: 4, count: 8, kind: "choice", seed: 5 });
    expect(hard.every((q) => q.balance!.unit === "g" && questionProblem({ id: "x", ...q }) === null)).toBe(true);
    const keys = hard.map((q) => `${q.image}:${q.balance!.mass}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("makes hundred-chart questions, finding numbers and counting on in turn, never the same twice", () => {
    for (const level of [0, 2, 4]) {
      const qs = mathQuestions({ skillId: CHART_SKILL, level, count: 8, kind: "number", seed: 9 });
      expect(qs).toHaveLength(8);
      for (const q of qs) expect(questionProblem({ id: "x", ...q }), JSON.stringify(q.chart)).toBeNull();
      expect(qs.filter((q) => q.chart!.find !== undefined)).toHaveLength(4);
      expect(new Set(qs.map((q) => JSON.stringify(q.chart))).size).toBe(8);
      // Lời đề khớp với điểm bắt đầu đếm (bảng đã dời).
      for (const q of qs.filter((x) => x.chart!.skip)) expect(q.prompt).toContain(`tô các số ${q.chart!.skip!.start},`);
    }
  });

  it("makes build-a-picture questions: more pieces and spare shapes as the level rises, no picture twice", () => {
    const easy = mathQuestions({ skillId: BUILD_SKILL, level: 0, count: 4, kind: "number", seed: 3 });
    expect(easy).toHaveLength(4);
    for (const q of easy) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(q.prompt).toContain(q.build!.picture);
    }
    expect(new Set(easy.map((q) => q.build!.picture)).size).toBe(4);
    const hard = mathQuestions({ skillId: BUILD_SKILL, level: 4, count: 4, kind: "number", seed: 3 });
    expect(Math.min(...hard.map((q) => q.build!.spares))).toBeGreaterThan(Math.max(...easy.map((q) => q.build!.spares)));
  });

  it("makes picture-graph questions with pictures, bigger at higher levels, all different", () => {
    const easy = mathQuestions({ skillId: GRAPH_SKILL, level: 0, count: 6, kind: "number", seed: 4 });
    const hard = mathQuestions({ skillId: GRAPH_SKILL, level: 4, count: 6, kind: "number", seed: 4 });
    for (const q of [...easy, ...hard]) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(q.graph!.rows.every((r) => r.image)).toBe(true);
    }
    expect(new Set(easy.map((q) => JSON.stringify(q.graph))).size).toBe(6);
    expect(Math.max(...easy.flatMap((q) => q.graph!.rows.map((r) => r.count)))).toBeLessThanOrEqual(4);
    expect(Math.max(...hard.flatMap((q) => q.graph!.rows.map((r) => r.count)))).toBeGreaterThan(6);
  });

  it("makes share-equally questions with their pictures, remainders only from level 3", () => {
    const easy = mathQuestions({ skillId: SHARE_SKILL, level: 0, count: 6, kind: "number", seed: 4 });
    const hard = mathQuestions({ skillId: SHARE_SKILL, level: 4, count: 6, kind: "number", seed: 4 });
    expect(easy).toHaveLength(6);
    expect(hard).toHaveLength(6);
    for (const q of [...easy, ...hard]) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(q.image).toBeTruthy();
    }
    expect(easy.every((q) => q.share!.total % q.share!.groups === 0)).toBe(true);
  });

  it("makes spot-the-difference questions, bigger pictures with more differences at higher levels, each picture different", () => {
    const easy = mathQuestions({ skillId: SPOT_SKILL, level: 0, count: 6, kind: "number", seed: 5 });
    const hard = mathQuestions({ skillId: SPOT_SKILL, level: 4, count: 6, kind: "number", seed: 5 });
    expect(easy).toHaveLength(6);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.spot!.cols * q.spot!.rows === 4 && q.spot!.diffs === 1)).toBe(true);
    expect(hard.every((q) => q.spot!.diffs >= 3)).toBe(true);
    expect(new Set(easy.map((q) => JSON.stringify(previewItem({ id: "x", ...q })!.payload))).size).toBe(6);
    expect(new Set(easy.map((q) => q.spot!.theme)).size).toBeGreaterThan(1);
  });

  it("makes code-a-path questions: open little maps first, stones and longer routes later, all different", () => {
    const easy = mathQuestions({ skillId: CODE_SKILL, level: 0, count: 6, kind: "number", seed: 8 });
    const hard = mathQuestions({ skillId: CODE_SKILL, level: 4, count: 6, kind: "number", seed: 8 });
    expect(easy).toHaveLength(6);
    expect(hard).toHaveLength(6);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.code!.walls.length === 0)).toBe(true);
    expect(hard.every((q) => q.code!.walls.length >= 3)).toBe(true);
    expect(new Set(easy.map((q) => JSON.stringify(q.code))).size).toBe(6);
  });

  it("makes copy-a-picture questions: small 3×3 copies first, mirror halves at the top levels, all different", () => {
    const easy = mathQuestions({ skillId: COPY_SKILL, level: 0, count: 6, kind: "number", seed: 5 });
    const hard = mathQuestions({ skillId: COPY_SKILL, level: 4, count: 6, kind: "number", seed: 5 });
    expect(easy).toHaveLength(6);
    expect(hard).toHaveLength(6);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.copy!.cols === 3 && !q.copy!.mirror)).toBe(true);
    expect(hard.every((q) => q.copy!.mirror)).toBe(true);
    expect(new Set(easy.map((q) => JSON.stringify(q.copy))).size).toBe(6);
  });

  it("makes ten-frame questions: place counters first, then add, make ten, and add past ten on two frames", () => {
    const easy = mathQuestions({ skillId: FRAME_SKILL, level: 0, count: 6, kind: "number", seed: 3 });
    const ten = mathQuestions({ skillId: FRAME_SKILL, level: 2, count: 6, kind: "number", seed: 3 });
    const hard = mathQuestions({ skillId: FRAME_SKILL, level: 4, count: 6, kind: "number", seed: 3 });
    for (const set of [easy, ten, hard]) expect(set).toHaveLength(6);
    for (const q of [...easy, ...ten, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.frame!.given === 0)).toBe(true);
    expect(ten.every((q) => q.frame!.target === 10)).toBe(true);
    expect(hard.every((q) => q.frame!.target > 10)).toBe(true);
    expect(new Set(hard.map((q) => JSON.stringify(q.frame))).size).toBe(6);
  });

  it("makes size-order questions: three things smallest first at level 1, towers and up to five things later", () => {
    const easy = mathQuestions({ skillId: SIZE_SKILL, level: 0, count: 6, kind: "number", seed: 6 });
    const hard = mathQuestions({ skillId: SIZE_SKILL, level: 4, count: 6, kind: "number", seed: 6 });
    expect(easy).toHaveLength(6);
    expect(hard).toHaveLength(6);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.size!.count === 3 && q.size!.order === "small-first" && !q.size!.tower)).toBe(true);
    expect(easy.every((q) => q.image)).toBe(true);
    expect(hard.some((q) => q.size!.count >= 4)).toBe(true);
  });

  it("makes calendar questions, all different and valid, finding a first or last weekday only from level 3", () => {
    const easy = mathQuestions({ skillId: CALENDAR_SKILL, level: 0, count: 8, kind: "number", seed: 3 });
    const hard = mathQuestions({ skillId: CALENDAR_SKILL, level: 4, count: 8, kind: "number", seed: 3 });
    expect(easy).toHaveLength(8);
    expect(hard).toHaveLength(8);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.calendar!.ask.kind !== "find")).toBe(true);
  });

  it("makes area-grid questions, with a perimeter from level 3, all different", () => {
    const easy = mathQuestions({ skillId: AREA_SKILL, level: 0, count: 6, kind: "number", seed: 2 });
    const hard = mathQuestions({ skillId: AREA_SKILL, level: 3, count: 6, kind: "number", seed: 2 });
    expect(easy).toHaveLength(6);
    expect(hard).toHaveLength(6);
    for (const q of [...easy, ...hard]) expect(questionProblem({ id: "x", ...q })).toBeNull();
    expect(easy.every((q) => q.area!.perimeter === undefined)).toBe(true);
    expect(hard.every((q) => q.area!.perimeter !== undefined)).toBe(true);
  });

  it("makes shade-the-fraction questions, all different and valid", () => {
    for (const level of [0, 4]) {
      const qs = mathQuestions({ skillId: FRACTION_SKILL, level, count: 8, kind: "number", seed: 11 });
      expect(qs).toHaveLength(8);
      for (const q of qs) expect(questionProblem({ id: "x", ...q }), JSON.stringify(q.fraction)).toBeNull();
      expect(new Set(qs.map((q) => JSON.stringify(q.fraction))).size).toBe(8);
    }
  });

  it("makes clock questions: whole hours with the short hand first, both hands to five minutes at the top level", () => {
    const easy = mathQuestions({ skillId: CLOCK_SKILL, level: 0, count: 8, kind: "number", seed: 5 });
    expect(easy).toHaveLength(8);
    for (const q of easy) {
      expect(q).toMatchObject({ kind: "clock", answers: [], clock: { minute: 0 } });
      expect(q.clock!.both).toBeUndefined();
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    const half = mathQuestions({ skillId: CLOCK_SKILL, level: 1, count: 8, kind: "number", seed: 5 });
    expect(half.every((q) => q.clock!.minute % 30 === 0 && !q.clock!.both)).toBe(true);
    expect(half.some((q) => q.clock!.minute === 30)).toBe(true);
    const hard = mathQuestions({ skillId: CLOCK_SKILL, level: 4, count: 10, kind: "choice", seed: 5 });
    for (const q of hard) {
      expect(q.clock!.both).toBe(true);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
    }
    expect(hard.some((q) => q.clock!.minute % 15 !== 0)).toBe(true);
    const keys = hard.map((q) => JSON.stringify(q.clock));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("turns number sequences into questions about the next number", () => {
    const qs = mathQuestions({ skillId: "math.patterns", level: 0, count: 6, kind: "choice", seed: 3 });
    expect(qs).toHaveLength(6);
    for (const q of qs) {
      expect(q.prompt).toMatch(/^Số tiếp theo của dãy (\d+, )+\d+ là số nào\?$/);
      expect(questionProblem({ ...q, id: "x" })).toBeNull();
    }
  });
});
