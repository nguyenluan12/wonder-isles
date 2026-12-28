import { describe, expect, it } from "vitest";
import { emptyProgress } from "../../platform/storage/model";
import { mathSubject as math } from "../../subjects/math";
import { worksheetProblems, worksheetSkills } from "./worksheet";

describe("printable worksheet", () => {
  it("makes distinct written problems with answers at the child's level", () => {
    const problems = worksheetProblems("math.add", "choi", 2, 7);
    expect(problems).toHaveLength(12);
    expect(new Set(problems.map((p) => p.question)).size).toBe(12);
    for (const p of problems) {
      expect(p.question).toMatch(/^\d+ \+ \d+ =$/);
      const [a, b] = p.question.split(/ \+ | =/).map(Number);
      expect(a! + b!).toBe(p.answer);
    }
  });

  it("works for multiplication and division, and is the same for the same seed", () => {
    const mul = worksheetProblems("math.mul", "tan", 3, 1);
    expect(mul.every((p) => / × /.test(p.question))).toBe(true);
    expect(worksheetProblems("math.div", "choi", 1, 5)).toEqual(worksheetProblems("math.div", "choi", 1, 5));
  });

  it("prints clocks: draw the hands on an empty face, or read a face and write the time", () => {
    const problems = worksheetProblems("math.time", "choi", 3, 4);
    const clocks = problems.filter((p) => p.clock);
    expect(clocks.length).toBeGreaterThanOrEqual(4);
    expect(clocks.length).toBeLessThanOrEqual(6);
    for (const p of clocks) {
      const { hour, minute, draw } = p.clock!;
      const time = `${hour} giờ${minute ? ` ${minute} phút` : ""}`;
      expect(p.answerText).toBe(time);
      expect(p.question).toBe(draw ? `Vẽ kim: ${time}` : "Đồng hồ chỉ");
    }
    expect(clocks.some((p) => p.clock!.draw)).toBe(true);
    expect(clocks.some((p) => !p.clock!.draw)).toBe(true);
    // Tán còn có đổi giờ ra phút viết như phép tính.
    const tan = worksheetProblems("math.time", "tan", 3, 4);
    expect(tan.some((p) => p.unit === "phút" && /giờ/.test(p.question))).toBe(true);
    expect(tan.filter((p) => !p.clock).every((p) => p.question.endsWith("="))).toBe(true);
  });

  it("prints money: sums of prices in đồng, notes to add up, and notes to circle to pay a price", () => {
    for (const [tier, d] of [["choi", 2], ["tan", 4]] as const) {
      const problems = worksheetProblems("math.money", tier, d, 9);
      expect(problems.length, tier).toBeGreaterThanOrEqual(8);
      const pictures = problems.filter((p) => p.money);
      expect(pictures.length).toBeGreaterThanOrEqual(2);
      expect(pictures.length).toBeLessThanOrEqual(4);
      for (const p of problems.filter((x) => !x.money)) {
        expect(p.question, p.question).toMatch(/^[\d.]+ [+−×] [\d.]+ =$/);
        expect(p.unit).toBe("đồng");
        expect(p.answerText).toBe(p.answer.toLocaleString("de-DE"));
      }
      for (const p of pictures) {
        if (p.money!.pay) {
          expect(p.question).toBe(`Khoanh tiền để trả ${p.answer.toLocaleString("de-DE")} đồng`);
          expect(p.answerText!.split(" + ").map((x) => Number(x.replace(/\./g, ""))).reduce((a, b) => a + b, 0)).toBe(p.answer);
        } else {
          expect(p.question).toBe("Có tất cả");
          expect(p.money!.notes.reduce((a, b) => a + b, 0)).toBe(p.answer);
          expect(p.unit).toBe("đồng");
        }
      }
      // Hình để cuối phiếu.
      expect(problems.findIndex((p) => p.money)).toBe(problems.length - pictures.length);
    }
  });

  it("prints measuring problems with the unit after the blank (3 m = ___ cm)", () => {
    const problems = worksheetProblems("math.length", "tan", 2, 3);
    expect(problems.length).toBeGreaterThanOrEqual(8);
    for (const p of problems.filter((x) => !x.ruler)) {
      expect(p.question, p.question).toMatch(/=$/);
      expect(p.question, p.question).not.toContain("?");
      expect(["cm", "m", "kg", "g", "l", "ml", "km"]).toContain(p.unit);
      const conv = /^(\d) (m|km|kg|l) =$/.exec(p.question);
      if (conv) expect(p.answer).toBe(Number(conv[1]) * (conv[2] === "m" ? 100 : 1000));
    }
    expect(worksheetProblems("math.add", "choi", 2, 7).every((p) => p.unit === undefined)).toBe(true);
  });

  it("draws a few rulers on measuring sheets: the child writes how long the object is", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const problems = worksheetProblems("math.length", "choi", 3, seed);
      const rulers = problems.filter((p) => p.ruler);
      expect(rulers.length).toBeLessThanOrEqual(3);
      for (const p of rulers) {
        expect(p.answer).toBe(p.ruler!.length);
        expect(p.unit).toBe("cm");
        expect(p.question).toMatch(/ dài$/);
        expect(p.ruler!.start + p.ruler!.length).toBeLessThanOrEqual(15);
      }
    }
    const all = [1, 2, 3, 4, 5].flatMap((seed) => worksheetProblems("math.length", "choi", 3, seed));
    expect(all.some((p) => p.ruler)).toBe(true);
  });

  it("offers measuring sheets only from Chồi up — Mầm compares by pictures, not units", () => {
    const ids = (tier: "mam" | "choi" | "tan") => worksheetSkills(math.skills, tier, emptyProgress("p")).skills.map((k) => k.id);
    expect(ids("mam")).not.toContain("math.length");
    expect(ids("choi")).toContain("math.length");
    expect(ids("mam")).toContain("math.add");
    expect(ids("mam")).not.toContain("math.patterns");
    expect(ids("mam")).not.toContain("math.time");
    expect(ids("choi")).toContain("math.time");
    expect(ids("choi")).toContain("math.money");
    expect(ids("choi")).toContain("math.patterns");
  });

  it("prints perimeter and area problems as one written line with the unit after the blank", () => {
    const problems = worksheetProblems("math.area", "tan", 3, 5);
    expect(problems).toHaveLength(12);
    for (const p of problems) {
      const sq = /^(Chu vi|Diện tích) hình vuông cạnh (\d+) cm =$/.exec(p.question);
      const rect = /^(Chu vi|Diện tích) hình chữ nhật dài (\d+) cm, rộng (\d+) cm =$/.exec(p.question);
      expect(sq || rect, p.question).toBeTruthy();
      const [what, a, b] = sq ? [sq[1], Number(sq[2]), Number(sq[2])] : [rect![1], Number(rect![2]), Number(rect![3])];
      if (what === "Chu vi") expect([p.answer, p.unit]).toEqual([(a! + b!) * 2, "cm"]);
      else expect([p.answer, p.unit]).toEqual([a! * b!, "cm²"]);
    }
    const hard = worksheetProblems("math.area", "tan", 5, 2, 40);
    for (const p of hard.filter((x) => x.question.startsWith("Cạnh"))) {
      const m = /^Cạnh hình vuông có chu vi (\d+) cm =$/.exec(p.question);
      expect(m, p.question).toBeTruthy();
      expect(p.answer * 4).toBe(Number(m![1]));
    }
  });

  it("gives a Mầm child pictures to count instead of written sums: groups to add, crossed-out ones to take away", () => {
    for (const d of [1, 3] as const) {
      const add = worksheetProblems("math.add", "mam", d, 5);
      expect(add).toHaveLength(8);
      expect(new Set(add.map((p) => p.question)).size).toBe(8);
      for (const p of add) {
        const pic = p.pictures!;
        expect(pic.groups).toHaveLength(2);
        expect(pic.crossed).toBeUndefined();
        expect(pic.groups[0]! + pic.groups[1]!).toBe(p.answer);
        expect(p.answer).toBeLessThanOrEqual(d === 1 ? 5 : 10);
      }
      const sub = worksheetProblems("math.sub", "mam", d, 5);
      for (const p of sub) {
        const pic = p.pictures!;
        expect(pic.groups).toHaveLength(1);
        expect(pic.crossed).toBeGreaterThanOrEqual(1);
        expect(pic.groups[0]! - pic.crossed!).toBe(p.answer);
        expect(p.answer).toBeGreaterThanOrEqual(1);
      }
    }
    expect(worksheetProblems("math.add", "choi", 1, 5).every((p) => !p.pictures)).toBe(true);
  });

  it("prints number lines with a box under one unlabelled tick for the child to write the number", () => {
    for (const [tier, d] of [["choi", 1], ["choi", 4], ["tan", 3], ["tan", 5]] as const) {
      const problems = worksheetProblems("math.compare", tier, d, 3);
      expect(problems.length, `${tier} d${d}`).toBe(6);
      expect(new Set(problems.map((p) => JSON.stringify(p.line))).size).toBe(6);
      for (const p of problems) {
        const l = p.line!;
        expect(p.answer).toBe(l.target);
        expect(l.target % l.labelEvery).not.toBe(0);
        expect(l.target).toBeGreaterThan(l.min);
        expect(l.target).toBeLessThan(l.max);
        expect((l.target - l.min) % l.step).toBe(0);
      }
    }
    const ids = (tier: "mam" | "choi") => worksheetSkills(math.skills, tier, emptyProgress("p")).skills.map((k) => k.id);
    expect(ids("choi")).toContain("math.compare");
    expect(ids("mam")).not.toContain("math.compare");
  });

  it("prints number sequences with the next number left blank, even when the child is little", () => {
    for (const [tier, d] of [["mam", 1], ["choi", 1], ["tan", 5]] as const) {
      const problems = worksheetProblems("math.patterns", tier, d, 11, 8);
      expect(problems.length, tier).toBeGreaterThanOrEqual(6);
      for (const p of problems) {
        expect(p.sequence).toBe(true);
        expect(p.question).toMatch(/^(\d+, ){3,}$/);
      }
    }
  });
});
