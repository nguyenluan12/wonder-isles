import { nextSafeStep, PATH_CHARS, SAFE_CELLS } from "./safepath";
import { walkTo } from "./compass";
import { daysInMonth } from "./calendar";
import { BODY_PART_IDS } from "./body";
import { PLACE_IDS, PLACES, SPOTS } from "./place";
import { placeTone, stripTone, toneOf } from "./tones";
import { areaRects } from "./area";
import { reachableMasses } from "./balance";
import { z } from "zod";
import { LETTER_STROKES } from "./letters";
import { MONEY_MAX, payWith, VN_NOTES } from "./money";
import { SpeechLangSchema, VisualSchema } from "./schema";
import { shortestPath } from "./codepath";
import { letters, wordAt } from "./wordsearch";
import type { MiniGameType } from "./types";

const hasTextOrAsset = (c: { text?: string; asset?: string }) =>
  c.text !== undefined || c.asset !== undefined;

export const ChoiceSchema = z
  .object({
    id: z.string().min(1),
    text: z.string().min(1).optional(),
    asset: z.string().min(1).optional(),
    /** Số lần lặp hình (vd. 5 chấm) — giúp trẻ chưa đọc số. */
    count: z.number().int().min(1).max(20).optional(),
    /** Gắn khi trẻ chọn phương án sai này. */
    errorTag: z.string().min(1).optional(),
  })
  .refine(hasTextOrAsset, "choice needs text or asset");

export const CardSchema = z
  .object({
    text: z.string().min(1).optional(),
    asset: z.string().min(1).optional(),
    /** Lặp hình `asset` bao nhiêu lần (vd. 3 quả táo). */
    count: z.number().int().min(1).max(10).optional(),
  })
  .refine(hasTextOrAsset, "card needs text or asset");

const answerIdMatches = (p: { choices: { id: string }[]; answerId: string }) =>
  p.choices.some((c) => c.id === p.answerId);

export const MultipleChoicePayloadSchema = z
  .object({
    visuals: z.array(VisualSchema).optional(),
    /** Đoạn văn ngắn để đọc hiểu (hiện trên câu hỏi, có nút đọc to). */
    passage: z.string().min(1).max(500).optional(),
    /** Ngôn ngữ đoạn văn nếu khác câu hỏi (truyện tiếng Anh, câu hỏi tiếng Việt). */
    passageLang: SpeechLangSchema.optional(),
    choices: z.array(ChoiceSchema).min(2).max(6),
    answerId: z.string().min(1),
  })
  .refine(answerIdMatches, "answerId must match a choice");

export const NumberInputPayloadSchema = z.object({
  visuals: z.array(VisualSchema).optional(),
  expression: z.string().min(1).optional(),
  answer: z.number().int(),
  errorTags: z.array(z.object({ value: z.number().int(), tag: z.string().min(1) })).optional(),
});

export const DragMatchPayloadSchema = z.object({
  pairs: z.array(z.object({ left: CardSchema, right: CardSchema })).min(2).max(6),
});

/** Lật thẻ tìm cặp: cùng dạng cặp với drag-match, nhưng các thẻ úp và trộn chung một lưới. */
export const MemoryFlipPayloadSchema = z.object({
  /** `say`: đọc to khi lật thẻ của cặp này (cho bé chưa biết đọc), bằng ngôn ngữ `lang` (mặc định en-US). */
  pairs: z.array(z.object({ left: CardSchema, right: CardSchema, say: z.string().min(1).optional() })).min(2).max(6),
  lang: SpeechLangSchema.optional(),
});

export const OrderSequencePayloadSchema = z.object({
  /** Thứ tự đúng; giao diện tự xáo trộn. */
  tokens: z.array(z.string().min(1)).min(2).max(8),
  lang: SpeechLangSchema.optional(),
});

export const ListenChoosePayloadSchema = z
  .object({
    say: z.string().min(1),
    lang: SpeechLangSchema,
    choices: z.array(ChoiceSchema).min(2).max(6),
    answerId: z.string().min(1),
  })
  .refine(answerIdMatches, "answerId must match a choice");

export const FloatSinkPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  floats: z.boolean(),
  /** Gắn khi trẻ đoán sai, vd. "physics.heavy-always-sinks". */
  misconceptionTag: z.string().min(1).optional(),
});

/** Thí nghiệm nam châm: đoán vật có bị hút không. */
export const MagnetLabPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  magnetic: z.boolean(),
  /** Gắn khi trẻ đoán sai, vd. "physics.all-metals-magnetic". */
  misconceptionTag: z.string().min(1).optional(),
});

/** Thí nghiệm tan chảy: vật để dưới nắng (`sun`, mặc định) hoặc gần lửa (`fire`) có tan chảy không. */
export const MeltLabPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  melts: z.boolean(),
  heat: z.enum(["sun", "fire"]).optional(),
  misconceptionTag: z.string().min(1).optional(),
});

/** Màu bé tô được trong "Tô màu theo lời". */
export const PAINT_COLORS = ["red", "yellow", "blue", "green", "orange", "purple", "pink", "brown", "black", "white"] as const;
const PaintColor = z.enum(PAINT_COLORS);
/** Hình vẽ để tô thẳng vào (thay cho hình minh họa) — bé phải nhận ra hình nên tên hình không hiện. */
export const PAINT_SHAPES = ["circle", "square", "triangle", "rect", "star", "heart"] as const;
/**
 * Tô màu theo lời: `objects` (2–6 đồ vật: `asset` hình minh họa hoặc `shape` hình vẽ để tô thẳng vào), `palette` (2–6 màu), `targets[i]` là màu đồ vật i phải được tô (null = để trống).
 * Lời dặn nằm trong `prompt` ("Tô quả bóng màu đỏ, con mèo màu vàng").
 */
