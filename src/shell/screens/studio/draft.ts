import { THEME } from "../../../assets/theme";
import { spotLabel } from "../../../content/place";
import { bodyPartName } from "../../../content/body";
import { shapeList, shapePicture } from "../../../content/shapes";
import { balanceSet } from "../../../content/balance";
import { withPictures } from "./pictures";
import { cleanGroups, FALSE, KIND_HAS_PASSAGE, MAX_GROUPS, PATTERN_PROMPT, TRUE, type CustomKind, type CustomQuestion, type CustomClock, type CustomCount, type CustomMoney, type CustomRuler, walletFor, COUNT_PROMPT, type CustomThermo, tracePrompt, type CustomLine, SPELL_PROMPT, splitSpell, PICK_PROMPT, balancePrompt, buildPrompt, PATH_PROMPT, type CustomPath, chartPrompt, chartDefaultStart, BODY_PROMPT, type CustomLab, labPrompt, type CustomPlace, PLACE_PROMPT, TONE_PROMPT, GRAPH_PROMPT, areaPrompt, type CustomArea, type CustomShadow, shadowPrompt, type CustomMap, mapPrompt, type CustomCalendar, calendarPrompt, sharePrompt, type CustomShare, sizePrompt, type CustomSize, spotPrompt, type CustomSpot, CODE_PROMPT, CODE_SCHOOL_PROMPT, type CustomCode, WORDS_PROMPT, wordsSize, framePrompt, COPY_PROMPT, MIRROR_PROMPT, PUNCT_PROMPT, clapPrompt, clapParts, paintPrompt, type CustomPaint } from "../../../content/custom";
import { linePrompt } from "../../../content/numberline";
import { fractionPrompt, type FractionTask } from "../../../content/fraction";
import { clockPrompt, clockText } from "../../../content/clock";
import { moneyText } from "../../../content/money";
import { RULER_THINGS, rulerPrompt, rulerThing } from "../../../content/ruler";
import { THERMO_PROMPT } from "../../../content/thermo";

export const MAX_STEPS = 6;
export const MAX_PAIRS = 6;

