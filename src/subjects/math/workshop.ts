import type { Difficulty, GenerateRequest, Item, Tier } from "../../content/types";
import { mulberry32, pick, randInt, shuffle, type Rng } from "../../lib/random";
import { base, choice, formatNumber, type Opt } from "./measure";

/** Mạch "Xưởng Thước Đo": đo lường, phân số, chu vi – diện tích (GDPT 2018 – Toán 2–4). */
export const WORKSHOP_SKILLS = ["math.length", "math.fraction", "math.area"] as const;

/** Câu điền số: bỏ thẻ lỗi trùng đáp án hoặc trùng nhau (vd. hình vuông cạnh 4: chu vi = diện tích = 16). */
function numberItem(answer: number, wrong: { value: number; tag: string }[], extra: { expression?: string; visuals?: { asset: string; count: number }[] } = {}) {
  const errorTags = wrong.filter((w, i) => w.value !== answer && w.value >= 0 && wrong.findIndex((x) => x.value === w.value) === i);
  return { minigame: "number-input" as const, payload: { ...extra, answer, ...(errorTags.length ? { errorTags } : {}) } };
}

// ---------------------------------------------------------------- Đo lường

type Unit = "cm" | "m" | "km" | "kg" | "g" | "l" | "ml";
const UNIT_NAME: Record<Unit, string> = { cm: "xăng-ti-mét", m: "mét", km: "ki-lô-mét", kg: "ki-lô-gam", g: "gam", l: "lít", ml: "mi-li-lít" };
const KIND: Record<Unit, "len" | "mass" | "vol"> = { cm: "len", m: "len", km: "len", kg: "mass", g: "mass", l: "vol", ml: "vol" };
/** Lớp 2 học cm, m, kg, l; lớp 3 thêm km, g, ml. */
const CHOI_UNITS: readonly Unit[] = ["cm", "m", "kg", "l"];

type Thing = { text: string; asset: string; unit: Unit; tan?: boolean };
const THINGS: readonly Thing[] = [
  { text: "Cái bút chì dài khoảng 15", asset: "pencil", unit: "cm" },
  { text: "Cái thìa dài khoảng 12", asset: "spoon", unit: "cm" },
  { text: "Con cá vàng dài khoảng 6", asset: "fish", unit: "cm" },
  { text: "Quyển sách dài khoảng 25", asset: "book", unit: "cm" },
  { text: "Cửa ra vào cao khoảng 2", asset: "door", unit: "m" },
  { text: "Con hươu cao cổ cao khoảng 5", asset: "giraffe", unit: "m" },
  { text: "Bể bơi dài khoảng 25", asset: "swimmer", unit: "m" },
  { text: "Quả dưa hấu nặng khoảng 3", asset: "watermelon", unit: "kg" },
  { text: "Bao gạo nặng khoảng 10", asset: "rice", unit: "kg" },
  { text: "Bạn nhỏ lớp 2 nặng khoảng 25", asset: "baby", unit: "kg" },
  { text: "Chai nước to chứa khoảng 2", asset: "bottle", unit: "l" },
  { text: "Cái xô chứa khoảng 10", asset: "water", unit: "l" },
  { text: "Quả táo nặng khoảng 200", asset: "apple", unit: "g", tan: true },
  { text: "Hộp sữa nhỏ chứa khoảng 180", asset: "milk", unit: "ml", tan: true },
  { text: "Cốc nước chứa khoảng 250", asset: "glass-water", unit: "ml", tan: true },
  { text: "Quãng đường từ nhà đến trường dài khoảng 2", asset: "bus", unit: "km", tan: true },
  { text: "Chiếc lá nặng khoảng 2", asset: "leaf", unit: "g", tan: true },
];