export const PaintItPayloadSchema = z
  .object({
    objects: z
      .array(
        z
          .object({ asset: z.string().min(1).optional(), shape: z.enum(PAINT_SHAPES).optional(), name: z.string().min(1) })
          .refine((o) => !!o.asset !== !!o.shape, { message: "mỗi đồ vật có hình minh họa hoặc hình vẽ" }),
      )
      .min(2)
      .max(6),
    palette: z.array(PaintColor).min(2).max(6),
    targets: z.array(PaintColor.nullable()),
    /** "en-US": tên màu bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.targets.length === p.objects.length, { message: "mỗi đồ vật một màu đích (hoặc null)" })
  .refine((p) => p.targets.some((c) => c !== null), { message: "cần tô ít nhất một đồ vật" })
  .refine((p) => new Set(p.palette).size === p.palette.length && p.targets.every((c) => c === null || p.palette.includes(c)), { message: "bảng màu gồm mọi màu cần tô, không trùng" });

/**
 * Vỗ tay theo tiếng: từ/cụm từ tách sẵn thành tiếng (`parts`, 1–6); bé nghe rồi vỗ mỗi tiếng một lần.
 * Tiếng Việt viết cách nhau ("quả bóng bay"); tiếng Anh viết liền ("elephant") — `parts` là âm tiết ("el", "e", "phant").
 */
export const ClapSyllablesPayloadSchema = z.object({
  parts: z.array(z.string().min(1).max(12)).min(1).max(6),
  asset: z.string().min(1).optional(),
  lang: SpeechLangSchema.optional(),
});

/** Thí nghiệm thấm nước: nhỏ nước lên vật — vật thấm (`absorbs`) hay nước đọng thành giọt. Đoán sai → `misconceptionTag` hoặc `absorb.guess`. */
export const AbsorbLabPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  absorbs: z.boolean(),
  misconceptionTag: z.string().min(1).optional(),
});

/** Cân đĩa: vật nặng `mass` ở đĩa trái; bé đặt quả cân (2–8 quả, mỗi quả dùng một lần) lên đĩa phải rồi thả chốt. Phải cân được. */
export const BalanceWeighPayloadSchema = z
  .object({
    object: z.object({ asset: z.string().min(1), name: z.string().min(1).optional(), mass: z.number().int().min(1).max(5000) }),
    unit: z.enum(["kg", "g"]),
    weights: z.array(z.number().int().min(1).max(2000)).min(2).max(8),
    /** Cách viết khối lượng của vật (vd. "1 kg 200 g"); mặc định "<mass> <unit>". */
    label: z.string().min(1).optional(),
  })
  .refine((p) => reachableMasses(p.weights).has(p.object.mass), "the weights can balance the object");

/** Cân đĩa, chế độ so sánh (Mầm): hai vật trên hai đĩa; bé chạm vật nặng hơn (hoặc nhẹ hơn), cân nghiêng cho thấy kết quả. */
const BalanceThing = z.object({ asset: z.string().min(1), name: z.string().min(1).optional() });
export const BalanceComparePayloadSchema = z.object({
  compare: z.object({ left: BalanceThing, right: BalanceThing, heavier: z.enum(["left", "right"]), ask: z.enum(["heavier", "lighter"]) }),
});
export const BalanceScalePayloadSchema = z.union([BalanceWeighPayloadSchema, BalanceComparePayloadSchema]);

/** Ghép hình: các hình cơ bản (khung 200 × 200). Hai mảnh "vừa" nhau khi cùng hình, cùng cỡ, cùng góc xoay. */
export const SHAPE_KINDS = ["circle", "square", "rect", "triangle", "semicircle"] as const;
const ShapePiece = z.object({
  shape: z.enum(SHAPE_KINDS),
  w: z.number().min(4).max(200),
  h: z.number().min(4).max(200),
  rot: z.number().min(-180).max(180).optional(),
  color: z.string().min(1),
});
export const shapeKey = (p: { shape: string; w: number; h: number; rot?: number }) => `${p.shape}:${p.w}x${p.h}:${p.rot ?? 0}`;
/** Ghép hình: 2–7 chỗ trống (hình mờ) trong khung 200 × 200, thêm 0–3 mảnh thừa không vừa chỗ nào. */
export const ShapeBuildPayloadSchema = z
  .object({
    name: z.string().min(1),
    slots: z.array(ShapePiece.extend({ id: z.string().min(1), x: z.number().min(0).max(200), y: z.number().min(0).max(200) })).min(2).max(7),
    extras: z.array(ShapePiece).max(3).optional(),
  })
  .refine((p) => new Set(p.slots.map((s) => s.id)).size === p.slots.length, "slot ids differ")
  .refine((p) => (p.extras ?? []).every((e) => !p.slots.some((s) => shapeKey(s) === shapeKey(e))), "an extra piece fits no slot");

/** Đường an toàn: 2–7 hàng × 2–7 cột (kí tự `.ZRWX`, xem `safepath.ts`); bé đi từng ô từ `start` tới `goal` mà không bước xuống chỗ nguy hiểm. */
const CellSchema = z.tuple([z.number().int().min(0), z.number().int().min(0)]);
export const SafePathPayloadSchema = z
  .object({
    rows: z.array(z.string().regex(PATH_CHARS).min(2).max(7)).min(2).max(7),
    start: CellSchema,
    goal: CellSchema,
    /** Hình ở đích (mặc định trường học). */
    goalAsset: z.string().min(1).optional(),
  })
  .refine((p) => p.rows.every((r) => r.length === p.rows[0]!.length), "rows have the same length")
  .refine((p) => [p.start, p.goal].every(([r, c]) => SAFE_CELLS.has(p.rows[r]?.[c] ?? "")), "start and goal are safe cells")
  .refine((p) => p.start.join() !== p.goal.join() && nextSafeStep(p.rows, p.start, p.goal) !== null, "a safe way leads from start to goal");

