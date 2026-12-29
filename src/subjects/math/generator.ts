import type {
  Choice,
  Difficulty,
  GenerateRequest,
  Item,
  MultipleChoicePayload,
  NumberInputPayload,
  Tier,
} from "../../content/types";
import { mulberry32, randInt, shuffle, type Rng } from "../../lib/random";
import { addWithoutCarry, hasBorrow, hasCarry, subtractSmallerFromLarger } from "./arithmetic";
import { generateMulDiv } from "./muldiv";
import { DOTS_SHARE, dotsItem, skipDotsItem } from "./dots";
export { DOTS_MAX, dotsItem, skipDotsItem } from "./dots";
import { generateGeometry } from "./geometry";
import { generateShapes } from "./shapes";
import { generatePatterns, PATTERN_SKILL } from "./patterns";
import { generateMeasure, MEASURE_SKILLS } from "./measure";
import { generateWorkshop, WORKSHOP_SKILLS } from "./workshop";
import { TAP_SHARE, tapCountItem } from "./tapcount";
import { TRACE_SHARE, traceDigitItem } from "./tracedigit";
import { NUMBERLINE_SHARE, numberLineItem } from "./numberline";
import { SHADE_SHARE, fractionShadeItem } from "./fractionshade";
import { PICK_SHARE, pickSumsItem } from "./pickall";
import { BALANCE_SHARE, balanceItem, SCALE_COMPARE_SHARE, scaleCompareItem } from "./balance";
import { SHAPE_BUILD_SHARE, shapeBuildItem } from "./shapebuild";
import { PLACE_SHARE, placeItItem } from "./placeit";
import { GRAPH_SHARE, pictureGraphItem } from "./graph";
import { AREA_GRID_SHARE, areaGridItem } from "./areagrid";
import { CALENDAR_SHARE, calendarItem } from "./calendar";
import { SHARE_SHARE, shareItem } from "./share";
import { SIZE_ORDER_SHARE, sizeOrderItem } from "./sizeorder";
import { TEN_SHARE, tenFrameItem } from "./tenframe";
import { GRID_COPY_SHARE, gridCopyItem } from "./gridcopy";
import { PAINT_SHAPES_SHARE, paintShapesItem } from "./paintshapes";
import { SPOT_SHARE, spotItem } from "./spot";
import { CODE_SHARE, codePathItem } from "./codepath";
import { CHART_SHARE, chartFindItem, chartSkipItem } from "./chart";

export type MathOp = "+" | "-";
export type Problem = { op: MathOp; a: number; b: number; answer: number; word: boolean };
export type ProblemSpec = {
  /** Cộng: giới hạn của tổng. Trừ: giới hạn của số bị trừ. */
  max: number;
  minOperand: number;
  /** Với phép trừ, "carry" nghĩa là có mượn. */
  carry: "none" | "required" | "any";
  word: boolean;
};

const spec = (max: number, carry: ProblemSpec["carry"], minOperand = 1, word = false): ProblemSpec => ({
  max,
  minOperand,
  carry,
  word,
});

export const PROBLEM_SPECS: Record<Tier, Record<Difficulty, ProblemSpec>> = {
  mam: { 1: spec(5, "any"), 2: spec(7, "any"), 3: spec(10, "any"), 4: spec(10, "any"), 5: spec(10, "any") },
  choi: {
    1: spec(20, "none"),
    2: spec(20, "required"),
    3: spec(100, "none"),
    4: spec(100, "required"),
    5: spec(100, "any"),
  },
  tan: {
    1: spec(1000, "none", 10),
    2: spec(1000, "required", 10),
    3: spec(10000, "required", 10),
    4: spec(1000, "any", 10, true),
    5: spec(10000, "any", 10, true),
  },
};

export const MATH_SKILL_OPS: Record<string, MathOp> = { "math.add": "+", "math.sub": "-" };

const MAX_ATTEMPTS = 1000;

