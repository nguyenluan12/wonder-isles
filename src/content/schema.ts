import { z } from "zod";

export const TierSchema = z.enum(["mam", "choi", "tan"]);
export const DifficultySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export const SpeechLangSchema = z.enum(["vi-VN", "en-US"]);
export const MiniGameTypeSchema = z.enum([
  "multiple-choice",
  "number-input",
  "drag-match",
  "order-sequence",
  "listen-choose",
  "float-sink-lab",
  "sort-bins",
  "memory-flip",
  "magnet-lab",
  "light-lab",
  "connect-dots",
  "sound-lab",
  "spot-hazard",
  "ruler-read",
  "thermometer-read",
  "pattern-next",
  "clock-set",
  "money-pay",
  "tap-count",
  "trace-letter",
  "number-line",
  "spell-word",
  "circuit-lab",
  "fraction-shade",
  "pick-all",
  "balance-scale",
  "shape-build",
  "safe-path",
  "hundred-chart",
  "body-map",
  "melt-lab",
  "place-it",
  "tone-mark",
  "picture-graph",
  "area-grid",
  "shadow-lab",
  "compass-map",
  "calendar-read",
  "share-equal",
  "size-order",
  "spot-difference",
  "code-path",
  "word-search",
  "ten-frame",
  "grid-copy",
  "punctuate",
  "absorb-lab",
  "clap-syllables",
  "paint-it",
]);

/** Một nhóm hình lặp lại, vd. 3 quả táo. */
export const VisualSchema = z.object({
  asset: z.string().min(1),
  count: z.number().int().min(1).max(20),
});

export const ItemSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  tier: TierSchema,
  difficulty: DifficultySchema,
  minigame: MiniGameTypeSchema,
  payload: z.unknown(),
  prompt: z.string().min(1),
  promptLang: SpeechLangSchema.optional(),
  hints: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  /** Đoạn truyện hiện phía trên mọi kiểu chơi (trắc nghiệm còn có thể đặt truyện trong payload). */
  passage: z.string().min(1).max(500).optional(),
  passageLang: SpeechLangSchema.optional(),
  media: z
    .object({ image: z.string().optional(), audio: z.string().optional() })
    .optional(),
});

export const SkillSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  gdptRef: z.string().optional(),
  tiers: z.array(TierSchema).min(1),
});

export const NodeKindSchema = z.enum(["lesson", "practice", "challenge"]);

export const NodeDefSchema = z.object({
  id: z.string().min(1),
  kind: NodeKindSchema,
  title: z.string().min(1),
});

export const RegionSchema = z.object({
  id: z.string().min(1),
  islandId: z.string().min(1),
  name: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  nodes: z.array(NodeDefSchema).min(1),
  /** Vùng mở sẵn, không cần chinh phục vùng trước (bộ đề tự soạn). */
  open: z.boolean().optional(),
});

export const IslandSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  mapPosition: z.object({
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
  }),
});

export const LessonStepSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("say"), text: z.string().min(1), lang: SpeechLangSchema.optional() }),
  z.object({
    type: z.literal("show"),
    visuals: z.array(VisualSchema).min(1),
    caption: z.string().optional(),
  }),
  z.object({ type: z.literal("try"), item: ItemSchema }),
]);

export const LessonSchema = z.object({
  id: z.string().min(1),
  regionId: z.string().min(1),
  tier: TierSchema,
  steps: z.array(LessonStepSchema).min(1),
});