/** Bảng số: các hàng 10 số liền nhau, từ `from` (1, 11, … 91), `rows` hàng, không quá 100. */
const chartEnd = (p: { from: number; rows: number }) => p.from + p.rows * 10 - 1;
/** Các số bé tô khi "đếm thêm" (`start`, `start + step`, … trong bảng). */
export function chartSkipAnswers(p: { from: number; rows: number; skip: { start: number; step: number } }): number[] {
  const out: number[] = [];
  for (let n = p.skip.start; n <= chartEnd(p); n += p.skip.step) out.push(n);
  return out;
}
/** Bảng số: `find` — tìm ô trống của `target` trong 2–6 ô trống; `skip` — tô mọi số đếm thêm `step` từ `start` (≥ 4 số). */
export const HundredChartPayloadSchema = z
  .object({
    from: z.number().int().min(1).max(91),
    rows: z.number().int().min(2).max(10),
    find: z.object({ target: z.number().int(), blanks: z.array(z.number().int()).min(2).max(6) }).optional(),
    skip: z.object({ start: z.number().int(), step: z.number().int().min(2).max(10) }).optional(),
  })
  .refine((p) => p.from % 10 === 1 && chartEnd(p) <= 100, "rows start at 1, 11, … and end by 100")
  .refine((p) => !!p.find !== !!p.skip, "find or skip")
  .refine((p) => !p.find || (p.find.blanks.includes(p.find.target) && new Set(p.find.blanks).size === p.find.blanks.length && p.find.blanks.every((b) => b >= p.from && b <= chartEnd(p))), "gaps lie in the chart, the number among them")
  .refine((p) => !p.skip || (p.skip.start >= p.from && chartSkipAnswers({ ...p, skip: p.skip }).length >= 4), "at least four numbers to colour");

/** Cơ thể em: gọi tên lần lượt 1–4 bộ phận (không lặp), đọc bằng `lang` (mặc định tiếng Việt). */
export const BodyMapPayloadSchema = z
  .object({ asks: z.array(z.enum(BODY_PART_IDS)).min(1).max(4), lang: z.enum(["vi-VN", "en-US"]).optional() })
  .refine((p) => new Set(p.asks).size === p.asks.length, "each part asked once");

/** Các dấu câu bé đặt được trong "Đặt dấu câu". */
export const PUNCT_MARKS = [".", ",", "?", "!", ":"] as const;
const PunctMark = z.enum(PUNCT_MARKS);
/**
 * Đặt dấu câu: câu tách thành `words`; `marks[i]` là dấu đứng ngay sau `words[i]` (null = không có dấu).
 * `palette`: 2–4 dấu bé chọn được, phải gồm mọi dấu có trong `marks`.
 */