export function generateProblem(op: MathOp, s: ProblemSpec, rng: Rng): Problem {
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    let a: number;
    let b: number;
    if (op === "+") {
      a = randInt(rng, s.minOperand, s.max - s.minOperand);
      b = randInt(rng, s.minOperand, s.max - a);
    } else {
      a = randInt(rng, s.minOperand + 1, s.max);
      b = randInt(rng, s.minOperand, a - 1);
    }
    const regroups = op === "+" ? hasCarry(a, b) : hasBorrow(a, b);
    if (s.carry === "required" && !regroups) continue;
    if (s.carry === "none" && regroups) continue;
    return { op, a, b, answer: op === "+" ? a + b : a - b, word: s.word };
  }
  throw new Error(`Cannot generate ${op} problem for spec ${JSON.stringify(s)}`);
}

const SIGN: Record<MathOp, string> = { "+": "+", "-": "−" };

function hintsFor(p: Problem, tier: Tier): [string, string, string] {
  const { a, b, answer } = p;
  if (tier === "mam") {
    return p.op === "+"
      ? ["Đếm tất cả các quả táo nhé!", `Đếm nhóm đầu được ${a}, đếm tiếp thêm ${b} nữa.`, `${a} thêm ${b} là ${answer}. Chạm vào số ${answer} nhé!`]
      : ["Đếm số táo còn lại nhé!", `Có ${a} quả, sóc ăn ${b} quả. Đừng đếm lõi táo.`, `${a} bớt ${b} còn ${answer}. Chạm vào số ${answer} nhé!`];
  }
  return p.op === "+"
    ? ["Cộng hàng đơn vị trước nhé!", "Nếu một hàng được 10 trở lên thì nhớ 1 sang hàng bên trái.", `${a} + ${b} = ${answer}`]
    : ["Trừ hàng đơn vị trước nhé!", "Nếu số trên nhỏ hơn số dưới thì mượn 1 ở hàng bên trái.", `${a} − ${b} = ${answer}`];
}

function wordPrompt(p: Problem): string {
  return p.op === "+"
    ? `Thuyền chở ${p.a} quả dừa, cập cảng lấy thêm ${p.b} quả. Trên thuyền có tất cả bao nhiêu quả dừa?`
    : `Kho có ${p.a} viên pha lê, thợ mỏ lấy đi ${p.b} viên. Kho còn lại bao nhiêu viên pha lê?`;
}

function pictureChoices(p: Problem, rng: Rng): Choice[] {
  const candidates = [-2, -1, 1, 2]
    .map((d) => p.answer + d)
    .filter((n) => n >= 1 && n <= 10);
  const distractors = shuffle(rng, candidates).slice(0, 2);
  const choice = (n: number): Choice => ({
    id: `c${n}`,
    text: String(n),
    asset: "dot",
    count: n,
    ...(n !== p.answer && (n === p.a || n === p.b) ? { errorTag: "count.only-one-group" } : {}),
  });
  return shuffle(rng, [p.answer, ...distractors]).map(choice);
}

function numberErrorTags(p: Problem): NumberInputPayload["errorTags"] {
  const tags =
    p.op === "+"
      ? [{ value: addWithoutCarry(p.a, p.b), tag: "add.forgot-carry" }]
      : [{ value: subtractSmallerFromLarger(p.a, p.b), tag: "sub.smaller-from-larger" }];
  return tags.filter((t) => t.value !== p.answer);
}