function unitPick(rng: Rng, tier: Tier, d: Difficulty): Item {
  const thing = pick(rng, THINGS.filter((t) => tier === "tan" || !t.tan));
  const units = tier === "tan" ? (Object.keys(UNIT_NAME) as Unit[]) : CHOI_UNITS;
  // Dễ: đơn vị sai khác loại (dài ↔ nặng). Khó: thêm đơn vị cùng loại khác cỡ (cm ↔ m, g ↔ kg).
  const sameKind = units.filter((u) => u !== thing.unit && KIND[u] === KIND[thing.unit]);
  const otherKind = shuffle(rng, units.filter((u) => KIND[u] !== KIND[thing.unit]));
  const wrong = d >= 3 ? [...shuffle(rng, sameKind).slice(0, 1), ...otherKind] : otherKind;
  const kindWord = KIND[thing.unit] === "len" ? "đo độ dài" : KIND[thing.unit] === "mass" ? "đo cân nặng" : "đo lượng nước";
  return {
    ...base("math.length", tier, d, `unit:${thing.asset}:${thing.unit}`, `${thing.text} … Chọn đơn vị đúng.`, [
      `Câu này nói về ${kindWord}.`,
      "Thử hình dung: con số này với đơn vị ấy có hợp lý không?",
      `${thing.text} ${thing.unit} (${UNIT_NAME[thing.unit]}).`,
    ]),
    ...choice(rng, { text: thing.unit }, wrong.map((u) => ({ text: u, errorTag: "length.unit" })), { asset: thing.asset }),
  };
}

type Pair = { a: string; b: string; asset: string; unit: Unit };
const PAIRS: readonly Pair[] = [
  { a: "Sợi dây đỏ", b: "sợi dây xanh", asset: "ruler", unit: "cm" },
  { a: "Cây bút", b: "cây thước", asset: "pencil", unit: "cm" },
  { a: "Bao gạo", b: "bao đường", asset: "rice", unit: "kg" },
  { a: "Quả bí", b: "quả dưa hấu", asset: "watermelon", unit: "kg" },
  { a: "Can dầu", b: "can nước", asset: "bottle", unit: "l" },
];

/** Cộng/trừ số đo cùng đơn vị (Toán 2). */
function unitCalc(rng: Rng, tier: Tier, d: Difficulty): Item {
  const p = pick(rng, PAIRS);
  const max = tier === "choi" ? ([10, 20, 50, 100, 100] as const)[d - 1] : ([100, 100, 500, 1000, 1000] as const)[d - 1];
  const x = randInt(rng, 3, max - 2);
  const y = randInt(rng, 1, x - 1);
  const add = rng() < 0.5;
  const ans = add ? x + y : x - y;
  const u = p.unit;
  const prompt = add
    ? `${p.a} dài ${x} ${u}, ${p.b} dài ${y} ${u}. Cả hai dài bao nhiêu ${UNIT_NAME[u]}?`
    : `${p.a} dài ${x} ${u}, ${p.b} dài ${y} ${u}. ${p.a} dài hơn bao nhiêu ${UNIT_NAME[u]}?`;
  const fix = (s: string) => (KIND[u] === "mass" ? s.replaceAll(" dài hơn ", " nặng hơn ").replaceAll(" dài ", " nặng ").replace("Cả hai dài", "Cả hai nặng") : KIND[u] === "vol" ? s.replaceAll(" dài hơn ", " nhiều hơn ").replaceAll(" dài ", " có ").replace("Cả hai dài", "Cả hai có") : s);
  return {
    ...base("math.length", tier, d, `calc:${p.asset}:${add ? "+" : "-"}:${x}:${y}`, fix(prompt), [
      add ? "“Cả hai” thì làm phép cộng." : "“Hơn bao nhiêu” thì lấy số lớn trừ số bé.",
      `${x} ${u} ${add ? "+" : "−"} ${y} ${u} = ? ${u}`,
      `${x} ${add ? "+" : "−"} ${y} = ${ans}, đáp số ${ans} ${u}.`,
    ]),
    ...numberItem(ans, [{ value: add ? x - y : x + y, tag: "length.calc" }], { expression: `${x} ${u} ${add ? "+" : "−"} ${y} ${u} = ? ${u}` }),
  };
}

type Conv = { big: Unit; small: Unit; k: number; tan?: boolean };
const CONVS: readonly Conv[] = [
  { big: "m", small: "cm", k: 100 },
  { big: "km", small: "m", k: 1000, tan: true },
  { big: "kg", small: "g", k: 1000, tan: true },
  { big: "l", small: "ml", k: 1000, tan: true },
];