export const PunctuatePayloadSchema = z
  .object({
    words: z.array(z.string().min(1).max(20)).min(2).max(14),
    marks: z.array(PunctMark.nullable()),
    palette: z.array(PunctMark).min(2).max(4),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.marks.length === p.words.length, { message: "mỗi chữ một chỗ đặt dấu" })
  .refine((p) => p.marks.some((m) => m !== null), { message: "cần ít nhất một dấu" })
  .refine((p) => new Set(p.palette).size === p.palette.length && p.marks.every((m) => m === null || p.palette.includes(m)), { message: "bảng dấu gồm mọi dấu cần đặt, không trùng" });

/**
 * Vẽ theo mẫu: lưới `cols`×`rows`, `cells` là các ô tô màu của mẫu. Thường: bé tô lưới trống cho giống mẫu.
 * `mirror`: một lưới có trục dọc ở giữa (`cols` chẵn), mẫu nằm ở nửa trái, bé tô nửa phải đối xứng qua trục.
 */
const GcCell = z.tuple([z.number().int().min(0).max(5), z.number().int().min(0).max(5)]);
export const GridCopyPayloadSchema = z
  .object({
    cols: z.number().int().min(2).max(6),
    rows: z.number().int().min(2).max(6),
    cells: z.array(GcCell).min(1).max(18),
    mirror: z.literal(true).optional(),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.cells.every(([r, c]) => r < p.rows && c < (p.mirror ? p.cols / 2 : p.cols)), { message: "ô mẫu nằm trong lưới (khi đối xứng: nửa trái)" })
  .refine((p) => !p.mirror || p.cols % 2 === 0, { message: "đối xứng cần số cột chẵn" })
  .refine((p) => new Set(p.cells.map(([r, c]) => `${r},${c}`)).size === p.cells.length, { message: "ô mẫu không trùng" });

/**
 * Khung mười: `frames` khung 2×5; `given` chấm có sẵn (khóa), bé thêm chấm cho đủ `target`. `asset`: thay chấm bằng hình.
 * `take`: phép trừ — bé chạm chấm có sẵn để gạch bớt, còn lại đúng `target` (ô trống khóa).
 */
export const TenFramePayloadSchema = z
  .object({
    frames: z.union([z.literal(1), z.literal(2)]),
    given: z.number().int().min(0).max(19),
    target: z.number().int().min(0).max(20),
    asset: z.string().min(1).optional(),
    take: z.literal(true).optional(),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => (p.take ? p.target < p.given && p.given <= p.frames * 10 : p.given < p.target && p.target <= p.frames * 10), {
    message: "thêm: given < target ≤ 10 × frames; bớt: target < given ≤ 10 × frames",
  });

/** Tìm chữ: bảng chữ 4–7 × 4–7, 2–5 từ nằm ngang (`r`) hoặc dọc (`d`) đúng chỗ ghi trong `words`. */
const WsCell = z.tuple([z.number().int().min(0).max(6), z.number().int().min(0).max(6)]);
export const WordSearchPayloadSchema = z
  .object({
    grid: z.array(z.array(z.string().min(1).max(2)).min(4).max(7)).min(4).max(7),
    words: z.array(z.object({ text: z.string().min(2).max(7), at: WsCell, dir: z.enum(["r", "d"]) })).min(2).max(5),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.grid.every((row) => row.length === p.grid[0]!.length), { message: "các hàng phải dài bằng nhau" })
  .refine(
    (p) =>
      p.words.every((w) => {
        const ls = letters(w.text);
        const end: [number, number] = w.dir === "r" ? [w.at[0], w.at[1] + ls.length - 1] : [w.at[0] + ls.length - 1, w.at[1]];
        return wordAt(p.grid, w.at, end) === ls.join("");
      }),
    { message: "mỗi từ phải nằm đúng chỗ trong bảng" },
  )
  .refine((p) => new Set(p.words.map((w) => letters(w.text).join(""))).size === p.words.length, { message: "các từ khác nhau" });

/** Lập trình đường đi: lưới `cols × rows`, thỏ ở `start`, cà rốt ở `goal`, đá ở `walls`; đi tới được trong `maxSteps` bước. */
const CodeCell = z.tuple([z.number().int().min(0).max(5), z.number().int().min(0).max(5)]);
export const CodePathPayloadSchema = z
  .object({
    cols: z.number().int().min(3).max(6),
    rows: z.number().int().min(3).max(6),
    start: CodeCell,
    goal: CodeCell,
    walls: z.array(CodeCell).max(14),
    maxSteps: z.number().int().min(2).max(10),
    /** Hình nhân vật và đích (mặc định thỏ và cà rốt). */
    hero: z.string().min(1).optional(),
    goalAsset: z.string().min(1).optional(),
    /** Hình vật cản (mặc định tảng đá) — vd. hàng cây khi đi tới trường. */
    wallAsset: z.string().min(1).optional(),
    /** "en-US": chữ trên màn bằng tiếng Anh ("Run", "Add a step: up") — đảo Ngôn Từ. */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => [p.start, p.goal, ...p.walls].every(([r, c]) => r < p.rows && c < p.cols), { message: "ô nằm ngoài bản đồ" })
  .refine((p) => !p.walls.some((w) => (w[0] === p.start[0] && w[1] === p.start[1]) || (w[0] === p.goal[0] && w[1] === p.goal[1])), { message: "đá không đè lên thỏ hay cà rốt" })
  .refine(
    (p) => {
      const route = shortestPath(p, p.start);
      return !!route && route.length >= 1 && route.length <= p.maxSteps;
    },
    { message: "phải tới được cà rốt trong maxSteps bước" },
  );

/** Tìm điểm khác nhau: hai tranh lưới cùng cỡ (mỗi ô một hình hoặc trống), khác nhau ở 1–5 ô. */
const SpotCell = z.string().min(1).nullable();
export const SpotDifferencePayloadSchema = z
  .object({
    cols: z.number().int().min(2).max(5),
    rows: z.number().int().min(2).max(4),
    left: z.array(SpotCell),
    right: z.array(SpotCell),
    /** Ô là chữ (tối đa 3 kí tự, vd. "b", "d", "ư") thay vì khóa hình — luyện phân biệt chữ. */
    glyphs: z.literal(true).optional(),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.left.length === p.cols * p.rows && p.right.length === p.cols * p.rows, { message: "mỗi tranh phải đủ cols × rows ô" })
  .refine((p) => !p.glyphs || [...p.left, ...p.right].every((a) => a === null || [...a].length <= 3), { message: "ô chữ tối đa 3 kí tự" })
  .refine(
    (p) => {
      const n = p.left.filter((a, k) => a !== p.right[k]).length;
      return n >= 1 && n <= 5;
    },
    { message: "cần 1–5 chỗ khác" },
  );

/** Xếp theo thứ tự lớn nhỏ: cùng một vật ở 3–5 cỡ khác nhau (hoặc tháp 1–8 khối), chạm từ nhỏ đến lớn hay ngược lại. */
export const SizeOrderPayloadSchema = z
  .object({
    asset: z.string().min(1),
    name: z.string().min(1),
    sizes: z.array(z.number().int().min(1).max(8)).min(3).max(5),
    order: z.enum(["small-first", "big-first"]),
    style: z.enum(["scale", "tower"]).optional(),
    /** "en-US": chữ chỉ chiều và tên nút bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => new Set(p.sizes).size === p.sizes.length, { message: "các cỡ phải khác nhau" });

/** Chia đều: `total` đồ vật cho `groups` bạn (mỗi bạn ít nhất 1); không chia hết thì phải bật `remainder`. */
export const SHARE_FRIENDS = ["bear", "rabbit", "cat", "dog", "pig", "monkey"] as const;
export const ShareEqualPayloadSchema = z
  .object({
    thing: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
    total: z.number().int().min(2).max(30),
    groups: z.number().int().min(2).max(SHARE_FRIENDS.length),
    remainder: z.boolean().optional(),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ); `thing.name` khi đó là số nhiều tiếng Anh ("cookies"). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.total >= p.groups, { message: "mỗi bạn phải được ít nhất một" })
  .refine((p) => p.remainder || p.total % p.groups === 0, { message: "không chia hết thì cần remainder" });

/** Xem lịch tháng: ngày này là thứ mấy, đếm tới/lùi vài ngày, hay tìm thứ … đầu tiên/cuối cùng của tháng. */
export const CalendarReadPayloadSchema = z
  .object({
    year: z.number().int().min(2000).max(2100),
    month: z.number().int().min(1).max(12),
    ask: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("weekday"), day: z.number().int().min(1) }),
      z.object({ kind: z.literal("shift"), from: z.number().int().min(1), by: z.number().int().min(-28).max(28).refine((n) => n !== 0) }),
      z.object({ kind: z.literal("find"), weekday: z.number().int().min(0).max(6), last: z.boolean().optional() }),
    ]),
    /** "en-US": tên tháng, tên thứ bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine(
    (p) => {
      const end = daysInMonth(p.year, p.month);
      if (p.ask.kind === "weekday") return p.ask.day <= end;
      if (p.ask.kind === "shift") return p.ask.from <= end && p.ask.from + p.ask.by >= 1 && p.ask.from + p.ask.by <= end;
      return true;
    },
    { message: "ngày nằm ngoài tháng" },
  );

/** Bản đồ phương hướng (Bắc trên, Đông phải): hỏi một nơi ở phía nào của nơi khác, hoặc đi theo chỉ dẫn rồi chạm ô đến. */
export const CompassMapPayloadSchema = z
  .object({
    cols: z.number().int().min(3).max(6),
    rows: z.number().int().min(3).max(6),
    places: z.array(z.object({ asset: z.string().min(1), name: z.string().min(1), at: z.tuple([z.number().int().min(0), z.number().int().min(0)]) })).min(2).max(6),
    ask: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("dir"), from: z.number().int().min(0), to: z.number().int().min(0), eight: z.boolean().optional() }),
      z.object({ kind: z.literal("walk"), from: z.number().int().min(0), steps: z.array(z.object({ dir: z.enum(["n", "e", "s", "w"]), n: z.number().int().min(1).max(5) })).min(1).max(3) }),
    ]),
  })
  .refine((p) => p.places.every((x) => x.at[0] < p.rows && x.at[1] < p.cols), { message: "nơi nằm ngoài bản đồ" })
  .refine((p) => new Set(p.places.map((x) => x.at.join(","))).size === p.places.length && new Set(p.places.map((x) => x.name)).size === p.places.length, { message: "hai nơi trùng ô hoặc trùng tên" })
  .refine((p) => p.ask.from < p.places.length && (p.ask.kind === "walk" || p.ask.to < p.places.length), { message: "chỉ số nơi sai" })
  .refine(
    (p) => {
      const from = p.places[p.ask.from]?.at;
      if (!from) return false;
      if (p.ask.kind === "walk") return walkTo(from, p.ask.steps, p.cols, p.rows) !== null;
      const to = p.places[p.ask.to]?.at;
      if (!to || p.ask.from === p.ask.to) return false;
      return !!p.ask.eight || to[0] === from[0] || to[1] === from[1];
    },
    { message: "câu hỏi phương hướng không hợp lệ (đi ra ngoài bản đồ, hoặc hai nơi không thẳng hàng khi chỉ hỏi 4 hướng)" },
  );

/** Bóng nắng: Mặt Trời buổi sáng (phía Đông), trưa (trên đỉnh đầu), chiều (phía Tây); hỏi chỗ bóng (mặc định) hay chỗ Mặt Trời. */
export const ShadowLabPayloadSchema = z.object({
  sun: z.enum(["morning", "noon", "afternoon"]),
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  ask: z.enum(["shadow", "sun"]).optional(),
});

/** Lưới diện tích: lưới cols × rows; tô một hình chữ nhật có diện tích `area` (và chu vi `perimeter` nếu có) — phải vừa lưới. */
export const AreaGridPayloadSchema = z
  .object({
    cols: z.number().int().min(3).max(10),
    rows: z.number().int().min(3).max(8),
    area: z.number().int().min(1).max(80),
    perimeter: z.number().int().min(4).max(40).optional(),
  })
  .refine((p) => areaRects(p.cols, p.rows, p.area, p.perimeter).length > 0, "a rectangle on the grid has that area (and perimeter)");

/** Biểu đồ tranh: 2–4 hàng (hình khác nhau), mỗi hàng 0–`GRAPH_MAX` đồ vật; tổng ít nhất 1. */
export const GRAPH_MAX = 8;
export const PictureGraphPayloadSchema = z
  .object({
    rows: z.array(z.object({ asset: z.string().min(1), name: z.string().min(1), count: z.number().int().min(0).max(GRAPH_MAX) })).min(2).max(4),
    /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => new Set(p.rows.map((r) => r.asset)).size === p.rows.length, "each row a different picture")
  .refine((p) => p.rows.some((r) => r.count > 0), "something to count");

/** Đặt dấu thanh: một tiếng (có dấu đúng chỗ theo quy tắc mới) và hình tùy chọn. */
export const ToneMarkPayloadSchema = z
  .object({ word: z.string().min(1).max(8).regex(/^\p{L}+$/u), asset: z.string().min(1).optional() })
  .refine((p) => placeTone(stripTone(p.word), toneOf(p.word)) === p.word.normalize("NFC"), "the tone mark sits on the right vowel");

/** Đặt đồ vật: vật (`name` theo ngôn ngữ `lang`) đặt ở `where` của `place`; chỗ phải có vị trí đó (hộp: trong, bên cạnh). */
export const PlaceItPayloadSchema = z
  .object({
    thing: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
    place: z.enum(PLACE_IDS),
    where: z.enum(SPOTS),
    lang: z.enum(["vi-VN", "en-US"]).optional(),
  })
  .refine((p) => (PLACES[p.place].spots as readonly string[]).includes(p.where), "the place has that spot");

/** Chọn hết: 3–8 thẻ (hình và/hoặc chữ), ít nhất 2 thẻ đúng và 1 thẻ sai; bé chọn mọi thẻ đúng rồi bấm Xong. */
export const PickAllPayloadSchema = z
  .object({
    scene: z.string().min(1).optional(),
    /** Giọng đọc chữ trên thẻ khi bé chọn (mặc định tiếng Việt). */
    lang: z.enum(["vi-VN", "en-US"]).optional(),
    cards: z
      .array(
        z
          .object({ id: z.string().min(1), asset: z.string().min(1).optional(), text: z.string().min(1).optional(), ok: z.boolean(), errorTag: z.string().min(1).optional() })
          .refine((c) => c.asset || c.text, "a card shows a picture or words"),
      )
      .min(3)
      .max(8),
  })
  .refine((p) => p.cards.filter((c) => c.ok).length >= 2 && p.cards.some((c) => !c.ok), "at least two right cards and one wrong card")
  .refine((p) => new Set(p.cards.map((c) => c.id)).size === p.cards.length, "card ids differ");

/** Tô phân số: hình (bánh tròn / băng giấy) chia `parts` phần bằng nhau, bé tô num/den của hình; `parts` là bội của `den`. */
export const FractionShadePayloadSchema = z
  .object({
    parts: z.number().int().min(2).max(12),
    num: z.number().int().min(1),
    den: z.number().int().min(2).max(12),
    shape: z.enum(["circle", "bar"]),
  })
  .refine((p) => p.num < p.den, "a proper fraction")
  .refine((p) => p.parts % p.den === 0, "parts is a multiple of the denominator");

/** Thí nghiệm mạch điện: đặt vật vào chỗ hở của mạch — vật dẫn điện thì đèn sáng. */
export const CircuitLabPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  conducts: z.boolean(),
});

/** Thí nghiệm đèn pin: vật cho ánh sáng đi qua (trong suốt) hay chắn lại (tạo bóng). */
export const LightLabPayloadSchema = z.object({
  object: z.object({ asset: z.string().min(1), name: z.string().min(1) }),
  transparent: z.boolean(),
  misconceptionTag: z.string().min(1).optional(),
});

/** Thí nghiệm âm thanh: 2–3 vật, mỗi vật một tiếng (độ cao Hz, độ to 0–1); bé chọn vật kêu to/nhỏ/cao/trầm nhất. */
export const SoundLabPayloadSchema = z
  .object({
    ask: z.enum(["loud", "soft", "high", "low"]),
    options: z
      .array(z.object({ id: z.string().min(1), asset: z.string().min(1), name: z.string().min(1), freq: z.number().min(60).max(2000), volume: z.number().min(0.05).max(1) }))
      .min(2)
      .max(3),
    answerId: z.string().min(1),
    misconceptionTag: z.string().min(1).optional(),
  })
  .refine((p) => p.options.some((o) => o.id === p.answerId), { message: "answerId must be one of the options" })
  .refine(
    (p) => {
      const key = (o: { freq: number; volume: number }) => (p.ask === "loud" || p.ask === "soft" ? o.volume : o.freq);
      const best = p.ask === "loud" || p.ask === "high" ? Math.max(...p.options.map(key)) : Math.min(...p.options.map(key));
      const answer = p.options.find((o) => o.id === p.answerId);
      return !!answer && key(answer) === best && p.options.filter((o) => key(o) === best).length === 1;
    },
    { message: "the answer must be the one clear loudest/softest/highest/lowest sound" },
  );

/** Nối số: các điểm (tọa độ 0–100) theo thứ tự; nhãn = start + i·step (đếm thêm 2, 5, 10…). */
export const ConnectDotsPayloadSchema = z.object({
  points: z.array(z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) })).min(3).max(20),
  start: z.number().int().min(0).max(100).optional(),
  step: z.number().int().min(1).max(10).optional(),
  /** Hình hiện ra khi nối xong, và tên của nó. */
  picture: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
});

