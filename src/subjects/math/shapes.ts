import type { Difficulty, GenerateRequest, Item, Tier } from "../../content/types";
import { mulberry32, randInt, shuffle, type Rng } from "../../lib/random";

export type Shape = { id: string; asset: string; name: string };
export const SHAPES: readonly Shape[] = [
  { id: "circle", asset: "shape-circle", name: "hình tròn" },
  { id: "square", asset: "shape-square", name: "hình vuông" },
  { id: "triangle", asset: "shape-triangle", name: "hình tam giác" },
  { id: "star", asset: "shape-star", name: "hình ngôi sao" },
  { id: "heart", asset: "shape-heart", name: "hình trái tim" },
];

/** Đồ vật quanh em và hình dạng của chúng (chỉ dùng hình tròn / vuông / tam giác). */
export const SHAPE_OBJECTS: readonly { asset: string; label: string; shape: string }[] = [
  { asset: "orange", label: "quả cam", shape: "circle" },
  { asset: "ball", label: "quả bóng", shape: "circle" },
  { asset: "coin", label: "đồng xu", shape: "circle" },
  { asset: "obj-clock", label: "đồng hồ", shape: "circle" },
  { asset: "obj-donut", label: "bánh donut", shape: "circle" },
  { asset: "obj-gift", label: "hộp quà", shape: "square" },
  { asset: "obj-window", label: "cửa sổ", shape: "square" },
  { asset: "obj-dice", label: "xúc xắc", shape: "square" },
  { asset: "obj-picture", label: "bức tranh", shape: "square" },
  { asset: "obj-pizza", label: "miếng pizza", shape: "triangle" },
  { asset: "obj-tent", label: "cái lều", shape: "triangle" },
  { asset: "obj-mountain", label: "ngọn núi", shape: "triangle" },
  { asset: "obj-warning", label: "biển báo", shape: "triangle" },
];

const BASIC = SHAPES.slice(0, 3);
const shapeOf = (id: string) => SHAPES.find((s) => s.id === id)!;
const pickN = <T,>(rng: Rng, arr: readonly T[], n: number) => shuffle(rng, arr).slice(0, n);

function base(id: string, tier: Tier, difficulty: Difficulty, prompt: string, hints: [string, string, string]) {
  return { id, skillId: "math.shapes", tier, difficulty, prompt, promptLang: "vi-VN" as const, hints };
}

/** Chọn hình theo tên. */
function nameToShape(rng: Rng, tier: Tier, d: Difficulty, pool: readonly Shape[]): Item {
  const [target, ...others] = pickN(rng, pool, 3);
  const choices = shuffle(rng, [target, ...others]).map((s) => ({ id: s.id, asset: s.asset }));
  return {
    ...base(`math.shapes:${tier}:name:${choices.map((c) => c.id).join(",")}:${target.id}`, tier, d, `Chạm vào ${target.name} nhé!`, [
      "Nhìn kỹ các cạnh và góc của mỗi hình.",
      target.id === "circle" ? "Hình tròn không có góc nào." : target.id === "triangle" ? "Hình tam giác có 3 cạnh." : target.id === "square" ? "Hình vuông có 4 cạnh bằng nhau." : `Tìm ${target.name}.`,
      `Đây là ${target.name}.`,
    ]),
    minigame: "multiple-choice",
    payload: { choices, answerId: target.id },
  };
}

/** Gọi tên hình (chữ). */
function shapeToName(rng: Rng, tier: Tier, d: Difficulty): Item {
  const [target, ...others] = pickN(rng, SHAPES, 3);
  const choices = shuffle(rng, [target, ...others]).map((s) => ({ id: s.id, text: s.name }));
  return {
    ...base(`math.shapes:${tier}:what:${choices.map((c) => c.id).join(",")}:${target.id}`, tier, d, "Đây là hình gì?", [
      "Đếm số cạnh của hình nhé.",
      "Tròn: không có góc · Tam giác: 3 cạnh · Vuông: 4 cạnh bằng nhau.",
      `Đây là ${target.name}.`,
    ]),
    minigame: "multiple-choice",
    payload: { visuals: [{ asset: target.asset, count: 1 }], choices, answerId: target.id },
  };
}

