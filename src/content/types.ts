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
  MemoryFlipPayloadSchema,
  MagnetLabPayloadSchema,
  LightLabPayloadSchema,
  ConnectDotsPayloadSchema,
  SoundLabPayloadSchema,
  SpotHazardPayloadSchema,
  RulerReadPayloadSchema,
  ThermometerReadPayloadSchema,
  PatternNextPayloadSchema,
  ClockSetPayloadSchema,
  MoneyPayPayloadSchema,
  TapCountPayloadSchema,
  TraceLetterPayloadSchema,
  NumberLinePayloadSchema,
  SpellWordPayloadSchema,
  CircuitLabPayloadSchema,
  FractionShadePayloadSchema,
  PickAllPayloadSchema,
  BalanceScalePayloadSchema,
  BalanceWeighPayloadSchema,
  ShapeBuildPayloadSchema,
  SafePathPayloadSchema,
  HundredChartPayloadSchema,
  BodyMapPayloadSchema,
  MeltLabPayloadSchema,
  PlaceItPayloadSchema,
  ToneMarkPayloadSchema,
  PictureGraphPayloadSchema,
  AreaGridPayloadSchema,
  ShadowLabPayloadSchema,
  CompassMapPayloadSchema,
  CalendarReadPayloadSchema,
  ShareEqualPayloadSchema,
  SizeOrderPayloadSchema,
  SpotDifferencePayloadSchema,
  CodePathPayloadSchema,
  WordSearchPayloadSchema,
  TenFramePayloadSchema,
  GridCopyPayloadSchema,
  PunctuatePayloadSchema,
  AbsorbLabPayloadSchema,
  ClapSyllablesPayloadSchema,
  PaintItPayloadSchema,
  FloatSinkPayloadSchema,
  ListenChoosePayloadSchema,
  MultipleChoicePayloadSchema,
  NumberInputPayloadSchema,
  OrderSequencePayloadSchema,
  SortBinsPayloadSchema,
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
export type MemoryFlipPayload = z.infer<typeof MemoryFlipPayloadSchema>;
export type MagnetLabPayload = z.infer<typeof MagnetLabPayloadSchema>;
export type LightLabPayload = z.infer<typeof LightLabPayloadSchema>;
export type ConnectDotsPayload = z.infer<typeof ConnectDotsPayloadSchema>;
export type SoundLabPayload = z.infer<typeof SoundLabPayloadSchema>;
export type SpotHazardPayload = z.infer<typeof SpotHazardPayloadSchema>;
export type RulerReadPayload = z.infer<typeof RulerReadPayloadSchema>;
export type ThermometerReadPayload = z.infer<typeof ThermometerReadPayloadSchema>;
export type PatternNextPayload = z.infer<typeof PatternNextPayloadSchema>;
export type ClockSetPayload = z.infer<typeof ClockSetPayloadSchema>;
export type MoneyPayPayload = z.infer<typeof MoneyPayPayloadSchema>;
export type TapCountPayload = z.infer<typeof TapCountPayloadSchema>;
export type TraceLetterPayload = z.infer<typeof TraceLetterPayloadSchema>;
export type NumberLinePayload = z.infer<typeof NumberLinePayloadSchema>;
export type SpellWordPayload = z.infer<typeof SpellWordPayloadSchema>;
export type CircuitLabPayload = z.infer<typeof CircuitLabPayloadSchema>;
export type FractionShadePayload = z.infer<typeof FractionShadePayloadSchema>;
export type PickAllPayload = z.infer<typeof PickAllPayloadSchema>;
export type BalanceScalePayload = z.infer<typeof BalanceScalePayloadSchema>;
export type BalanceWeighPayload = z.infer<typeof BalanceWeighPayloadSchema>;
export type ShapeBuildPayload = z.infer<typeof ShapeBuildPayloadSchema>;
export type SafePathPayload = z.infer<typeof SafePathPayloadSchema>;
export type HundredChartPayload = z.infer<typeof HundredChartPayloadSchema>;
export type BodyMapPayload = z.infer<typeof BodyMapPayloadSchema>;
export type MeltLabPayload = z.infer<typeof MeltLabPayloadSchema>;
export type PlaceItPayload = z.infer<typeof PlaceItPayloadSchema>;
export type ToneMarkPayload = z.infer<typeof ToneMarkPayloadSchema>;
export type PictureGraphPayload = z.infer<typeof PictureGraphPayloadSchema>;
export type AreaGridPayload = z.infer<typeof AreaGridPayloadSchema>;
export type ShadowLabPayload = z.infer<typeof ShadowLabPayloadSchema>;
export type CompassMapPayload = z.infer<typeof CompassMapPayloadSchema>;
export type CalendarReadPayload = z.infer<typeof CalendarReadPayloadSchema>;
export type ShareEqualPayload = z.infer<typeof ShareEqualPayloadSchema>;
export type SizeOrderPayload = z.infer<typeof SizeOrderPayloadSchema>;
export type SpotDifferencePayload = z.infer<typeof SpotDifferencePayloadSchema>;
export type CodePathPayload = z.infer<typeof CodePathPayloadSchema>;
export type WordSearchPayload = z.infer<typeof WordSearchPayloadSchema>;
export type TenFramePayload = z.infer<typeof TenFramePayloadSchema>;
export type GridCopyPayload = z.infer<typeof GridCopyPayloadSchema>;
export type PunctuatePayload = z.infer<typeof PunctuatePayloadSchema>;
export type AbsorbLabPayload = z.infer<typeof AbsorbLabPayloadSchema>;
export type ClapSyllablesPayload = z.infer<typeof ClapSyllablesPayloadSchema>;
export type PaintItPayload = z.infer<typeof PaintItPayloadSchema>;
export type OrderSequencePayload = z.infer<typeof OrderSequencePayloadSchema>;
export type ListenChoosePayload = z.infer<typeof ListenChoosePayloadSchema>;
export type FloatSinkPayload = z.infer<typeof FloatSinkPayloadSchema>;
export type SortBinsPayload = z.infer<typeof SortBinsPayloadSchema>;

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
  /** Ngân hàng câu hỏi biên soạn sẵn (với môn có `loadItems`: chỉ có sau `loadItemBanks()` — xem `content/bank.ts`). */
  items?: Item[];
  /** Tải ngân hàng câu (import động, để gói mở app nhẹ). */
  loadItems?: () => Promise<Item[]>;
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