/** Đổi đơn vị: 3 m = 300 cm; khó hơn: 2 m 5 cm = 205 cm; ngược lại 4000 g = 4 kg. */
function convert(rng: Rng, tier: Tier, d: Difficulty): Item {
  const c = pick(rng, CONVS.filter((x) => tier === "tan" || !x.tan));
  const n = randInt(rng, 1, 9);
  const mixed = tier === "tan" && d >= 4 && rng() < 0.6;
  const reverse = tier === "tan" && d === 5 && !mixed;
  if (mixed) {
    const extra = randInt(rng, 1, c.k === 100 ? 99 : 999);
    const ans = n * c.k + extra;
    return {
      ...base("math.length", tier, d, `mixed:${c.big}:${n}:${extra}`, `${n} ${c.big} ${extra} ${c.small} = ? ${c.small}`, [
        `1 ${c.big} = ${formatNumber(c.k)} ${c.small}.`,
        `${n} ${c.big} = ${formatNumber(n * c.k)} ${c.small}, rồi cộng thêm ${extra} ${c.small}.`,
        `${formatNumber(n * c.k)} + ${extra} = ${formatNumber(ans)}.`,
      ]),
      ...numberItem(ans, [{ value: n * 10 + extra, tag: "length.convert" }, { value: n + extra, tag: "length.convert" }, { value: n * c.k * 10 + extra, tag: "length.convert" }], { expression: `${n} ${c.big} ${extra} ${c.small} = ? ${c.small}` }),
    };
  }
  if (reverse) {
    return {
      ...base("math.length", tier, d, `rev:${c.big}:${n}`, `${formatNumber(n * c.k)} ${c.small} = ? ${c.big}`, [
        `1 ${c.big} = ${formatNumber(c.k)} ${c.small}.`,
        `Có mấy lần ${formatNumber(c.k)} trong ${formatNumber(n * c.k)}?`,
        `${formatNumber(n * c.k)} ${c.small} = ${n} ${c.big}.`,
      ]),
      ...numberItem(n, [{ value: n * 10, tag: "length.convert" }, { value: n * 100, tag: "length.convert" }], { expression: `${formatNumber(n * c.k)} ${c.small} = ? ${c.big}` }),
    };
  }
  const ans = n * c.k;
  return {
    ...base("math.length", tier, d, `conv:${c.big}:${n}`, `${n} ${c.big} = ? ${c.small}`, [
      `1 ${c.big} = ${formatNumber(c.k)} ${c.small}.`,
      `${n} ${c.big} là ${n} lần ${formatNumber(c.k)} ${c.small}.`,
      `${n} × ${formatNumber(c.k)} = ${formatNumber(ans)}.`,
    ]),
    ...numberItem(ans, [{ value: n * 10, tag: "length.convert" }, { value: n * (c.k === 100 ? 1000 : 100), tag: "length.convert" }, { value: n + c.k, tag: "length.convert" }], { expression: `${n} ${c.big} = ? ${c.small}` }),
  };
}

/** So sánh hai số đo khác đơn vị: 1 kg ? 800 g. */
function compareMeasure(rng: Rng, d: Difficulty): Item {
  const c = pick(rng, CONVS);
  const n = randInt(rng, 1, 5);
  const big = n * c.k;
  const r = rng();
  const other = r < 0.25 ? big : r < 0.6 ? big - randInt(rng, 1, 9) * (c.k / 10) : big + randInt(rng, 1, 9) * (c.k / 10);
  const flip = rng() < 0.5;
  const [left, right] = flip ? [`${formatNumber(other)} ${c.small}`, `${n} ${c.big}`] : [`${n} ${c.big}`, `${formatNumber(other)} ${c.small}`];
  const [lv, rv] = flip ? [other, big] : [big, other];
  const sign = lv < rv ? "<" : lv > rv ? ">" : "=";
  return {
    ...base("math.length", "tan", d, `cmp:${c.big}:${n}:${other}:${flip ? 1 : 0}`, `${left} ? ${right} — chọn dấu đúng`, [
      "Đổi về cùng một đơn vị rồi mới so sánh.",
      `${n} ${c.big} = ${formatNumber(big)} ${c.small}.`,
      `${left} ${sign} ${right}.`,
    ]),
    ...choice(rng, { text: sign }, ["<", ">", "="].filter((s) => s !== sign).map((s) => ({ text: s, errorTag: "length.convert" }))),
  };
}

// ---------------------------------------------------------------- So sánh cho Mầm (mầm non: to – nhỏ, nặng – nhẹ, cao – thấp)

