import type { Difficulty, GenerateRequest, Item, Tier } from "../../content/types";
import { mulberry32, pick, randInt, shuffle, type Rng } from "../../lib/random";
import { base, choice } from "./measure";

/**
 * Hình học cho dải Tán ở Bãi Hình Khối (GDPT 2018 – Toán 3–4): khối lập phương, khối hộp chữ nhật,
 * khối trụ, khối cầu; mặt – đỉnh – cạnh; tâm, bán kính, đường kính; trung điểm; góc vuông, nhọn, tù, bẹt.
 */
const SKILL = "math.geometry";

type SolidId = "cube" | "box" | "cylinder" | "sphere";
export const SOLIDS: Record<SolidId, { name: string; asset: string }> = {
  cube: { name: "Khối lập phương", asset: "obj-dice" },
  box: { name: "Khối hộp chữ nhật", asset: "brick" },
  cylinder: { name: "Khối trụ", asset: "can" },
  sphere: { name: "Khối cầu", asset: "ball" },
};

/** Đồ vật quanh em và dạng khối của chúng. Nhãn viết thường để ghép vào câu. */
export const SOLID_OBJECTS: readonly { asset: string; label: string; solid: SolidId }[] = [
  { asset: "ball", label: "quả bóng", solid: "sphere" },
  { asset: "orange", label: "quả cam", solid: "sphere" },
  { asset: "earth", label: "quả địa cầu", solid: "sphere" },
  { asset: "obj-dice", label: "con xúc xắc", solid: "cube" },
  { asset: "ice", label: "viên đá lạnh", solid: "cube" },
  { asset: "can", label: "lon đồ hộp", solid: "cylinder" },
  { asset: "drum", label: "cái trống", solid: "cylinder" },
  { asset: "log", label: "khúc gỗ", solid: "cylinder" },
  { asset: "brick", label: "viên gạch", solid: "box" },
  { asset: "book", label: "quyển sách", solid: "box" },
];

type AngleKind = "right" | "acute" | "obtuse" | "straight";
const ANGLE_NAME: Record<AngleKind, string> = { right: "Góc vuông", acute: "Góc nhọn", obtuse: "Góc tù", straight: "Góc bẹt" };
/** Góc giữa kim giờ và kim phút lúc đúng giờ: mỗi giờ cách nhau 30°. */
export const ANGLE_OF_HOUR: Record<number, AngleKind> = Object.fromEntries(
  Array.from({ length: 11 }, (_, i) => {
    const h = i + 1;
    const deg = 30 * Math.min(h, 12 - h);
    return [h, deg === 90 ? "right" : deg === 180 ? "straight" : deg < 90 ? "acute" : "obtuse"];
  }),
) as Record<number, AngleKind>;

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const otherSolids = (rng: Rng, not: SolidId) => shuffle(rng, (Object.keys(SOLIDS) as SolidId[]).filter((s) => s !== not));

/** "Quả cam có dạng khối gì?" */
function solidOfObject(rng: Rng, tier: Tier, d: Difficulty): Item {
  const obj = pick(rng, SOLID_OBJECTS);
  const right = SOLIDS[obj.solid];
  return {
    ...base(SKILL, tier, d, `solid:${obj.asset}`, `${cap(obj.label)} có dạng khối gì?`, [
      "Nhìn xem đồ vật tròn đều mọi phía, có hai đáy tròn, hay có các mặt phẳng.",
      "Khối cầu tròn đều · khối trụ có 2 đáy tròn · khối lập phương có 6 mặt vuông · khối hộp chữ nhật có 6 mặt chữ nhật.",
      `${cap(obj.label)} có dạng ${right.name.toLowerCase()}.`,
    ]),
    ...choice(rng, { text: right.name }, otherSolids(rng, obj.solid).map((s) => ({ text: SOLIDS[s].name, errorTag: "geometry.solid" })), { asset: obj.asset }),
  };
}

/** "Đồ vật nào có dạng khối trụ?" */
function objectOfSolid(rng: Rng, tier: Tier, d: Difficulty): Item {
  const solid = pick(rng, Object.keys(SOLIDS) as SolidId[]);
  const right = pick(rng, SOLID_OBJECTS.filter((o) => o.solid === solid));
  const wrong = shuffle(rng, SOLID_OBJECTS.filter((o) => o.solid !== solid));
  const name = SOLIDS[solid].name.toLowerCase();
  return {
    ...base(SKILL, tier, d, `object:${solid}:${right.asset}:${wrong.slice(0, 2).map((o) => o.asset).join(",")}`, `Đồ vật nào có dạng ${name}?`, [
      `Nhớ lại ${name} trông thế nào nhé.`,
      solid === "sphere" ? "Khối cầu tròn đều mọi phía, lăn được theo mọi hướng." : solid === "cylinder" ? "Khối trụ có 2 đáy là hình tròn." : solid === "cube" ? "Khối lập phương có 6 mặt là hình vuông bằng nhau." : "Khối hộp chữ nhật có 6 mặt là hình chữ nhật.",
      `${cap(right.label)} có dạng ${name}.`,
    ]),
    ...choice(rng, { text: right.label, asset: right.asset }, wrong.map((o) => ({ text: o.label, asset: o.asset, errorTag: "geometry.solid" }))),
  };
}