/** Nội dung đang gõ trong form soạn câu — đủ chỗ cho mọi dạng câu. */
export type Draft = {
  kind: CustomKind;
  prompt: string;
  correct: string;
  wrong: string[];
  truth: typeof TRUE | typeof FALSE;
  number: string;
  steps: string[];
  pairs: { left: string; right: string }[];
  /** Xếp vào nhóm: tên nhóm + các thẻ gõ liền, ngăn bằng dấu phẩy. */
  groups: { name: string; cards: string }[];
  /** Đọc thước: vật, vạch bắt đầu, độ dài (cm). */
  ruler: CustomRuler;
  /** Đọc nhiệt kế: thang, số độ, hình gợi ý. */
  thermo: CustomThermo;
  /** Chỉnh đồng hồ: giờ, phút, bé đặt cả hai kim? */
  clock: Required<CustomClock>;
  /** Trả tiền: giá + các tờ trong ví. */
  money: CustomMoney;
  /** Chạm để đếm: số hình mỗi nhóm (0 = không có nhóm này). */
  count: CustomCount;
  /** Tô chữ: chữ thường bé tô. */
  trace: { letter: string };
  /** Tia số: thang dựng sẵn + số cần tìm. */
  line: CustomLine;
  /** Ghép chữ: thẻ theo thứ tự và thẻ nhiễu, gõ liền (ngăn bằng dấu gạch / dấu phẩy). */
  spell: { letters: string; distractors: string };
  /** Tô phân số. */
  fraction: FractionTask;
  /** Chọn hết: thẻ đúng và thẻ sai, gõ liền ngăn bằng dấu phẩy. */
  pick: { right: string; wrong: string };
  /** Cân đĩa: khối lượng vật, đơn vị, các quả cân gõ liền ngăn bằng dấu phẩy. */
  balance: { mass: string; unit: "kg" | "g"; weights: string };
  /** Ghép hình: bức hình và số mảnh thừa. */
  build: { picture: string; spares: number };
  /** Đường an toàn: bản đồ kí tự `.ZRWX`, nhà và trường. */
  path: CustomPath;
  /** Bảng số: phạm vi, chế độ và số / bước đếm (giữ dạng chữ khi đang gõ). */
  chart: { from: number; rows: number; mode: "find" | "skip"; find: string; step: number; start: string };
  /** Cơ thể em: các bộ phận theo thứ tự hỏi. */
  body: string[];
  /** Thí nghiệm: loại, tên vật, đáp án (nổi / bị hút / tan chảy = true), nguồn nóng. */
  lab: CustomLab;
  /** Đặt đồ vật: tên vật, đồ đạc, vị trí. */
  place: CustomPlace;
  /** Đặt dấu thanh: một tiếng có dấu. */
  tone: string;
  /** Biểu đồ tranh: 2–4 hàng (tên, số đồ vật). Hình gắn theo tên. */
  graph: { name: string; count: number }[];
  /** Lưới diện tích. */
  area: CustomArea;
  /** Bóng nắng: buổi, hỏi bóng hay hỏi Mặt Trời. Vật là hình đã chọn (mặc định cái cây). */
  shadow: CustomShadow;
  /** Bản đồ phương hướng. */
  map: CustomMap;
  /** Xem lịch. */
  calendar: CustomCalendar;
  /** Chia đều: tổng, số bạn, tên đồ vật (trống = cái kẹo). */
  share: { total: number; groups: number; name: string };
  /** Xếp lớn nhỏ: số vật, chiều, tháp hay hình (tên + hình đã chọn). */
  size: { count: number; order: "small-first" | "big-first"; tower: boolean; name: string };
  /** Tìm điểm khác: lưới, số chỗ khác, chủ đề hình; `seed` cố định tranh (mỗi bản nháp mới một tranh khác). */
  spot: CustomSpot;
  /** Lập trình đường đi: bản đồ do người soạn vẽ. */
  code: CustomCode;
  /** Tìm chữ: các từ gõ cách nhau bằng dấu phẩy; `seed` cố định bảng. */
  words: { text: string; seed: number };
  /** Khung mười: số chấm có sẵn và tổng cần đạt. */
  frame: { given: number; target: number; take: boolean };
  /** Vẽ theo mẫu: cỡ lưới, ô mẫu (hàng, cột từ 0), đối xứng. */
  copy: { cols: number; rows: number; cells: [number, number][]; mirror: boolean };
  /** Đặt dấu câu: câu gõ đủ dấu. */
  punct: string;
  /** Vỗ tay theo tiếng: từ cần vỗ. */
  clap: string;
  /** Tô màu theo lời: đồ vật (tên, màu hoặc để trống, hình). */
  paint: CustomPaint["things"];
  /** Tìm quy luật: các ô gõ liền, ngăn bằng dấu phẩy; `gap` = ô bị ẩn. */
  pattern: { cells: string; gap: number };
  image: string | null;
  /** Hình cho đáp án đúng + 3 đáp án sai (trắc nghiệm). */
  answerImages: (string | null)[];
  pictureOnly: boolean;
  /** Đoạn văn đọc hiểu (trắc nghiệm, đúng/sai). */
  passage: string;
  /** Câu bằng tiếng Anh (đọc giọng Anh). */
  english: boolean;
};

