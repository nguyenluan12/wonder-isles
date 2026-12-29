import { describe, expect, it } from "vitest";
import { placeTone, stripTone, TONES, toneGlyph, toneOf } from "./tones";

describe("Vietnamese tone marks", () => {
  it("strips and reads the tone of a syllable", () => {
    expect(stripTone("cá")).toBe("ca");
    expect(stripTone("thuyền")).toBe("thuyên");
    expect(toneOf("cá")).toBe("sac");
    expect(toneOf("gà")).toBe("huyen");
    expect(toneOf("thỏ")).toBe("hoi");
    expect(toneOf("sữa")).toBe("nga");
    expect(toneOf("chuột")).toBe("nang");
    expect(toneOf("voi")).toBe("none");
    expect(TONES).toEqual(["none", "sac", "huyen", "hoi", "nga", "nang"]);
    expect(TONES.map(toneGlyph).join(" ")).toBe("a á à ả ã ạ");
  });

  it("puts the mark on the right vowel", () => {
    expect(placeTone("ca", "sac")).toBe("cá");
    expect(placeTone("meo", "huyen")).toBe("mèo");
    expect(placeTone("chuôt", "nang")).toBe("chuột");
    expect(placeTone("sưa", "nga")).toBe("sữa");
    expect(placeTone("thuyên", "huyen")).toBe("thuyền");
    expect(placeTone("hương", "sac")).toBe("hướng");
    expect(placeTone("qua", "hoi")).toBe("quả");
    expect(placeTone("gio", "sac")).toBe("gió");
    expect(placeTone("mua", "huyen")).toBe("mùa");
    expect(placeTone("bương", "nang")).toBe("bượng");
    expect(placeTone("ngoan", "nga")).toBe("ngoãn");
    expect(placeTone("khoe", "hoi")).toBe("khoẻ");
    expect(placeTone("voi", "none")).toBe("voi");
  });

  it("round-trips every syllable it places", () => {
    for (const word of ["cá", "gà", "thỏ", "sữa", "chuột", "mèo", "quả", "hướng", "nhện", "bưởi", "rổ", "lửa", "ngựa", "khế"]) {
      expect(placeTone(stripTone(word), toneOf(word))).toBe(word);
    }
  });
});