/** "Khối lập phương có mấy mặt?" — lập phương và hộp chữ nhật đều có 6 mặt, 8 đỉnh, 12 cạnh. */
function solidParts(rng: Rng, tier: Tier, d: Difficulty): Item {
  const solid = pick(rng, ["cube", "box"] as const);
  const counts = { mặt: 6, đỉnh: 8, cạnh: 12 } as const;
  const part = pick(rng, Object.keys(counts) as (keyof typeof counts)[]);
  const answer = counts[part];
  const name = SOLIDS[solid].name;
  const wrong = [...Object.values(counts), 4, 3].filter((v) => v !== answer);
  return {
    ...base(SKILL, tier, d, `parts:${solid}:${part}`, `${name} có mấy ${part}?`, [
      part === "mặt" ? "Mặt là các mặt phẳng bao quanh khối: trên, dưới, trước, sau, trái, phải." : part === "đỉnh" ? "Đỉnh là các góc nhọn của khối: 4 đỉnh ở trên, 4 đỉnh ở dưới." : "Cạnh là chỗ hai mặt gặp nhau: 4 cạnh ở trên, 4 cạnh ở dưới, 4 cạnh đứng.",
      `${name} có 6 mặt, 8 đỉnh và 12 cạnh.`,
      `${name} có ${answer} ${part}.`,
    ]),
    minigame: "number-input",
    payload: { visuals: [{ asset: SOLIDS[solid].asset, count: 1 }], answer, errorTags: wrong.map((value) => ({ value, tag: "geometry.parts" })) },
  };
}

/** Bán kính ↔ đường kính: đường kính dài gấp đôi bán kính. */
function radius(rng: Rng, tier: Tier, d: Difficulty): Item {
  if (rng() < 0.5) {
    const r = randInt(rng, 2, 20);
    return {
      ...base(SKILL, tier, d, `diameter:${r}`, `Hình tròn có bán kính ${r} cm. Đường kính dài bao nhiêu xăng-ti-mét?`, [
        "Bán kính nối tâm với một điểm trên đường tròn. Đường kính đi qua tâm, nối hai điểm trên đường tròn.",
        "Đường kính dài gấp đôi bán kính.",
        `${r} × 2 = ${2 * r} (cm).`,
      ]),
      minigame: "number-input",
      payload: { visuals: [{ asset: "shape-circle", count: 1 }], answer: 2 * r, errorTags: [{ value: r, tag: "geometry.radius" }, { value: r * 4, tag: "geometry.radius" }] },
    };
  }
  const half = randInt(rng, 2, 20);
  const dia = 2 * half;
  return {
    ...base(SKILL, tier, d, `radius:${dia}`, `Hình tròn có đường kính ${dia} cm. Bán kính dài bao nhiêu xăng-ti-mét?`, [
      "Bán kính dài bằng một nửa đường kính.",
      "Chia đường kính cho 2.",
      `${dia} : 2 = ${half} (cm).`,
    ]),
    minigame: "number-input",
    payload: { visuals: [{ asset: "shape-circle", count: 1 }], answer: half, errorTags: [{ value: dia, tag: "geometry.radius" }, { value: dia * 2, tag: "geometry.radius" }] },
  };
}

/** Trung điểm chia đoạn thẳng thành hai phần bằng nhau. */
function midpoint(rng: Rng, tier: Tier, d: Difficulty): Item {
  const half = randInt(rng, 2, 25);
  const len = 2 * half;
  return {
    ...base(SKILL, tier, d, `midpoint:${len}`, `Đoạn thẳng AB dài ${len} cm. M là trung điểm của AB. Đoạn AM dài bao nhiêu xăng-ti-mét?`, [
      "Trung điểm nằm chính giữa đoạn thẳng.",
      "AM = MB, mỗi phần bằng một nửa AB.",
      `${len} : 2 = ${half} (cm).`,
    ]),
    minigame: "number-input",
    payload: { visuals: [{ asset: "ruler", count: 1 }], answer: half, errorTags: [{ value: len, tag: "geometry.midpoint" }] },
  };
}