export const emptyDraft = (kind: CustomKind = "choice"): Draft => ({
  kind,
  prompt: "",
  correct: "",
  wrong: ["", "", ""],
  truth: TRUE,
  number: "",
  steps: Array(MAX_STEPS).fill(""),
  pairs: Array.from({ length: MAX_PAIRS }, () => ({ left: "", right: "" })),
  groups: Array.from({ length: MAX_GROUPS }, () => ({ name: "", cards: "" })),
  ruler: { asset: RULER_THINGS[0]!.asset, start: 0, length: 5 },
  thermo: { min: 0, max: 50, step: 2, value: 24 },
  clock: { hour: 7, minute: 0, both: false },
  money: { price: 7000, notes: walletFor(7000) },
  count: { counts: [3, 2, 0] },
  trace: { letter: "a" },
  line: { min: 0, max: 10, step: 1, target: 7 },
  spell: { letters: "", distractors: "" },
  fraction: { parts: 4, num: 3, den: 4, shape: "circle" },
  pick: { right: "", wrong: "" },
  balance: { mass: "7", unit: "kg", weights: "1, 2, 2, 5" },
  build: { picture: "ngôi nhà", spares: 0 },
  path: { rows: ["....", "RZRR", "...."], start: [0, 0], goal: [2, 3] },
  chart: { from: 1, rows: 3, mode: "find", find: "17", step: 2, start: "" },
  body: ["nose", "ear"],
  lab: { lab: "float", name: "", yes: true },
  place: { name: "", place: "table", where: "on" },
  tone: "",
  graph: [
    { name: "", count: 3 },
    { name: "", count: 2 },
  ],
  area: { cols: 8, rows: 5, area: 6 },
  shadow: { sun: "morning" },
  map: {
    cols: 4,
    rows: 3,
    places: [
      { name: "nhà em", at: [2, 0] },
      { name: "chợ", at: [2, 3] },
      { name: "trường học", at: [0, 0] },
    ],
    ask: { kind: "dir", from: 0, to: 1 },
  },
  calendar: { year: 2027, month: 1, ask: { kind: "weekday", day: 15 } },
  share: { total: 12, groups: 3, name: "" },
  size: { count: 3, order: "small-first", tower: false, name: "" },
  frame: { given: 6, target: 10, take: false },
  punct: "",
  clap: "",
  paint: [
    { name: "quả bóng", color: "red", image: "ball" },
    { name: "con mèo", color: "yellow", image: "cat" },
    { name: "ngôi sao", color: null, image: "star" },
  ],
  copy: { cols: 3, rows: 3, cells: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], mirror: false },
  words: { text: "", seed: Math.floor(Math.random() * 100000) },
  code: { cols: 4, rows: 3, start: [2, 0], goal: [0, 3], walls: [[1, 1], [2, 2]] },
  spot: { cols: 3, rows: 3, diffs: 2, theme: "animals", seed: Math.floor(Math.random() * 100000) },
  pattern: { cells: "", gap: 5 },
  image: null,
  answerImages: [null, null, null, null],
  pictureOnly: false,
  passage: "",
  english: false,
});

/** Đáp án của câu thí nghiệm bằng chữ ("nổi", "không bị hút", "tan chảy"…). */
export function labAnswerText(l: CustomLab): string {
  if (l.lab === "float") return l.yes ? "nổi" : "chìm";
  if (l.lab === "magnet") return l.yes ? "bị hút" : "không bị hút";
  if (l.lab === "light") return l.yes ? "trong suốt" : "chắn sáng";
  if (l.lab === "circuit") return l.yes ? "dẫn điện" : "không dẫn điện";
  if (l.lab === "absorb") return l.yes ? "thấm nước" : "không thấm nước";
  return l.yes ? "tan chảy" : "vẫn cứng";
}

export const KIND_HAS_PICTURE: Record<CustomKind, boolean> = { choice: true, truefalse: true, number: true, order: false, pairs: false, groups: false, ruler: false, thermo: false, pattern: false, clock: false, money: true, count: true, trace: false, line: false, spell: true, fraction: false, pick: true, balance: true, build: false, path: false, chart: false, body: false, lab: true, place: true, tone: true, graph: false, area: false, shadow: true, map: false, calendar: false, share: true, size: true, spot: false, code: false, words: false, frame: true, copy: false, punct: false, clap: true, paint: false };

/** Form → câu hỏi (chưa gắn id/bộ đề). */
export function draftToQuestion(d: Draft): Omit<CustomQuestion, "id"> {
  // Thẻ có tên trùng một hình (vd. "Con cá") tự có hình — bé chưa biết đọc vẫn xếp, nối được.
  const text = draftToQuestionText(d);
  // Đoạn truyện cho mọi dạng có thể hiện truyện (sắp xếp, ghép cặp, xếp nhóm, chọn hết… không chỉ trắc nghiệm).
  const withPassage = KIND_HAS_PASSAGE[d.kind] && d.passage.trim() ? { ...text, passage: d.passage.trim() } : text;
  const q = withPictures(withPassage);
  return d.english ? { ...q, lang: "en-US" } : q;
}

