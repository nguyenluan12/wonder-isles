/**
 * Phiếu ghép chữ in được: lấy các câu "Ghép chữ" (`spell-word`) trong ngân hàng câu theo dải tuổi và thứ tiếng.
 * Thuần — test ở spellingWords.test.ts. Cần ngân hàng câu đã nạp (`loadItemBanks`).
 */
import type { SpellWordPayload, SubjectModule, Tier } from "../../content/types";
import { mulberry32, shuffle } from "../../lib/random";

export const SPELL_SHEET_WORDS = 8;

export type SpellingWord = { word: string; letters: string[]; distractors: string[]; asset: string; tiles: string[] };

export function spellingWords(subjects: readonly SubjectModule[], tier: Tier, lang: "vi" | "en", seed: number): SpellingWord[] {
  const seen = new Set<string>();
  const words: SpellingWord[] = [];
  for (const s of subjects) {
    for (const item of s.items ?? []) {
      if (item.minigame !== "spell-word" || item.tier !== tier) continue;
      const p = item.payload as SpellWordPayload;
      if ((p.lang === "en-US") !== (lang === "en") || !p.asset) continue;
      const word = p.letters.join("");
      if (seen.has(word)) continue;
      seen.add(word);
      const distractors = p.distractors ?? [];
      words.push({ word, letters: p.letters, distractors, asset: p.asset, tiles: [...p.letters, ...distractors].sort((a, b) => a.localeCompare(b, lang)) });
    }
  }
  return shuffle(mulberry32(seed ^ 0x7370656c), words).slice(0, SPELL_SHEET_WORDS);
}
