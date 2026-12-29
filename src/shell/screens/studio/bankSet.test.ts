import { describe, expect, it } from "vitest";
import { previewItem, questionProblem } from "../../../content/custom";
import { SUBJECTS } from "../../../content/registry";
import type { MultipleChoicePayload } from "../../../content/types";
import { bankQuestions, bankRegions } from "./bankSet";

describe("bankQuestions", () => {
  it("lists the regions whose ready-made multiple-choice questions can be copied, per band", () => {
    const regions = bankRegions(SUBJECTS, "choi").map((r) => r.region.id);
    expect(regions).toContain("vuon-thu");
    expect(regions).toContain("ho-chim-noi");
    expect(regions).not.toContain("rung-cong-tru");
  });

  it("copies picture questions as picture-only answers, keeping the right answer first and playable", () => {
    const qs = bankQuestions(SUBJECTS, "vuon-thu", "choi", 60, 1).filter((q) => (q.kind ?? "choice") === "choice").slice(0, 10);
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.prompt)).size).toBe(10);
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      const p = previewItem({ id: "x", ...q })!.payload as MultipleChoicePayload;
      expect(p.choices.length).toBe(q.answers.length);
    }
    const pictured = qs.find((q) => q.pictureOnly);
    expect(pictured?.answerImages?.every(Boolean)).toBe(true);
  });

  it("copies ordering, matching, flipping and sorting questions as order, pairs and groups — pictures kept", () => {
    const all = bankRegions(SUBJECTS, "choi").flatMap((r) => bankQuestions(SUBJECTS, r.region.id, "choi", 500, 1));
    const kinds = new Set(all.map((q) => q.kind ?? "choice"));
    for (const k of ["choice", "order", "pairs", "groups"]) expect(kinds, k).toContain(k);
    for (const q of all) expect(questionProblem({ id: "x", ...q }), q.prompt).toBeNull();
    const steps = all.find((q) => q.kind === "order")!;
    expect(previewItem({ id: "x", ...steps })!.minigame).toBe("order-sequence");
    const pictured = all.find((q) => q.kind === "pairs" && q.pairs!.some((p) => p.leftImage));
    expect(pictured).toBeDefined();
    expect(pictured!.pairs!.every((p) => p.left.trim() && p.right.trim())).toBe(true);
    const groups = all.find((q) => q.kind === "groups" && q.groups!.some((g) => g.images?.some(Boolean)));
    expect(groups).toBeDefined();
    // Tiếng Anh: các bước đọc bằng giọng Anh.
    const en = bankRegions(SUBJECTS, "tan").flatMap((r) => bankQuestions(SUBJECTS, r.region.id, "tan", 500, 1)).filter((q) => q.kind === "order" && q.lang === "en-US");
    expect(en.length).toBeGreaterThan(0);
  });

  it("copies tap-to-count questions as counting questions, counting aloud in English on the English island", () => {
    const qs = bankRegions(SUBJECTS, "mam").flatMap((r) => bankQuestions(SUBJECTS, r.region.id, "mam", 500, 1)).filter((q) => q.kind === "count");
    expect(qs.length).toBeGreaterThanOrEqual(6);
    const en = qs.find((q) => q.lang === "en-US")!;
    expect(en.image).toBeTruthy();
    const item = previewItem({ id: "x", ...en })!;
    expect(item.minigame).toBe("tap-count");
    expect(item.payload).toMatchObject({ lang: "en-US" });
  });

  it("copies spelling questions with their tiles, extra tiles and picture — in English on the English island", () => {
    const qs = bankRegions(SUBJECTS, "choi").flatMap((r) => bankQuestions(SUBJECTS, r.region.id, "choi", 500, 1)).filter((q) => q.kind === "spell");
    expect(qs.length).toBeGreaterThanOrEqual(10);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
    const en = qs.find((q) => q.lang === "en-US")!;
    expect(en.image).toBeTruthy();
    expect(previewItem({ id: "x", ...en })!.payload).toMatchObject({ lang: "en-US", say: en.spell!.letters.join("") });
  });

  it("copies pick-them-all questions as card words, keeping which are right and the scene picture", () => {
    const qs = (["mam", "choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))).filter((q) => q.kind === "pick");
    expect(qs.length).toBeGreaterThanOrEqual(30);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
    const rain = qs.find((q) => q.pick!.right.includes("Cái ô"))!;
    expect(rain).toMatchObject({ image: "rain", pick: { right: expect.arrayContaining(["Cái ô", "Đôi ủng"]), wrong: expect.arrayContaining(["Kính râm"]) } });
    expect(previewItem({ id: "x", ...rain })!.minigame).toBe("pick-all");
    // Đề tiếng Việt (thẻ tiếng Anh) giữ giọng Việt, vì giọng của câu tự soạn đọc cả đề.
    expect(qs.find((q) => q.pick!.right.includes("three"))!.lang).toBeUndefined();
  });

  it("copies sun-and-shadow and picture-graph questions", () => {
    const all = (["mam", "choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1)));
    const shadows = all.filter((q) => q.kind === "shadow");
    const graphs = all.filter((q) => q.kind === "graph");
    expect(shadows.length).toBeGreaterThanOrEqual(8);
    expect(shadows.some((q) => q.shadow!.ask === "sun")).toBe(true);
    expect(graphs.length).toBeGreaterThanOrEqual(5);
    expect(graphs.every((q) => q.graph!.rows.every((r) => r.image))).toBe(true);
    for (const q of [...shadows, ...graphs]) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.prompt).toBe(q.prompt);
    }
  });

  it("copies calendar and share-equally questions", () => {
    const all = (["mam", "choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1)));
    const cals = all.filter((q) => q.kind === "calendar");
    const shares = all.filter((q) => q.kind === "share");
    expect(cals.length).toBeGreaterThanOrEqual(3);
    expect(shares.length).toBeGreaterThanOrEqual(3);
    for (const q of [...cals, ...shares]) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.prompt).toBe(q.prompt);
    }
    expect(shares.every((q) => q.image && q.share!.name)).toBe(true);
  });

  it("copies village-map questions with each place's picture", () => {
    const qs = (["choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))).filter((q) => q.kind === "map");
    expect(qs.length).toBeGreaterThanOrEqual(15);
    expect(qs.some((q) => q.map!.ask.kind === "walk")).toBe(true);
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(q.map!.places.every((p) => p.image)).toBe(true);
    }
  });

  it("copies tone-mark questions with their pictures", () => {
    const qs = (["choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))).filter((q) => q.kind === "tone");
    expect(qs.length).toBeGreaterThanOrEqual(10);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
  });

  it("copies put-it-in-its-place questions, English ones staying English", () => {
    const qs = (["mam", "choi"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))).filter((q) => q.kind === "place");
    expect(qs.some((q) => q.lang === "en-US")).toBe(true);
    expect(qs.some((q) => !q.lang)).toBe(true);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
  });

  it("copies the guess-then-watch labs (float or sink, magnet, melt) with their picture", () => {
    const qs = (["mam", "choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))).filter((q) => q.kind === "lab");
    expect(new Set(qs.map((q) => q.lab!.lab))).toEqual(new Set(["float", "magnet", "melt", "light", "circuit", "absorb"]));
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(q.image).toBeTruthy();
    }
  });

  it("copies touch-your-body questions, English ones in English", () => {
    const qs = (["mam", "choi"] as const).flatMap((tier) => [...bankQuestions(SUBJECTS, "vuon-co-the", tier, 500, 1), ...bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 500, 1))]).filter((q) => q.kind === "body");
    expect(qs.length).toBeGreaterThanOrEqual(15);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
    const en = qs.find((q) => q.lang === "en-US")!;
    expect(previewItem({ id: "x", ...en })!.payload).toMatchObject({ lang: "en-US" });
  });

  it("copies safe-way maps, keeping where the way leads (school, hospital, park…)", () => {
    const qs = (["mam", "choi", "tan"] as const).flatMap((tier) => bankQuestions(SUBJECTS, "pho-an-toan", tier, 500, 1)).filter((q) => q.kind === "path");
    expect(qs.length).toBe(12);
    for (const q of qs) expect(questionProblem({ id: "x", ...q })).toBeNull();
    const hospital = qs.find((q) => q.prompt.includes("bệnh viện"))!;
    expect(previewItem({ id: "x", ...hospital })!.payload).toMatchObject({ goalAsset: "hospital" });
  });

  it("copies thermometer readings too, keeping the scale and a hint picture the studio knows", () => {
    const qs = bankQuestions(SUBJECTS, "vuon-nhiet-do", "tan", 40, 2);
    const thermo = qs.filter((q) => q.kind === "thermo");
    expect(thermo.length).toBeGreaterThan(2);
    for (const q of thermo) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.minigame).toBe("thermometer-read");
    }
    expect(thermo.some((q) => q.thermo!.context)).toBe(true);
  });

  it("copies clock questions as clock questions, keeping whether the child sets both hands", () => {
    const qs = bankQuestions(SUBJECTS, "lop-hoc-vui", "tan", 60, 3).filter((q) => q.kind === "clock");
    expect(qs.length).toBeGreaterThanOrEqual(3);
    for (const q of qs) {
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      expect(previewItem({ id: "x", ...q })!.payload).toMatchObject({ move: "both" });
    }
    expect(qs.some((q) => q.prompt.startsWith("Set the clock"))).toBe(true);
  });

  it("copies the newer games too: word searches, punctuation, water lab, ten frames and code-a-path maps", () => {
    const all = (["mam", "choi", "tan"] as const).flatMap((tier) => bankRegions(SUBJECTS, tier).flatMap((r) => bankQuestions(SUBJECTS, r.region.id, tier, 1000, 1)));
    const byKind = (k: string) => all.filter((q) => q.kind === k);
    for (const q of all) expect(questionProblem({ id: "x", ...q }), q.prompt).toBeNull();
    const words = byKind("words");
    expect(words.length).toBeGreaterThan(5);
    expect(words.some((q) => q.words!.list.includes("mèo"))).toBe(true);
    expect(words.some((q) => q.lang === "en-US" && q.words!.list.includes("cat"))).toBe(true);
    const punct = byKind("punct").map((q) => q.punct!.text);
    expect(punct).toContain("Em thích ăn cam, xoài và chuối.");
    expect(byKind("lab").some((q) => q.lab!.lab === "absorb" && q.lab!.name === "Miếng bọt biển" && q.lab!.yes)).toBe(true);
    expect(byKind("frame").some((q) => q.frame!.given === 9 && q.frame!.target === 12)).toBe(true);
    const code = byKind("code");
    expect(code.length).toBeGreaterThan(0);
    expect(previewItem({ id: "x", ...code[0]! })!.minigame).toBe("code-path");
    const size = byKind("size");
    expect(size.length).toBeGreaterThan(0);
    expect(size.some((q) => q.lang === "en-US")).toBe(true);
    const claps = byKind("clap").map((q) => q.clap!.text);
    expect(claps).toContain("quả bóng bay");
    expect(claps).toContain("el-e-phant");
    expect(byKind("paint").some((q) => q.paint!.things.some((x) => x.name === "bus" && x.color === "orange"))).toBe(true);
  });

  it("gives what there is when asking for more than the bank has", () => {
    const inBank = bankRegions(SUBJECTS, "mam").find((r) => r.region.id === "doi-am-thanh")!.count;
    expect(inBank).toBeLessThan(20);
    expect(bankQuestions(SUBJECTS, "doi-am-thanh", "mam", 20, 1)).toHaveLength(inBank);
  });

  it("keeps the reading passage of reading questions (Thư Viện Truyện)", () => {
    const qs = bankQuestions(SUBJECTS, "thu-vien-truyen", "tan", 40, 1).filter((q) => (q.kind ?? "choice") === "choice");
    expect(qs.length).toBeGreaterThanOrEqual(6);
    expect(qs.every((q) => q.passage && q.passage.length > 20)).toBe(true);
  });
});