function draftToQuestionText(d: Draft): Omit<CustomQuestion, "id"> {
  const prompt = d.prompt.trim();
  const passage = KIND_HAS_PASSAGE[d.kind] && d.passage.trim() ? { passage: d.passage.trim() } : {};
  const image = { ...(KIND_HAS_PICTURE[d.kind] && d.image ? { image: d.image } : {}), ...passage };
  switch (d.kind) {
    case "choice": {
      const rows = [d.correct, ...d.wrong].map((text, i) => ({ text: text.trim(), image: d.answerImages[i] ?? null })).filter((r, i) => i === 0 || r.text);
      const pictures = rows.some((r) => r.image) ? { answerImages: rows.map((r) => r.image), ...(d.pictureOnly ? { pictureOnly: true } : {}) } : {};
      return { kind: "choice", prompt, answers: rows.map((r) => r.text), ...image, ...pictures };
    }
    case "truefalse":
      return { kind: "truefalse", prompt, answers: [d.truth], ...image };
    case "number":
      return { kind: "number", prompt, answers: [d.number.trim()], ...(d.image ? { image: d.image } : {}) };
    case "order":
      return { kind: "order", prompt, answers: d.steps.map((s) => s.trim()).filter(Boolean) };
    case "pairs":
      return {
        kind: "pairs",
        prompt,
        answers: [],
        pairs: d.pairs
          .map((p) => ({ left: p.left.trim(), right: p.right.trim() }))
          .filter((p) => p.left || p.right),
      };
    case "groups":
      return { kind: "groups", prompt, answers: [], groups: cleanGroups({ groups: d.groups.map((g) => ({ name: g.name, items: splitCards(g.cards) })) }) };
    case "ruler": {
      // Chưa gõ câu hỏi thì dùng câu mặc định theo vật ("Chiếc chìa khóa dài bao nhiêu xăng-ti-mét?").
      const label = rulerThing(d.ruler.asset)?.label;
      return { kind: "ruler", prompt: prompt || (label ? rulerPrompt(label) : ""), answers: [], ruler: { ...d.ruler } };
    }
    case "pattern": {
      const answers = splitPattern(d.pattern.cells);
      return { kind: "pattern", prompt: prompt || PATTERN_PROMPT, answers, patternGap: Math.min(d.pattern.gap, Math.max(answers.length - 1, 1)) };
    }
    case "thermo":
      return { kind: "thermo", prompt: prompt || THERMO_PROMPT, answers: [], thermo: { ...d.thermo } };
    case "lab": {
      const lab: CustomLab = { lab: d.lab.lab, name: d.lab.name.trim(), yes: d.lab.yes, ...(d.lab.lab === "melt" && d.lab.heat === "fire" ? { heat: "fire" as const } : {}) };
      return { kind: "lab", prompt: prompt || (lab.name ? labPrompt(lab) : ""), answers: [], ...image, lab };
    }
    case "shadow": {
      // Tên vật theo hình đã chọn (nhãn trong bộ hình), không có hình thì cái cây.
      const name = d.image ? (THEME[d.image]?.label ?? "đồ vật") : "cái cây";
      const shadow: CustomShadow = { sun: d.shadow.sun, ...(d.shadow.ask === "sun" ? { ask: "sun" as const } : {}), ...(d.image ? { name } : {}) };
      return { kind: "shadow", prompt: prompt || shadowPrompt(shadow, name), answers: [], ...image, shadow };
    }
    case "paint": {
      const paint: CustomPaint = { things: d.paint.filter((x) => x.name.trim()).map((x) => ({ name: x.name.trim(), color: x.color, ...(x.image ? { image: x.image } : {}) })) };
      return { kind: "paint", prompt: prompt || paintPrompt(paint, d.english ? "en-US" : undefined), answers: [], paint };
    }
    case "clap":
      return { kind: "clap", prompt: prompt || clapPrompt({ text: d.clap }), answers: [], ...image, clap: { text: d.clap.trim() } };
    case "punct":
      return { kind: "punct", prompt: prompt || PUNCT_PROMPT, answers: [], ...image, punct: { text: d.punct.trim() } };
    case "copy": {
      const copy = { cols: d.copy.cols, rows: d.copy.rows, cells: d.copy.cells.map(([r, c]) => [r, c] as [number, number]), ...(d.copy.mirror ? { mirror: true as const } : {}) };
      return { kind: "copy", prompt: prompt || (copy.mirror ? MIRROR_PROMPT : COPY_PROMPT), answers: [], ...image, copy };
    }
    case "frame": {
      const frame = { given: d.frame.given, target: d.frame.target, ...(d.frame.take ? { take: true as const } : {}) };
      return { kind: "frame", prompt: prompt || framePrompt(frame), answers: [], ...image, frame };
    }
    case "words": {
      const list = d.words.text.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      return { kind: "words", prompt: prompt || WORDS_PROMPT, answers: [], words: { list, size: wordsSize(list), seed: d.words.seed } };
    }
    case "code":
      return { kind: "code", prompt: prompt || (d.code.scene ? CODE_SCHOOL_PROMPT : CODE_PROMPT), answers: [], code: structuredClone(d.code) };
    case "spot":
      return { kind: "spot", prompt: prompt || spotPrompt(d.spot.diffs), answers: [], spot: { ...d.spot } };
    case "size": {
      const size: CustomSize = { count: d.size.count, order: d.size.order, ...(d.size.tower ? { tower: true } : d.size.name.trim() ? { name: d.size.name.trim() } : {}) };
      return { kind: "size", prompt: prompt || sizePrompt(size), answers: [], ...(d.size.tower ? {} : image), size };
    }
    case "share": {
      const share: CustomShare = { total: d.share.total, groups: d.share.groups, ...(d.share.name.trim() ? { name: d.share.name.trim() } : {}) };
      return { kind: "share", prompt: prompt || sharePrompt(share), answers: [], ...image, share };
    }
    case "calendar":
      return { kind: "calendar", prompt: prompt || calendarPrompt(d.calendar), answers: [], calendar: structuredClone(d.calendar) };
    case "map": {
      const map: CustomMap = { ...d.map, places: d.map.places.map((p) => ({ name: p.name.trim(), at: [p.at[0], p.at[1]] })) };
      return { kind: "map", prompt: prompt || mapPrompt(map), answers: [], map };
    }
    case "area":
      return { kind: "area", prompt: prompt || areaPrompt(d.area), answers: [], area: { ...d.area } };
    case "graph":
      return { kind: "graph", prompt: prompt || GRAPH_PROMPT, answers: [], graph: { rows: d.graph.map((r) => ({ name: r.name.trim(), count: r.count })) } };
    case "tone":
      return { kind: "tone", prompt: prompt || TONE_PROMPT, answers: [], ...image, tone: { word: d.tone.trim() } };
    case "place":
      return { kind: "place", prompt: prompt || PLACE_PROMPT, answers: [], ...image, place: { ...d.place, name: d.place.name.trim() } };
    case "body":
      return { kind: "body", prompt: prompt || BODY_PROMPT, answers: [], body: { parts: [...d.body] } };
    case "chart": {
      const c = d.chart;
      const chart = c.mode === "find" ? { from: c.from, rows: c.rows, find: Number(c.find) } : { from: c.from, rows: c.rows, skip: { start: c.start.trim() ? Number(c.start) : chartDefaultStart(c.from, c.step), step: c.step } };
      return { kind: "chart", prompt: prompt || chartPrompt(chart), answers: [], chart };
    }
    case "path":
      return { kind: "path", prompt: prompt || PATH_PROMPT, answers: [], path: { ...d.path, rows: [...d.path.rows] } };
    case "build":
      return { kind: "build", prompt: prompt || buildPrompt(d.build.picture), answers: [], build: { ...d.build } };
    case "balance": {
      const mass = Number(d.balance.mass);
      const weights = d.balance.weights.split(",").map((x) => x.trim()).filter(Boolean).map(Number);
      return { kind: "balance", prompt: prompt || balancePrompt(mass, d.balance.unit), answers: [], ...image, balance: { mass, unit: d.balance.unit, weights } };
    }
    case "pick": {
      const list = (text: string) => text.split(",").map((x) => x.trim()).filter(Boolean);
      return { kind: "pick", prompt: prompt || PICK_PROMPT, answers: [], ...image, pick: { right: list(d.pick.right), wrong: list(d.pick.wrong) } };
    }
    case "fraction":
      return { kind: "fraction", prompt: prompt || fractionPrompt(d.fraction), answers: [], fraction: { ...d.fraction } };
    case "spell":
      return { kind: "spell", prompt: prompt || SPELL_PROMPT, answers: [], ...image, spell: { letters: splitSpell(d.spell.letters), distractors: splitSpell(d.spell.distractors) } };
    case "line":
      return { kind: "line", prompt: prompt || linePrompt(d.line.target), answers: [], line: { ...d.line } };
    case "trace":
      return { kind: "trace", prompt: prompt || tracePrompt(d.trace.letter), answers: [], trace: { letter: d.trace.letter } };
    case "count":
      return { kind: "count", prompt: prompt || COUNT_PROMPT, answers: [], ...image, count: { counts: d.count.counts.filter((n) => n > 0) } };
    case "money":
      return { kind: "money", prompt: prompt || `Chạm vào tờ tiền để trả đúng ${moneyText(d.money.price)} nhé!`, answers: [], ...image, money: { price: d.money.price, notes: [...d.money.notes].sort((a, b) => a - b) } };
    case "clock": {
      const { hour, minute, both } = d.clock;
      return { kind: "clock", prompt: prompt || clockPrompt(d.clock), answers: [], clock: both ? { hour, minute, both } : { hour, minute } };
    }
  }
}