export function problemToItem(skillId: string, tier: Tier, difficulty: Difficulty, p: Problem, rng: Rng): Item {
  const common = {
    id: `${skillId}:${tier}:${p.a}${p.op}${p.b}`,
    skillId,
    tier,
    difficulty,
    promptLang: "vi-VN" as const,
    hints: hintsFor(p, tier),
  };

  if (tier === "mam") {
    const payload: MultipleChoicePayload = {
      visuals:
        p.op === "+"
          ? [{ asset: "apple", count: p.a }, { asset: "apple", count: p.b }]
          : [{ asset: "apple", count: p.answer }, { asset: "apple-core", count: p.b }],
      choices: pictureChoices(p, rng),
      answerId: `c${p.answer}`,
    };
    return {
      ...common,
      minigame: "multiple-choice",
      prompt:
        p.op === "+"
          ? "Có tất cả bao nhiêu quả táo?"
          : `Có ${p.a} quả táo, sóc ăn mất ${p.b} quả. Còn lại mấy quả táo?`,
      payload,
    };
  }

  const payload: NumberInputPayload = {
    ...(p.word ? {} : { expression: `${p.a} ${SIGN[p.op]} ${p.b} = ?` }),
    answer: p.answer,
    errorTags: numberErrorTags(p),
  };
  return {
    ...common,
    minigame: "number-input",
    prompt: p.word ? wordPrompt(p) : `Tính ${p.a} ${SIGN[p.op]} ${p.b}`,
    payload,
  };
}

/** Phần câu Chồi dễ (độ khó 1–2) thành trò lật thẻ "phép tính ↔ kết quả". */
export const MEMORY_SHARE = 0.2;

/** Lật thẻ: 3–4 phép tính khác kết quả nhau, mỗi phép đi cặp với kết quả của nó. */
export function memoryItem(skillId: string, op: MathOp, difficulty: Difficulty, rng: Rng): Item | null {
  const s = PROBLEM_SPECS.choi[difficulty];
  const want = difficulty >= 2 ? 4 : 3;
  const picked: Problem[] = [];
  for (let i = 0; i < 200 && picked.length < want; i++) {
    const p = generateProblem(op, s, rng);
    if (!picked.some((q) => q.answer === p.answer)) picked.push(p);
  }
  if (picked.length < want) return null;
  const sums = picked.map((p) => `${p.a} ${SIGN[p.op]} ${p.b}`);
  return {
    id: `${skillId}:choi:memory:${sums.join(",")}`,
    skillId,
    tier: "choi",
    difficulty,
    promptLang: "vi-VN",
    minigame: "memory-flip",
    prompt: "Lật thẻ: tìm phép tính và kết quả của nó!",
    hints: [
      "Lúc đầu nhìn thật kỹ chỗ của từng thẻ nhé.",
      "Tính nhẩm phép tính trên thẻ vừa lật, rồi tìm thẻ có kết quả đó.",
      picked.map((p, i) => `${sums[i]} = ${p.answer}`).join(" · "),
    ],
    payload: { pairs: picked.map((p, i) => ({ left: { text: sums[i]! }, right: { text: String(p.answer) } })) },
  };
}

const VI_NUMBER = ["", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];
const COUNT_ASSETS = ["apple", "banana", "orange", "strawberry", "fish", "star"];

/** Mầm: lật thẻ "số ↔ nhóm hình" — đọc to số bằng tiếng Việt khi lật (bé chưa cần biết đọc). */
export function countingMemoryItem(skillId: string, difficulty: Difficulty, rng: Rng): Item {
  const max = Math.min(PROBLEM_SPECS.mam[difficulty].max, 7);
  const numbers = shuffle(rng, Array.from({ length: max }, (_, i) => i + 1)).slice(0, 3);
  const assets = shuffle(rng, COUNT_ASSETS);
  return {
    id: `${skillId}:mam:count-memory:${numbers.join(",")}`,
    skillId,
    tier: "mam",
    difficulty,
    promptLang: "vi-VN",
    minigame: "memory-flip",
    prompt: "Lật thẻ: tìm con số và nhóm hình có đúng bấy nhiêu!",
    hints: [
      "Lúc đầu nhìn thật kỹ chỗ của từng thẻ nhé.",
      "Lật thẻ hình, đếm từng cái một, rồi tìm thẻ có con số đó.",
      numbers.map((n) => `${n} = ${VI_NUMBER[n]}`).join(" · "),
    ],
    payload: {
      lang: "vi-VN",
      pairs: numbers.map((n, i) => ({ left: { text: String(n) }, right: { asset: assets[i % assets.length]!, count: n }, say: VI_NUMBER[n]! })),
    },
  };
}