/** Thước kẻ tối đa 15 cm (như thước học sinh). */
export const RULER_MAX_CM = 15;

/** Đọc thước: một vật đặt dọc thước kẻ từ vạch `start` đến vạch `start + length`; bé chọn độ dài. */
export const RulerReadPayloadSchema = z
  .object({
    asset: z.string().min(1),
    /** Tên vật để đọc cho trình đọc màn hình ("bút chì"). */
    label: z.string().min(1),
    start: z.number().int().min(0).max(RULER_MAX_CM - 1),
    length: z.number().int().min(1).max(RULER_MAX_CM),
    choices: z.array(ChoiceSchema).min(2).max(4),
    answerId: z.string().min(1),
  })
  .refine((p) => p.start + p.length <= RULER_MAX_CM, "object must fit on the ruler")
  .refine(answerIdMatches, "answerId must match a choice");

/** Nhiệt kế: thang dài tối đa 110 độ, tối đa 60 vạch nhỏ. */
export const THERMO_MAX_SPAN = 110;

/**
 * Đọc nhiệt kế: thang từ `min` đến `max` (bội số của 10, có số ở mỗi 10 độ), mỗi vạch nhỏ `step` độ;
 * cột đỏ dâng tới `value`. `context`: đang đo cái gì (cốc nước, trán bé…).
 */