/** "táo, chuối, táo" → ["táo", "chuối", "táo"] (giữ ô trùng nhau — dãy lặp là chuyện thường). */
export const splitPattern = (text: string): string[] => text.split(/\s*[,;\n]\s*/).map((c) => c.trim()).filter(Boolean);

/** "cá, tôm; cua" → ["cá", "tôm", "cua"]. */
export const splitCards = (text: string): string[] => text.split(/\s*[,;\n]\s*/).map((c) => c.trim()).filter(Boolean);

/** Câu hỏi → form (để sửa). */
export function questionToDraft(q: CustomQuestion): Draft {
  const d = emptyDraft(q.kind ?? "choice");
  d.prompt = q.prompt;
  d.image = q.image ?? null;
  d.passage = q.passage ?? "";
  d.english = q.lang === "en-US";
  switch (d.kind) {
    case "choice":
      d.correct = q.answers[0] ?? "";
      d.wrong = [...q.answers.slice(1), "", "", ""].slice(0, 3);
      d.answerImages = [...(q.answerImages ?? []), null, null, null, null].slice(0, 4);
      d.pictureOnly = q.pictureOnly === true;
      break;
    case "truefalse":
      d.truth = q.answers[0] === FALSE ? FALSE : TRUE;
      break;
    case "number":
      d.number = q.answers[0] ?? "";
      break;
    case "order":
      d.steps = [...q.answers, ...Array(MAX_STEPS).fill("")].slice(0, MAX_STEPS);
      break;
    case "pairs":
      d.pairs = [...(q.pairs ?? []), ...Array.from({ length: MAX_PAIRS }, () => ({ left: "", right: "" }))].slice(0, MAX_PAIRS);
      break;
    case "groups":
      d.groups = [...(q.groups ?? []).map((g) => ({ name: g.name, cards: g.items.join(", ") })), ...Array.from({ length: MAX_GROUPS }, () => ({ name: "", cards: "" }))].slice(0, MAX_GROUPS);
      break;
    case "ruler":
      if (q.ruler) d.ruler = { ...q.ruler };
      break;
    case "thermo":
      if (q.thermo) d.thermo = { ...q.thermo };
      break;
    case "trace":
      if (q.trace) d.trace = { ...q.trace };
      break;
    case "line":
      if (q.line) d.line = { ...q.line };
      break;
    case "fraction":
      if (q.fraction) d.fraction = { ...q.fraction };
      break;
    case "build":
      if (q.build) d.build = { ...q.build };
      break;
    case "body":
      if (q.body) d.body = [...q.body.parts];
      break;
    case "lab":
      if (q.lab) d.lab = { ...q.lab };
      break;
    case "place":
      if (q.place) d.place = { ...q.place };
      break;
    case "tone":
      if (q.tone) d.tone = q.tone.word;
      break;
    case "area":
      if (q.area) d.area = { ...q.area };
      break;
    case "map":
      if (q.map) d.map = structuredClone(q.map);
      break;
    case "calendar":
      if (q.calendar) d.calendar = structuredClone(q.calendar);
      break;
    case "paint":
      if (q.paint) d.paint = q.paint.things.map((x) => ({ ...x }));
      break;
    case "clap":
      if (q.clap) d.clap = q.clap.text;
      break;
    case "punct":
      if (q.punct) d.punct = q.punct.text;
      break;
    case "copy":
      if (q.copy) d.copy = { cols: q.copy.cols, rows: q.copy.rows, cells: q.copy.cells.map(([r, c]) => [r, c] as [number, number]), mirror: !!q.copy.mirror };
      break;
    case "frame":
      if (q.frame) d.frame = { given: q.frame.given, target: q.frame.target, take: !!q.frame.take };
      break;
    case "words":
      if (q.words) d.words = { text: q.words.list.join(", "), seed: q.words.seed };
      break;
    case "code":
      if (q.code) d.code = structuredClone(q.code);
      break;
    case "spot":
      if (q.spot) d.spot = { ...q.spot };
      break;
    case "size":
      if (q.size) d.size = { count: q.size.count, order: q.size.order, tower: !!q.size.tower, name: q.size.name ?? "" };
      break;
    case "share":
      if (q.share) d.share = { total: q.share.total, groups: q.share.groups, name: q.share.name ?? "" };
      break;
    case "shadow":
      if (q.shadow) d.shadow = { sun: q.shadow.sun, ...(q.shadow.ask ? { ask: q.shadow.ask } : {}) };
      break;
    case "graph":
      if (q.graph) d.graph = q.graph.rows.map((r) => ({ name: r.name, count: r.count }));
      break;
    case "chart":
      if (q.chart)
        d.chart = {
          from: q.chart.from,
          rows: q.chart.rows,
          mode: q.chart.find !== undefined ? "find" : "skip",
          find: q.chart.find !== undefined ? String(q.chart.find) : d.chart.find,
          step: q.chart.skip?.step ?? d.chart.step,
          start: q.chart.skip && q.chart.skip.start !== chartDefaultStart(q.chart.from, q.chart.skip.step) ? String(q.chart.skip.start) : "",
        };
      break;
    case "path":
      if (q.path) d.path = { ...q.path, rows: [...q.path.rows] };
      break;
    case "balance":
      if (q.balance) d.balance = { mass: String(q.balance.mass), unit: q.balance.unit, weights: q.balance.weights.join(", ") };
      break;
    case "pick":
      if (q.pick) d.pick = { right: q.pick.right.join(", "), wrong: q.pick.wrong.join(", ") };
      break;
    case "spell":
      if (q.spell) d.spell = { letters: q.spell.letters.join(" - "), distractors: q.spell.distractors.join(", ") };
      break;
    case "count":
      if (q.count) d.count = { counts: [0, 1, 2].map((i) => q.count!.counts[i] ?? 0) };
      break;
    case "money":
      if (q.money) d.money = { price: q.money.price, notes: [...q.money.notes] };
      break;
    case "clock":
      if (q.clock) d.clock = { hour: q.clock.hour, minute: q.clock.minute, both: q.clock.both === true };
      break;
    case "pattern":
      d.pattern = { cells: q.answers.join(", "), gap: q.patternGap ?? Math.max(q.answers.length - 1, 1) };
      break;
  }
  return d;
}

