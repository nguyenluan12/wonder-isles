import type { Difficulty, GenerateRequest, Item, Tier } from "../../content/types";
import { clockHints, clockPrompt } from "../../content/clock";
import { payWith } from "../../content/money";
import { mulberry32, pick, randInt, shuffle, type Rng } from "../../lib/random";

/** Mạch "đo lường" của Chợ Đồng Hồ: so sánh số, xem giờ, tiền Việt Nam (GDPT 2018 – Toán 1–3). */
export const MEASURE_SKILLS = ["math.compare", "math.time", "math.money"] as const;

export type Hints = [string, string, string];
export type Opt = { text?: string; asset?: string; count?: number; errorTag?: string };

/** 12345 → "12 345": khoảng trắng (không ngắt dòng) ngăn các lớp, như sách giáo khoa Toán. */
export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
/** 5000 → "5.000 đồng": cách ghi giá tiền quen thuộc ở chợ, cửa hàng. */
export const formatMoney = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} đồng`;
const moneyNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function base(skillId: string, tier: Tier, difficulty: Difficulty, id: string, prompt: string, hints: Hints) {
  return { id: `${skillId}:${tier}:${id}`, skillId, tier, difficulty, prompt, promptLang: "vi-VN" as const, hints };
}

/** Trắc nghiệm: phương án đầu là đáp án; xáo trộn theo rng. Bỏ phương án trùng với đáp án. */
export function choice(rng: Rng, answer: Opt, wrong: Opt[], extra?: { asset: string; count?: number }) {
  const same = (a: Opt, b: Opt) => a.text === b.text && a.asset === b.asset && a.count === b.count;
  // Tối đa 2 phương án sai: nhận nhiều ứng viên, bỏ cái trùng rồi lấy 2 cái đầu.
  const uniq = wrong.filter((w, i) => !same(w, answer) && wrong.findIndex((x) => same(x, w)) === i).slice(0, 2);
  const opts = shuffle(rng, [{ ...answer, id: "a" }, ...uniq.map((w, i) => ({ ...w, id: `w${i}` }))]);
  return {
    minigame: "multiple-choice" as const,
    payload: { ...(extra ? { visuals: [{ asset: extra.asset, count: extra.count ?? 1 }] } : {}), choices: opts, answerId: "a" },
  };
}

const distinct = (rng: Rng, n: number, lo: number, hi: number) => {
  const out = new Set<number>();
  while (out.size < n) out.add(randInt(rng, lo, hi));
  return [...out];
};

// ---------------------------------------------------------------- So sánh số

const COUNT_ASSETS = ["apple", "fish", "star", "duck", "strawberry", "ball", "cat", "carrot"];

function compareMam(rng: Rng, d: Difficulty): Item {
  const max = d <= 2 ? 5 : 10;
  const asset = pick(rng, COUNT_ASSETS);
  const fewer = d >= 3 && rng() < 0.4;
  const n = d >= 4 ? 3 : 2;
  const counts = distinct(rng, n, 1, max);
  const target = fewer ? Math.min(...counts) : Math.max(...counts);
  const word = fewer ? "ít hơn" : "nhiều hơn";
  const others = counts.filter((c) => c !== target);
  return {
    ...base("math.compare", "mam", d, `${fewer ? "it" : "nhieu"}:${asset}:${counts.join(",")}`, `Nhóm nào ${word}?`, [
      "Đếm từng nhóm nhé!",
      `Nhóm ${word} là nhóm có số ${fewer ? "bé" : "lớn"} nhất khi đếm.`,
      `Nhóm có ${target} hình.`,
    ]),
    ...choice(rng, { asset, count: target }, others.map((c) => ({ asset, count: c, errorTag: "compare.wrong" }))),
  };
}

function compareSign(rng: Rng, tier: Tier, d: Difficulty): Item {
  const max = tier === "choi" ? ([20, 50, 100, 100, 100] as const)[d - 1] : ([1000, 1000, 10000, 10000, 100000] as const)[d - 1];
  let a = randInt(rng, 1, max);
  let b: number;
  const r = rng();
  if (r < 0.15) b = a;
  else if (r < 0.6 && a >= 10) {
    // Cùng số chữ số, khác một hàng — dễ nhầm hơn.
    const digits = String(a).split("");
    const i = randInt(rng, 0, digits.length - 1);
    digits[i] = String((Number(digits[i]) + randInt(rng, 1, 8)) % 10);
    if (digits[0] === "0") digits[0] = "1";
    b = Number(digits.join(""));
  } else b = randInt(rng, 1, max);
  if (b === a && r >= 0.15) b = a + 1;
  if (rng() < 0.5) [a, b] = [b, a];
  const sign = a < b ? "<" : a > b ? ">" : "=";
  const wrongTag = (s: string) => (s === "=" || sign === "=" ? "compare.wrong" : "compare.sign");
  return {
    ...base("math.compare", tier, d, `sign:${a},${b}`, `${formatNumber(a)} ? ${formatNumber(b)} — chọn dấu đúng`, [
      "So sánh từ hàng cao nhất (bên trái) trước.",
      "Miệng dấu “<” “>” luôn mở về phía số lớn hơn.",
      `${formatNumber(a)} ${sign} ${formatNumber(b)}`,
    ]),
    ...choice(rng, { text: sign }, ["<", ">", "="].filter((s) => s !== sign).map((s) => ({ text: s, errorTag: wrongTag(s) }))),
  };
}

function compareExtreme(rng: Rng, tier: Tier, d: Difficulty): Item {
  const max = tier === "choi" ? 100 : d <= 3 ? 1000 : 10000;
  const smallest = rng() < 0.5;
  const nums = distinct(rng, 3, Math.max(1, Math.floor(max / 10)), max - 1);
  const target = smallest ? Math.min(...nums) : Math.max(...nums);
  const word = smallest ? "bé nhất" : "lớn nhất";
  return {
    ...base("math.compare", tier, d, `${smallest ? "min" : "max"}:${nums.join(",")}`, `Số nào ${word}?`, [
      "Số nào có nhiều chữ số hơn thì lớn hơn.",
      "Cùng số chữ số: so sánh từng hàng từ trái sang phải.",
      `Số ${word} là ${formatNumber(target)}.`,
    ]),
    ...choice(rng, { text: formatNumber(target) }, nums.filter((n) => n !== target).map((n) => ({ text: formatNumber(n), errorTag: "compare.wrong" }))),
  };
}

function compareOrder(rng: Rng, tier: Tier, d: Difficulty): Item {
  const max = tier === "choi" ? 100 : d <= 4 ? 10000 : 100000;
  const nums = distinct(rng, 4, Math.floor(max / 20), max - 1).sort((x, y) => x - y);
  const tokens = nums.map(formatNumber);
  return {
    ...base("math.compare", tier, d, `order:${nums.join(",")}`, "Xếp các số từ bé đến lớn:", [
      "Tìm số bé nhất đặt trước tiên.",
      "So sánh số chữ số trước, rồi so từng hàng từ trái sang phải.",
      tokens.join(" < "),
    ]),
    minigame: "order-sequence",
    payload: { tokens, lang: "vi-VN" },
  };
}

function generateCompare(rng: Rng, tier: Tier, d: Difficulty): Item {
  if (tier === "mam") return compareMam(rng, d);
  const r = rng();
  if (d >= 3 && r < 0.25) return compareOrder(rng, tier, d);
  if (r < 0.6) return compareSign(rng, tier, d);
  return compareExtreme(rng, tier, d);
}

// ---------------------------------------------------------------- Xem giờ

const clockAsset = (h: number, half: boolean) => `clock-${h}${half ? "-30" : ""}`;
const timeText = (h: number, half: boolean) => `${h} giờ${half ? " 30 phút" : ""}`;
const wrapHour = (h: number) => ((h - 1 + 12) % 12) + 1;
const DAYS = ["thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy", "Chủ nhật"];

function readClock(rng: Rng, tier: Tier, d: Difficulty): Item {
  const h = randInt(rng, 1, 12);
  const half = d >= 3 && rng() < 0.6;
  const wrong: Opt[] = [
    { text: timeText(wrapHour(h + 1), half), errorTag: "time.hour" },
    half ? { text: timeText(h, false), errorTag: "time.minute" } : { text: timeText(wrapHour(h - 1), half), errorTag: "time.hour" },
  ];
  // Giờ rưỡi: kim giờ nằm giữa h và h+1 — trẻ hay đọc thành h+1.
  const hints: Hints = half
    ? ["Kim dài chỉ số 6 là 30 phút.", "Kim ngắn nằm giữa hai số: đọc số nhỏ hơn (đã qua).", `Đồng hồ chỉ ${timeText(h, half)}.`]
    : ["Kim dài chỉ số 12 là giờ đúng.", "Kim ngắn chỉ số mấy thì là mấy giờ.", `Đồng hồ chỉ ${timeText(h, half)}.`];
  if (rng() < 0.35) {
    const opts = [wrapHour(h + 3), wrapHour(h + 6)].map((x) => ({ asset: clockAsset(x, half), errorTag: "time.hour" }));
    return {
      ...base("math.time", tier, d, `pick:${h}:${half}`, `Chọn đồng hồ chỉ ${timeText(h, half)}.`, hints),
      ...choice(rng, { asset: clockAsset(h, half) }, opts),
    };
  }
  return {
    ...base("math.time", tier, d, `read:${h}:${half}`, "Đồng hồ chỉ mấy giờ?", hints),
    ...choice(rng, { text: timeText(h, half) }, wrong, { asset: clockAsset(h, half) }),
  };
}

/** Chỉnh đồng hồ (kiểu chơi clock-set): Chồi đặt kim ngắn (kim dài đứng sẵn), Tán đặt cả hai kim. */
function setClock(rng: Rng, tier: Tier, d: Difficulty): Item {
  const hour = randInt(rng, 1, 12);
  const both = tier === "tan";
  const step = !both ? (d >= 3 ? 30 : 60) : d <= 2 ? 30 : d === 3 ? 15 : 5;
  const minute = step === 60 ? 0 : randInt(rng, 0, 60 / step - 1) * step;
  return {
    ...base("math.time", tier, d, `set:${hour}:${minute}`, clockPrompt({ hour, minute }), clockHints({ hour, minute }, both)),
    minigame: "clock-set",
    payload: { hour, minute, move: both ? "both" : "hour" },
  };
}

function elapsed(rng: Rng, d: Difficulty): Item {
  const h = randInt(rng, 6, 18);
  const add = randInt(rng, 1, d >= 4 ? 5 : 3);
  const half = d >= 4 && rng() < 0.5;
  const end = h + add;
  const show = (x: number) => `${x} giờ${half ? " 30 phút" : ""}`;
  return {
    ...base("math.time", "tan", d, `after:${h}:${add}:${half}`, `Bây giờ là ${show(h)}. Sau ${add} giờ nữa là mấy giờ?`, [
      "Đếm thêm từng giờ một trên đồng hồ.",
      `${h} + ${add} = ?`,
      `${show(h)} + ${add} giờ = ${show(end)}.`,
    ]),
    ...choice(rng, { text: show(end) }, [
      { text: show(end + 1), errorTag: "time.elapsed" },
      { text: show(end - 1), errorTag: "time.elapsed" },
    ]),
  };
}

function hoursToMinutes(rng: Rng, d: Difficulty): Item {
  const h = randInt(rng, 1, d >= 4 ? 5 : 3);
  const half = rng() < 0.4;
  const answer = h * 60 + (half ? 30 : 0);
  return {
    ...base("math.time", "tan", d, `minutes:${h}:${half}`, `${h} giờ${half ? " 30 phút" : ""} = ? phút`, [
      "1 giờ = 60 phút.",
      `${h} giờ = ${h} × 60 phút${half ? ", rồi cộng thêm 30 phút" : ""}.`,
      `Đáp án: ${answer} phút.`,
    ]),
    minigame: "number-input",
    payload: { expression: `${h} giờ${half ? " 30 phút" : ""} = ? phút`, answer, errorTags: [{ value: h * 100 + (half ? 30 : 0), tag: "time.minute" }] },
  };
}

function weekday(rng: Rng, tier: Tier, d: Difficulty): Item {
  const i = randInt(rng, 0, 6);
  const step = d <= 2 ? 1 : randInt(rng, 2, 3);
  const after = rng() < 0.6;
  const j = (i + (after ? step : -step) + 7) % 7;
  const when = after ? (step === 1 ? "Ngày mai" : `${step} ngày nữa`) : step === 1 ? "Hôm qua" : `${step} ngày trước`;
  const wrong = [(j + 1) % 7, (j + 6) % 7].map((k) => ({ text: DAYS[k]!, errorTag: "time.days" }));
  return {
    ...base("math.time", tier, d, `day:${i}:${after ? step : -step}`, `Hôm nay là ${DAYS[i]}. ${when} là thứ mấy?`, [
      "Một tuần có 7 ngày: thứ Hai đến Chủ nhật.",
      after ? "Đếm tiếp các ngày sau đó." : "Đếm lùi các ngày trước đó.",
      `${when} là ${DAYS[j]}.`,
    ]),
    ...choice(rng, { text: DAYS[j]! }, wrong, { asset: "calendar" }),
  };
}

function generateTime(rng: Rng, tier: Tier, d: Difficulty): Item {
  const r = rng();
  if (tier === "choi") return r < 0.5 ? readClock(rng, tier, d) : r < 0.8 ? setClock(rng, tier, d) : weekday(rng, tier, d);
  if (r < 0.2) return readClock(rng, tier, Math.max(3, d) as Difficulty);
  if (r < 0.42) return setClock(rng, tier, d);
  if (r < 0.65) return elapsed(rng, d);
  if (r < 0.85) return hoursToMinutes(rng, d);
  return weekday(rng, tier, d);
}

// ---------------------------------------------------------------- Tiền Việt Nam

const GOODS = [
  { asset: "pencil", name: "bút chì" },
  { asset: "book", name: "quyển vở" },
  { asset: "apple", name: "quả táo" },
  { asset: "candy", name: "gói kẹo" },
  { asset: "ice-cream", name: "que kem" },
  { asset: "bread", name: "ổ bánh mì" },
  { asset: "ball", name: "quả bóng" },
  { asset: "milk", name: "hộp sữa" },
];
const NOTES_SMALL = [1000, 2000, 5000, 10000];
const NOTES_BIG = [2000, 5000, 10000, 20000, 50000];

function moneyWrong(rng: Rng, answer: number, step: number): Opt[] {
  const cands = [answer + step, answer - step, answer + 2 * step].filter((x) => x > 0);
  return shuffle(rng, cands).map((x) => ({ text: formatMoney(x), errorTag: "money.add" }));
}

function countNotes(rng: Rng, tier: Tier, d: Difficulty): Item {
  const pool = tier === "choi" ? NOTES_SMALL : NOTES_BIG;
  const n = d <= 2 ? 2 : 3;
  const notes = Array.from({ length: n }, () => pick(rng, pool)).sort((x, y) => y - x);
  const total = notes.reduce((s, x) => s + x, 0);
  return {
    ...base("math.money", tier, d, `notes:${notes.join(",")}`, `Em có ${notes.map(formatMoney).join(", ")}. Em có tất cả bao nhiêu tiền?`, [
      "Cộng các tờ tiền lại với nhau.",
      "Cộng số nghìn trước: " + notes.map((x) => moneyNumber(x / 1000)).join(" + ") + " nghìn.",
      `${notes.map(moneyNumber).join(" + ")} = ${moneyNumber(total)}`,
    ]),
    ...choice(rng, { text: formatMoney(total) }, moneyWrong(rng, total, 1000), { asset: "money" }),
  };
}

function buyTwo(rng: Rng, tier: Tier, d: Difficulty): Item {
  const [g1, g2] = shuffle(rng, GOODS);
  const unit = tier === "choi" ? 1000 : d <= 3 ? 1000 : 500;
  const top = tier === "choi" ? 9 : 40;
  const p1 = randInt(rng, 1, top) * unit;
  const p2 = randInt(rng, 1, top) * unit;
  const total = p1 + p2;
  return {
    ...base("math.money", tier, d, `buy:${g1!.asset}:${p1}:${g2!.asset}:${p2}`, `Mua ${g1!.name} giá ${formatMoney(p1)} và ${g2!.name} giá ${formatMoney(p2)}. Hết bao nhiêu tiền?`, [
      "Muốn biết hết bao nhiêu tiền, em làm phép cộng.",
      `${moneyNumber(p1)} + ${moneyNumber(p2)} = ?`,
      `Hết ${formatMoney(total)}.`,
    ]),
    ...choice(rng, { text: formatMoney(total) }, moneyWrong(rng, total, unit === 500 ? 500 : 1000), { asset: g1!.asset }),
  };
}

function change(rng: Rng, tier: Tier, d: Difficulty): Item {
  const g = pick(rng, GOODS);
  const pay = tier === "choi" ? pick(rng, [5000, 10000]) : pick(rng, [20000, 50000, 100000]);
  const unit = tier === "choi" ? 1000 : d >= 5 ? 500 : 1000;
  const price = randInt(rng, 1, pay / unit - 1) * unit;
  const back = pay - price;
  return {
    ...base("math.money", tier, d, `change:${g.asset}:${price}:${pay}`, `Mua ${g.name} giá ${formatMoney(price)}, em đưa cô bán hàng ${formatMoney(pay)}. Cô trả lại em bao nhiêu?`, [
      "Tiền trả lại = tiền em đưa − giá tiền.",
      `${moneyNumber(pay)} − ${moneyNumber(price)} = ?`,
      `Cô trả lại ${formatMoney(back)}.`,
    ]),
    ...choice(rng, { text: formatMoney(back) }, [
      { text: formatMoney(pay + price), errorTag: "money.change" },
      ...moneyWrong(rng, back, unit),
    ], { asset: g.asset }),
  };
}

function buyMany(rng: Rng, d: Difficulty): Item {
  const g = pick(rng, GOODS);
  const k = randInt(rng, 2, d >= 4 ? 9 : 5);
  const price = randInt(rng, 2, d >= 4 ? 15 : 9) * 1000;
  const total = k * price;
  return {
    ...base("math.money", "tan", d, `many:${g.asset}:${k}:${price}`, `Mua ${k} ${g.name}, mỗi ${g.name.split(" ")[0]} giá ${formatMoney(price)}. Hết bao nhiêu tiền?`, [
      "Mua nhiều món cùng giá thì làm phép nhân.",
      `${moneyNumber(price)} × ${k} = ?`,
      `Hết ${formatMoney(total)}.`,
    ]),
    ...choice(rng, { text: formatMoney(total) }, [{ text: formatMoney(price + k * 1000), errorTag: "money.add" }, ...moneyWrong(rng, total, price)], { asset: g.asset, count: k }),
  };
}

function exchange(rng: Rng, d: Difficulty): Item {
  const [big, small] = pick(rng, [
    [10000, 5000],
    [10000, 2000],
    [20000, 5000],
    [20000, 10000],
    [50000, 10000],
    [100000, 20000],
    [100000, 50000],
  ] as const);
  const n = big / small;
  return {
    ...base("math.money", "tan", d, `exchange:${big}:${small}`, `Một tờ ${formatMoney(big)} đổi được mấy tờ ${formatMoney(small)}?`, [
      "Đếm thêm từng tờ nhỏ cho đến khi bằng tờ lớn.",
      `${moneyNumber(big)} : ${moneyNumber(small)} = ?`,
      `Đổi được ${n} tờ.`,
    ]),
    minigame: "number-input",
    payload: { expression: `${moneyNumber(big)} = ? × ${moneyNumber(small)}`, answer: n },
  };
}

/** Trả tiền (kiểu chơi money-pay): bé chạm các tờ trong ví để trả đúng giá. */
function payExact(rng: Rng, tier: Tier, d: Difficulty): Item {
  const g = pick(rng, GOODS);
  const notes = tier === "choi" ? NOTES_SMALL : d <= 3 ? [1000, 2000, 5000, 10000, 20000] : [1000, 2000, 5000, 10000, 20000, 50000];
  const top = tier === "choi" ? (d <= 2 ? 10 : 20) : d <= 3 ? 50 : 99;
  const price = randInt(rng, 2, top) * 1000;
  const plan = payWith(price, notes)!;
  return {
    ...base("math.money", tier, d, `pay:${g.asset}:${price}`, `Mua ${g.name} giá ${formatMoney(price)}. Chạm vào tờ tiền để trả đúng số tiền nhé!`, [
      "Chạm tờ tiền trong ví để đưa cô bán hàng; chạm tờ đã đưa để lấy lại.",
      "Bắt đầu bằng tờ lớn nhất không vượt quá giá tiền, rồi thêm tờ nhỏ hơn.",
      `Ví dụ: ${plan.map((v) => moneyNumber(v)).join(" + ")} = ${moneyNumber(price)}.`,
    ]),
    minigame: "money-pay",
    payload: { price, notes, asset: g.asset, name: g.name },
  };
}

function generateMoney(rng: Rng, tier: Tier, d: Difficulty): Item {
  const r = rng();
  if (r < 0.25) return payExact(rng, tier, d);
  if (tier === "choi") {
    if (d <= 2) return r < 0.6 ? countNotes(rng, tier, d) : buyTwo(rng, tier, d);
    return r < 0.35 ? countNotes(rng, tier, d) : r < 0.7 ? buyTwo(rng, tier, d) : change(rng, tier, d);
  }
  if (d <= 2) return r < 0.5 ? countNotes(rng, tier, d) : buyTwo(rng, tier, d);
  if (r < 0.3) return change(rng, tier, d);
  if (r < 0.55) return buyMany(rng, d);
  if (r < 0.75) return exchange(rng, d);
  return buyTwo(rng, tier, d);
}

export function generateMeasure(req: GenerateRequest): Item[] {
  const rng = mulberry32(req.seed);
  const gen =
    req.skillId === "math.compare" ? generateCompare : req.skillId === "math.time" ? generateTime : req.skillId === "math.money" ? generateMoney : null;
  if (!gen) throw new Error(`Unknown measure skill: ${req.skillId}`);
  return Array.from({ length: req.count }, () => gen(rng, req.tier, req.difficulty));
}