export function generateMath(req: GenerateRequest): Item[] {
  // "Nối số" chỉ khi xin một câu (phiếu in xin nhiều câu); bộ sinh riêng để phép tính theo seed cũ giữ nguyên.
  if (req.count === 1) {
    const dots = mulberry32(req.seed ^ 0x51ed2701);
    if (req.tier === "choi" && req.skillId === "math.mul" && dots() < DOTS_SHARE) return [skipDotsItem(req.skillId, req.difficulty, dots)];
    if (req.tier === "mam" && (req.skillId === "math.add" || req.skillId === "math.sub") && dots() < DOTS_SHARE) {
      return [dotsItem(req.skillId, req.difficulty, dots)];
    }
    // Bộ sinh riêng để các câu theo seed cũ giữ nguyên.
    const tap = mulberry32(req.seed ^ 0x7a9c3b15);
    if (req.tier === "mam" && req.skillId === "math.add" && tap() < TAP_SHARE) return [tapCountItem(req.skillId, req.difficulty, tap)];
    const trace = mulberry32(req.seed ^ 0x3c6ef372);
    if (req.tier === "mam" && req.skillId === "math.compare" && trace() < TRACE_SHARE) return [traceDigitItem(req.skillId, req.difficulty, trace)];
    const line = mulberry32(req.seed ^ 0x2545f491);
    if (req.tier !== "mam" && req.skillId === "math.compare" && line() < NUMBERLINE_SHARE) return [numberLineItem(req.skillId, req.tier, req.difficulty, line)];
    const shade = mulberry32(req.seed ^ 0x1b873593);
    if (req.tier === "tan" && req.skillId === "math.fraction" && shade() < SHADE_SHARE) return [fractionShadeItem(req.skillId, req.difficulty, shade)];
    const pickAll = mulberry32(req.seed ^ 0x6c078965);
    if (((req.skillId === "math.add" && req.tier !== "mam") || (req.skillId === "math.mul" && req.tier === "tan")) && pickAll() < PICK_SHARE) {
      return [pickSumsItem(req.skillId, req.tier, req.difficulty, pickAll)];
    }
    const balance = mulberry32(req.seed ^ 0x09e3779b);
    if (req.tier !== "mam" && req.skillId === "math.length" && balance() < BALANCE_SHARE) return [balanceItem(req.skillId, req.tier, req.difficulty, balance)];
    const scale = mulberry32(req.seed ^ 0x2c1b3c6d);
    if (req.tier === "mam" && req.skillId === "math.length" && scale() < SCALE_COMPARE_SHARE) return [scaleCompareItem(req.skillId, req.difficulty, scale)];
    const build = mulberry32(req.seed ^ 0x165667b1);
    if (req.tier !== "tan" && req.skillId === "math.shapes" && build() < SHAPE_BUILD_SHARE) return [shapeBuildItem(req.skillId, req.tier, req.difficulty, build)];
    const place = mulberry32(req.seed ^ 0x7f4a7c15);
    if (req.tier === "mam" && req.skillId === "math.shapes" && place() < PLACE_SHARE) return [placeItItem(req.skillId, req.difficulty, place)];
    const graph = mulberry32(req.seed ^ 0x68e31da4);
    if (req.tier === "choi" && req.skillId === "math.compare" && graph() < GRAPH_SHARE) return [pictureGraphItem(req.skillId, req.difficulty, graph)];
    const areaGrid = mulberry32(req.seed ^ 0x3243f6a8);
    if (req.tier === "tan" && req.skillId === "math.area" && areaGrid() < AREA_GRID_SHARE) return [areaGridItem(req.skillId, req.difficulty, areaGrid)];
    const calendar = mulberry32(req.seed ^ 0x4f1bbcdc);
    if (req.tier !== "mam" && req.skillId === "math.time" && calendar() < CALENDAR_SHARE) return [calendarItem(req.skillId, req.tier, req.difficulty, calendar)];
    const code = mulberry32(req.seed ^ 0x6a09e667);
    if (req.tier !== "mam" && req.skillId === "math.patterns" && code() < CODE_SHARE) return [codePathItem(req.skillId, req.tier, req.difficulty, code)];
    const spot = mulberry32(req.seed ^ 0x5be0cd19);
    if (req.tier !== "tan" && req.skillId === "math.shapes" && spot() < SPOT_SHARE) return [spotItem(req.skillId, req.tier, req.difficulty, spot)];
    const sizeOrder = mulberry32(req.seed ^ 0x1f83d9ab);
    if (req.tier === "mam" && req.skillId === "math.length" && sizeOrder() < SIZE_ORDER_SHARE) return [sizeOrderItem(req.skillId, req.difficulty, sizeOrder)];
    const share = mulberry32(req.seed ^ 0x2f8a3c71);
    if (req.tier !== "mam" && req.skillId === "math.div" && share() < SHARE_SHARE) return [shareItem(req.skillId, req.tier, req.difficulty, share)];
    const ten = mulberry32(req.seed ^ 0x510e527f);
    if (req.tier !== "tan" && (req.skillId === "math.add" || req.skillId === "math.sub") && ten() < TEN_SHARE) return [tenFrameItem(req.skillId, req.tier, req.difficulty, ten)];
    const grid = mulberry32(req.seed ^ 0x9b05688c);
    if (((req.tier !== "tan" && req.skillId === "math.shapes") || (req.tier === "tan" && req.skillId === "math.geometry")) && grid() < GRID_COPY_SHARE) {
      return [gridCopyItem(req.skillId, req.tier, req.difficulty, grid)];
    }
    const paint = mulberry32(req.seed ^ 0x7feb352d);
    if (req.tier === "mam" && req.skillId === "math.shapes" && paint() < PAINT_SHAPES_SHARE) return [paintShapesItem(req.skillId, req.difficulty, paint)];
    const chart = mulberry32(req.seed ^ 0x5bd1e995);
    if (req.tier !== "mam" && req.skillId === "math.compare" && chart() < CHART_SHARE) return [chartFindItem(req.skillId, req.tier, req.difficulty, chart)];
    if (req.tier !== "mam" && req.skillId === "math.mul" && chart() < CHART_SHARE) return [chartSkipItem(req.skillId, req.tier, req.difficulty, chart)];
  }
  if (req.skillId === "math.mul" || req.skillId === "math.div") return generateMulDiv(req);
  if (req.skillId === "math.shapes") return generateShapes(req);
  if (req.skillId === "math.geometry") return generateGeometry(req);
  if (req.skillId === PATTERN_SKILL) return generatePatterns(req);
  if ((MEASURE_SKILLS as readonly string[]).includes(req.skillId)) return generateMeasure(req);
  if ((WORKSHOP_SKILLS as readonly string[]).includes(req.skillId)) return generateWorkshop(req);
  const op = MATH_SKILL_OPS[req.skillId];
  if (!op) throw new Error(`Unknown math skill: ${req.skillId}`);
  const rng = mulberry32(req.seed);
  // Bộ sinh riêng cho quyết định "lật thẻ" để các phép tính theo seed cũ giữ nguyên.
  const pick = mulberry32(req.seed ^ 0x2f6b3a1d);
  if (req.tier === "choi" && req.difficulty <= 2 && req.count === 1 && pick() < MEMORY_SHARE) {
    const memory = memoryItem(req.skillId, op, req.difficulty, pick);
    if (memory) return [memory];
  }
  if (req.tier === "mam" && op === "+" && req.difficulty <= 3 && req.count === 1 && pick() < MEMORY_SHARE) {
    return [countingMemoryItem(req.skillId, req.difficulty, pick)];
  }
  const s = PROBLEM_SPECS[req.tier][req.difficulty];
  return Array.from({ length: req.count }, () =>
    problemToItem(req.skillId, req.tier, req.difficulty, generateProblem(op, s, rng), rng),
  );
}