type Dim = "size" | "weight" | "height";
/** `rank`: thứ bậc ước lượng; chỉ so hai thứ chênh nhau từ 2 bậc trở lên để bé 4 tuổi thấy rõ. */
export const COMPARE_THINGS: Record<Dim, readonly { asset: string; label: string; rank: number }[]> = {
  size: [
    { asset: "bee", label: "con ong", rank: 1 },
    { asset: "snail", label: "con ốc sên", rank: 1 },
    { asset: "mouse", label: "con chuột", rank: 2 },
    { asset: "chick", label: "con gà con", rank: 2 },
    { asset: "rabbit", label: "con thỏ", rank: 3 },
    { asset: "cat", label: "con mèo", rank: 3 },
    { asset: "dog", label: "con chó", rank: 4 },
    { asset: "pig", label: "con lợn", rank: 5 },
    { asset: "lion", label: "con sư tử", rank: 6 },
    { asset: "bear", label: "con gấu", rank: 6 },
    { asset: "horse", label: "con ngựa", rank: 7 },
    { asset: "cow", label: "con bò", rank: 7 },
    { asset: "elephant", label: "con voi", rank: 9 },
    { asset: "whale", label: "cá voi", rank: 10 },
  ],
  weight: [
    { asset: "feather", label: "chiếc lông chim", rank: 0 },
    { asset: "leaf", label: "chiếc lá", rank: 0 },
    { asset: "strawberry", label: "quả dâu tây", rank: 1 },
    { asset: "pencil", label: "cái bút chì", rank: 1 },
    { asset: "apple", label: "quả táo", rank: 2 },
    { asset: "orange", label: "quả cam", rank: 2 },
    { asset: "watermelon", label: "quả dưa hấu", rank: 5 },
    { asset: "rice", label: "bao gạo", rank: 6 },
    { asset: "elephant", label: "con voi", rank: 10 },
  ],
  height: [
    { asset: "snail", label: "con ốc sên", rank: 0 },
    { asset: "mouse", label: "con chuột", rank: 0 },
    { asset: "chick", label: "con gà con", rank: 1 },
    { asset: "rabbit", label: "con thỏ", rank: 2 },
    { asset: "dog", label: "con chó", rank: 3 },
    { asset: "horse", label: "con ngựa", rank: 6 },
    { asset: "elephant", label: "con voi", rank: 7 },
    { asset: "tree", label: "cái cây", rank: 8 },
    { asset: "giraffe", label: "con hươu cao cổ", rank: 9 },
  ],
};
const COMPARE_WORDS: Record<Dim, { more: string; less: string; who: string; hint: string }> = {
  size: { more: "to", less: "nhỏ", who: "Con nào", hint: "Nghĩ xem con vật thật to cỡ nào nhé — không phải hình to hay nhỏ đâu." },
  weight: { more: "nặng", less: "nhẹ", who: "Thứ nào", hint: "Tưởng tượng em cầm từng thứ trên tay: thứ nào làm tay em mỏi hơn?" },
  height: { more: "cao", less: "thấp", who: "Thứ nào", hint: "Tưởng tượng chúng đứng cạnh nhau: đầu ai lên cao hơn?" },
};

function preschoolCompare(rng: Rng, tier: Tier, d: Difficulty): Item {
  const dim: Dim = d === 1 ? "size" : pick(rng, ["size", "weight", "height"] as const);
  // Dễ: "to hơn / nặng hơn / cao hơn". Khó hơn: chiều ngược lại; khó nhất: chọn 1 trong 3 ("nhất").
  const more = d <= 2 ? true : rng() < 0.5;
  const three = d >= 4;
  const things = COMPARE_THINGS[dim];
  const ok = (a: number, b: number) => (more ? a - b : b - a) >= 2;
  const answers = things.filter((t) => things.filter((o) => ok(t.rank, o.rank)).length >= (three ? 2 : 1));
  const answer = pick(rng, answers);
  const wrong = shuffle(rng, things.filter((o) => ok(answer.rank, o.rank)));
  // Hai phương án sai (khi có 3 hình) không trùng hình nhau.
  const picked = wrong.filter((w, i) => wrong.findIndex((x) => x.asset === w.asset) === i).slice(0, three ? 2 : 1);
  const w = COMPARE_WORDS[dim];
  const word = more ? w.more : w.less;
  const prompt = `${w.who} ${word} ${three ? "nhất" : "hơn"}?`;
  const all = shuffle(rng, [answer, ...picked]);
  return {
    ...base("math.length", tier, d, `compare-${dim}:${word}:${all.map((t) => t.asset).join(",")}`, prompt, [
      w.hint,
      `So ${all.map((t) => t.label).join(", ")}.`,
      `${answer.label[0]!.toUpperCase()}${answer.label.slice(1)} ${word} ${three ? "nhất" : "hơn"}.`,
    ]),
    minigame: "multiple-choice",
    payload: {
      choices: all.map((t) => ({ id: t.asset, asset: t.asset, ...(t === answer ? {} : { errorTag: "length.compare" }) })),
      answerId: answer.asset,
    },
  };
}