/** Tóm tắt đáp án một dòng, cho danh sách câu và đáp án trên phiếu. */
export function answerSummary(q: CustomQuestion): string {
  switch (q.kind ?? "choice") {
    case "order":
      return q.answers.join(" → ");
    case "pairs":
      return (q.pairs ?? []).map((p) => `${p.left} — ${p.right}`).join("; ");
    case "groups":
      return (q.groups ?? []).map((g) => `${g.name}: ${g.items.join(", ")}`).join(" | ");
    case "ruler":
      return q.ruler ? `${q.ruler.length} cm` : "";
    case "thermo":
      return q.thermo ? `${q.thermo.value} °C` : "";
    case "clock":
      return q.clock ? clockText(q.clock) : "";
    case "money":
      return q.money ? moneyText(q.money.price) : "";
    case "trace":
      return q.trace ? q.trace.letter : "";
    case "line":
      return q.line ? String(q.line.target) : "";
    case "spell":
      return q.spell ? q.spell.letters.join("") : "";
    case "tone":
      return q.tone?.word ?? "";
    case "paint":
      return q.paint ? q.paint.things.filter((x) => x.color).map((x) => `${x.name}: ${x.color}`).join(", ") : "";
    case "clap":
      return q.clap ? `${q.clap.text} (${clapParts(q.clap.text).length})` : "";
    case "punct":
      return q.punct ? q.punct.text : "";
    case "copy":
      return q.copy ? `${q.copy.cols}×${q.copy.rows}${q.copy.mirror ? " ↔" : ""}` : "";
    case "frame":
      return q.frame ? (q.frame.take ? `${q.frame.given} − ${q.frame.given - q.frame.target}` : q.frame.given ? `${q.frame.given} → ${q.frame.target}` : String(q.frame.target)) : "";
    case "words":
      return q.words ? q.words.list.join(", ") : "";
    case "code":
      return q.code ? `${q.code.cols}×${q.code.rows}` : "";
    case "spot":
      return q.spot ? `${q.spot.cols}×${q.spot.rows}, ${q.spot.diffs}` : "";
    case "size":
      return q.size ? `${q.size.count} ${q.size.tower ? "tháp" : (q.size.name ?? "")}`.trim() : "";
    case "share":
      return q.share ? `${q.share.total} : ${q.share.groups}` : "";
    case "calendar":
      return q.calendar ? `${q.calendar.month}/${q.calendar.year}` : "";
    case "map":
      return q.map ? `${q.map.places.map((p) => p.name).join(", ")}` : "";
    case "shadow":
      return q.shadow ? `${{ morning: "buổi sáng", noon: "buổi trưa", afternoon: "buổi chiều" }[q.shadow.sun]}${q.shadow.ask === "sun" ? " — tìm Mặt Trời" : " — tìm bóng"}` : "";
    case "area":
      return q.area ? `${q.area.area} ô vuông${q.area.perimeter !== undefined ? `, chu vi ${q.area.perimeter}` : ""}` : "";
    case "graph":
      return q.graph ? q.graph.rows.map((r) => `${r.name} ${r.count}`).join(", ") : "";
    case "place":
      return q.place ? spotLabel(q.place.place, q.place.where, q.lang) : "";
    case "lab":
      return q.lab ? `${q.lab.name}: ${labAnswerText(q.lab)}` : "";
    case "body":
      return q.body ? q.body.parts.map((p) => bodyPartName(p, q.lang)).join(", ") : "";
    case "chart":
      return q.chart ? (q.chart.find !== undefined ? String(q.chart.find) : `+${q.chart.skip?.step ?? ""}`) : "";
    case "path":
      return q.path ? `${q.path.rows.length} × ${q.path.rows[0]?.length ?? 0}` : "";
    case "build": {
      const picture = q.build && shapePicture(q.build.picture);
      return picture ? shapeList(picture.slots) : "";
    }
    case "balance": {
      if (!q.balance) return "";
      const { mass, unit, weights } = q.balance;
      const set = balanceSet(weights, mass);
      return set ? set.map((i) => weights[i]!).sort((a, b) => b - a).map((w) => `${w} ${unit}`).join(" + ") : "";
    }
    case "pick":
      return q.pick ? q.pick.right.join(", ") : "";
    case "fraction":
      return q.fraction ? `${(q.fraction.num * q.fraction.parts) / q.fraction.den}/${q.fraction.parts} phần` : "";
    case "count":
      return q.count ? String(q.count.counts.reduce((a, b) => a + b, 0)) : "";
    case "pattern":
      return q.answers[q.patternGap ?? -1] ?? "";
    default:
      return q.answers[0] ?? "";
  }
}