/** "Lúc 3 giờ, hai kim đồng hồ tạo thành góc gì?" */
function clockAngle(rng: Rng, tier: Tier, d: Difficulty): Item {
  const h = randInt(rng, 1, 11);
  const kind = ANGLE_OF_HOUR[h]!;
  const others = shuffle(rng, (Object.keys(ANGLE_NAME) as AngleKind[]).filter((k) => k !== kind));
  return {
    ...base(SKILL, tier, d, `clock:${h}`, `Lúc ${h} giờ, kim giờ và kim phút tạo thành góc gì?`, [
      "So với góc vuông (như góc của quyển vở): nhỏ hơn là góc nhọn, lớn hơn là góc tù.",
      "Lúc 3 giờ và 9 giờ hai kim tạo góc vuông; lúc 6 giờ hai kim thẳng hàng: góc bẹt.",
      `Lúc ${h} giờ: ${ANGLE_NAME[kind].toLowerCase()}.`,
    ]),
    ...choice(rng, { text: ANGLE_NAME[kind] }, others.map((k) => ({ text: ANGLE_NAME[k], errorTag: "geometry.angle" })), { asset: `clock-${h}` }),
  };
}

const ANGLE_FACTS: readonly { prompt: string; kind: AngleKind; why: string }[] = [
  { prompt: "Góc nhỏ hơn góc vuông gọi là góc gì?", kind: "acute", why: "Góc nhọn nhỏ hơn góc vuông, trông “nhọn” như mũi tên." },
  { prompt: "Góc lớn hơn góc vuông nhưng nhỏ hơn góc bẹt gọi là góc gì?", kind: "obtuse", why: "Góc tù mở rộng hơn góc vuông." },
  { prompt: "Góc bằng hai góc vuông gộp lại gọi là góc gì?", kind: "straight", why: "Hai cạnh của góc bẹt nằm trên một đường thẳng." },
  { prompt: "Góc ở mỗi đỉnh của tờ giấy hình chữ nhật là góc gì?", kind: "right", why: "Hình chữ nhật có 4 góc vuông." },
];

function angleName(rng: Rng, tier: Tier, d: Difficulty): Item {
  const f = pick(rng, ANGLE_FACTS);
  const others = shuffle(rng, (Object.keys(ANGLE_NAME) as AngleKind[]).filter((k) => k !== f.kind));
  return {
    ...base(SKILL, tier, d, `angle:${f.kind}`, f.prompt, ["Lấy góc vuông làm mốc để so sánh.", f.why, `Đó là ${ANGLE_NAME[f.kind].toLowerCase()}.`]),
    ...choice(rng, { text: ANGLE_NAME[f.kind] }, others.map((k) => ({ text: ANGLE_NAME[k], errorTag: "geometry.angle" })), { asset: "set-square" }),
  };
}

const POLYGON_FACTS: readonly { prompt: string; answer: string; wrong: [string, string]; why: string }[] = [
  { prompt: "Hình nào có 4 góc vuông và 4 cạnh bằng nhau?", answer: "Hình vuông", wrong: ["Hình chữ nhật", "Hình tam giác"], why: "Hình chữ nhật cũng có 4 góc vuông, nhưng 2 cạnh dài khác 2 cạnh ngắn." },
  { prompt: "Hình nào có 4 góc vuông, 2 cạnh dài bằng nhau và 2 cạnh ngắn bằng nhau?", answer: "Hình chữ nhật", wrong: ["Hình vuông", "Hình tròn"], why: "Hình vuông có 4 cạnh dài bằng nhau." },
  { prompt: "Hình nào có 3 cạnh và 3 đỉnh?", answer: "Hình tam giác", wrong: ["Hình vuông", "Hình tròn"], why: "“Tam” nghĩa là ba." },
  { prompt: "Hình nào có tâm, bán kính và đường kính?", answer: "Hình tròn", wrong: ["Hình vuông", "Hình tam giác"], why: "Mọi điểm trên đường tròn cách tâm một khoảng bằng nhau: đó là bán kính." },
];

function polygonFact(rng: Rng, tier: Tier, d: Difficulty): Item {
  const f = pick(rng, POLYGON_FACTS);
  return {
    ...base(SKILL, tier, d, `polygon:${f.answer}`, f.prompt, ["Đếm số cạnh, số góc của mỗi hình.", f.why, `Đó là ${f.answer.toLowerCase()}.`]),
    ...choice(rng, { text: f.answer }, f.wrong.map((text) => ({ text, errorTag: "geometry.polygon" }))),
  };
}

type Maker = (rng: Rng, tier: Tier, d: Difficulty) => Item;
const BY_DIFFICULTY: Record<Difficulty, readonly Maker[]> = {
  1: [solidOfObject, solidOfObject, polygonFact],
  2: [objectOfSolid, polygonFact, solidOfObject],
  3: [solidParts, solidParts, objectOfSolid],
  4: [radius, midpoint, solidParts],
  5: [clockAngle, clockAngle, angleName, radius],
};

export function generateGeometry(req: GenerateRequest): Item[] {
  if (req.skillId !== SKILL) throw new Error(`Unknown geometry skill: ${req.skillId}`);
  const rng = mulberry32(req.seed);
  return Array.from({ length: req.count }, () => pick(rng, BY_DIFFICULTY[req.difficulty])(rng, req.tier, req.difficulty));
}