// ---------------------------------------------------------------- Đọc thước (Toán 2: đo độ dài bằng thước)

const RULER_THINGS: readonly { asset: string; label: string }[] = [
  { asset: "pencil", label: "bút chì" },
  { asset: "crayon", label: "bút sáp" },
  { asset: "spoon", label: "cái thìa" },
  { asset: "leaf", label: "chiếc lá" },
  { asset: "fish", label: "con cá" },
  { asset: "carrot", label: "củ cà rốt" },
  { asset: "key", label: "chiếc chìa khóa" },
  { asset: "toothbrush", label: "bàn chải đánh răng" },
];

/** Vật đặt trên thước: mới học thì đặt ở vạch 0; khó hơn thì đặt từ vạch khác (phải lấy cuối trừ đầu). */
function rulerRead(rng: Rng, tier: Tier, d: Difficulty): Item {
  const thing = pick(rng, RULER_THINGS);
  const fromZero = tier === "choi" ? d <= 2 || rng() < 0.5 : d === 1;
  const start = fromZero ? 0 : randInt(rng, 1, 5);
  const length = randInt(rng, 2, tier === "choi" ? 10 : 12);
  const end = start + length;
  const wrong: Opt[] = (start > 0 ? [end] : []).concat([length + 1, length - 1, length + 2]).filter((v) => v >= 1).map((v) => ({ text: String(v), errorTag: "length.ruler" }));
  const { payload } = choice(rng, { text: String(length) }, wrong);
  return {
    ...base("math.length", tier, d, `ruler:${thing.asset}:${start}:${length}`, `${thing.label[0]!.toUpperCase()}${thing.label.slice(1)} dài bao nhiêu xăng-ti-mét?`, [
      start === 0 ? "Đầu vật nằm ở vạch 0: đọc số ở đầu kia của vật." : "Vật không bắt đầu ở vạch 0! Xem vật bắt đầu ở vạch nào, kết thúc ở vạch nào.",
      start === 0 ? `Đầu kia của vật ở vạch ${end}.` : `Lấy vạch cuối trừ vạch đầu: ${end} − ${start}.`,
      start === 0 ? `Vật dài ${length} cm.` : `${end} − ${start} = ${length} (cm).`,
    ]),
    minigame: "ruler-read",
    payload: { asset: thing.asset, label: thing.label, start, length, ...payload },
  };
}

function generateLength(rng: Rng, tier: Tier, d: Difficulty): Item {
  if (tier === "mam") return preschoolCompare(rng, tier, d);
  if (rng() < (tier === "choi" ? 0.35 : 0.25)) return rulerRead(rng, tier, d);
  const r = rng();
  if (tier === "choi") {
    if (d <= 2) return r < 0.5 ? unitPick(rng, tier, d) : unitCalc(rng, tier, d);
    return r < 0.3 ? unitPick(rng, tier, d) : r < 0.65 ? unitCalc(rng, tier, d) : convert(rng, tier, d);
  }
  if (d <= 2) return r < 0.4 ? unitPick(rng, tier, d) : r < 0.7 ? convert(rng, tier, d) : unitCalc(rng, tier, d);
  return r < 0.2 ? unitPick(rng, tier, d) : r < 0.55 ? convert(rng, tier, d) : r < 0.8 ? compareMeasure(rng, d) : unitCalc(rng, tier, d);
}

// ---------------------------------------------------------------- Phân số

const frac = (a: number, b: number) => `${a}/${b}`;

