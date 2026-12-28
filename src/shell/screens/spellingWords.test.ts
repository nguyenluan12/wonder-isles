import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../../content/registry";
import { SPELL_SHEET_WORDS, spellingWords } from "./spellingWords";

describe("printable spelling sheet", () => {
  it("picks distinct spelling words from the item banks for the child's tier and language", () => {
    for (const tier of ["choi", "tan"] as const) {
      for (const lang of ["vi", "en"] as const) {
        const words = spellingWords(SUBJECTS, tier, lang, 1);
        expect(words.length, `${tier} ${lang}`).toBe(SPELL_SHEET_WORDS);
        expect(new Set(words.map((w) => w.word)).size).toBe(words.length);
        for (const w of words) {
          expect(w.word).toBe(w.letters.join(""));
          expect(w.asset).toBeTruthy();
          expect(w.tiles.slice().sort()).toEqual([...w.letters, ...w.distractors].sort());
        }
      }
    }
    expect(spellingWords(SUBJECTS, "choi", "en", 1).every((w) => /^[a-z]+$/.test(w.word))).toBe(true);
  });

  it("changes with the seed and has nothing for Mầm", () => {
    const a = spellingWords(SUBJECTS, "choi", "en", 1).map((w) => w.word).join();
    const b = spellingWords(SUBJECTS, "choi", "en", 2).map((w) => w.word).join();
    expect(a).not.toBe(b);
    expect(spellingWords(SUBJECTS, "mam", "vi", 1)).toEqual([]);
  });
});
