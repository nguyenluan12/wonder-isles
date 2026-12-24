import type { Choice, Difficulty, GenerateRequest, Item, Tier } from "../../content/types";
import { mulberry32, pick, randInt, shuffle, type Rng } from "../../lib/random";
import { base } from "./measure";

/** Tìm quy luật (Bãi Hình Khối): dãy hình lặp lại (Mầm, Chồi) và dãy số (Chồi, Tán). */
export const PATTERN_SKILL = "math.patterns";

/** Hình dùng trong dãy, theo nhóm để một dãy không lẫn quả với con vật. */
const PICTURE_SETS: readonly (readonly [string, string][])[] = [
  [
    ["apple", "quả táo"],
    ["banana", "quả chuối"],
    ["orange", "quả cam"],
    ["grapes", "chùm nho"],
    ["strawberry", "quả dâu tây"],
    ["watermelon", "quả dưa hấu"],
  ],
  [
    ["cat", "con mèo"],
    ["dog", "con chó"],
    ["fish", "con cá"],
    ["bird", "con chim"],
    ["frog", "con ếch"],
    ["chick", "gà con"],
  ],
  [
    ["shape-circle", "hình tròn"],
    ["shape-square", "hình vuông"],
    ["shape-triangle", "hình tam giác"],
    ["shape-star", "hình ngôi sao"],
    ["shape-heart", "hình trái tim"],
  ],
];

/** Mẫu lặp: chữ cái giống nhau = hình giống nhau. */
type Motif = "AB" | "AAB" | "ABB" | "ABC" | "AABB";
const PICTURE_PLAN: Record<"mam" | "choi", Record<Difficulty, { motifs: Motif[]; gapLast: boolean } | "numbers">> = {
  mam: {
    1: { motifs: ["AB"], gapLast: true },
    2: { motifs: ["AB"], gapLast: false },
    3: { motifs: ["AAB", "ABB"], gapLast: true },
    4: { motifs: ["ABC"], gapLast: true },
    5: { motifs: ["AABB", "ABC", "AAB"], gapLast: false },
  },
  choi: {
    1: { motifs: ["AAB", "ABB"], gapLast: false },
    2: { motifs: ["ABC", "AABB"], gapLast: false },
    3: "numbers",
    4: "numbers",
    5: "numbers",
  },
};

function pictureItem(rng: Rng, tier: Tier, d: Difficulty, motifs: Motif[], gapLast: boolean): Item {
  const motif = pick(rng, motifs);
  const letters = [...new Set(motif)];
  const set = pick(rng, PICTURE_SETS);
  const chosen = shuffle(rng, set).slice(0, letters.length + 1);
  const byLetter = new Map(letters.map((l, i) => [l, chosen[i]!]));
  const outsider = chosen[letters.length]!;
  const unit = motif.length;
  // Đủ 2 lượt lặp và thêm vài ô, tối đa 10 ô.
  const length = Math.min(10, unit * 2 + (unit <= 2 ? 2 : unit === 3 ? 1 : 0) + (gapLast ? 0 : 1));
  const row = Array.from({ length }, (_, i) => byLetter.get(motif[i % unit]!)!);
  // Ô trống luôn nằm sau một nhóm lặp trọn vẹn để bé nhìn ra quy luật.
  const gap = gapLast ? length - 1 : randInt(rng, unit, length - 1);
  const answer = row[gap]!;
  const wrong = [...letters.map((l) => byLetter.get(l)!).filter((x) => x[0] !== answer[0]), outsider].slice(0, 2);
  const choices: Choice[] = shuffle(rng, [{ id: answer[0], asset: answer[0] }, ...wrong.map(([asset]) => ({ id: asset, asset, errorTag: "pattern.repeat" }))]);
  const group = Array.from({ length: unit }, (_, i) => row[i]![1]).join(" – ");
  return {
    ...base(PATTERN_SKILL, tier, d, `pic:${motif}:${row.map((r) => r[0]).join(",")}:${gap}`, "Hình nào còn thiếu ở ô có dấu hỏi?", [
      "Nhìn xem nhóm hình nào cứ lặp đi lặp lại.",
      `Nhóm lặp lại là: ${group}. Đếm tiếp theo nhóm đó nhé.`,
      `Ô có dấu hỏi là ${answer[1]}.`,
    ]),
    minigame: "pattern-next",
    payload: { cells: row.map(([asset], i) => (i === gap ? null : { asset })), unit, choices, answerId: answer[0] },
  };
}

type NumberRule = { values: number[]; rule: string; steady: boolean };