/** Băng giấy n ô, tô đỏ k ô: đã tô mấy phần? */
function shaded(rng: Rng, d: Difficulty): Item {
  const n = randInt(rng, 2, ([4, 6, 8, 10, 10] as const)[d - 1]);
  const k = d <= 2 ? 1 : randInt(rng, 1, n - 1);
  const wrong: Opt[] = [
    { text: frac(n - k, n), errorTag: "fraction.part" },
    { text: frac(k, n - k === k ? n + 1 : n - k), errorTag: "fraction.part" },
    { text: frac(n, k), errorTag: "fraction.part" },
    { text: frac(k, n + 1), errorTag: "fraction.part" },
  ];
  const mc = choice(rng, { text: frac(k, n) }, wrong);
  return {
    ...base("math.fraction", "tan", d, `shade:${k}:${n}`, "Băng giấy được chia thành các phần bằng nhau. Phần tô đỏ là mấy phần của cả băng?", [
      "Đếm tất cả các ô: đó là mẫu số (số dưới).",
      `Cả băng có ${n} ô; đếm số ô đỏ: đó là tử số (số trên).`,
      `${k} ô đỏ trong ${n} ô: ${frac(k, n)}.`,
    ]),
    minigame: mc.minigame,
    payload: { ...mc.payload, visuals: [{ asset: "red", count: k }, { asset: "white", count: n - k }] },
  };
}

const SHARE_THINGS = [
  { asset: "candy", name: "cái kẹo" },
  { asset: "apple", name: "quả táo" },
  { asset: "strawberry", name: "quả dâu" },
  { asset: "pencil", name: "cây bút chì" },
  { asset: "star", name: "ngôi sao" },
] as const;

/** 1/n (hoặc k/n từ độ khó 4) của một số. */
function partOf(rng: Rng, d: Difficulty): Item {
  const n = randInt(rng, 2, d <= 2 ? 4 : 9);
  const q = randInt(rng, 2, d <= 2 ? 5 : 9);
  const total = n * q;
  const k = d >= 4 && n > 2 ? randInt(rng, 2, n - 1) : 1;
  const ans = k * q;
  const t = pick(rng, SHARE_THINGS);
  return {
    ...base("math.fraction", "tan", d, `of:${k}:${n}:${total}:${t.asset}`, `Có ${total} ${t.name}. ${frac(k, n)} số ${t.name} là bao nhiêu ${t.name}?`, [
      `Chia ${total} thành ${n} phần bằng nhau.`,
      `Mỗi phần: ${total} : ${n} = ${q}.${k > 1 ? ` Lấy ${k} phần như thế.` : ""}`,
      k > 1 ? `${q} × ${k} = ${ans}.` : `${frac(1, n)} của ${total} là ${q}.`,
    ]),
    ...numberItem(ans, [{ value: total - ans, tag: "fraction.of" }, { value: total * n, tag: "fraction.of" }, { value: q, tag: "fraction.of" }], total <= 20 ? { visuals: [{ asset: t.asset, count: total }] } : {}),
  };
}

/** So sánh phân số cùng mẫu (lớp 4); độ khó 4–5: cùng tử số 1 (mẫu lớn hơn → phân số bé hơn). */
function compareFraction(rng: Rng, d: Difficulty): Item {
  let a: [number, number];
  let b: [number, number];
  if (d >= 4 && rng() < 0.6) {
    const [x, y] = shuffle(rng, [2, 3, 4, 5, 6, 8, 10]).slice(0, 2) as [number, number];
    a = [1, x];
    b = [1, y];
  } else {
    const n = randInt(rng, 3, 10);
    const x = randInt(rng, 1, n - 1);
    const y = rng() < 0.15 ? x : randInt(rng, 1, n - 1);
    a = [x, n];
    b = [y, n];
  }
  const va = a[0] / a[1];
  const vb = b[0] / b[1];
  const sign = va < vb ? "<" : va > vb ? ">" : "=";
  const sameTop = a[0] === b[0] && a[1] !== b[1];
  return {
    ...base("math.fraction", "tan", d, `cmp:${frac(...a)}:${frac(...b)}`, `${frac(...a)} ? ${frac(...b)} — chọn dấu đúng`, [
      sameTop ? "Cùng tử số 1: chia càng nhiều phần thì mỗi phần càng nhỏ." : "Cùng mẫu số: so sánh tử số (số trên).",
      sameTop ? `Một cái bánh chia ${a[1]} phần và chia ${b[1]} phần — phần nào to hơn?` : `So sánh ${a[0]} và ${b[0]}.`,
      `${frac(...a)} ${sign} ${frac(...b)}.`,
    ]),
    ...choice(rng, { text: sign }, ["<", ">", "="].filter((s) => s !== sign).map((s) => ({ text: s, errorTag: "fraction.compare" }))),
  };
}

