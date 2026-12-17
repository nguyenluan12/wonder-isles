# Kế hoạch 1 — Nền móng (Quần Đảo Tri Thức, mốc A)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng dự án và toàn bộ phần lõi không-UI của mốc A: định dạng nội dung chuẩn, logic game thuần (thành thạo, độ khó, gợi ý, lượt chơi, sương mù, phần thưởng, mở khóa), bộ sinh câu hỏi Toán, và lớp lưu trữ IndexedDB — tất cả có test.

**Architecture:** Vite + React + TypeScript. `src/content` giữ hợp đồng dữ liệu (schema Zod + kiểu). `src/core` là hàm thuần, chỉ import kiểu từ `content` và tiện ích từ `lib`. `src/subjects/*` export `SubjectModule`, chỉ import `content` và `lib`. `src/platform/storage` ẩn Dexie sau interface `ProgressRepo`. Giao diện (plugin, màn hình) thuộc Kế hoạch 2.

**Tech Stack:** Vite, React 19, TypeScript strict, Zod 4, Dexie 4, Vitest, Testing Library, fast-check, fake-indexeddb.

Spec: `docs/superpowers/specs/2026-12-17-quan-dao-tri-thuc-design.md`

## Global Constraints

- Dải tuổi: `"mam"` (Mầm), `"choi"` (Chồi), `"tan"` (Tán). Tuổi → dải: ≤5 → mam, 6–7 → choi, ≥8 → tan.
- Mastery: `m ← round(0.8·m + 0.2·(đúng ? 100 : 0))`, chỉ tính lần trả lời đầu của mỗi câu.
- Độ khó 1–5, bắt đầu 1: 3 câu đúng lần đầu liên tiếp → +1; 2 câu sai lần đầu liên tiếp → −1.
- Gợi ý: mỗi lần sai trong cùng câu tăng `hintLevel` 1 bậc, tối đa 3.
- Luyện tập 6 câu; sao 3 nếu ≥ 90% đúng lần đầu, 2 nếu ≥ 70%, ngược lại 1.
- Thử thách: Hộ Vệ 6 máu, câu đúng lần đầu −1 máu, tối đa 14 câu; sao 3 nếu ≤ 7 câu, 2 nếu ≤ 10, còn lại 1.
- Tuần tra 5 câu, ưu tiên kỹ năng mastery thấp; ≥ 80% → interval ×2 (tối đa 30 ngày); < 50% → 1 ngày.
- Vỏ sò: +1 mỗi câu đúng lần đầu, +5 khi hoàn thành một nút.
- Tiến hóa thú: giai đoạn 2 khi tổng sao ≥ 9, giai đoạn 3 khi ≥ 24.
- Quy tắc import: `core` → chỉ `content` (kiểu) + `lib`; `subjects` → chỉ `content` + `lib`; `platform` → `content`, `core` (kiểu), `lib`.
- Mọi chuỗi hiển thị cho trẻ trong nội dung viết bằng tiếng Việt (trừ nội dung môn Tiếng Anh).
- Định danh trong code bằng tiếng Anh.

**Ghi chú lệch nhỏ so với spec (có chủ ý):** `Item.prompt` là `string` (mốc A chỉ tiếng Việt; `LocalizedText` để mốc sau). Schema payload của plugin nằm ở `src/content/payloads.ts` (hợp đồng chung) để `subjects` không phải import `minigames`. `mastery`/`difficulty` gộp vào `core/skill.ts`, gợi ý nằm trong `core/session.ts`.

---

### Task 1: Dựng dự án + tiện ích ngẫu nhiên có seed

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/test/setup.ts`
- Create: `src/lib/random.ts`
- Test: `src/lib/random.test.ts`

**Interfaces:**
- Produces: `type Rng = () => number`, `mulberry32(seed: number): Rng`, `randInt(rng, min, max): number` (bao gồm hai đầu), `pick<T>(rng, arr: readonly T[]): T`, `shuffle<T>(rng, arr: readonly T[]): T[]`

- [ ] **Step 1: Tạo file cấu hình**

`package.json`:
```json
{
  "name": "quan-dao-tri-thuc",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "validate:content": "vitest run src/content"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src", "vite.config.ts"]
}
```

`vite.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
```

`index.html`:
```html
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
    <title>Quần Đảo Tri Thức</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`.gitignore`:
```
node_modules
dist
test-results
playwright-report
.DS_Store
```

`src/main.tsx`:
```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`src/App.tsx`:
```tsx
export function App() {
  return <h1>Quần Đảo Tri Thức</h1>;
}
```

`src/test/setup.ts`:
```ts
import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
```

- [ ] **Step 2: Cài dependency**

Run:
```bash
npm install react react-dom zod dexie
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/node vitest jsdom @testing-library/react @testing-library/jest-dom fast-check fake-indexeddb
```
Expected: cài thành công, không lỗi.

- [ ] **Step 3: Viết test thất bại cho `random`**

`src/lib/random.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { mulberry32, pick, randInt, shuffle } from "./random";