export const ThermometerReadPayloadSchema = z
  .object({
    min: z.number().int().min(-30).max(90),
    max: z.number().int().min(10).max(120),
    step: z.union([z.literal(1), z.literal(2), z.literal(5)]),
    value: z.number().int(),
    context: z.object({ asset: z.string().min(1), label: z.string().min(1) }).optional(),
    choices: z.array(ChoiceSchema).min(2).max(4),
    answerId: z.string().min(1),
  })
  .refine((p) => p.min % 10 === 0 && p.max % 10 === 0 && p.max > p.min, "scale runs in tens")
  .refine((p) => p.max - p.min <= THERMO_MAX_SPAN && (p.max - p.min) / p.step <= 60, "scale too long")
  .refine((p) => p.value >= p.min && p.value <= p.max && (p.value - p.min) % p.step === 0, "reading must sit on a mark")
  .refine(answerIdMatches, "answerId must match a choice");

/** Tìm quy luật: một hàng ô (hình hoặc số) có đúng một ô trống (`null`); `unit` = độ dài nhóm lặp (gợi ý bậc 2). */
export const PatternNextPayloadSchema = z
  .object({
    cells: z.array(CardSchema.nullable()).min(4).max(10),
    unit: z.number().int().min(1).max(4).optional(),
    choices: z.array(ChoiceSchema).min(2).max(4),
    answerId: z.string().min(1),
  })
  .refine((p) => p.cells.filter((c) => c === null).length === 1, "exactly one empty box")
  .refine((p) => p.unit === undefined || p.unit * 2 <= p.cells.length, "the repeat must show at least twice")
  .refine(answerIdMatches, "answerId must match a choice");

