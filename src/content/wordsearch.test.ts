import { describe, expect, it } from "vitest";
import { mulberry32 } from "../lib/random";
import { buildWordSearch, cellsOf, letters, wordAt } from "./wordsearch";

describe("word search", () => {
  it("splits words into letters, keeping Vietnamese marks with their letter", () => {
    expect(letters("cat")).toEqual(["C", "A", "T"]);
    expect(letters("mèo")).toEqual(["M", "È", "O"]);
  });

  it("reads the word between two cells in a row or a column, either way round", () => {
    const grid = [["C", "A", "T"], ["O", "X", "Y"], ["W", "Z", "Q"]];
    expect(wordAt(grid, [0, 0], [0, 2])).toBe("CAT");
    expect(wordAt(grid, [0, 2], [0, 0])).toBe("TAC");
    expect(wordAt(grid, [0, 0], [2, 0])).toBe("COW");
    expect(wordAt(grid, [0, 0], [1, 1])).toBeNull();
    expect(cellsOf([0, 0], [2, 0])).toEqual([[0, 0], [1, 0], [2, 0]]);
  });

  it("hides every word across or down and fills the rest from the alphabet", () => {
    for (let seed = 0; seed < 100; seed++) {
      const ws = buildWordSearch(mulberry32(seed), ["cat", "dog", "fish"], 5, 5, "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
      expect(ws).not.toBeNull();
      expect(ws!.grid).toHaveLength(5);
      for (const w of ws!.words) {
        const end: [number, number] = w.dir === "r" ? [w.at[0], w.at[1] + letters(w.text).length - 1] : [w.at[0] + letters(w.text).length - 1, w.at[1]];
        expect(wordAt(ws!.grid, w.at, end)).toBe(letters(w.text).join(""));
      }
    }
  });
});