const steady = (start: number, step: number, length: number, rule: string): NumberRule => ({
  values: Array.from({ length }, (_, i) => start + i * step),
  rule,
  steady: true,
});

function numberRule(rng: Rng, tier: Tier, d: Difficulty): NumberRule {
  if (tier === "choi") {
    if (d === 3) return steady(randInt(rng, 0, 10), 2, 5, "Mỗi số hơn số trước 2 đơn vị.");
    if (d === 4) {
      const step = pick(rng, [5, 10]);
      return steady(step * randInt(rng, 0, 4), step, 5, `Mỗi số hơn số trước ${step} đơn vị.`);
    }
    const step = pick(rng, [2, 3, 5]);
    const length = 5;
    return steady(step * (length - 1) + randInt(rng, 0, 12), -step, length, `Mỗi số kém số trước ${step} đơn vị.`);
  }
  switch (d) {
    case 1: {
      const step = pick(rng, [3, 4, 6, 7]);
      return steady(randInt(rng, 1, 20), step, 6, `Mỗi số hơn số trước ${step} đơn vị.`);
    }
    case 2: {
      const step = pick(rng, [4, 6, 8, 9, 11]);
      return steady(step * 5 + randInt(rng, 0, 30), -step, 6, `Mỗi số kém số trước ${step} đơn vị.`);
    }
    case 3: {
      const times = pick(rng, [2, 2, 3]);
      const start = times === 2 ? randInt(rng, 1, 6) : randInt(rng, 1, 3);
      return { values: Array.from({ length: 5 }, (_, i) => start * times ** i), rule: `Mỗi số gấp ${times} lần số trước.`, steady: false };
    }
    case 4: {
      const start = randInt(rng, 1, 10);
      const values = [start];
      for (let i = 1; i < 6; i++) values.push(values[i - 1]! + i);
      return { values, rule: "Số cộng thêm tăng dần: +1, +2, +3, +4…", steady: false };
    }
    default: {
      if (rng() < 0.5) {
        const end = randInt(rng, 2, 9);
        return { values: Array.from({ length: 5 }, (_, i) => end * 2 ** (4 - i)), rule: "Mỗi số bằng một nửa số trước.", steady: false };
      }
      const [up, down] = pick(rng, [
        [4, 2],
        [5, 3],
        [3, 1],
      ] as const);
      const values = [randInt(rng, 1, 15)];
      for (let i = 1; i < 7; i++) values.push(values[i - 1]! + (i % 2 ? up : -down));
      return { values, rule: `Cứ cộng ${up} rồi trừ ${down}, lặp lại.`, steady: false };
    }
  }
}

function numberItem(rng: Rng, tier: Tier, d: Difficulty): Item {
  const { values, rule, steady: isSteady } = numberRule(rng, tier, d);
  // Dãy đều thì ô trống ở đâu cũng suy ra được; dãy khác thì để ở cuối.
  const gap = isSteady ? randInt(rng, 1, values.length - 1) : values.length - 1;
  const answer = values[gap]!;
  const step = values[1]! - values[0]!;
  const prev = values[gap - 1]!;
  const candidates = [answer + step, answer - step, answer + 1, answer - 1, prev, answer + 2].filter((v) => v >= 0 && v !== answer);
  const wrong = [...new Set(candidates)].slice(0, 2);
  const choices: Choice[] = shuffle(rng, [{ id: "a", text: String(answer) }, ...wrong.map((v, i) => ({ id: `w${i}`, text: String(v), errorTag: "pattern.number" }))]);
  return {
    ...base(PATTERN_SKILL, tier, d, `num:${values.join(",")}:${gap}`, "Số nào còn thiếu trong dãy?", [
      "Xem từ một số sang số kế tiếp thì tăng hay giảm, và tăng giảm bao nhiêu.",
      rule,
      `Số còn thiếu là ${answer}.`,
    ]),
    minigame: "pattern-next",
    payload: { cells: values.map((v, i) => (i === gap ? null : { text: String(v) })), choices, answerId: "a" },
  };
}

export function generatePatterns(req: GenerateRequest): Item[] {
  if (req.skillId !== PATTERN_SKILL) throw new Error(`Unknown pattern skill: ${req.skillId}`);
  const rng = mulberry32(req.seed);
  return Array.from({ length: req.count }, () => {
    if (req.tier === "tan") return numberItem(rng, req.tier, req.difficulty);
    const plan = PICTURE_PLAN[req.tier][req.difficulty];
    return plan === "numbers" ? numberItem(rng, req.tier, req.difficulty) : pictureItem(rng, req.tier, req.difficulty, plan.motifs, plan.gapLast);
  });
}