describe("mulberry32", () => {
  it("is deterministic for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("produces different sequences for different seeds", () => {
    expect(mulberry32(1)()).not.toEqual(mulberry32(2)());
  });

  it("returns values in [0, 1)", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("randInt", () => {
  it("stays within inclusive bounds and hits both ends", () => {
    const rng = mulberry32(3);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const v = randInt(rng, 3, 5);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });
});

describe("pick", () => {
  it("returns an element of the array", () => {
    const rng = mulberry32(9);
    for (let i = 0; i < 50; i++) expect(["a", "b", "c"]).toContain(pick(rng, ["a", "b", "c"]));
  });
});

describe("shuffle", () => {
  it("keeps all elements and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(mulberry32(5), input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
```

- [ ] **Step 4: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/random.test.ts`
Expected: FAIL — không tìm thấy module `./random`.

- [ ] **Step 5: Cài đặt `random`**

`src/lib/random.ts`:
```ts
export type Rng = () => number;

/** Bộ sinh số ngẫu nhiên có seed — cùng seed cho cùng dãy số. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
```

- [ ] **Step 6: Chạy test + typecheck**

Run: `npx vitest run src/lib/random.test.ts && npm run typecheck`
Expected: PASS, typecheck không lỗi.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TS project with seeded random utils"
```

---

### Task 2: Hợp đồng nội dung — schema, payload, kiểm tra

**Files:**
- Create: `src/content/schema.ts`, `src/content/payloads.ts`, `src/content/types.ts`, `src/content/validate.ts`
- Test: `src/content/validate.test.ts`

**Interfaces:**
- Produces (kiểu, từ `src/content/types.ts`): `Tier`, `Difficulty`, `SpeechLang`, `MiniGameType`, `Visual`, `Item`, `Skill`, `NodeKind`, `NodeDef`, `Region`, `IslandDef`, `LessonStep`, `Lesson`, `GenerateRequest`, `SubjectModule`, `ItemRequest`, `ItemSource`, các kiểu payload `MultipleChoicePayload`, `NumberInputPayload`, `DragMatchPayload`, `OrderSequencePayload`, `ListenChoosePayload`, `FloatSinkPayload`, `Choice`, `Card`.
- Produces (giá trị): `TIERS`, schema Zod `TierSchema`, `ItemSchema`, `SkillSchema`, `RegionSchema`, `IslandSchema`, `LessonSchema`, `PAYLOAD_SCHEMAS: Record<MiniGameType, z.ZodType>`, `validateItem(input: unknown): ValidationResult<Item>`, `validateLesson(input: unknown): ValidationResult<Lesson>`, `type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }`.

- [ ] **Step 1: Viết test thất bại**

`src/content/validate.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { validateItem, validateLesson } from "./validate";

const validMc = {
  id: "t1",
  skillId: "math.add",
  tier: "mam",
  difficulty: 1,
  minigame: "multiple-choice",
  prompt: "Có mấy quả táo?",
  hints: ["Đếm nhé", "Đếm từng quả", "Là 2"],
  payload: {
    visuals: [{ asset: "apple", count: 2 }],
    choices: [
      { id: "a", text: "1" },
      { id: "b", text: "2" },
    ],
    answerId: "b",
  },
};

describe("validateItem", () => {
  it("accepts a valid item", () => {
    const r = validateItem(validMc);
    expect(r.ok).toBe(true);
  });

  it("rejects a payload whose answerId matches no choice", () => {
    const r = validateItem({ ...validMc, payload: { ...validMc.payload, answerId: "zzz" } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("t1.payload");
  });

  it("rejects an unknown minigame type", () => {
    expect(validateItem({ ...validMc, minigame: "tetris" }).ok).toBe(false);
  });

  it("rejects a choice with neither text nor asset", () => {
    const payload = { ...validMc.payload, choices: [{ id: "a" }, { id: "b", text: "2" }] };
    expect(validateItem({ ...validMc, payload }).ok).toBe(false);
  });

  it("requires exactly three hints", () => {
    expect(validateItem({ ...validMc, hints: ["a", "b"] }).ok).toBe(false);
  });

  it("requires an integer answer for number-input", () => {
    const item = { ...validMc, minigame: "number-input", payload: { answer: 2.5 } };
    expect(validateItem(item).ok).toBe(false);
    expect(validateItem({ ...item, payload: { answer: 3, expression: "1 + 2 = ?" } }).ok).toBe(true);
  });

  it("validates float-sink-lab payloads", () => {
    const item = {
      ...validMc,
      minigame: "float-sink-lab",
      payload: { object: { asset: "stone", name: "Hòn đá" }, floats: false },
    };
    expect(validateItem(item).ok).toBe(true);
  });
});

describe("validateLesson", () => {
  const lesson = {
    id: "l1",
    regionId: "rung-cong-tru",
    tier: "mam",
    steps: [
      { type: "say", text: "Chào bạn!" },
      { type: "show", visuals: [{ asset: "apple", count: 3 }], caption: "Ba quả táo" },
      { type: "try", item: validMc },
    ],
  };

  it("accepts a valid lesson", () => {
    expect(validateLesson(lesson).ok).toBe(true);
  });

  it("validates the payload of try steps", () => {
    const bad = {
      ...lesson,
      steps: [{ type: "try", item: { ...validMc, payload: { choices: [], answerId: "x" } } }],
    };
    const r = validateLesson(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("l1");
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/content/validate.test.ts`
Expected: FAIL — không tìm thấy module `./validate`.

- [ ] **Step 3: Viết `schema.ts`**

`src/content/schema.ts`:
```ts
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
```

- [ ] **Step 4: Viết `payloads.ts`**

`src/content/payloads.ts`:
```ts
import { z } from "zod";
import { SpeechLangSchema, VisualSchema } from "./schema";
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
  })
  .refine(hasTextOrAsset, "card needs text or asset");

const answerIdMatches = (p: { choices: { id: string }[]; answerId: string }) =>
  p.choices.some((c) => c.id === p.answerId);

export const MultipleChoicePayloadSchema = z
  .object({
    visuals: z.array(VisualSchema).optional(),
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

export const PAYLOAD_SCHEMAS: Record<MiniGameType, z.ZodType> = {
  "multiple-choice": MultipleChoicePayloadSchema,
  "number-input": NumberInputPayloadSchema,
  "drag-match": DragMatchPayloadSchema,
  "order-sequence": OrderSequencePayloadSchema,
  "listen-choose": ListenChoosePayloadSchema,
  "float-sink-lab": FloatSinkPayloadSchema,
};
```

- [ ] **Step 5: Viết `types.ts`**

`src/content/types.ts`:
```ts
import type { z } from "zod";
import type {
  DifficultySchema,
  IslandSchema,
  ItemSchema,
  LessonSchema,
  LessonStepSchema,
  MiniGameTypeSchema,
  NodeDefSchema,
  NodeKindSchema,
  RegionSchema,
  SkillSchema,
  SpeechLangSchema,
  TierSchema,
  VisualSchema,
} from "./schema";
import type {
  CardSchema,
  ChoiceSchema,
  DragMatchPayloadSchema,
  FloatSinkPayloadSchema,
  ListenChoosePayloadSchema,
  MultipleChoicePayloadSchema,
  NumberInputPayloadSchema,
  OrderSequencePayloadSchema,
} from "./payloads";

export type Tier = z.infer<typeof TierSchema>;
export const TIERS: readonly Tier[] = ["mam", "choi", "tan"];
export type Difficulty = z.infer<typeof DifficultySchema>;
export type SpeechLang = z.infer<typeof SpeechLangSchema>;
export type MiniGameType = z.infer<typeof MiniGameTypeSchema>;
export type Visual = z.infer<typeof VisualSchema>;
export type Item = z.infer<typeof ItemSchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type NodeKind = z.infer<typeof NodeKindSchema>;
export type NodeDef = z.infer<typeof NodeDefSchema>;
export type Region = z.infer<typeof RegionSchema>;
export type IslandDef = z.infer<typeof IslandSchema>;
export type LessonStep = z.infer<typeof LessonStepSchema>;
export type Lesson = z.infer<typeof LessonSchema>;

export type Choice = z.infer<typeof ChoiceSchema>;
export type Card = z.infer<typeof CardSchema>;
export type MultipleChoicePayload = z.infer<typeof MultipleChoicePayloadSchema>;
export type NumberInputPayload = z.infer<typeof NumberInputPayloadSchema>;
export type DragMatchPayload = z.infer<typeof DragMatchPayloadSchema>;
export type OrderSequencePayload = z.infer<typeof OrderSequencePayloadSchema>;
export type ListenChoosePayload = z.infer<typeof ListenChoosePayloadSchema>;
export type FloatSinkPayload = z.infer<typeof FloatSinkPayloadSchema>;

export type GenerateRequest = {
  skillId: string;
  tier: Tier;
  difficulty: Difficulty;
  count: number;
  seed: number;
};

export type SubjectModule = {
  id: string;
  island: IslandDef;
  regions: Region[];
  skills: Skill[];
  lessons: Lesson[];
  /** Ngân hàng câu hỏi biên soạn sẵn. */
  items?: Item[];
  /** Bộ sinh câu hỏi theo tham số. */
  generate?: (req: GenerateRequest) => Item[];
};

/** Yêu cầu một câu hỏi cho lượt chơi đang diễn ra. */
export type ItemRequest = {
  skillId: string;
  difficulty: Difficulty;
  excludeIds: ReadonlySet<string>;
};

export type ItemSource = (req: ItemRequest) => Item | null;
```

- [ ] **Step 6: Viết `validate.ts`**

`src/content/validate.ts`:
```ts
import type { z } from "zod";
import { PAYLOAD_SCHEMAS } from "./payloads";
import { ItemSchema, LessonSchema } from "./schema";
import type { Item, Lesson } from "./types";

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function formatIssues(error: z.ZodError, where: string): string {
  const issues = error.issues.map((i) => `${i.path.join(".") || "(root)"} ${i.message}`);
  return `${where}: ${issues.join("; ")}`;
}

function idOf(input: unknown): string {
  if (typeof input === "object" && input !== null && "id" in input) {
    return String((input as { id: unknown }).id);
  }
  return "(unknown)";
}

export function validateItem(input: unknown): ValidationResult<Item> {
  const base = ItemSchema.safeParse(input);
  if (!base.success) return { ok: false, error: formatIssues(base.error, idOf(input)) };
  const payload = PAYLOAD_SCHEMAS[base.data.minigame].safeParse(base.data.payload);
  if (!payload.success) {
    return { ok: false, error: formatIssues(payload.error, `${base.data.id}.payload`) };
  }
  return { ok: true, value: base.data };
}

export function validateLesson(input: unknown): ValidationResult<Lesson> {
  const base = LessonSchema.safeParse(input);
  if (!base.success) return { ok: false, error: formatIssues(base.error, idOf(input)) };
  for (const step of base.data.steps) {
    if (step.type !== "try") continue;
    const r = validateItem(step.item);
    if (!r.ok) return { ok: false, error: `${base.data.id}: ${r.error}` };
  }
  return { ok: true, value: base.data };
}
```

- [ ] **Step 7: Chạy test + typecheck**

Run: `npx vitest run src/content/validate.test.ts && npm run typecheck`
Expected: PASS (9 test), typecheck không lỗi.

- [ ] **Step 8: Commit**

```bash
git add src/content
git commit -m "feat(content): add item/lesson/region schemas and payload contracts"
```

---

### Task 3: Tiến độ kỹ năng — mastery và độ khó thích ứng

**Files:**
- Create: `src/core/skill.ts`
- Test: `src/core/skill.test.ts`

**Interfaces:**
- Consumes: `Difficulty` từ `src/content/types.ts`
- Produces: `type SkillProgress = { mastery: number; difficulty: Difficulty; correctStreak: number; wrongStreak: number }`, `NEW_SKILL: SkillProgress`, `updateMastery(mastery: number, correct: boolean): number`, `recordFirstTry(p: SkillProgress, correct: boolean): SkillProgress`

- [ ] **Step 1: Viết test thất bại**

`src/core/skill.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { NEW_SKILL, recordFirstTry, updateMastery, type SkillProgress } from "./skill";

describe("updateMastery", () => {
  it("moves 20% toward 100 on a correct answer", () => {
    expect(updateMastery(0, true)).toBe(20);
    expect(updateMastery(20, true)).toBe(36);
    expect(updateMastery(36, true)).toBe(49); // 48.8 làm tròn
  });

  it("moves 20% toward 0 on a wrong answer", () => {
    expect(updateMastery(50, false)).toBe(40);
  });
});

describe("recordFirstTry", () => {
  const answer = (p: SkillProgress, results: boolean[]) => results.reduce(recordFirstTry, p);

  it("raises difficulty after 3 correct in a row and resets streaks", () => {
    const p = answer(NEW_SKILL, [true, true, true]);
    expect(p.difficulty).toBe(2);
    expect(p.correctStreak).toBe(0);
  });

  it("does not raise difficulty when the streak is broken", () => {
    expect(answer(NEW_SKILL, [true, true, false, true]).difficulty).toBe(1);
  });

  it("lowers difficulty after 2 wrong in a row", () => {
    const start: SkillProgress = { ...NEW_SKILL, difficulty: 3 };
    expect(answer(start, [false, false]).difficulty).toBe(2);
  });

  it("clamps difficulty between 1 and 5", () => {
    expect(answer(NEW_SKILL, [false, false]).difficulty).toBe(1);
    const top: SkillProgress = { ...NEW_SKILL, difficulty: 5 };
    expect(answer(top, [true, true, true]).difficulty).toBe(5);
  });

  it("updates mastery on every first try", () => {
    expect(answer(NEW_SKILL, [true, false]).mastery).toBe(16); // 0→20→16
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/core/skill.test.ts`
Expected: FAIL — không tìm thấy module `./skill`.

- [ ] **Step 3: Cài đặt**

`src/core/skill.ts`:
```ts
import type { Difficulty } from "../content/types";

export type SkillProgress = {
  /** 0–100 */
  mastery: number;
  difficulty: Difficulty;
  correctStreak: number;
  wrongStreak: number;
};

export const NEW_SKILL: SkillProgress = {
  mastery: 0,
  difficulty: 1,
  correctStreak: 0,
  wrongStreak: 0,
};

const RAISE_AFTER = 3;
const LOWER_AFTER = 2;

export function updateMastery(mastery: number, correct: boolean): number {
  return Math.round(0.8 * mastery + 0.2 * (correct ? 100 : 0));
}

function clampDifficulty(d: number): Difficulty {
  return Math.min(5, Math.max(1, d)) as Difficulty;
}

/** Ghi nhận kết quả lần trả lời đầu tiên của một câu. */
export function recordFirstTry(p: SkillProgress, correct: boolean): SkillProgress {
  const mastery = updateMastery(p.mastery, correct);
  if (correct) {
    const streak = p.correctStreak + 1;
    if (streak >= RAISE_AFTER) {
      return { mastery, difficulty: clampDifficulty(p.difficulty + 1), correctStreak: 0, wrongStreak: 0 };
    }
    return { mastery, difficulty: p.difficulty, correctStreak: streak, wrongStreak: 0 };
  }
  const streak = p.wrongStreak + 1;
  if (streak >= LOWER_AFTER) {
    return { mastery, difficulty: clampDifficulty(p.difficulty - 1), correctStreak: 0, wrongStreak: 0 };
  }
  return { mastery, difficulty: p.difficulty, correctStreak: 0, wrongStreak: streak };
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/core/skill.test.ts`
Expected: PASS (7 test).

- [ ] **Step 5: Commit**

```bash
git add src/core/skill.ts src/core/skill.test.ts
git commit -m "feat(core): add skill mastery and adaptive difficulty"
```

---

### Task 4: Phần thưởng, thú đồng hành, dải tuổi, thời gian chơi

**Files:**
- Create: `src/core/rewards.ts`, `src/core/companion.ts`, `src/core/tier.ts`, `src/core/playtime.ts`
- Test: `src/core/rewards.test.ts`

**Interfaces:**
- Consumes: `Tier` từ `src/content/types.ts`
- Produces:
  - `type Stars = 0 | 1 | 2 | 3`, `practiceStars(firstTryCorrect: number, total: number): 1 | 2 | 3`, `challengeStars(itemsUsed: number): 1 | 2 | 3`, `SHELLS_PER_NODE = 5`, `sessionShells(firstTryCorrect: number, completesNode: boolean): number`
  - `type CompanionSpecies = "rong-lua" | "cu-meo" | "rua-bien"`, `COMPANION_SPECIES: readonly CompanionSpecies[]`, `type CompanionStage = 1 | 2 | 3`, `companionStage(totalStars: number): CompanionStage`
  - `tierForAge(age: number): Tier`
  - `dateKey(now: number): string` (YYYY-MM-DD giờ địa phương), `isOverLimit(secondsToday: number, limitMinutes: number | null): boolean`

- [ ] **Step 1: Viết test thất bại**

`src/core/rewards.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { companionStage } from "./companion";
import { dateKey, isOverLimit } from "./playtime";
import { challengeStars, practiceStars, sessionShells } from "./rewards";
import { tierForAge } from "./tier";

describe("practiceStars", () => {
  it.each([
    [6, 6, 3],
    [5, 6, 2], // 83%
    [4, 6, 1], // 67%
    [9, 10, 3], // đúng 90%
    [7, 10, 2], // đúng 70%
    [0, 0, 1],
  ])("%i/%i first-try correct → %i stars", (correct, total, stars) => {
    expect(practiceStars(correct, total)).toBe(stars);
  });
});

describe("challengeStars", () => {
  it.each([
    [6, 3],
    [7, 3],
    [8, 2],
    [10, 2],
    [11, 1],
    [14, 1],
  ])("%i items used → %i stars", (items, stars) => {
    expect(challengeStars(items)).toBe(stars);
  });
});

describe("sessionShells", () => {
  it("gives 1 per first-try correct plus 5 for completing a node", () => {
    expect(sessionShells(4, true)).toBe(9);
    expect(sessionShells(4, false)).toBe(4);
  });
});

describe("companionStage", () => {
  it.each([
    [0, 1],
    [8, 1],
    [9, 2],
    [23, 2],
    [24, 3],
    [36, 3],
  ])("%i total stars → stage %i", (stars, stage) => {
    expect(companionStage(stars)).toBe(stage);
  });
});

describe("tierForAge", () => {
  it.each([
    [4, "mam"],
    [5, "mam"],
    [6, "choi"],
    [7, "choi"],
    [8, "tan"],
    [11, "tan"],
  ] as const)("age %i → %s", (age, tier) => {
    expect(tierForAge(age)).toBe(tier);
  });
});

describe("playtime", () => {
  it("formats local date keys", () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe("2026-01-05");
  });

  it("is never over the limit when there is no limit", () => {
    expect(isOverLimit(99999, null)).toBe(false);
  });

  it("is over the limit once seconds reach limit minutes", () => {
    expect(isOverLimit(1799, 30)).toBe(false);
    expect(isOverLimit(1800, 30)).toBe(true);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/core/rewards.test.ts`
Expected: FAIL — không tìm thấy các module.

- [ ] **Step 3: Cài đặt**

`src/core/rewards.ts`:
```ts
export type Stars = 0 | 1 | 2 | 3;

export const SHELLS_PER_NODE = 5;

export function practiceStars(firstTryCorrect: number, total: number): 1 | 2 | 3 {
  if (total === 0) return 1;
  const ratio = firstTryCorrect / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

export function challengeStars(itemsUsed: number): 1 | 2 | 3 {
  if (itemsUsed <= 7) return 3;
  if (itemsUsed <= 10) return 2;
  return 1;
}

export function sessionShells(firstTryCorrect: number, completesNode: boolean): number {
  return firstTryCorrect + (completesNode ? SHELLS_PER_NODE : 0);
}
```

`src/core/companion.ts`:
```ts
export type CompanionSpecies = "rong-lua" | "cu-meo" | "rua-bien";
export const COMPANION_SPECIES: readonly CompanionSpecies[] = ["rong-lua", "cu-meo", "rua-bien"];

export type CompanionStage = 1 | 2 | 3;

export function companionStage(totalStars: number): CompanionStage {
  if (totalStars >= 24) return 3;
  if (totalStars >= 9) return 2;
  return 1;
}
```

`src/core/tier.ts`:
```ts
import type { Tier } from "../content/types";

export function tierForAge(age: number): Tier {
  if (age <= 5) return "mam";
  if (age <= 7) return "choi";
  return "tan";
}
```

`src/core/playtime.ts`:
```ts
const pad = (n: number) => String(n).padStart(2, "0");

/** Khóa ngày theo giờ địa phương, vd. "2026-01-05". */
export function dateKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isOverLimit(secondsToday: number, limitMinutes: number | null): boolean {
  return limitMinutes !== null && secondsToday >= limitMinutes * 60;
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/core/rewards.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core
git commit -m "feat(core): add stars, shells, companion stages, age tiers and playtime"
```

---

### Task 5: Sương mù (ôn tập ngắt quãng) và mở khóa nút

**Files:**
- Create: `src/core/fog.ts`, `src/core/progression.ts`
- Test: `src/core/fog.test.ts`, `src/core/progression.test.ts`

**Interfaces:**
- Consumes: `Region` từ `src/content/types.ts`, `Stars` từ `src/core/rewards.ts`
- Produces:
  - `type FogState = { intervalDays: number; nextReviewAt: number }`, `DAY_MS = 86_400_000`, `onRegionConquered(now: number): FogState`, `isFoggy(state: FogState | undefined, now: number): boolean`, `onPatrol(state: FogState, ratio: number, now: number): FogState`
  - `type NodeResult = { completed: boolean; stars: Stars }`, `type NodeResults = Record<string, NodeResult>`, `isNodeUnlocked(region: Region, nodeId: string, nodes: NodeResults): boolean`, `isRegionConquered(region: Region, nodes: NodeResults): boolean`, `mergeNodeResult(prev: NodeResult | undefined, stars: Stars): NodeResult`, `totalStars(nodes: NodeResults): number`

- [ ] **Step 1: Viết test thất bại**

`src/core/fog.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { DAY_MS, isFoggy, onPatrol, onRegionConquered } from "./fog";

const NOW = 1_000_000_000_000;

describe("fog", () => {
  it("schedules the first review one day after conquering", () => {
    expect(onRegionConquered(NOW)).toEqual({ intervalDays: 1, nextReviewAt: NOW + DAY_MS });
  });

  it("is foggy only once the review is due", () => {
    const s = onRegionConquered(NOW);
    expect(isFoggy(s, NOW + DAY_MS - 1)).toBe(false);
    expect(isFoggy(s, NOW + DAY_MS)).toBe(true);
  });

  it("is never foggy for an unconquered region", () => {
    expect(isFoggy(undefined, NOW)).toBe(false);
  });

  it("doubles the interval after a good patrol (≥ 80%)", () => {
    expect(onPatrol({ intervalDays: 4, nextReviewAt: 0 }, 0.8, NOW)).toEqual({
      intervalDays: 8,
      nextReviewAt: NOW + 8 * DAY_MS,
    });
  });

  it("caps the interval at 30 days", () => {
    expect(onPatrol({ intervalDays: 16, nextReviewAt: 0 }, 1, NOW).intervalDays).toBe(30);
  });

  it("resets to 1 day after a poor patrol (< 50%)", () => {
    expect(onPatrol({ intervalDays: 8, nextReviewAt: 0 }, 0.4, NOW).intervalDays).toBe(1);
  });

  it("keeps the interval for a middling patrol", () => {
    const s = onPatrol({ intervalDays: 4, nextReviewAt: 0 }, 0.6, NOW);
    expect(s).toEqual({ intervalDays: 4, nextReviewAt: NOW + 4 * DAY_MS });
  });
});
```

`src/core/progression.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import type { Region } from "../content/types";
import { isNodeUnlocked, isRegionConquered, mergeNodeResult, totalStars } from "./progression";

const region: Region = {
  id: "r",
  islandId: "i",
  name: "Vùng",
  skills: ["s"],
  nodes: [
    { id: "r.lesson", kind: "lesson", title: "Khám phá" },
    { id: "r.practice-1", kind: "practice", title: "Luyện tập 1" },
    { id: "r.challenge", kind: "challenge", title: "Hộ Vệ" },
  ],
};

describe("isNodeUnlocked", () => {
  it("always unlocks the first node", () => {
    expect(isNodeUnlocked(region, "r.lesson", {})).toBe(true);
  });

  it("unlocks a node only when the previous one is completed", () => {
    expect(isNodeUnlocked(region, "r.practice-1", {})).toBe(false);
    expect(isNodeUnlocked(region, "r.practice-1", { "r.lesson": { completed: true, stars: 0 } })).toBe(true);
  });

  it("returns false for unknown nodes", () => {
    expect(isNodeUnlocked(region, "nope", {})).toBe(false);
  });
});

describe("isRegionConquered", () => {
  it("is true once the last node is completed", () => {
    expect(isRegionConquered(region, {})).toBe(false);
    expect(isRegionConquered(region, { "r.challenge": { completed: true, stars: 1 } })).toBe(true);
  });
});

describe("mergeNodeResult", () => {
  it("keeps the best stars", () => {
    expect(mergeNodeResult({ completed: true, stars: 3 }, 1)).toEqual({ completed: true, stars: 3 });
    expect(mergeNodeResult(undefined, 2)).toEqual({ completed: true, stars: 2 });
  });
});

describe("totalStars", () => {
  it("sums stars across nodes", () => {
    expect(
      totalStars({ a: { completed: true, stars: 3 }, b: { completed: true, stars: 2 } }),
    ).toBe(5);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/core/fog.test.ts src/core/progression.test.ts`
Expected: FAIL — không tìm thấy module.

- [ ] **Step 3: Cài đặt**

`src/core/fog.ts`:
```ts
export type FogState = {
  intervalDays: number;
  /** epoch ms */
  nextReviewAt: number;
};

export const DAY_MS = 86_400_000;
const MAX_INTERVAL_DAYS = 30;

export function onRegionConquered(now: number): FogState {
  return { intervalDays: 1, nextReviewAt: now + DAY_MS };
}

export function isFoggy(state: FogState | undefined, now: number): boolean {
  return state !== undefined && now >= state.nextReviewAt;
}

/** `ratio` = tỉ lệ đúng lần đầu của lượt tuần tra (0–1). */
export function onPatrol(state: FogState, ratio: number, now: number): FogState {
  let intervalDays = state.intervalDays;
  if (ratio >= 0.8) intervalDays = Math.min(MAX_INTERVAL_DAYS, intervalDays * 2);
  else if (ratio < 0.5) intervalDays = 1;
  return { intervalDays, nextReviewAt: now + intervalDays * DAY_MS };
}
```

`src/core/progression.ts`:
```ts
import type { Region } from "../content/types";
import type { Stars } from "./rewards";

export type NodeResult = { completed: boolean; stars: Stars };
export type NodeResults = Record<string, NodeResult>;

export function isNodeUnlocked(region: Region, nodeId: string, nodes: NodeResults): boolean {
  const idx = region.nodes.findIndex((n) => n.id === nodeId);
  if (idx < 0) return false;
  if (idx === 0) return true;
  return nodes[region.nodes[idx - 1].id]?.completed === true;
}

export function isRegionConquered(region: Region, nodes: NodeResults): boolean {
  const last = region.nodes[region.nodes.length - 1];
  return nodes[last.id]?.completed === true;
}

export function mergeNodeResult(prev: NodeResult | undefined, stars: Stars): NodeResult {
  return { completed: true, stars: Math.max(prev?.stars ?? 0, stars) as Stars };
}

export function totalStars(nodes: NodeResults): number {
  return Object.values(nodes).reduce((sum, n) => sum + n.stars, 0);
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/core/fog.test.ts src/core/progression.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core
git commit -m "feat(core): add fog spaced-review schedule and node unlocking"
```

---

### Task 6: Máy trạng thái lượt chơi

**Files:**
- Create: `src/core/session.ts`
- Test: `src/core/session.test.ts`

**Interfaces:**
- Consumes: `Item`, `ItemSource` từ `src/content/types.ts`; `SkillProgress`, `NEW_SKILL`, `recordFirstTry` từ `src/core/skill.ts`; `Stars`, `practiceStars`, `challengeStars`, `sessionShells` từ `src/core/rewards.ts`
- Produces:
  - `type SessionKind = "practice" | "challenge" | "patrol"`
  - `type HintLevel = 0 | 1 | 2 | 3`
  - `type AnswerResult = { correct: boolean; errorTag?: string }`
  - `type SessionEvent = "correct" | "wrong" | "boss-hit" | "boss-shield"`
  - `type SessionState = { kind; skillIds: string[]; skills: Record<string, SkillProgress>; current: Item | null; usedIds: string[]; itemsUsed: number; attemptedCurrent: boolean; hintLevel: HintLevel; firstTryCorrect: number; firstTryTotal: number; bossHp: number | null; errorTags: string[]; done: boolean; lastEvent: SessionEvent | null }`
  - `SESSION_RULES = { practiceLength: 6, patrolLength: 5, bossHp: 6, challengeMaxItems: 14 }`
  - `createSession(config: { kind: SessionKind; skillIds: string[]; skills: Record<string, SkillProgress> }, source: ItemSource): SessionState`
  - `answer(state: SessionState, result: AnswerResult, source: ItemSource): SessionState`
  - `type SessionSummary = { kind: SessionKind; firstTryCorrect: number; firstTryTotal: number; ratio: number; itemsUsed: number; stars: Stars; shells: number; errorTags: string[]; skills: Record<string, SkillProgress> }`
  - `summarize(state: SessionState): SessionSummary`

- [ ] **Step 1: Viết test thất bại**

`src/core/session.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import type { ItemSource } from "../content/types";
import { answer, createSession, summarize, type SessionState } from "./session";
import { NEW_SKILL } from "./skill";

/** Nguồn giả: mỗi lần gọi trả về một câu mới với id duy nhất. */
const source: ItemSource = (req) => ({
  id: `${req.skillId}-d${req.difficulty}-n${req.excludeIds.size}`,
  skillId: req.skillId,
  tier: "choi",
  difficulty: req.difficulty,
  minigame: "number-input",
  payload: { answer: 1 },
  prompt: "?",
  hints: ["a", "b", "c"],
});

const emptySource: ItemSource = () => null;

const ok = { correct: true };
const no = { correct: false };

function play(state: SessionState, results: { correct: boolean; errorTag?: string }[]) {
  return results.reduce((s, r) => answer(s, r, source), state);
}

const skills = { "math.add": NEW_SKILL, "math.sub": NEW_SKILL };

describe("practice session", () => {
  const start = () => createSession({ kind: "practice", skillIds: ["math.add", "math.sub"], skills }, source);

  it("starts with a current item", () => {
    const s = start();
    expect(s.current).not.toBeNull();
    expect(s.itemsUsed).toBe(1);
    expect(s.done).toBe(false);
  });

  it("finishes after 6 items and awards 3 stars for a perfect run", () => {
    const s = play(start(), Array(6).fill(ok));
    expect(s.done).toBe(true);
    const sum = summarize(s);
    expect(sum).toMatchObject({ firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, stars: 3, shells: 11 });
  });

  it("raises hint level on wrong answers up to 3 and stays on the same item", () => {
    const s0 = start();
    const s = play(s0, [no, no, no, no]);
    expect(s.hintLevel).toBe(3);
    expect(s.current?.id).toBe(s0.current?.id);
    expect(s.firstTryTotal).toBe(1);
    expect(s.firstTryCorrect).toBe(0);
  });

  it("advances and resets the hint after a correct answer following mistakes", () => {
    const s = play(start(), [no, ok]);
    expect(s.hintLevel).toBe(0);
    expect(s.itemsUsed).toBe(2);
    expect(s.firstTryCorrect).toBe(0);
  });

  it("alternates skills round-robin", () => {
    let s = start();
    const ids: string[] = [s.current!.skillId];
    for (let i = 0; i < 3; i++) {
      s = answer(s, ok, source);
      ids.push(s.current!.skillId);
    }
    expect(ids).toEqual(["math.add", "math.sub", "math.add", "math.sub"]);
  });

  it("adapts difficulty within the session", () => {
    let s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, source);
    s = play(s, [ok, ok, ok]);
    expect(s.current?.difficulty).toBe(2);
  });

  it("collects error tags", () => {
    const s = play(start(), [{ correct: false, errorTag: "add.forgot-carry" }, ok]);
    expect(summarize(s).errorTags).toEqual(["add.forgot-carry"]);
  });
});

describe("challenge session", () => {
  const start = () =>
    createSession({ kind: "challenge", skillIds: ["math.add", "math.sub"], skills }, source);

  it("defeats the guardian after 6 first-try correct answers", () => {
    let s = start();
    expect(s.bossHp).toBe(6);
    s = answer(s, ok, source);
    expect(s.lastEvent).toBe("boss-hit");
    expect(s.bossHp).toBe(5);
    s = play(s, Array(5).fill(ok));
    expect(s.done).toBe(true);
    expect(summarize(s)).toMatchObject({ itemsUsed: 6, stars: 3 });
  });

  it("raises a shield on a wrong answer and does not hit after a hint", () => {
    let s = answer(start(), no, source);
    expect(s.lastEvent).toBe("boss-shield");
    expect(s.bossHp).toBe(6);
    s = answer(s, ok, source);
    expect(s.bossHp).toBe(6);
    expect(s.lastEvent).toBe("correct");
  });

  it("lets the child through after 14 items even if the guardian stands", () => {
    const s = play(start(), Array(14).fill([no, ok]).flat());
    expect(s.done).toBe(true);
    expect(s.bossHp).toBe(6);
    expect(summarize(s)).toMatchObject({ itemsUsed: 14, stars: 1 });
  });
});

describe("patrol session", () => {
  it("starts with the lowest-mastery skill", () => {
    const s = createSession(
      {
        kind: "patrol",
        skillIds: ["math.add", "math.sub"],
        skills: { "math.add": { ...NEW_SKILL, mastery: 80 }, "math.sub": { ...NEW_SKILL, mastery: 10 } },
      },
      source,
    );
    expect(s.current?.skillId).toBe("math.sub");
  });

  it("finishes after 5 items, with no stars and no node bonus", () => {
    let s = createSession({ kind: "patrol", skillIds: ["math.add"], skills }, source);
    s = play(s, Array(5).fill(ok));
    expect(s.done).toBe(true);
    expect(summarize(s)).toMatchObject({ stars: 0, shells: 5, ratio: 1 });
  });
});

describe("empty content", () => {
  it("ends immediately with nothing awarded", () => {
    const s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, emptySource);
    expect(s.done).toBe(true);
    expect(s.current).toBeNull();
    expect(summarize(s)).toMatchObject({ itemsUsed: 0, stars: 0, shells: 0 });
  });

  it("ignores answers once done", () => {
    const s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, emptySource);
    expect(answer(s, ok, source)).toBe(s);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/core/session.test.ts`
Expected: FAIL — không tìm thấy module `./session`.

- [ ] **Step 3: Cài đặt**

`src/core/session.ts`:
```ts
import type { Item, ItemSource } from "../content/types";
import { challengeStars, practiceStars, sessionShells, type Stars } from "./rewards";
import { NEW_SKILL, recordFirstTry, type SkillProgress } from "./skill";

export type SessionKind = "practice" | "challenge" | "patrol";
export type HintLevel = 0 | 1 | 2 | 3;
export type AnswerResult = { correct: boolean; errorTag?: string };
export type SessionEvent = "correct" | "wrong" | "boss-hit" | "boss-shield";

export const SESSION_RULES = {
  practiceLength: 6,
  patrolLength: 5,
  bossHp: 6,
  challengeMaxItems: 14,
} as const;

export type SessionState = {
  kind: SessionKind;
  skillIds: string[];
  skills: Record<string, SkillProgress>;
  current: Item | null;
  usedIds: string[];
  itemsUsed: number;
  attemptedCurrent: boolean;
  hintLevel: HintLevel;
  firstTryCorrect: number;
  firstTryTotal: number;
  bossHp: number | null;
  errorTags: string[];
  done: boolean;
  lastEvent: SessionEvent | null;
};

export type SessionSummary = {
  kind: SessionKind;
  firstTryCorrect: number;
  firstTryTotal: number;
  ratio: number;
  itemsUsed: number;
  stars: Stars;
  shells: number;
  errorTags: string[];
  skills: Record<string, SkillProgress>;
};

function maxItems(kind: SessionKind): number {
  if (kind === "practice") return SESSION_RULES.practiceLength;
  if (kind === "patrol") return SESSION_RULES.patrolLength;
  return SESSION_RULES.challengeMaxItems;
}

function skillOf(state: SessionState, skillId: string): SkillProgress {
  return state.skills[skillId] ?? NEW_SKILL;
}

/** Thứ tự kỹ năng cho câu tiếp theo: tuần tra ưu tiên kỹ năng yếu, còn lại xoay vòng. */
function skillOrder(state: SessionState): string[] {
  const ids =
    state.kind === "patrol"
      ? [...state.skillIds].sort((a, b) => skillOf(state, a).mastery - skillOf(state, b).mastery)
      : state.skillIds;
  const start = state.itemsUsed % ids.length;
  return [...ids.slice(start), ...ids.slice(0, start)];
}

function draw(state: SessionState, source: ItemSource): SessionState {
  const excludeIds = new Set(state.usedIds);
  for (const skillId of skillOrder(state)) {
    const item = source({ skillId, difficulty: skillOf(state, skillId).difficulty, excludeIds });
    if (item) {
      return {
        ...state,
        current: item,
        usedIds: [...state.usedIds, item.id],
        itemsUsed: state.itemsUsed + 1,
      };
    }
  }
  return { ...state, current: null, done: true };
}

export function createSession(
  config: { kind: SessionKind; skillIds: string[]; skills: Record<string, SkillProgress> },
  source: ItemSource,
): SessionState {
  const initial: SessionState = {
    kind: config.kind,
    skillIds: config.skillIds,
    skills: { ...config.skills },
    current: null,
    usedIds: [],
    itemsUsed: 0,
    attemptedCurrent: false,
    hintLevel: 0,
    firstTryCorrect: 0,
    firstTryTotal: 0,
    bossHp: config.kind === "challenge" ? SESSION_RULES.bossHp : null,
    errorTags: [],
    done: false,
    lastEvent: null,
  };
  return draw(initial, source);
}

export function answer(state: SessionState, result: AnswerResult, source: ItemSource): SessionState {
  if (state.done || !state.current) return state;

  const firstTry = !state.attemptedCurrent;
  const skillId = state.current.skillId;
  const skills = firstTry
    ? { ...state.skills, [skillId]: recordFirstTry(skillOf(state, skillId), result.correct) }
    : state.skills;
  const errorTags = result.errorTag ? [...state.errorTags, result.errorTag] : state.errorTags;
  const firstTryTotal = state.firstTryTotal + (firstTry ? 1 : 0);
  const firstTryCorrect = state.firstTryCorrect + (firstTry && result.correct ? 1 : 0);

  if (!result.correct) {
    return {
      ...state,
      skills,
      errorTags,
      firstTryTotal,
      firstTryCorrect,
      attemptedCurrent: true,
      hintLevel: Math.min(3, state.hintLevel + 1) as HintLevel,
      lastEvent: state.kind === "challenge" ? "boss-shield" : "wrong",
    };
  }

  const hitsBoss = state.kind === "challenge" && firstTry;
  const bossHp = hitsBoss && state.bossHp !== null ? state.bossHp - 1 : state.bossHp;
  const advanced: SessionState = {
    ...state,
    skills,
    errorTags,
    firstTryTotal,
    firstTryCorrect,
    bossHp,
    current: null,
    attemptedCurrent: false,
    hintLevel: 0,
    lastEvent: hitsBoss ? "boss-hit" : "correct",
  };

  const bossDown = state.kind === "challenge" && bossHp === 0;
  if (bossDown || advanced.itemsUsed >= maxItems(state.kind)) return { ...advanced, done: true };
  return draw(advanced, source);
}

export function summarize(state: SessionState): SessionSummary {
  const played = state.itemsUsed > 0;
  let stars: Stars = 0;
  if (played && state.kind === "practice") stars = practiceStars(state.firstTryCorrect, state.firstTryTotal);
  if (played && state.kind === "challenge") stars = challengeStars(state.itemsUsed);
  return {
    kind: state.kind,
    firstTryCorrect: state.firstTryCorrect,
    firstTryTotal: state.firstTryTotal,
    ratio: state.firstTryTotal === 0 ? 0 : state.firstTryCorrect / state.firstTryTotal,
    itemsUsed: state.itemsUsed,
    stars,
    shells: sessionShells(state.firstTryCorrect, played && state.kind !== "patrol"),
    errorTags: state.errorTags,
    skills: state.skills,
  };
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/core/session.test.ts`
Expected: PASS (15 test).

- [ ] **Step 5: Commit**

```bash
git add src/core/session.ts src/core/session.test.ts
git commit -m "feat(core): add session state machine for practice, challenge and patrol"
```

---

### Task 7: Nguồn câu hỏi (ngân hàng hoặc bộ sinh)

**Files:**
- Create: `src/content/itemSource.ts`
- Test: `src/content/itemSource.test.ts`

**Interfaces:**
- Consumes: `SubjectModule`, `Tier`, `Item`, `ItemSource` từ `src/content/types.ts`; `mulberry32`, `pick` từ `src/lib/random.ts`
- Produces: `createItemSource(subject: SubjectModule, tier: Tier, seed: number): ItemSource`

- [ ] **Step 1: Viết test thất bại**

`src/content/itemSource.test.ts`:
```ts
import { describe, expect, it, vi } from "vitest";
import { createItemSource } from "./itemSource";
import type { Difficulty, GenerateRequest, Item, SubjectModule, Tier } from "./types";

const item = (id: string, tier: Tier, difficulty: Difficulty, skillId = "s"): Item => ({
  id,
  skillId,
  tier,
  difficulty,
  minigame: "number-input",
  payload: { answer: 1 },
  prompt: "?",
  hints: ["a", "b", "c"],
});

const base: Omit<SubjectModule, "items" | "generate"> = {
  id: "x",
  island: { id: "i", name: "Đảo", icon: "i", color: "#000000", mapPosition: { x: 0, y: 0 } },
  regions: [],
  skills: [],
  lessons: [],
};

describe("createItemSource with a bank", () => {
  const subject: SubjectModule = {
    ...base,
    items: [
      item("m1", "mam", 1),
      item("c1", "choi", 1),
      item("c3", "choi", 3),
      item("c5", "choi", 5),
      item("other", "choi", 3, "t"),
    ],
  };

  it("picks the item with the nearest difficulty for the tier and skill", () => {
    const src = createItemSource(subject, "choi", 1);
    expect(src({ skillId: "s", difficulty: 4, excludeIds: new Set(["c5"]) })?.id).toBe("c3");
    expect(src({ skillId: "s", difficulty: 2, excludeIds: new Set(["c3"]) })?.id).toBe("c1");
  });

  it("never returns items from another tier or skill", () => {
    const src = createItemSource(subject, "mam", 1);
    expect(src({ skillId: "s", difficulty: 5, excludeIds: new Set() })?.id).toBe("m1");
  });

  it("returns null when everything is excluded", () => {
    const src = createItemSource(subject, "mam", 1);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set(["m1"]) })).toBeNull();
  });
});

describe("createItemSource with a generator", () => {
  it("asks the generator for one item at the requested difficulty", () => {
    const generate = vi.fn((req: GenerateRequest) => [item(`g-${req.seed}`, req.tier, req.difficulty)]);
    const src = createItemSource({ ...base, generate }, "tan", 7);
    const got = src({ skillId: "s", difficulty: 3, excludeIds: new Set() });
    expect(got?.difficulty).toBe(3);
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ skillId: "s", tier: "tan", difficulty: 3, count: 1 }),
    );
  });

  it("retries when the generator repeats an excluded item, then gives up", () => {
    const generate = vi.fn(() => [item("same", "tan", 1)]);
    const src = createItemSource({ ...base, generate }, "tan", 7);
    expect(src({ skillId: "s", difficulty: 1, excludeIds: new Set(["same"]) })).toBeNull();
    expect(generate).toHaveBeenCalledTimes(10);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/content/itemSource.test.ts`
Expected: FAIL — không tìm thấy module `./itemSource`.

- [ ] **Step 3: Cài đặt**

`src/content/itemSource.ts`:
```ts
import { mulberry32, pick } from "../lib/random";
import type { ItemSource, SubjectModule, Tier } from "./types";

const GENERATOR_ATTEMPTS = 10;

export function createItemSource(subject: SubjectModule, tier: Tier, seed: number): ItemSource {
  const rng = mulberry32(seed);

  return (req) => {
    if (subject.generate) {
      for (let i = 0; i < GENERATOR_ATTEMPTS; i++) {
        const [item] = subject.generate({
          skillId: req.skillId,
          tier,
          difficulty: req.difficulty,
          count: 1,
          seed: Math.floor(rng() * 2 ** 31),
        });
        if (item && !req.excludeIds.has(item.id)) return item;
      }
      return null;
    }

    const pool = (subject.items ?? []).filter(
      (i) => i.skillId === req.skillId && i.tier === tier && !req.excludeIds.has(i.id),
    );
    if (pool.length === 0) return null;
    const distance = (d: number) => Math.abs(d - req.difficulty);
    const best = Math.min(...pool.map((i) => distance(i.difficulty)));
    return pick(rng, pool.filter((i) => distance(i.difficulty) === best));
  };
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/content/itemSource.test.ts`
Expected: PASS (5 test).

- [ ] **Step 5: Commit**

```bash
git add src/content/itemSource.ts src/content/itemSource.test.ts
git commit -m "feat(content): add item source over question banks and generators"
```

---

### Task 8: Môn Toán — bộ sinh câu hỏi cộng/trừ

**Files:**
- Create: `src/subjects/math/arithmetic.ts`, `src/subjects/math/generator.ts`, `src/subjects/math/index.ts`
- Test: `src/subjects/math/arithmetic.test.ts`, `src/subjects/math/generator.test.ts`

**Interfaces:**
- Consumes: kiểu từ `src/content/types.ts`; `validateItem` từ `src/content/validate.ts` (chỉ trong test); `Rng`, `mulberry32`, `randInt`, `shuffle` từ `src/lib/random.ts`
- Produces:
  - `arithmetic.ts`: `digits(n: number): number[]` (hàng đơn vị trước), `hasCarry(a: number, b: number): boolean`, `hasBorrow(a: number, b: number): boolean`, `addWithoutCarry(a: number, b: number): number`, `subtractSmallerFromLarger(a: number, b: number): number`
  - `generator.ts`: `type MathOp = "+" | "-"`, `type Problem = { op: MathOp; a: number; b: number; answer: number; word: boolean }`, `type ProblemSpec = { max: number; minOperand: number; carry: "none" | "required" | "any"; word: boolean }`, `PROBLEM_SPECS: Record<Tier, Record<Difficulty, ProblemSpec>>`, `MATH_SKILL_OPS: Record<string, MathOp>`, `generateProblem(op: MathOp, spec: ProblemSpec, rng: Rng): Problem`, `problemToItem(skillId: string, tier: Tier, difficulty: Difficulty, p: Problem, rng: Rng): Item`, `generateMath(req: GenerateRequest): Item[]`
  - `index.ts`: `mathSubject: SubjectModule` (id `"math"`, đảo `"so-hoc"`, vùng `"rung-cong-tru"`, kỹ năng `"math.add"`, `"math.sub"`)

- [ ] **Step 1: Viết test thất bại cho `arithmetic`**

`src/subjects/math/arithmetic.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { addWithoutCarry, digits, hasBorrow, hasCarry, subtractSmallerFromLarger } from "./arithmetic";

describe("arithmetic helpers", () => {
  it("splits digits least-significant first", () => {
    expect(digits(305)).toEqual([5, 0, 3]);
    expect(digits(0)).toEqual([0]);
  });

  it("detects carries", () => {
    expect(hasCarry(8, 5)).toBe(true);
    expect(hasCarry(12, 5)).toBe(false);
    expect(hasCarry(150, 60)).toBe(true);
  });

  it("detects borrows", () => {
    expect(hasBorrow(42, 17)).toBe(true);
    expect(hasBorrow(45, 12)).toBe(false);
    expect(hasBorrow(100, 1)).toBe(true);
  });

  it("computes the forgot-to-carry answer", () => {
    expect(addWithoutCarry(28, 15)).toBe(33); // 8+5=13→3, 2+1=3
  });

  it("computes the smaller-from-larger answer", () => {
    expect(subtractSmallerFromLarger(42, 17)).toBe(35); // |2-7|=5, |4-1|=3
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/subjects/math/arithmetic.test.ts`
Expected: FAIL — không tìm thấy module.

- [ ] **Step 3: Cài đặt `arithmetic.ts`**

`src/subjects/math/arithmetic.ts`:
```ts
/** Các chữ số, hàng đơn vị trước: 305 → [5, 0, 3]. */
export function digits(n: number): number[] {
  const out: number[] = [];
  let x = Math.abs(n);
  do {
    out.push(x % 10);
    x = Math.floor(x / 10);
  } while (x > 0);
  return out;
}

function columns(a: number, b: number): [number, number][] {
  const da = digits(a);
  const db = digits(b);
  const len = Math.max(da.length, db.length);
  return Array.from({ length: len }, (_, i) => [da[i] ?? 0, db[i] ?? 0]);
}

export function hasCarry(a: number, b: number): boolean {
  return columns(a, b).some(([x, y]) => x + y >= 10);
}

export function hasBorrow(a: number, b: number): boolean {
  return columns(a, b).some(([x, y]) => x < y);
}

/** Lỗi thường gặp: cộng từng hàng nhưng quên nhớ. */
export function addWithoutCarry(a: number, b: number): number {
  return columns(a, b).reduce((sum, [x, y], i) => sum + ((x + y) % 10) * 10 ** i, 0);
}

/** Lỗi thường gặp: mỗi hàng lấy số lớn trừ số bé thay vì mượn. */
export function subtractSmallerFromLarger(a: number, b: number): number {
  return columns(a, b).reduce((sum, [x, y], i) => sum + Math.abs(x - y) * 10 ** i, 0);
}
```

- [ ] **Step 4: Chạy test**

Run: `npx vitest run src/subjects/math/arithmetic.test.ts`
Expected: PASS.

- [ ] **Step 5: Viết test thất bại cho bộ sinh**

`src/subjects/math/generator.test.ts`:
```ts
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import type {
  Difficulty,
  MultipleChoicePayload,
  NumberInputPayload,
  Tier,
} from "../../content/types";
import { mulberry32 } from "../../lib/random";
import { hasBorrow, hasCarry } from "./arithmetic";
import { generateMath, generateProblem, MATH_SKILL_OPS, PROBLEM_SPECS, problemToItem } from "./generator";

const tierArb = fc.constantFrom<Tier>("mam", "choi", "tan");
const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);
const skillArb = fc.constantFrom("math.add", "math.sub");

describe("generateProblem", () => {
  it("respects range, operand and carry/borrow constraints", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const spec = PROBLEM_SPECS[tier][difficulty];
        const op = MATH_SKILL_OPS[skillId];
        const p = generateProblem(op, spec, mulberry32(seed));
        expect(p.a).toBeGreaterThanOrEqual(spec.minOperand);
        expect(p.b).toBeGreaterThanOrEqual(spec.minOperand);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        if (op === "+") {
          expect(p.answer).toBe(p.a + p.b);
          expect(p.answer).toBeLessThanOrEqual(spec.max);
          if (spec.carry === "required") expect(hasCarry(p.a, p.b)).toBe(true);
          if (spec.carry === "none") expect(hasCarry(p.a, p.b)).toBe(false);
        } else {
          expect(p.answer).toBe(p.a - p.b);
          expect(p.a).toBeLessThanOrEqual(spec.max);
          expect(p.b).toBeLessThan(p.a);
          if (spec.carry === "required") expect(hasBorrow(p.a, p.b)).toBe(true);
          if (spec.carry === "none") expect(hasBorrow(p.a, p.b)).toBe(false);
        }
      }),
    );
  });
});

describe("generateMath", () => {
  it("produces valid items whose answer matches the problem", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const [item] = generateMath({ skillId, tier, difficulty, count: 1, seed });
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        expect(item.tier).toBe(tier);
        expect(item.skillId).toBe(skillId);
        expect(item.difficulty).toBe(difficulty);
      }),
    );
  });

  it("uses picture multiple-choice for Mầm and number input otherwise", () => {
    const [mam] = generateMath({ skillId: "math.add", tier: "mam", difficulty: 1, count: 1, seed: 1 });
    expect(mam.minigame).toBe("multiple-choice");
    const mc = mam.payload as MultipleChoicePayload;
    expect(mc.visuals?.length).toBeGreaterThan(0);
    for (const c of mc.choices) expect(c.asset).toBeDefined();

    const [choi] = generateMath({ skillId: "math.sub", tier: "choi", difficulty: 3, count: 1, seed: 1 });
    expect(choi.minigame).toBe("number-input");
  });

  it("the correct Mầm choice shows the answer", () => {
    fc.assert(
      fc.property(diffArb, skillArb, fc.integer(), (difficulty, skillId, seed) => {
        const rng = mulberry32(seed);
        const p = generateProblem(MATH_SKILL_OPS[skillId], PROBLEM_SPECS.mam[difficulty], rng);
        const item = problemToItem(skillId, "mam", difficulty, p, rng);
        const mc = item.payload as MultipleChoicePayload;
        const correct = mc.choices.find((c) => c.id === mc.answerId)!;
        expect(correct.text).toBe(String(p.answer));
        expect(correct.count).toBe(p.answer);
      }),
    );
  });

  it("never tags the correct answer as an error", () => {
    fc.assert(
      fc.property(fc.constantFrom<Tier>("choi", "tan"), diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const [item] = generateMath({ skillId, tier, difficulty, count: 1, seed });
        const payload = item.payload as NumberInputPayload;
        for (const t of payload.errorTags ?? []) expect(t.value).not.toBe(payload.answer);
      }),
    );
  });

  it("tags the forgot-carry mistake", () => {
    const [item] = generateMath({ skillId: "math.add", tier: "choi", difficulty: 2, count: 1, seed: 3 });
    const payload = item.payload as NumberInputPayload;
    expect(payload.errorTags?.map((t) => t.tag)).toContain("add.forgot-carry");
  });

  it("writes word problems at Tán difficulty 4–5", () => {
    const [item] = generateMath({ skillId: "math.add", tier: "tan", difficulty: 4, count: 1, seed: 1 });
    expect((item.payload as NumberInputPayload).expression).toBeUndefined();
    expect(item.prompt.length).toBeGreaterThan(30);
  });

  it("is deterministic per seed and returns `count` items", () => {
    const req = { skillId: "math.add", tier: "choi" as const, difficulty: 3 as const, count: 4, seed: 99 };
    expect(generateMath(req)).toEqual(generateMath(req));
    expect(generateMath(req)).toHaveLength(4);
  });

  it("throws for unknown skills", () => {
    expect(() => generateMath({ skillId: "math.div", tier: "tan", difficulty: 1, count: 1, seed: 1 })).toThrow();
  });
});
```

- [ ] **Step 6: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/subjects/math/generator.test.ts`
Expected: FAIL — không tìm thấy module `./generator`.

- [ ] **Step 7: Cài đặt `generator.ts`**

`src/subjects/math/generator.ts`:
```ts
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

export function generateMath(req: GenerateRequest): Item[] {
  const op = MATH_SKILL_OPS[req.skillId];
  if (!op) throw new Error(`Unknown math skill: ${req.skillId}`);
  const rng = mulberry32(req.seed);
  const s = PROBLEM_SPECS[req.tier][req.difficulty];
  return Array.from({ length: req.count }, () =>
    problemToItem(req.skillId, req.tier, req.difficulty, generateProblem(op, s, rng), rng),
  );
}
```

- [ ] **Step 8: Cài đặt `index.ts`**

`src/subjects/math/index.ts`:
```ts
import type { SubjectModule } from "../../content/types";
import { generateMath } from "./generator";

export const mathSubject: SubjectModule = {
  id: "math",
  island: {
    id: "so-hoc",
    name: "Đảo Số Học",
    icon: "island-math",
    color: "#f59e0b",
    mapPosition: { x: 22, y: 60 },
  },
  skills: [
    { id: "math.add", name: "Phép cộng", gdptRef: "GDPT 2018 – Toán tiểu học: phép cộng", tiers: ["mam", "choi", "tan"] },
    { id: "math.sub", name: "Phép trừ", gdptRef: "GDPT 2018 – Toán tiểu học: phép trừ", tiers: ["mam", "choi", "tan"] },
  ],
  regions: [
    {
      id: "rung-cong-tru",
      islandId: "so-hoc",
      name: "Rừng Cộng Trừ",
      skills: ["math.add", "math.sub"],
      nodes: [
        { id: "rung-cong-tru.lesson", kind: "lesson", title: "Khám phá" },
        { id: "rung-cong-tru.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "rung-cong-tru.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "rung-cong-tru.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "rung-cong-tru.challenge", kind: "challenge", title: "Hộ Vệ Rừng" },
      ],
    },
  ],
  lessons: [],
  generate: generateMath,
};
```

- [ ] **Step 9: Chạy test**

Run: `npx vitest run src/subjects/math`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add src/subjects/math
git commit -m "feat(math): add addition/subtraction generator with error tagging"
```

---

### Task 9: Registry nội dung + kiểm tra toàn bộ nội dung

**Files:**
- Create: `src/content/registry.ts`
- Test: `src/content/registry.test.ts`

**Interfaces:**
- Consumes: `mathSubject` từ `src/subjects/math/index.ts`; `IslandSchema`, `RegionSchema`, `SkillSchema` từ `src/content/schema.ts`; `validateItem`, `validateLesson` từ `src/content/validate.ts`
- Produces: `SUBJECTS: readonly SubjectModule[]`, `findRegion(regionId: string): { subject: SubjectModule; region: Region } | null`

- [ ] **Step 1: Viết test thất bại**

`src/content/registry.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { findRegion, SUBJECTS } from "./registry";
import { IslandSchema, RegionSchema, SkillSchema } from "./schema";
import type { Difficulty, SubjectModule } from "./types";
import { validateItem, validateLesson } from "./validate";

const DIFFICULTIES: Difficulty[] = [1, 2, 3, 4, 5];

describe.each(SUBJECTS.map((s) => [s.id, s] as [string, SubjectModule]))("subject %s", (_id, subject) => {
  const skillIds = new Set(subject.skills.map((s) => s.id));

  it("has a valid island", () => {
    expect(IslandSchema.safeParse(subject.island).success).toBe(true);
  });

  it("has valid skills", () => {
    for (const skill of subject.skills) expect(SkillSchema.safeParse(skill).success).toBe(true);
  });

  it("has valid regions on its own island that use known skills", () => {
    for (const region of subject.regions) {
      expect(RegionSchema.safeParse(region).success).toBe(true);
      expect(region.islandId).toBe(subject.island.id);
      for (const s of region.skills) expect(skillIds).toContain(s);
    }
  });

  it("starts every region with a lesson and ends it with a challenge", () => {
    for (const region of subject.regions) {
      expect(region.nodes[0].kind).toBe("lesson");
      expect(region.nodes[region.nodes.length - 1].kind).toBe("challenge");
    }
  });

  it("has only valid bank items that use known skills", () => {
    for (const item of subject.items ?? []) {
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      expect(skillIds).toContain(item.skillId);
    }
  });

  it("has only valid lessons for known regions", () => {
    const regionIds = new Set(subject.regions.map((r) => r.id));
    for (const lesson of subject.lessons) {
      const r = validateLesson(lesson);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      expect(regionIds).toContain(lesson.regionId);
    }
  });

  it("generates valid items for every skill, tier and difficulty", () => {
    if (!subject.generate) return;
    for (const skill of subject.skills) {
      for (const tier of skill.tiers) {
        for (const difficulty of DIFFICULTIES) {
          const items = subject.generate({ skillId: skill.id, tier, difficulty, count: 20, seed: 1 });
          for (const item of items) {
            const r = validateItem(item);
            expect(r.ok, r.ok ? "" : r.error).toBe(true);
          }
        }
      }
    }
  });
});

describe("registry", () => {
  it("has globally unique skill, region and node ids", () => {
    const skills = SUBJECTS.flatMap((s) => s.skills.map((k) => k.id));
    const regions = SUBJECTS.flatMap((s) => s.regions.map((r) => r.id));
    const nodes = SUBJECTS.flatMap((s) => s.regions.flatMap((r) => r.nodes.map((n) => n.id)));
    expect(new Set(skills).size).toBe(skills.length);
    expect(new Set(regions).size).toBe(regions.length);
    expect(new Set(nodes).size).toBe(nodes.length);
  });

  it("finds a region with its subject", () => {
    const found = findRegion("rung-cong-tru");
    expect(found?.subject.id).toBe("math");
    expect(found?.region.name).toBe("Rừng Cộng Trừ");
    expect(findRegion("nope")).toBeNull();
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/content/registry.test.ts`
Expected: FAIL — không tìm thấy module `./registry`.

- [ ] **Step 3: Cài đặt**

`src/content/registry.ts`:
```ts
import { mathSubject } from "../subjects/math";
import type { Region, SubjectModule } from "./types";

/** Thêm môn mới: import module của môn và thêm vào danh sách này. */
export const SUBJECTS: readonly SubjectModule[] = [mathSubject];

export function findRegion(regionId: string): { subject: SubjectModule; region: Region } | null {
  for (const subject of SUBJECTS) {
    const region = subject.regions.find((r) => r.id === regionId);
    if (region) return { subject, region };
  }
  return null;
}
```

- [ ] **Step 4: Chạy test**

Run: `npm run validate:content`
Expected: PASS toàn bộ test trong `src/content`.

- [ ] **Step 5: Commit**

```bash
git add src/content/registry.ts src/content/registry.test.ts
git commit -m "feat(content): add subject registry with whole-content validation"
```

---

### Task 10: Lưu trữ — `ProgressRepo` (bộ nhớ + IndexedDB)

**Files:**
- Create: `src/platform/storage/model.ts`, `src/platform/storage/memoryRepo.ts`, `src/platform/storage/dexieRepo.ts`, `src/platform/storage/openRepo.ts`
- Test: `src/platform/storage/repoContract.ts`, `src/platform/storage/storage.test.ts`

**Interfaces:**
- Consumes: `Tier` từ `src/content/types.ts`; `CompanionSpecies` từ `src/core/companion.ts`; `SkillProgress` từ `src/core/skill.ts`; `FogState` từ `src/core/fog.ts`; `NodeResults` từ `src/core/progression.ts`
- Produces (`model.ts`):
  - `type Profile = { id: string; name: string; age: number; tier: Tier; companionSpecies: CompanionSpecies; accessories: string[]; equippedAccessory: string | null; shells: number; createdAt: number }`
  - `type ProfileProgress = { profileId: string; nodes: NodeResults; skills: Record<string, SkillProgress>; regions: Record<string, FogState> }`
  - `type ProfileSettings = { dailyLimitMinutes: number | null }`, `DEFAULT_SETTINGS: ProfileSettings`
  - `emptyProgress(profileId: string): ProfileProgress`
  - `interface ProgressRepo { listProfiles(): Promise<Profile[]>; saveProfile(p: Profile): Promise<void>; deleteProfile(id: string): Promise<void>; getProgress(profileId: string): Promise<ProfileProgress>; saveProgress(p: ProfileProgress): Promise<void>; addPlaytime(profileId: string, date: string, seconds: number): Promise<void>; getPlaytime(profileId: string, date: string): Promise<number>; getSettings(profileId: string): Promise<ProfileSettings>; saveSettings(profileId: string, s: ProfileSettings): Promise<void> }`
- Produces: `class MemoryRepo implements ProgressRepo`, `class DexieRepo implements ProgressRepo` (constructor `(dbName: string)`, `open(): Promise<void>`), `openRepo(dbName?: string): Promise<{ repo: ProgressRepo; persistent: boolean }>`

- [ ] **Step 1: Viết bộ test hợp đồng và test thất bại**

`src/platform/storage/repoContract.ts`:
```ts
import { beforeEach, describe, expect, it } from "vitest";
import { emptyProgress, type Profile, type ProgressRepo } from "./model";

const profile = (id: string, createdAt: number): Profile => ({
  id,
  name: `Bé ${id}`,
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  accessories: [],
  equippedAccessory: null,
  shells: 0,
  createdAt,
});

/** Mọi cài đặt ProgressRepo phải qua cùng bộ test này. */
export function runRepoContract(name: string, makeRepo: () => ProgressRepo) {
  describe(`${name} ProgressRepo`, () => {
    let repo: ProgressRepo;
    beforeEach(() => {
      repo = makeRepo();
    });

    it("starts with no profiles", async () => {
      expect(await repo.listProfiles()).toEqual([]);
    });

    it("lists profiles oldest first and updates by id", async () => {
      await repo.saveProfile(profile("b", 2));
      await repo.saveProfile(profile("a", 1));
      await repo.saveProfile({ ...profile("b", 2), shells: 10 });
      const list = await repo.listProfiles();
      expect(list.map((p) => p.id)).toEqual(["a", "b"]);
      expect(list[1].shells).toBe(10);
    });

    it("returns empty progress for a new profile", async () => {
      expect(await repo.getProgress("a")).toEqual(emptyProgress("a"));
    });

    it("round-trips progress without sharing references", async () => {
      const progress = {
        profileId: "a",
        nodes: { "r.lesson": { completed: true, stars: 0 as const } },
        skills: { "math.add": { mastery: 20, difficulty: 2 as const, correctStreak: 1, wrongStreak: 0 } },
        regions: { r: { intervalDays: 2, nextReviewAt: 123 } },
      };
      await repo.saveProgress(progress);
      progress.nodes["r.lesson"].completed = false;
      const loaded = await repo.getProgress("a");
      expect(loaded.nodes["r.lesson"].completed).toBe(true);
      expect(loaded.skills["math.add"].mastery).toBe(20);
      expect(loaded.regions.r.intervalDays).toBe(2);
    });

    it("accumulates playtime per profile and day", async () => {
      await repo.addPlaytime("a", "2026-01-01", 30);
      await repo.addPlaytime("a", "2026-01-01", 45);
      await repo.addPlaytime("a", "2026-01-02", 10);
      expect(await repo.getPlaytime("a", "2026-01-01")).toBe(75);
      expect(await repo.getPlaytime("a", "2026-01-02")).toBe(10);
      expect(await repo.getPlaytime("b", "2026-01-01")).toBe(0);
    });

    it("defaults to no time limit and saves settings", async () => {
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: null });
      await repo.saveSettings("a", { dailyLimitMinutes: 30 });
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: 30 });
    });

    it("deletes a profile together with its progress, playtime and settings", async () => {
      await repo.saveProfile(profile("a", 1));
      await repo.saveProfile(profile("b", 2));
      await repo.saveProgress({ ...emptyProgress("a"), regions: { r: { intervalDays: 1, nextReviewAt: 1 } } });
      await repo.addPlaytime("a", "2026-01-01", 30);
      await repo.addPlaytime("b", "2026-01-01", 5);
      await repo.saveSettings("a", { dailyLimitMinutes: 30 });
      await repo.deleteProfile("a");
      expect((await repo.listProfiles()).map((p) => p.id)).toEqual(["b"]);
      expect(await repo.getProgress("a")).toEqual(emptyProgress("a"));
      expect(await repo.getPlaytime("a", "2026-01-01")).toBe(0);
      expect(await repo.getPlaytime("b", "2026-01-01")).toBe(5);
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: null });
    });
  });
}
```

`src/platform/storage/storage.test.ts`:
```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { DexieRepo } from "./dexieRepo";
import { MemoryRepo } from "./memoryRepo";
import { openRepo } from "./openRepo";
import { runRepoContract } from "./repoContract";

runRepoContract("Memory", () => new MemoryRepo());

let dbCounter = 0;
runRepoContract("Dexie", () => new DexieRepo(`test-db-${dbCounter++}`));

describe("openRepo", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses IndexedDB when available", async () => {
    const { repo, persistent } = await openRepo("open-test");
    expect(persistent).toBe(true);
    expect(repo).toBeInstanceOf(DexieRepo);
  });

  it("falls back to memory when IndexedDB cannot open", async () => {
    vi.spyOn(DexieRepo.prototype, "open").mockRejectedValue(new Error("blocked"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { repo, persistent } = await openRepo("blocked-test");
    expect(persistent).toBe(false);
    expect(repo).toBeInstanceOf(MemoryRepo);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/platform/storage`
Expected: FAIL — không tìm thấy module `./model`, `./dexieRepo`...

- [ ] **Step 3: Cài đặt `model.ts`**

`src/platform/storage/model.ts`:
```ts
import type { Tier } from "../../content/types";
import type { CompanionSpecies } from "../../core/companion";
import type { FogState } from "../../core/fog";
import type { NodeResults } from "../../core/progression";
import type { SkillProgress } from "../../core/skill";

export type Profile = {
  id: string;
  name: string;
  age: number;
  tier: Tier;
  companionSpecies: CompanionSpecies;
  accessories: string[];
  equippedAccessory: string | null;
  shells: number;
  createdAt: number;
};

export type ProfileProgress = {
  profileId: string;
  nodes: NodeResults;
  skills: Record<string, SkillProgress>;
  /** Trạng thái sương mù của các vùng đã chinh phục. */
  regions: Record<string, FogState>;
};

export type ProfileSettings = { dailyLimitMinutes: number | null };

export const DEFAULT_SETTINGS: ProfileSettings = { dailyLimitMinutes: null };

export function emptyProgress(profileId: string): ProfileProgress {
  return { profileId, nodes: {}, skills: {}, regions: {} };
}

/** Lớp lưu trữ. Mốc B sẽ có thêm bản đồng bộ server với cùng interface. */
export interface ProgressRepo {
  listProfiles(): Promise<Profile[]>;
  saveProfile(p: Profile): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  getProgress(profileId: string): Promise<ProfileProgress>;
  saveProgress(p: ProfileProgress): Promise<void>;
  addPlaytime(profileId: string, date: string, seconds: number): Promise<void>;
  getPlaytime(profileId: string, date: string): Promise<number>;
  getSettings(profileId: string): Promise<ProfileSettings>;
  saveSettings(profileId: string, s: ProfileSettings): Promise<void>;
}
```

- [ ] **Step 4: Cài đặt `memoryRepo.ts`**

`src/platform/storage/memoryRepo.ts`:
```ts
import {
  DEFAULT_SETTINGS,
  emptyProgress,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "./model";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const playtimeKey = (profileId: string, date: string) => `${profileId}|${date}`;

/** Lưu trong RAM — dùng khi IndexedDB không khả dụng và trong test. */
export class MemoryRepo implements ProgressRepo {
  private profiles = new Map<string, Profile>();
  private progress = new Map<string, ProfileProgress>();
  private playtime = new Map<string, number>();
  private settings = new Map<string, ProfileSettings>();

  async listProfiles() {
    return [...this.profiles.values()].sort((a, b) => a.createdAt - b.createdAt).map(clone);
  }

  async saveProfile(p: Profile) {
    this.profiles.set(p.id, clone(p));
  }

  async deleteProfile(id: string) {
    this.profiles.delete(id);
    this.progress.delete(id);
    this.settings.delete(id);
    for (const key of this.playtime.keys()) {
      if (key.startsWith(`${id}|`)) this.playtime.delete(key);
    }
  }

  async getProgress(profileId: string) {
    const p = this.progress.get(profileId);
    return p ? clone(p) : emptyProgress(profileId);
  }

  async saveProgress(p: ProfileProgress) {
    this.progress.set(p.profileId, clone(p));
  }

  async addPlaytime(profileId: string, date: string, seconds: number) {
    const key = playtimeKey(profileId, date);
    this.playtime.set(key, (this.playtime.get(key) ?? 0) + seconds);
  }

  async getPlaytime(profileId: string, date: string) {
    return this.playtime.get(playtimeKey(profileId, date)) ?? 0;
  }

  async getSettings(profileId: string) {
    return clone(this.settings.get(profileId) ?? DEFAULT_SETTINGS);
  }

  async saveSettings(profileId: string, s: ProfileSettings) {
    this.settings.set(profileId, clone(s));
  }
}
```

- [ ] **Step 5: Cài đặt `dexieRepo.ts`**

`src/platform/storage/dexieRepo.ts`:
```ts
import Dexie, { type Table } from "dexie";
import {
  DEFAULT_SETTINGS,
  emptyProgress,
  type Profile,
  type ProfileProgress,
  type ProfileSettings,
  type ProgressRepo,
} from "./model";

type PlaytimeRow = { key: string; profileId: string; date: string; seconds: number };
type SettingsRow = ProfileSettings & { profileId: string };

class GameDb extends Dexie {
  declare profiles: Table<Profile, string>;
  declare progress: Table<ProfileProgress, string>;
  declare playtime: Table<PlaytimeRow, string>;
  declare settings: Table<SettingsRow, string>;

  constructor(name: string) {
    super(name);
    // Đổi cấu trúc dữ liệu: thêm this.version(2)... kèm upgrade(), không sửa version(1).
    this.version(1).stores({
      profiles: "id",
      progress: "profileId",
      playtime: "key, profileId",
      settings: "profileId",
    });
  }
}

const playtimeKey = (profileId: string, date: string) => `${profileId}|${date}`;

export class DexieRepo implements ProgressRepo {
  private db: GameDb;

  constructor(dbName: string) {
    this.db = new GameDb(dbName);
  }

  async open() {
    await this.db.open();
  }

  async listProfiles() {
    const all = await this.db.profiles.toArray();
    return all.sort((a, b) => a.createdAt - b.createdAt);
  }

  async saveProfile(p: Profile) {
    await this.db.profiles.put(p);
  }

  async deleteProfile(id: string) {
    const { profiles, progress, playtime, settings } = this.db;
    await this.db.transaction("rw", [profiles, progress, playtime, settings], async () => {
      await profiles.delete(id);
      await progress.delete(id);
      await settings.delete(id);
      await playtime.where("profileId").equals(id).delete();
    });
  }

  async getProgress(profileId: string) {
    return (await this.db.progress.get(profileId)) ?? emptyProgress(profileId);
  }

  async saveProgress(p: ProfileProgress) {
    await this.db.progress.put(p);
  }

  async addPlaytime(profileId: string, date: string, seconds: number) {
    const key = playtimeKey(profileId, date);
    await this.db.transaction("rw", this.db.playtime, async () => {
      const row = await this.db.playtime.get(key);
      await this.db.playtime.put({ key, profileId, date, seconds: (row?.seconds ?? 0) + seconds });
    });
  }

  async getPlaytime(profileId: string, date: string) {
    return (await this.db.playtime.get(playtimeKey(profileId, date)))?.seconds ?? 0;
  }

  async getSettings(profileId: string) {
    const row = await this.db.settings.get(profileId);
    return row ? { dailyLimitMinutes: row.dailyLimitMinutes } : { ...DEFAULT_SETTINGS };
  }

  async saveSettings(profileId: string, s: ProfileSettings) {
    await this.db.settings.put({ profileId, ...s });
  }
}
```

- [ ] **Step 6: Cài đặt `openRepo.ts`**

`src/platform/storage/openRepo.ts`:
```ts
import { DexieRepo } from "./dexieRepo";
import { MemoryRepo } from "./memoryRepo";
import type { ProgressRepo } from "./model";

/** Mở IndexedDB; nếu không được (vd. trình duyệt riêng tư) thì dùng bộ nhớ tạm. */
export async function openRepo(
  dbName = "quan-dao-tri-thuc",
): Promise<{ repo: ProgressRepo; persistent: boolean }> {
  try {
    const repo = new DexieRepo(dbName);
    await repo.open();
    return { repo, persistent: true };
  } catch (err) {
    console.warn("IndexedDB unavailable, progress will not be saved", err);
    return { repo: new MemoryRepo(), persistent: false };
  }
}
```

- [ ] **Step 7: Chạy test**

Run: `npx vitest run src/platform/storage`
Expected: PASS (7 test hợp đồng × 2 cài đặt + 2 test openRepo).

- [ ] **Step 8: Chạy toàn bộ kiểm tra**

Run: `npm run typecheck && npm test && npm run build`
Expected: typecheck sạch, toàn bộ test PASS, build thành công.

- [ ] **Step 9: Commit**

```bash
git add src/platform
git commit -m "feat(platform): add ProgressRepo with IndexedDB and memory fallback"
```