function generateFraction(rng: Rng, _tier: Tier, d: Difficulty): Item {
  const r = rng();
  if (d <= 2) return r < 0.6 ? shaded(rng, d) : partOf(rng, d);
  return r < 0.35 ? shaded(rng, d) : r < 0.7 ? partOf(rng, d) : compareFraction(rng, d);
}

// ---------------------------------------------------------------- Chu vi, diện tích

function generateArea(rng: Rng, _tier: Tier, d: Difficulty): Item {
  const max = ([6, 9, 12, 15, 20] as const)[d - 1];
  const square = rng() < 0.45;
  const a = randInt(rng, 2, max);
  let b = square ? a : randInt(rng, 2, max);
  if (!square && b === a) b = a > 2 ? a - 1 : a + 1;
  const [long, short] = a >= b ? [a, b] : [b, a];
  const shape = square ? `Hình vuông cạnh ${a} cm` : `Hình chữ nhật dài ${long} cm, rộng ${short} cm`;
  const per = square ? a * 4 : (long + short) * 2;
  const area = long * short;
  const visuals = square ? { visuals: [{ asset: "shape-square", count: 1 }] } : {};
  const kind = d >= 5 && square && rng() < 0.5 ? "side" : rng() < 0.5 ? "per" : "area";
  if (kind === "side") {
    return {
      ...base("math.area", "tan", d, `side:${a}`, `Hình vuông có chu vi ${per} cm. Cạnh dài bao nhiêu xăng-ti-mét?`, [
        "Hình vuông có 4 cạnh bằng nhau.",
        `Chu vi = cạnh × 4, nên cạnh = ${per} : 4.`,
        `${per} : 4 = ${a}.`,
      ]),
      ...numberItem(a, [{ value: per / 2, tag: "area.perimeter" }, { value: per * 4, tag: "area.perimeter" }], visuals),
    };
  }
  if (kind === "per") {
    return {
      ...base("math.area", "tan", d, `per:${square ? "sq" : "rect"}:${long}:${short}`, `${shape}. Chu vi là bao nhiêu xăng-ti-mét?`, [
        "Chu vi là độ dài đường bao quanh hình: cộng tất cả các cạnh.",
        square ? `Hình vuông: ${a} × 4.` : `Hình chữ nhật: (${long} + ${short}) × 2.`,
        `Chu vi = ${per} cm.`,
      ]),
      ...numberItem(per, [{ value: area, tag: "area.mixup" }, { value: long + short, tag: "area.perimeter" }, { value: square ? a * 2 : long * 2 + short, tag: "area.perimeter" }], visuals),
    };
  }
  return {
    ...base("math.area", "tan", d, `area:${square ? "sq" : "rect"}:${long}:${short}`, `${shape}. Diện tích là bao nhiêu xăng-ti-mét vuông?`, [
      "Diện tích là phần mặt bên trong hình: đếm số ô vuông 1 cm².",
      square ? `Hình vuông: ${a} × ${a}.` : `Hình chữ nhật: dài × rộng = ${long} × ${short}.`,
      `Diện tích = ${area} cm².`,
    ]),
    ...numberItem(area, [{ value: per, tag: "area.mixup" }, { value: long + short, tag: "area.area" }], visuals),
  };
}

export function generateWorkshop(req: GenerateRequest): Item[] {
  const rng = mulberry32(req.seed);
  const gen =
    req.skillId === "math.length" ? generateLength : req.skillId === "math.fraction" ? generateFraction : req.skillId === "math.area" ? generateArea : null;
  if (!gen) throw new Error(`Unknown workshop skill: ${req.skillId}`);
  return Array.from({ length: req.count }, () => gen(rng, req.tier, req.difficulty));
}