/** Đồ vật nào có dạng hình …? */
function objectOfShape(rng: Rng, tier: Tier, d: Difficulty): Item {
  const target = BASIC[randInt(rng, 0, BASIC.length - 1)];
  const right = pickN(rng, SHAPE_OBJECTS.filter((o) => o.shape === target.id), 1)[0];
  const wrong = pickN(rng, SHAPE_OBJECTS.filter((o) => o.shape !== target.id), 2);
  const choices = shuffle(rng, [right, ...wrong]).map((o) => ({ id: o.asset, asset: o.asset }));
  return {
    ...base(`math.shapes:${tier}:obj:${choices.map((c) => c.id).join(",")}`, tier, d, `Đồ vật nào có dạng ${target.name}?`, [
      `Nhớ lại ${target.name} trông thế nào nhé.`,
      "Nhìn đường viền bên ngoài của đồ vật.",
      `Đồ vật đúng có dạng ${target.name}.`,
    ]),
    minigame: "multiple-choice",
    payload: { visuals: [{ asset: target.asset, count: 1 }], choices, answerId: right.asset },
  };
}

/** Đếm số hình của một loại trong hình hỗn hợp. */
function countShape(rng: Rng, tier: Tier, d: Difficulty): Item {
  const [target, other] = pickN(rng, SHAPES, 2);
  const groups = Array.from({ length: 4 }, (_, i) => ({ asset: i % 2 === 0 ? target.asset : other.asset, count: randInt(rng, 1, 3) }));
  const mixed = shuffle(rng, groups);
  const answer = mixed.filter((g) => g.asset === target.asset).reduce((n, g) => n + g.count, 0);
  return {
    ...base(`math.shapes:${tier}:count:${target.id}:${mixed.map((g) => `${g.asset}${g.count}`).join(",")}`, tier, d, `Có bao nhiêu ${target.name}?`, [
      `Chỉ đếm ${target.name} thôi nhé.`,
      "Đếm từng nhóm rồi cộng lại.",
      `Có ${answer} ${target.name}.`,
    ]),
    minigame: "number-input",
    payload: { visuals: mixed, answer, errorTags: [{ value: mixed.reduce((n, g) => n + g.count, 0), tag: "shapes.counted-all" }].filter((t) => t.value !== answer) },
  };
}

/** Xếp đồ vật vào nhóm hình. */
function sortByShape(rng: Rng, tier: Tier, d: Difficulty, binCount: 2 | 3): Item {
  const bins = pickN(rng, BASIC, binCount);
  const items = bins.flatMap((b) => pickN(rng, SHAPE_OBJECTS.filter((o) => o.shape === b.id), 2));
  return {
    ...base(`math.shapes:${tier}:sort:${items.map((o) => o.asset).join(",")}`, tier, d, "Xếp mỗi đồ vật vào đúng nhóm hình nhé!", [
      "Nhìn đường viền bên ngoài của đồ vật.",
      "Tròn: không có góc · Tam giác: 3 cạnh · Vuông: 4 cạnh.",
      items.map((o) => `${o.label}: ${shapeOf(o.shape).name}`).join(" · "),
    ]),
    minigame: "sort-bins",
    payload: {
      bins: bins.map((b) => ({ id: b.id, label: b.name, asset: b.asset })),
      items: shuffle(rng, items).map((o) => ({ card: { asset: o.asset }, bin: o.shape })),
    },
  };
}

const MAKERS: Record<"mam" | "choi", Record<Difficulty, (rng: Rng, tier: Tier, d: Difficulty) => Item>> = {
  mam: {
    1: (r, t, d) => nameToShape(r, t, d, BASIC),
    2: (r, t, d) => nameToShape(r, t, d, SHAPES),
    3: objectOfShape,
    4: (r, t, d) => sortByShape(r, t, d, 2),
    5: (r, t, d) => sortByShape(r, t, d, 2),
  },
  choi: {
    1: shapeToName,
    2: objectOfShape,
    3: (r, t, d) => sortByShape(r, t, d, 2),
    4: countShape,
    5: (r, t, d) => sortByShape(r, t, d, 3),
  },
};

export function generateShapes(req: GenerateRequest): Item[] {
  if (req.tier === "tan") throw new Error("Shapes are offered to Mầm and Chồi only");
  const rng = mulberry32(req.seed);
  const make = MAKERS[req.tier][req.difficulty];
  return Array.from({ length: req.count }, () => make(rng, req.tier, req.difficulty));
}