/**
 * Chỉnh đồng hồ: bé chạm số trên mặt đồng hồ để đặt kim. `move: "hour"` — kim dài đứng sẵn ở `minute`, chỉ đặt kim ngắn;
 * `"both"` — đặt cả hai kim (kim dài theo vạch 5 phút: chạm số n = n×5 phút).
 */
export const ClockSetPayloadSchema = z.object({
  hour: z.number().int().min(1).max(12),
  minute: z.number().int().min(0).max(55).multipleOf(5),
  move: z.enum(["hour", "both"]),
  /** "en-US": chữ trên màn bằng tiếng Anh (đảo Ngôn Từ). */
  lang: SpeechLangSchema.optional(),
});

/** Chạm để đếm: 1–3 nhóm đồ vật (tổng ≤ 10), bé chạm từng cái để đếm rồi chọn số trong `choices` (có tổng, không trùng). */
export const TapCountPayloadSchema = z
  .object({
    groups: z.array(z.object({ asset: z.string().min(1), count: z.number().int().min(1).max(10) })).min(1).max(3),
    choices: z.array(z.number().int().min(0).max(20)).min(2).max(4),
    /** Đếm to bằng ngôn ngữ nào (mặc định tiếng Việt) — Đảo Ngôn Từ đếm "one, two…". */
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => p.groups.reduce((s, g) => s + g.count, 0) <= 10, "at most 10 things to count")
  .refine((p) => p.choices.includes(p.groups.reduce((s, g) => s + g.count, 0)), "the total must be one of the numbers")
  .refine((p) => new Set(p.choices).size === p.choices.length, "numbers must differ");

/** Ghép chữ: thẻ `letters` theo thứ tự thành từ (mỗi thẻ 1–3 kí tự: chữ, âm ghép "nh", nguyên âm có dấu "è"), thêm tối đa 4 thẻ nhiễu. */
export const SpellWordPayloadSchema = z
  .object({
    letters: z.array(z.string().min(1).max(3)).min(2).max(8),
    distractors: z.array(z.string().min(1).max(3)).max(4).optional(),
    asset: z.string().min(1).optional(),
    say: z.string().min(1).optional(),
    lang: SpeechLangSchema.optional(),
  })
  .refine((p) => !(p.distractors ?? []).some((d) => p.letters.includes(d)), "a distractor is never one of the word's letters")
  .refine((p) => new Set(p.distractors ?? []).size === (p.distractors ?? []).length, "distractors differ");

/** Tia số: vạch cách đều `step` từ `min` tới `max` (4–20 khoảng), ghi số ở bội của `labelEvery` và hai đầu; bé chạm vạch của `target`. */
export const NumberLinePayloadSchema = z
  .object({
    min: z.number().int().min(0),
    max: z.number().int().max(10000),
    step: z.number().int().min(1),
    labelEvery: z.number().int().min(1),
    target: z.number().int(),
  })
  .refine((p) => (p.max - p.min) % p.step === 0 && (p.max - p.min) / p.step >= 4 && (p.max - p.min) / p.step <= 20, "4–20 even steps")
  .refine((p) => p.labelEvery % p.step === 0 && p.min % p.labelEvery === 0, "labels fall on ticks, starting at min")
  .refine((p) => p.target > p.min && p.target < p.max && (p.target - p.min) % p.step === 0, "target is an inner tick");

/** Tô chữ: bé kéo ngón tay theo các nét của một chữ thường (nét lấy từ `LETTER_STROKES`); `say` đọc khi tô xong. */
export const TraceLetterPayloadSchema = z.object({
  letter: z.string().refine((l) => Object.hasOwn(LETTER_STROKES, l), "a letter or digit with strokes in content/letters.ts"),
  say: z.string().min(1).optional(),
  /** Đọc `say` bằng giọng nào (mặc định tiếng Việt) — Đảo Ngôn Từ đọc "b, ball". */
  lang: SpeechLangSchema.optional(),
  /** Hình để đếm phía trên (vd. 3 quả táo khi tô số 3). */
  visuals: z.array(VisualSchema).min(1).max(2).optional(),
});

/** Trả tiền: bé chạm các tờ trong ví (mỗi loại dùng bao nhiêu tờ cũng được) để trả đúng `price`; có hình món hàng. */
export const MoneyPayPayloadSchema = z
  .object({
    price: z.number().int().min(500).max(MONEY_MAX).multipleOf(500),
    notes: z
      .array(z.number().refine((v) => (VN_NOTES as readonly number[]).includes(v), "a Vietnamese banknote"))
      .min(2)
      .max(6),
    asset: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
  })
  .refine((p) => payWith(p.price, p.notes) !== null, "the wallet must be able to pay the exact price");

/** Tìm chỗ nguy hiểm: đồ vật đặt trên một cảnh (x, y theo % khung), bé chạm vào hết những thứ nguy hiểm. */
export const SpotHazardPayloadSchema = z
  .object({
    scene: z.enum(["home", "kitchen", "street", "water", "park", "school"]),
    spots: z
      .array(
        z.object({
          asset: z.string().min(1),
          label: z.string().min(1),
          x: z.number().min(8).max(92),
          y: z.number().min(10).max(90),
          danger: z.boolean(),
          /** Lời giải thích ngắn hiện khi bé tìm thấy (chỉ cho vật nguy hiểm). */
          why: z.string().min(1).max(90).optional(),
          /** Nhãn lỗi khi bé chạm nhầm vật an toàn này. */
          errorTag: z.string().min(1).optional(),
        }),
      )
      .min(3)
      .max(8),
  })
  .refine((p) => p.spots.some((s) => s.danger), "at least one hazard")
  .refine((p) => p.spots.some((s) => !s.danger), "at least one safe thing")
  // Mỗi vật có nhãn chữ bên dưới: hai vật phải cách nhau đủ xa để hình và nhãn không chồng lên nhau.
  .refine(
    (p) => p.spots.every((a, i) => p.spots.every((b, j) => j <= i || Math.abs(a.x - b.x) >= 24 || Math.abs(a.y - b.y) >= 30)),
    "spots too close together",
  );

export const SortBinsPayloadSchema = z
  .object({
    bins: z
      .array(z.object({ id: z.string().min(1), label: z.string().min(1), asset: z.string().min(1).optional() }))
      .min(2)
      .max(3),
    items: z
      .array(z.object({ card: CardSchema, bin: z.string().min(1), errorTag: z.string().min(1).optional() }))
      .min(2)
      .max(8),
  })
  .refine((p) => p.items.every((i) => p.bins.some((b) => b.id === i.bin)), "every item must belong to a known bin");

export const PAYLOAD_SCHEMAS: Record<MiniGameType, z.ZodType> = {
  "multiple-choice": MultipleChoicePayloadSchema,
  "number-input": NumberInputPayloadSchema,
  "drag-match": DragMatchPayloadSchema,
  "order-sequence": OrderSequencePayloadSchema,
  "listen-choose": ListenChoosePayloadSchema,
  "float-sink-lab": FloatSinkPayloadSchema,
  "sort-bins": SortBinsPayloadSchema,
  "memory-flip": MemoryFlipPayloadSchema,
  "magnet-lab": MagnetLabPayloadSchema,
  "light-lab": LightLabPayloadSchema,
  "connect-dots": ConnectDotsPayloadSchema,
  "sound-lab": SoundLabPayloadSchema,
  "spot-hazard": SpotHazardPayloadSchema,
  "ruler-read": RulerReadPayloadSchema,
  "thermometer-read": ThermometerReadPayloadSchema,
  "pattern-next": PatternNextPayloadSchema,
  "clock-set": ClockSetPayloadSchema,
  "money-pay": MoneyPayPayloadSchema,
  "tap-count": TapCountPayloadSchema,
  "trace-letter": TraceLetterPayloadSchema,
  "number-line": NumberLinePayloadSchema,
  "spell-word": SpellWordPayloadSchema,
  "circuit-lab": CircuitLabPayloadSchema,
  "fraction-shade": FractionShadePayloadSchema,
  "pick-all": PickAllPayloadSchema,
  "balance-scale": BalanceScalePayloadSchema,
  "shape-build": ShapeBuildPayloadSchema,
  "safe-path": SafePathPayloadSchema,
  "hundred-chart": HundredChartPayloadSchema,
  "body-map": BodyMapPayloadSchema,
  "melt-lab": MeltLabPayloadSchema,
  "place-it": PlaceItPayloadSchema,
  "tone-mark": ToneMarkPayloadSchema,
  "picture-graph": PictureGraphPayloadSchema,
  "area-grid": AreaGridPayloadSchema,
  "shadow-lab": ShadowLabPayloadSchema,
  "compass-map": CompassMapPayloadSchema,
  "calendar-read": CalendarReadPayloadSchema,
  "share-equal": ShareEqualPayloadSchema,
  "size-order": SizeOrderPayloadSchema,
  "spot-difference": SpotDifferencePayloadSchema,
  "code-path": CodePathPayloadSchema,
  "word-search": WordSearchPayloadSchema,
  "ten-frame": TenFramePayloadSchema,
  "grid-copy": GridCopyPayloadSchema,
  punctuate: PunctuatePayloadSchema,
  "absorb-lab": AbsorbLabPayloadSchema,
  "clap-syllables": ClapSyllablesPayloadSchema,
  "paint-it": PaintItPayloadSchema,
};
