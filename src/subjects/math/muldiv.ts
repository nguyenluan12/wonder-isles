import type { Difficulty, GenerateRequest, Item, NumberInputPayload, Tier, Visual } from "../../content/types";
import { mulberry32, pick, randInt, type Rng } from "../../lib/random";

export type MulDivSpec = {
  /** Thừa số "bảng nhân" (với phép chia: số chia). */
  tables: number[];
  /** Thừa số còn lại (với phép chia: thương). */
  factor: [number, number];
  word: boolean;
};
export type MulDivProblem = { skillId: string; a: number; b: number; answer: number; word: boolean };

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const spec = (tables: number[], factor: [number, number], word = false): MulDivSpec => ({ tables, factor, word });

/** Chỉ Chồi và Tán có nhân/chia. */
export const MULDIV_SPECS: Record<Exclude<Tier, "mam">, Record<Difficulty, MulDivSpec>> = {
  choi: {
    1: spec([2], [1, 10]),
    2: spec([2, 5], [1, 10]),
    3: spec([2, 3, 5], [1, 10]),
    4: spec([2, 3, 4, 5], [1, 10]),
    5: spec([2, 3, 4, 5], [2, 10]),
  },
  tan: {
    1: spec(range(2, 9), [2, 9]),
    2: spec(range(6, 9), [2, 9]),
    3: spec(range(2, 9), [11, 99]),
    4: spec(range(2, 9), [101, 999]),
    5: spec(range(2, 9), [11, 99], true),
  },
};

export function mulDivProblem(skillId: string, s: MulDivSpec, rng: Rng): MulDivProblem {
  const table = pick(rng, s.tables);
  const factor = randInt(rng, s.factor[0], s.factor[1]);
  if (skillId === "math.mul") return { skillId, a: table, b: factor, answer: table * factor, word: s.word };
  // Chia hết: (bảng × thương) : bảng = thương.
  return { skillId, a: table * factor, b: table, answer: factor, word: s.word };
}

function hints(p: MulDivProblem): [string, string, string] {
  if (p.skillId === "math.mul") {
    const repeated = p.b <= 6 ? Array(p.b).fill(p.a).join(" + ") : `${p.a} + ${p.a} + ... (${p.b} lần)`;
    return ["Phép nhân là cộng nhiều lần một số.", `${p.a} × ${p.b} nghĩa là ${repeated}.`, `${p.a} × ${p.b} = ${p.answer}`];
  }
  return ["Phép chia là chia đều thành các phần bằng nhau.", `Nghĩ xem: ${p.b} × mấy = ${p.a}?`, `${p.a} : ${p.b} = ${p.answer}`];
}

function visuals(p: MulDivProblem): Visual[] | undefined {
  if (p.skillId === "math.mul" && p.b <= 6 && p.a * p.b <= 30) {
    return Array.from({ length: p.b }, () => ({ asset: "apple", count: p.a }));
  }
  if (p.skillId === "math.div" && p.a <= 20) return [{ asset: "apple", count: p.a }];
  return undefined;
}

function wordPrompt(p: MulDivProblem): string {
  return p.skillId === "math.mul"
    ? `Mỗi chiếc thuyền chở ${p.b} người. Có ${p.a} chiếc thuyền như vậy. Các thuyền chở tất cả bao nhiêu người?`
    : `Có ${p.a} quả dừa chia đều vào ${p.b} giỏ. Mỗi giỏ có mấy quả dừa?`;
}

function toItem(p: MulDivProblem, tier: Tier, difficulty: Difficulty): Item {
  const sign = p.skillId === "math.mul" ? "×" : ":";
  const wrong =
    p.skillId === "math.mul"
      ? [{ value: p.a + p.b, tag: "mul.added-instead" }]
      : [{ value: p.a - p.b, tag: "div.subtracted-instead" }];
  const v = p.word ? undefined : visuals(p);
  const payload: NumberInputPayload = {
    ...(v ? { visuals: v } : {}),
    ...(p.word ? {} : { expression: `${p.a} ${sign} ${p.b} = ?` }),
    answer: p.answer,
    errorTags: wrong.filter((w) => w.value !== p.answer && w.value >= 0),
  };
  return {
    id: `${p.skillId}:${tier}:${p.a}${sign}${p.b}`,
    skillId: p.skillId,
    tier,
    difficulty,
    minigame: "number-input",
    prompt: p.word ? wordPrompt(p) : `Tính ${p.a} ${sign} ${p.b}`,
    promptLang: "vi-VN",
    hints: hints(p),
    payload,
  };
}

export function generateMulDiv(req: GenerateRequest): Item[] {
  if (req.tier === "mam") throw new Error("Multiplication/division is not offered to Mầm");
  const rng = mulberry32(req.seed);
  const s = MULDIV_SPECS[req.tier][req.difficulty];
  return Array.from({ length: req.count }, () => toItem(mulDivProblem(req.skillId, s, rng), req.tier, req.difficulty));
}
