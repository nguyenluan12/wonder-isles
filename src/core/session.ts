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
  /** Số câu đúng ngay lần đầu liên tiếp trong lượt này (chỉ để cổ vũ, không ảnh hưởng điểm). */
  combo: number;
  /** Câu sai ở lần thử đầu (chỉ bài luyện tập, tối đa REVIEW_MAX) — ôn lại cuối bài, không tính điểm. */
  missed: Item[];
  /** Kết quả lần thử đầu của từng câu (id câu → đúng?). */
  firstTries: Record<string, boolean>;
};

export const REVIEW_MAX = 3;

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
  /** Kết quả lần thử đầu của từng câu (id câu → đúng?). */
  firstTries?: Record<string, boolean>;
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
    combo: 0,
    missed: [],
    firstTries: {},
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
  const firstTries = firstTry ? { ...state.firstTries, [state.current.id]: result.correct } : state.firstTries;

  if (!result.correct) {
    const remember = firstTry && state.kind === "practice" && state.missed.length < REVIEW_MAX;
    return {
      ...state,
      missed: remember ? [...state.missed, state.current] : state.missed,
      skills,
      errorTags,
      firstTryTotal,
      firstTryCorrect,
      firstTries,
      attemptedCurrent: true,
      hintLevel: Math.min(3, state.hintLevel + 1) as HintLevel,
      lastEvent: state.kind === "challenge" ? "boss-shield" : "wrong",
      combo: 0,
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
    firstTries,
    bossHp,
    current: null,
    attemptedCurrent: false,
    hintLevel: 0,
    lastEvent: hitsBoss ? "boss-hit" : "correct",
    combo: firstTry ? state.combo + 1 : state.combo,
  };

  const bossDown = state.kind === "challenge" && bossHp === 0;
  if (bossDown || advanced.itemsUsed >= maxItems(state.kind)) return { ...advanced, done: true };
  return draw(advanced, source);
}

/** Số câu liên tiếp (tính từ câu mới nhất) bé sai ở lần thử đầu — để thú hỏi han khi bé gặp khó, không ảnh hưởng điểm. */
export function missStreak(state: SessionState): number {
  const tries = Object.values(state.firstTries);
  let n = 0;
  for (let i = tries.length - 1; i >= 0 && !tries[i]; i--) n++;
  return n;
}

/** Bỏ qua câu hiện tại (vd. plugin lỗi) — không tính điểm, không trừ máu Hộ Vệ. */
export function skip(state: SessionState, source: ItemSource): SessionState {
  if (state.done || !state.current) return state;
  const advanced: SessionState = {
    ...state,
    current: null,
    attemptedCurrent: false,
    hintLevel: 0,
    lastEvent: null,
  };
  if (advanced.itemsUsed >= maxItems(state.kind)) return { ...advanced, done: true };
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
    firstTries: state.firstTries,
  };
}
