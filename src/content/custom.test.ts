import { describe, expect, it } from "vitest";
import { isRegionUnlocked } from "../core/progression";
import { areaPrompt, BALANCE_THING, balancePrompt, BODY_PROMPT, buildCustomSubject, calendarPrompt, buildPrompt, chartPrompt, GRAPH_PROMPT, labPrompt, mapPrompt, PATH_PROMPT, PLACE_FALLBACK_ASSET, PLACE_PROMPT, shadowPrompt, sharePrompt, SIZE_SHUFFLES, sizePrompt, spotPrompt, CODE_PROMPT, CODE_SCHOOL_PROMPT, codeSteps, WORDS_PROMPT, framePrompt, COPY_PROMPT, PUNCT_PROMPT, splitPunct, clapParts, clapPrompt, paintPrompt, MIRROR_PROMPT, TONE_PROMPT, CUSTOM_KINDS, CUSTOM_MIN, KIND_GROUPS, PASSAGE_MAX, customSets, exportQuestions, mergeQuestions, parsePastedQuestions, parseQuestionsFile, parseSharedQuestions, previewItem, questionProblem, SAMPLE_SETS, walletFor, type CustomQuestion } from "./custom";
import type { MultipleChoicePayload } from "./types";
import { validateItem } from "./validate";

const q = (n: number): CustomQuestion => ({ id: `q${n}`, prompt: `Câu hỏi ${n}?`, answers: [`Đúng ${n}`, `Sai ${n}`, `Sai nữa ${n}`] });

describe("buildCustomSubject", () => {
  it("needs at least 6 questions", () => {
    expect(CUSTOM_MIN).toBe(6);
    expect(buildCustomSubject([1, 2, 3, 4, 5].map(q))).toBeNull();
  });

  it("builds one island with a practice-and-guardian region for every tier", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map(q))!;
    expect(s.island.name).toBe("Đảo Của Em");
    expect(s.regions[0].nodes.map((n) => n.kind)).toEqual(["practice", "practice", "practice", "challenge"]);
    expect(s.skills[0].tiers).toEqual(["mam", "choi", "tan"]);
    expect(s.items).toHaveLength(18);
  });

  it("turns each question into a valid multiple-choice item whose first answer is correct", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map(q))!;
    for (const item of s.items!) {
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      const p = item.payload as MultipleChoicePayload;
      expect(p.choices.find((c) => c.id === p.answerId)?.text).toMatch(/^Đúng/);
    }
  });

  it("shows the chosen picture above the question", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => ({ ...q(n), image: "cat" })))!;
    expect((s.items![0].payload as MultipleChoicePayload).visuals).toEqual([{ asset: "cat", count: 1 }]);
  });

  it("drops blank answers", () => {
    const s = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => ({ ...q(n), answers: [`Đúng ${n}`, " ", `Sai ${n}`, ""] })))!;
    expect((s.items![0].payload as MultipleChoicePayload).choices).toHaveLength(2);
  });
});

describe("question files", () => {
  it("round-trips questions through the export format", () => {
    const qs = [q(1), { ...q(2), image: "cat" }];
    const r = parseQuestionsFile(exportQuestions(qs));
    expect(r).toEqual({ ok: true, value: qs });
  });

  it("rejects files that are not question exports", () => {
    expect(parseQuestionsFile("not json").ok).toBe(false);
    expect(parseQuestionsFile(JSON.stringify({ format: "other", questions: [] })).ok).toBe(false);
    expect(parseQuestionsFile(JSON.stringify({ format: "qdtt-questions", version: 1, questions: [{ id: "x", prompt: "", answers: ["a"] }] })).ok).toBe(false);
  });

  it("merges imported questions without duplicating ids", () => {
    expect(mergeQuestions([q(1), q(2)], [q(2), q(3)]).map((x) => x.id)).toEqual(["q1", "q2", "q3"]);
  });
});

describe("question kinds", () => {
  const six = (extra: Partial<CustomQuestion>) => [1, 2, 3, 4, 5, 6].map((n) => ({ ...q(n), ...extra }));
  const first = (qs: CustomQuestion[]) => buildCustomSubject(qs)!.items![0];

  it("turns true/false statements into a fixed Đúng / Sai choice", () => {
    const item = first(six({ kind: "truefalse", answers: ["Sai"] }));
    const p = item.payload as MultipleChoicePayload;
    expect(item.minigame).toBe("multiple-choice");
    expect(p.choices.map((c) => c.text)).toEqual(["Đúng", "Sai"]);
    expect(p.choices.find((c) => c.id === p.answerId)?.text).toBe("Sai");
  });

  it("turns number questions into keypad items", () => {
    const item = first(six({ kind: "number", answers: ["12"] }));
    expect(item.minigame).toBe("number-input");
    expect(item.payload).toMatchObject({ answer: 12 });
  });

  it("turns ordering questions into order-sequence items", () => {
    const item = first(six({ kind: "order", answers: ["Thức dậy", "Đánh răng", "Ăn sáng"] }));
    expect(item.minigame).toBe("order-sequence");
    expect(item.payload).toEqual({ tokens: ["Thức dậy", "Đánh răng", "Ăn sáng"], lang: "vi-VN" });
  });

  it("turns pair questions into matching items", () => {
    const pairs = [{ left: "mèo", right: "cat" }, { left: "chó", right: "dog" }];
    const item = first(six({ kind: "pairs", answers: [], pairs }));
    expect(item.minigame).toBe("drag-match");
    expect(item.payload).toEqual({ pairs: [{ left: { text: "mèo" }, right: { text: "cat" } }, { left: { text: "chó" }, right: { text: "dog" } }] });
  });

  it("shows a picture on a pair card when it has one", () => {
    const pairs = [{ left: "mèo", right: "cat", leftImage: "cat" }, { left: "chó", right: "dog", leftImage: "dog" }];
    const item = first(six({ kind: "pairs", answers: [], pairs }));
    expect(item.payload).toEqual({ pairs: [{ left: { text: "mèo", asset: "cat" }, right: { text: "cat" } }, { left: { text: "chó", asset: "dog" }, right: { text: "dog" } }] });
    const file = parseQuestionsFile(exportQuestions([{ id: "p", prompt: "Nối", answers: [], kind: "pairs", pairs }]));
    expect(file.ok && file.value[0].pairs).toEqual(pairs);
  });

  it("produces only valid items, and skips broken questions", () => {
    const qs: CustomQuestion[] = [
      ...six({}),
      { id: "n", prompt: "Bao nhiêu?", answers: ["mười"], kind: "number" },
      { id: "o", prompt: "Xếp", answers: ["một"], kind: "order" },
      { id: "p", prompt: "Nối", answers: [], kind: "pairs", pairs: [{ left: "a", right: "" }, { left: "b", right: "c" }] },
    ];
    expect(questionProblem(qs[6])).toBe("number");
    expect(questionProblem(qs[7])).toBe("order");
    expect(questionProblem(qs[8])).toBe("pairs");
    expect(questionProblem(qs[0])).toBeNull();
    const s = buildCustomSubject(qs)!;
    expect(s.items).toHaveLength(18);
    for (const item of s.items!) {
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
    }
  });
});

describe("question sets", () => {
  const inSet = (n: number, setId: string, setName: string): CustomQuestion => ({ ...q(n), id: `${setId}-${n}`, setId, setName });

  it("groups questions into sets in the order they first appear; unnamed questions form the parents' set", () => {
    const qs = [inSet(1, "s1", "Toán lớp 1"), q(2), inSet(3, "s1", "Toán lớp 1")];
    expect(customSets(qs).map((s) => [s.id, s.name, s.regionId, s.questions.length])).toEqual([
      ["s1", "Toán lớp 1", "bo-de-s1", 2],
      ["", "Bộ câu hỏi của bố mẹ", "bo-cau-hoi", 1],
    ]);
  });

  it("makes one open region per set with at least 6 playable questions, each drawing only its own questions", () => {
    const qs = [...[1, 2, 3, 4, 5, 6].map((n) => inSet(n, "s1", "Toán lớp 1")), ...[1, 2, 3].map((n) => inSet(n, "s2", "Tiếng Việt")), ...[1, 2, 3, 4, 5, 6].map(q)];
    const s = buildCustomSubject(qs)!;
    expect(s.regions.map((r) => [r.id, r.name, r.open])).toEqual([
      ["bo-de-s1", "Toán lớp 1", true],
      ["bo-cau-hoi", "Bộ câu hỏi của bố mẹ", true],
    ]);
    expect(s.regions[0].nodes[3]).toMatchObject({ id: "bo-de-s1.challenge", title: "Hộ Vệ Toán lớp 1" });
    const skill = s.regions[0].skills[0];
    expect(s.items!.filter((i) => i.skillId === skill).every((i) => i.id.includes(":s1-"))).toBe(true);
    expect(s.regions[1].skills).toEqual(["custom.quiz"]);
  });

  it("keeps every custom region unlocked", () => {
    const qs = [...[1, 2, 3, 4, 5, 6].map((n) => inSet(n, "s1", "A")), ...[1, 2, 3, 4, 5, 6].map((n) => inSet(n, "s2", "B"))];
    const s = buildCustomSubject(qs)!;
    expect(isRegionUnlocked(s.regions, "bo-de-s2", {})).toBe(true);
  });
});

describe("pasting questions", () => {
  it("reads one question per line, separated by | or tabs (pasted from Excel)", () => {
    const r = parsePastedQuestions(
      ["# dòng ghi chú", "Thủ đô Việt Nam? | Hà Nội | Huế | Đà Nẵng", "Cá sống dưới nước. | Đúng", "5 + 7 = ? | = 12", "Xếp từ bé đến lớn | 1 -> 5 -> 9", "Nối từ | mèo = cat | chó = dog", "Mặt Trời\tNóng\tLạnh", ""].join("\n"),
    );
    expect(r.errors).toEqual([]);
    expect(r.questions.map((x) => [x.kind, x.prompt, x.answers, x.pairs])).toEqual([
      ["choice", "Thủ đô Việt Nam?", ["Hà Nội", "Huế", "Đà Nẵng"], undefined],
      ["truefalse", "Cá sống dưới nước.", ["Đúng"], undefined],
      ["number", "5 + 7 = ?", ["12"], undefined],
      ["order", "Xếp từ bé đến lớn", ["1", "5", "9"], undefined],
      ["pairs", "Nối từ", [], [{ left: "mèo", right: "cat" }, { left: "chó", right: "dog" }]],
      ["choice", "Mặt Trời", ["Nóng", "Lạnh"], undefined],
    ]);
    expect(new Set(r.questions.map((x) => x.id)).size).toBe(6);
  });

  it("reports the lines it cannot read", () => {
    const r = parsePastedQuestions("Chỉ có câu hỏi\nĐúng không? | \nSố mấy? | = mười");
    expect(r.questions).toHaveLength(0);
    expect(r.errors.map((e) => e.line)).toEqual([1, 2, 3]);
  });
});

describe("question files v2", () => {
  it("round-trips kinds and sets, and still reads version 1 files", () => {
    const qs: CustomQuestion[] = [{ id: "a", prompt: "Nối", answers: [], kind: "pairs", pairs: [{ left: "1", right: "một" }, { left: "2", right: "hai" }], setId: "s", setName: "Số" }];
    expect(parseQuestionsFile(exportQuestions(qs))).toEqual({ ok: true, value: qs });
    expect(parseQuestionsFile(JSON.stringify({ format: "qdtt-questions", version: 1, questions: [q(1)] }))).toEqual({ ok: true, value: [q(1)] });
  });

  it("has ready-made sample sets that are all playable", () => {
    expect(SAMPLE_SETS.length).toBeGreaterThanOrEqual(2);
    for (const set of SAMPLE_SETS) {
      expect(set.questions.length).toBeGreaterThanOrEqual(CUSTOM_MIN);
      expect(set.questions.every((x) => questionProblem(x) === null)).toBe(true);
    }
  });

  it("shows off every kind of question somewhere in the sample sets", () => {
    const kinds = new Set(SAMPLE_SETS.flatMap((set) => set.questions.map((x) => x.kind ?? "choice")));
    expect([...CUSTOM_KINDS].filter((k) => !kinds.has(k))).toEqual([]);
  });
});

describe("picture answers", () => {
  const cat: CustomQuestion = {
    id: "p1",
    kind: "choice",
    prompt: "Hình nào là 'cat'?",
    answers: ["con mèo", "con chó", "con cá"],
    answerImages: ["cat", "dog", "fish"],
    pictureOnly: true,
  };

  it("shows a picture on each answer; picture-only hides the words so the picture is the answer", () => {
    const item = previewItem(cat)!;
    expect(validateItem(item).ok).toBe(true);
    const p = item.payload as MultipleChoicePayload;
    const right = p.choices.find((c) => c.id === p.answerId)!;
    expect(right).toEqual({ id: "a0", asset: "cat" });
    expect(p.choices.every((c) => c.asset && !c.text)).toBe(true);

    const withWords = previewItem({ ...cat, pictureOnly: false })!.payload as MultipleChoicePayload;
    expect(withWords.choices.find((c) => c.id === "a0")).toEqual({ id: "a0", asset: "cat", text: "con mèo" });
  });

  it("keeps words for answers without a picture, even when picture-only is on", () => {
    const p = previewItem({ ...cat, answerImages: ["cat", null, "fish"] })!.payload as MultipleChoicePayload;
    expect(p.choices.find((c) => c.id === "a1")).toEqual({ id: "a1", text: "con chó" });
  });

  it("travels in question files", () => {
    const back = parseQuestionsFile(exportQuestions([cat]));
    expect(back.ok && back.value[0]).toMatchObject({ answerImages: ["cat", "dog", "fish"], pictureOnly: true });
  });
});

describe("sets shared with an online class", () => {
  it("accepts a teacher's questions and drops anything that is not a valid question", () => {
    const good = SAMPLE_SETS[0]!.questions;
    expect(parseSharedQuestions(good)).toEqual(good);
    expect(parseSharedQuestions([...good, { id: "bad", prompt: "" }, "nope", null])).toEqual(good);
    expect(parseSharedQuestions("not a list")).toEqual([]);
    expect(parseSharedQuestions(undefined)).toEqual([]);
  });
});

describe("reading passages", () => {
  const story = "Bé Na có một chú mèo tên là Mướp. Mướp thích nằm sưởi nắng bên cửa sổ.";
  const reading: CustomQuestion = { id: "r1", kind: "choice", prompt: "Chú mèo tên là gì?", answers: ["Mướp", "Mun", "Miu"], passage: story };

  it("shows the passage above a multiple-choice or true/false question", () => {
    const item = previewItem(reading)!;
    expect(validateItem(item).ok).toBe(true);
    expect((item.payload as MultipleChoicePayload).passage).toBe(story);
    const tf = previewItem({ id: "r2", kind: "truefalse", prompt: "Mướp thích nằm sưởi nắng.", answers: ["Đúng"], passage: story })!;
    expect((tf.payload as MultipleChoicePayload).passage).toBe(story);
  });

  it("ignores a blank passage and passages on kinds that cannot show one", () => {
    expect((previewItem({ ...reading, passage: "   " })!.payload as MultipleChoicePayload).passage).toBeUndefined();
    const number = previewItem({ id: "n", kind: "number", prompt: "Mướp có mấy chân?", answers: ["4"], passage: story })!;
    expect(number).not.toHaveProperty("passage");
  });

  it("puts the passage above ordering, pairing, sorting and pick-all questions too", () => {
    const order = previewItem({ id: "o", kind: "order", prompt: "Xếp theo truyện", answers: ["Mướp ngủ", "Mướp dậy"], passage: story, lang: "en-US" })!;
    expect(order).toMatchObject({ passage: story, passageLang: "en-US" });
    expect(validateItem(order).ok).toBe(true);
    const pick = previewItem({ id: "p", kind: "pick", prompt: "Chọn hết", answers: [], pick: { right: ["Mướp", "nắng"], wrong: ["mưa"] }, passage: story })!;
    expect(pick).toMatchObject({ passage: story, passageLang: "vi-VN" });
    const r = parsePastedQuestions(["> " + story, "Xếp theo truyện | Mướp ngủ -> Mướp dậy"].join("\n"));
    expect(r.questions[0]?.passage).toBe(story);
  });

  it("travels in question files and class sets, within the length limit", () => {
    const back = parseQuestionsFile(exportQuestions([reading]));
    expect(back.ok && back.value[0]?.passage).toBe(story);
    expect(parseSharedQuestions([reading])).toEqual([reading]);
    expect(parseSharedQuestions([{ ...reading, passage: "a".repeat(PASSAGE_MAX + 1) }])).toEqual([]);
  });

  it("reads a passage from a pasted line starting with > and gives it to the questions below", () => {
    const r = parsePastedQuestions(["> " + story, "Chú mèo tên là gì? | Mướp | Mun", "Mướp thích sưởi nắng. | Đúng", ">", "Câu không có đoạn văn | Có | Không"].join("\n"));
    expect(r.errors).toEqual([]);
    expect(r.questions.map((x) => x.passage)).toEqual([story, story, undefined]);
  });

  it("has a ready-made reading sample set", () => {
    expect(SAMPLE_SETS.some((set) => set.questions.filter((x) => x.passage).length >= CUSTOM_MIN)).toBe(true);
  });
});

describe("English questions", () => {
  const en: CustomQuestion = { id: "e1", kind: "choice", prompt: "What color is the dog?", answers: ["brown", "black"], passage: "Tom has a brown dog.", lang: "en-US" };

  it("are read aloud in English: the question, the passage and the words to put in order", () => {
    const item = previewItem(en)!;
    expect(item.promptLang).toBe("en-US");
    expect((item.payload as MultipleChoicePayload).passageLang).toBe("en-US");
    const order = previewItem({ id: "e2", kind: "order", prompt: "Make a sentence", answers: ["I", "like", "cats"], lang: "en-US" })!;
    expect(order.promptLang).toBe("en-US");
    expect(order.payload).toMatchObject({ lang: "en-US" });
    expect(previewItem(q(1))!.promptLang).toBe("vi-VN");
  });

  it("keep their language in question files and class sets", () => {
    const back = parseQuestionsFile(exportQuestions([en]));
    expect(back.ok && back.value[0]?.lang).toBe("en-US");
    expect(parseSharedQuestions([{ ...en, lang: "fr-FR" }])).toEqual([]);
  });

  it("can be pasted after a line @en (and @vi switches back)", () => {
    const r = parsePastedQuestions(["@en", "What is this? | a cat | a dog", "@vi", "Đây là gì? | con mèo | con chó"].join("\n"));
    expect(r.errors).toEqual([]);
    expect(r.questions.map((x) => x.lang)).toEqual(["en-US", undefined]);
  });
});

describe("sorting into groups", () => {
  const groups = [
    { name: "Dưới nước", items: ["cá", "tôm"] },
    { name: "Trên cạn", items: ["mèo", "chó", "gà"] },
  ];
  const sortQ = (n: number, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: `g${n}`, prompt: `Xếp con vật ${n}`, answers: [], kind: "groups", groups, ...extra });

  it("turns a group question into a valid sort-bins item: one bin per group, every card in its own group", () => {
    const item = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => sortQ(n)))!.items![0];
    expect(item.minigame).toBe("sort-bins");
    expect(item.payload).toEqual({
      bins: [{ id: "g0", label: "Dưới nước" }, { id: "g1", label: "Trên cạn" }],
      items: [
        { card: { text: "cá" }, bin: "g0" },
        { card: { text: "tôm" }, bin: "g0" },
        { card: { text: "mèo" }, bin: "g1" },
        { card: { text: "chó" }, bin: "g1" },
        { card: { text: "gà" }, bin: "g1" },
      ],
    });
    const r = validateItem(item);
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
  });

  it("needs 2–3 named groups, each with a card, 2–8 cards in all, and no card or group name twice", () => {
    expect(questionProblem(sortQ(1))).toBeNull();
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["a", "b"] }] }))).toBe("groups");
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["a"] }, { name: "", items: ["b"] }] }))).toBe("groups");
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["a"] }, { name: "Hai", items: [] }] }))).toBe("groups");
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["a"] }, { name: "một", items: ["b"] }] }))).toBe("groups");
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["a"] }, { name: "Hai", items: ["A"] }] }))).toBe("groups");
    expect(questionProblem(sortQ(1, { groups: [{ name: "Một", items: ["1", "2", "3", "4", "5"] }, { name: "Hai", items: ["6", "7", "8", "9"] }] }))).toBe("groups");
    const four = ["A", "B", "C", "D"].map((name) => ({ name, items: [name + "1"] }));
    expect(questionProblem(sortQ(1, { groups: four }))).toBe("groups");
  });

  it("reads `Câu hỏi | Nhóm: thẻ, thẻ | Nhóm: thẻ` from a pasted line, while times like 7:30 stay answers", () => {
    const r = parsePastedQuestions("Con nào sống ở đâu? | Dưới nước: cá, tôm | Trên cạn: mèo, chó, gà\nMấy giờ rồi? | 7:30 | 8:00");
    expect(r.errors).toEqual([]);
    expect(r.questions[0]).toMatchObject({ kind: "groups", prompt: "Con nào sống ở đâu?", answers: [], groups });
    expect(r.questions[1]).toMatchObject({ kind: "choice", answers: ["7:30", "8:00"] });
  });

  it("puts a picture on a card when the group has one for it, so children who cannot read can sort too", () => {
    const pictured = [
      { name: "Dưới nước", items: ["Con cá", "Con tôm"], images: ["fish", null] },
      { name: "Trên cạn", items: ["Con mèo", "Con gà"], images: ["cat", "chicken"] },
    ];
    const item = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => sortQ(n, { groups: pictured })))!.items![0];
    expect((item.payload as { items: unknown[] }).items).toEqual([
      { card: { text: "Con cá", asset: "fish" }, bin: "g0" },
      { card: { text: "Con tôm" }, bin: "g0" },
      { card: { text: "Con mèo", asset: "cat" }, bin: "g1" },
      { card: { text: "Con gà", asset: "chicken" }, bin: "g1" },
    ]);
    const file = parseQuestionsFile(exportQuestions([sortQ(1, { groups: pictured })]));
    expect(file.ok && file.value[0].groups).toEqual(pictured);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([sortQ(1)]));
    expect(file.ok && file.value[0].groups).toEqual(groups);
    expect(parseSharedQuestions([sortQ(2)])[0].groups).toEqual(groups);
  });
});

describe("reading a ruler", () => {
  const rulerQ = (n: number, ruler: CustomQuestion["ruler"] = { asset: "pencil", start: 2, length: 7 }): CustomQuestion => ({ id: `r${n}`, prompt: `Bút chì dài mấy xăng-ti-mét? ${n}`, answers: [], kind: "ruler", ruler });

  it("turns into a valid ruler-read item whose wrong answers include reading the end mark", () => {
    const item = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => rulerQ(n)))!.items![0];
    expect(item.minigame).toBe("ruler-read");
    const p = item.payload as { asset: string; label: string; start: number; length: number; choices: { id: string; text: string; errorTag?: string }[]; answerId: string };
    expect(p).toMatchObject({ asset: "pencil", label: "bút chì", start: 2, length: 7 });
    expect(p.choices.find((c) => c.id === p.answerId)!.text).toBe("7");
    expect(p.choices.find((c) => c.text === "9")).toMatchObject({ errorTag: "length.ruler" });
    expect(p.choices).toHaveLength(4);
    const r = validateItem(item);
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
  });

  it("needs an object from the list that fits on the 15 cm ruler", () => {
    expect(questionProblem(rulerQ(1))).toBeNull();
    expect(questionProblem(rulerQ(1, { asset: "pencil", start: 0, length: 1 }))).toBeNull();
    expect(questionProblem(rulerQ(1, { asset: "pencil", start: 10, length: 6 }))).toBe("ruler");
    expect(questionProblem(rulerQ(1, { asset: "pencil", start: 0, length: 0 }))).toBe("ruler");
    expect(questionProblem(rulerQ(1, { asset: "pencil", start: 1.5, length: 3 }))).toBe("ruler");
    expect(questionProblem(rulerQ(1, { asset: "lion", start: 0, length: 3 }))).toBe("ruler");
    expect(questionProblem({ ...rulerQ(1), ruler: undefined })).toBe("ruler");
  });

  it("reads `Câu hỏi | thước: chìa khóa 3-8` from a pasted line (object by name, from mark 3 to mark 8)", () => {
    const r = parsePastedQuestions("Chìa khóa dài mấy cm? | thước: chìa khóa 3-8\n| Thước: Bút chì 0 – 6\nCái gì? | thước: con voi 0-6\nDài quá | thước: bút chì 5-20");
    expect(r.questions[0]).toMatchObject({ kind: "ruler", prompt: "Chìa khóa dài mấy cm?", answers: [], ruler: { asset: "key", start: 3, length: 5 } });
    expect(r.questions[1]).toMatchObject({ kind: "ruler", prompt: "Bút chì dài bao nhiêu xăng-ti-mét?", ruler: { asset: "pencil", start: 0, length: 6 } });
    expect(r.errors.map((e) => e.line)).toEqual([3, 4]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([rulerQ(1)]));
    expect(file.ok && file.value[0].ruler).toEqual({ asset: "pencil", start: 2, length: 7 });
    expect(parseSharedQuestions([rulerQ(2)])[0].ruler).toEqual({ asset: "pencil", start: 2, length: 7 });
  });
});

describe("reading a thermometer", () => {
  const thermoQ = (n: number, thermo: CustomQuestion["thermo"] = { min: 0, max: 50, step: 2, value: 26, context: "sun" }): CustomQuestion => ({ id: `t${n}`, prompt: `Nhiệt kế chỉ bao nhiêu độ C? ${n}`, answers: [], kind: "thermo", thermo });

  it("turns into a valid thermometer-read item whose wrong answers include counting each mark as one degree", () => {
    const item = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => thermoQ(n)))!.items![0];
    expect(item.minigame).toBe("thermometer-read");
    const p = item.payload as { min: number; max: number; step: number; value: number; context?: { asset: string; label: string }; choices: { id: string; text: string; errorTag?: string }[]; answerId: string };
    expect(p).toMatchObject({ min: 0, max: 50, step: 2, value: 26, context: { asset: "sun", label: "trời nắng" } });
    expect(p.choices.find((c) => c.id === p.answerId)!.text).toBe("26");
    expect(p.choices.find((c) => c.text === "23")).toMatchObject({ errorTag: "heat.thermometer" });
    expect(p.choices).toHaveLength(4);
    expect(p.choices.every((c) => Number(c.text) >= 0 && Number(c.text) <= 50)).toBe(true);
    const r = validateItem(item);
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
  });

  it("works below zero and without a picture", () => {
    const item = previewItem(thermoQ(1, { min: -20, max: 40, step: 2, value: -6 }))!;
    const p = item.payload as { context?: unknown; choices: { text: string }[] };
    expect(p.context).toBeUndefined();
    expect(p.choices.map((c) => c.text)).toContain("-6");
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs one of the ready-made scales and a reading that sits on a mark", () => {
    expect(questionProblem(thermoQ(1))).toBeNull();
    expect(questionProblem(thermoQ(1, { min: 30, max: 40, step: 1, value: 37 }))).toBeNull();
    expect(questionProblem(thermoQ(1, { min: 0, max: 50, step: 2, value: 27 }))).toBe("thermo");
    expect(questionProblem(thermoQ(1, { min: 0, max: 50, step: 2, value: 60 }))).toBe("thermo");
    expect(questionProblem(thermoQ(1, { min: 0, max: 30, step: 1, value: 20 }))).toBe("thermo");
    expect(questionProblem(thermoQ(1, { min: 0, max: 50, step: 2, value: 20, context: "lion" }))).toBe("thermo");
    expect(questionProblem({ ...thermoQ(1), thermo: undefined })).toBe("thermo");
  });

  it("reads `Câu hỏi | nhiệt kế: 37` from a pasted line, picking a scale that fits the reading", () => {
    const r = parsePastedQuestions("Bin sốt bao nhiêu độ? | nhiệt kế: 38\n| Nhiệt kế: -4\nNước sôi | nhiệt kế: 100\nTrà | nhiệt kế: 73\nẤm áp | nhiệt kế: 25");
    expect(r.questions[0]).toMatchObject({ kind: "thermo", prompt: "Bin sốt bao nhiêu độ?", answers: [], thermo: { min: 30, max: 40, step: 1, value: 38 } });
    expect(r.questions[1]).toMatchObject({ kind: "thermo", prompt: "Nhiệt kế chỉ bao nhiêu độ C?", thermo: { min: -20, max: 40, step: 2, value: -4 } });
    expect(r.questions[2]).toMatchObject({ thermo: { min: 0, max: 100, step: 5, value: 100 } });
    expect(r.questions[3]).toMatchObject({ thermo: { min: 0, max: 50, step: 1, value: 25 } });
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([thermoQ(1)]));
    expect(file.ok && file.value[0].thermo).toEqual({ min: 0, max: 50, step: 2, value: 26, context: "sun" });
    expect(parseSharedQuestions([thermoQ(2)])[0].thermo).toEqual({ min: 0, max: 50, step: 2, value: 26, context: "sun" });
  });
});

describe("finding a pattern", () => {
  const patternQ = (n: number, answers = ["táo", "chuối", "táo", "chuối", "táo", "chuối"], patternGap = 5, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: `p${n}`, prompt: `Còn thiếu gì? ${n}`, answers, kind: "pattern", patternGap, ...extra });

  it("turns into a valid pattern-next item that hides one box, rings the repeat and offers the other things in the row", () => {
    const item = buildCustomSubject([1, 2, 3, 4, 5, 6].map((n) => patternQ(n, undefined, undefined, { patternImages: ["apple", "banana", "apple", "banana", "apple", "banana"] })))!.items![0];
    expect(item.minigame).toBe("pattern-next");
    const p = item.payload as { cells: ({ text?: string; asset?: string } | null)[]; unit?: number; choices: { id: string; text?: string; asset?: string; errorTag?: string }[]; answerId: string };
    expect(p.cells).toHaveLength(6);
    expect(p.cells[5]).toBeNull();
    expect(p.cells[0]).toEqual({ text: "táo", asset: "apple" });
    expect(p.unit).toBe(2);
    expect(p.choices.find((c) => c.id === p.answerId)).toMatchObject({ text: "chuối", asset: "banana" });
    expect(p.choices.find((c) => c.text === "táo")).toMatchObject({ errorTag: "pattern.repeat" });
    expect(validateItem(item).ok).toBe(true);
  });

  it("offers neighbouring numbers for a number row, and no repeat ring when nothing repeats", () => {
    const item = previewItem(patternQ(1, ["2", "4", "6", "8", "10"], 3))!;
    const p = item.payload as { unit?: number; choices: { text?: string; errorTag?: string }[] };
    expect(p.unit).toBeUndefined();
    expect(p.choices.map((c) => c.text).sort()).toEqual(["10", "6", "8"].sort());
    expect(p.choices.filter((c) => c.errorTag === "pattern.number")).toHaveLength(2);
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs 4–10 boxes, a hidden box after the first and at least two different things", () => {
    expect(questionProblem(patternQ(1))).toBeNull();
    expect(questionProblem(patternQ(1, ["a", "b", "a"], 2))).toBe("pattern");
    expect(questionProblem(patternQ(1, undefined, 0))).toBe("pattern");
    expect(questionProblem(patternQ(1, undefined, 6))).toBe("pattern");
    expect(questionProblem(patternQ(1, ["a", "a", "a", "a"], 3))).toBe("pattern");
    expect(questionProblem(patternQ(1, ["a", "", "a", "b"], 3))).toBe("pattern");
  });

  it("reads `Câu hỏi | quy luật: táo, chuối, táo, [chuối]` from a pasted line (the box in brackets is hidden)", () => {
    const r = parsePastedQuestions("Hình gì còn thiếu? | quy luật: táo, chuối, táo, chuối, [táo], chuối\n| Quy luật: 5, 10, 15, [20]\nThiếu | quy luật: táo, chuối, táo\nHai ô | quy luật: [a], b, [a], b");
    expect(r.questions[0]).toMatchObject({ kind: "pattern", prompt: "Hình gì còn thiếu?", answers: ["táo", "chuối", "táo", "chuối", "táo", "chuối"], patternGap: 4 });
    expect(r.questions[1]).toMatchObject({ kind: "pattern", prompt: "Cái gì còn thiếu ở ô có dấu hỏi?", answers: ["5", "10", "15", "20"], patternGap: 3 });
    expect(r.errors.map((e) => e.line)).toEqual([3, 4]);
  });

  it("travels in question files and class sets", () => {
    const row = ["táo", "táo", "chuối", "táo", "táo", "chuối", "táo", "táo"];
    const q = patternQ(1, row, 7, { patternImages: row.map((r) => (r === "táo" ? "apple" : "banana")) });
    const file = parseQuestionsFile(exportQuestions([q]));
    expect(file.ok && file.value[0]).toMatchObject({ answers: row, patternGap: 7, patternImages: q.patternImages });
    expect(parseSharedQuestions([q])[0]).toMatchObject({ answers: row, patternGap: 7, patternImages: q.patternImages });
  });
});

describe("studio wording", () => {
  it("has a name, a help line, a problem message and a paste example for every kind", async () => {
    const vi = (await import("../i18n/vi.adult.json")).default as { studio: Record<string, string> };
    const { CUSTOM_KINDS } = await import("./custom");
    for (const k of CUSTOM_KINDS) for (const key of [`kind_${k}`, `help_${k}`, `problem_${k}`, `pasteEx_${k}`]) expect(vi.studio[key], key).toBeTruthy();
  });
});

describe("setting a clock", () => {
  const clockQ = (n: number, clock: CustomQuestion["clock"] = { hour: 3, minute: 30 }): CustomQuestion => ({ id: `c${n}`, prompt: `Chỉnh đồng hồ ${n}`, answers: [], kind: "clock", clock });

  it("turns into a clock-set item: the short hand only, unless the child should set both hands", () => {
    const item = previewItem(clockQ(1))!;
    expect(item.minigame).toBe("clock-set");
    expect(item.payload).toEqual({ hour: 3, minute: 30, move: "hour" });
    expect(item.hints[2]).toContain("số 3");
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem(clockQ(2, { hour: 10, minute: 15, both: true }))!.payload).toEqual({ hour: 10, minute: 15, move: "both" });
    // Phút lẻ (không phải giờ đúng/giờ rưỡi) thì bé phải đặt cả hai kim.
    expect(previewItem(clockQ(3, { hour: 10, minute: 15 }))!.payload).toMatchObject({ move: "both" });
  });

  it("needs an hour 1–12 and minutes on the five-minute marks", () => {
    expect(questionProblem(clockQ(1))).toBeNull();
    expect(questionProblem(clockQ(1, { hour: 13, minute: 0 }))).toBe("clock");
    expect(questionProblem(clockQ(1, { hour: 3, minute: 7 }))).toBe("clock");
    expect(questionProblem({ ...clockQ(1), clock: undefined })).toBe("clock");
  });

  it("reads `Câu hỏi | đồng hồ: 7:30` from a pasted line, with a default question", () => {
    const r = parsePastedQuestions("Giờ em đi ngủ | đồng hồ: 9\n| đồng hồ: 7:30\nGiờ ra chơi | đồng hồ: 9 giờ 45\nSai | đồng hồ: 14:00");
    expect(r.questions[0]).toMatchObject({ kind: "clock", prompt: "Giờ em đi ngủ", answers: [], clock: { hour: 9, minute: 0 } });
    expect(r.questions[1]).toMatchObject({ kind: "clock", prompt: "Chỉnh đồng hồ chỉ 7 giờ 30 phút.", clock: { hour: 7, minute: 30 } });
    expect(r.questions[2]).toMatchObject({ clock: { hour: 9, minute: 45 } });
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([clockQ(1, { hour: 4, minute: 20, both: true })]));
    expect(file.ok && file.value[0].clock).toEqual({ hour: 4, minute: 20, both: true });
    expect(parseSharedQuestions([clockQ(2)])[0].clock).toEqual({ hour: 3, minute: 30 });
  });
});

describe("paying with banknotes", () => {
  const payQ = (n: number, money: CustomQuestion["money"] = { price: 7000, notes: [1000, 2000, 5000, 10000] }, image?: string): CustomQuestion => ({ id: `m${n}`, prompt: `Trả tiền ${n}`, answers: [], kind: "money", money, ...(image ? { image } : {}) });

  it("turns into a money-pay item, with the question's picture as the thing being bought", () => {
    const item = previewItem(payQ(1, undefined, "candy"))!;
    expect(item.minigame).toBe("money-pay");
    expect(item.payload).toEqual({ price: 7000, notes: [1000, 2000, 5000, 10000], asset: "candy" });
    expect(item.hints[2]).toContain("5.000 + 2.000");
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a price the chosen notes can pay exactly", () => {
    expect(questionProblem(payQ(1))).toBeNull();
    expect(questionProblem(payQ(1, { price: 7000, notes: [5000, 10000] }))).toBe("money");
    expect(questionProblem(payQ(1, { price: 7300, notes: [1000, 2000] }))).toBe("money");
    expect(questionProblem(payQ(1, { price: 7000, notes: [1000] }))).toBe("money");
    expect(questionProblem({ ...payQ(1), money: undefined })).toBe("money");
  });

  it("reads `Câu hỏi | trả tiền: 7000` from a pasted line, picking a wallet that fits the price", () => {
    const r = parsePastedQuestions("Mua kẹo | trả tiền: 7000\n| trả tiền: 35.000\nSai | trả tiền: 7300");
    expect(r.questions[0]).toMatchObject({ kind: "money", prompt: "Mua kẹo", answers: [], money: { price: 7000, notes: [1000, 2000, 5000, 10000] } });
    expect(r.questions[1]).toMatchObject({ prompt: "Chạm vào tờ tiền để trả đúng 35.000 đồng nhé!", money: { price: 35000, notes: [1000, 2000, 5000, 10000, 20000, 50000] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("always picks a wallet of at most 6 notes that can pay any price exactly", () => {
    for (let price = 500; price <= 500000; price += 500) {
      const notes = walletFor(price);
      expect(notes.length, String(price)).toBeLessThanOrEqual(6);
      expect(questionProblem(payQ(price, { price, notes })), String(price)).toBeNull();
    }
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([payQ(1)]));
    expect(file.ok && file.value[0].money).toEqual({ price: 7000, notes: [1000, 2000, 5000, 10000] });
    expect(parseSharedQuestions([payQ(2)])[0].money).toEqual({ price: 7000, notes: [1000, 2000, 5000, 10000] });
  });
});

describe("tap to count", () => {
  const countQ = (counts: number[] | undefined, image?: string): CustomQuestion => ({ id: "c1", prompt: "Có bao nhiêu?", answers: [], kind: "count", ...(counts ? { count: { counts } } : {}), ...(image ? { image } : {}) });

  it("turns into a tap-count item with the question's picture (apples by default) and nearby numbers", () => {
    const item = previewItem(countQ([3, 2], "duck"))!;
    expect(item.minigame).toBe("tap-count");
    const p = item.payload as { groups: { asset: string; count: number }[]; choices: number[] };
    expect(p.groups).toEqual([{ asset: "duck", count: 3 }, { asset: "duck", count: 2 }]);
    expect(p.choices).toContain(5);
    expect(p.choices).toContain(3);
    expect(item.hints[2]).toContain("3 thêm 2 là 5");
    expect(validateItem(item).ok).toBe(true);
    expect((previewItem(countQ([4]))!.payload as { groups: { asset: string }[] }).groups[0]!.asset).toBe("apple");
    expect(previewItem(countQ([4]))).toEqual(previewItem(countQ([4])));
  });

  it("needs 1–3 groups of at least one, at most 10 in all", () => {
    expect(questionProblem(countQ([3, 2]))).toBeNull();
    expect(questionProblem(countQ([10]))).toBeNull();
    expect(questionProblem(countQ([7, 4]))).toBe("count");
    expect(questionProblem(countQ([0, 2]))).toBe("count");
    expect(questionProblem(countQ([1, 1, 1, 1]))).toBe("count");
    expect(questionProblem(countQ(undefined))).toBe("count");
  });

  it("reads `Câu hỏi | đếm: 3 + 2` from a pasted line", () => {
    const r = parsePastedQuestions("Có bao nhiêu quả táo? | đếm: 3 + 2\n| đếm: 6\nSai | đếm: 8 + 5");
    expect(r.questions[0]).toMatchObject({ kind: "count", prompt: "Có bao nhiêu quả táo?", answers: [], count: { counts: [3, 2] } });
    expect(r.questions[1]).toMatchObject({ prompt: "Có tất cả bao nhiêu? Chạm vào từng hình để đếm nhé!", count: { counts: [6] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([countQ([2, 2])]));
    expect(file.ok && file.value[0].count).toEqual({ counts: [2, 2] });
    expect(parseSharedQuestions([countQ([1, 3])])[0].count).toEqual({ counts: [1, 3] });
  });
});

describe("trace a letter", () => {
  const traceQ = (letter: string | undefined): CustomQuestion => ({ id: "t1", prompt: "Tô chữ b nhé!", answers: [], kind: "trace", ...(letter !== undefined ? { trace: { letter } } : {}) });

  it("turns into a trace-letter item that says the letter when done", () => {
    const item = previewItem(traceQ("b"))!;
    expect(item.minigame).toBe("trace-letter");
    expect(item.payload).toEqual({ letter: "b", say: "b" });
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem({ ...traceQ("z"), lang: "en-US" })!.payload).toEqual({ letter: "z", say: "z", lang: "en-US" });
  });

  it("needs a letter or digit that has strokes — lowercase, capital or 0–9", () => {
    expect(questionProblem(traceQ("ơ"))).toBeNull();
    expect(questionProblem(traceQ("B"))).toBeNull();
    expect(questionProblem(traceQ("7"))).toBeNull();
    expect(questionProblem(traceQ("#"))).toBe("trace");
    expect(questionProblem(traceQ("ab"))).toBe("trace");
    expect(questionProblem(traceQ(undefined))).toBe("trace");
  });

  it("reads `Câu hỏi | tô: a` from a pasted line", () => {
    const r = parsePastedQuestions("Tô chữ đ thật đẹp | tô: đ\n| tô: A\nSai | tô: #");
    expect(r.questions[0]).toMatchObject({ kind: "trace", prompt: "Tô chữ đ thật đẹp", answers: [], trace: { letter: "đ" } });
    expect(r.questions[1]).toMatchObject({ prompt: "Tô chữ A nhé! Bắt đầu ở chấm xanh số 1.", trace: { letter: "A" } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([traceQ("m")]));
    expect(file.ok && file.value[0].trace).toEqual({ letter: "m" });
    expect(parseSharedQuestions([traceQ("y")])[0].trace).toEqual({ letter: "y" });
  });
});

describe("number line", () => {
  const lineQ = (line?: { min: number; max: number; step: number; target: number }): CustomQuestion => ({ id: "l1", prompt: "Số 7 ở đâu?", answers: [], kind: "line", ...(line ? { line } : {}) });

  it("turns into a number-line item on a ready-made scale, the labelled numbers coming from the scale", () => {
    const item = previewItem(lineQ({ min: 0, max: 10, step: 1, target: 7 }))!;
    expect(item.minigame).toBe("number-line");
    expect(item.payload).toEqual({ min: 0, max: 10, step: 1, labelEvery: 5, target: 7 });
    expect(item.hints[2]).toBe("Từ 5 đếm sang phải 2 vạch là tới 7.");
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a ready-made scale and a tick that has no number written on it", () => {
    expect(questionProblem(lineQ({ min: 0, max: 100, step: 10, target: 70 }))).toBeNull();
    expect(questionProblem(lineQ({ min: 0, max: 10, step: 1, target: 5 }))).toBe("line");
    expect(questionProblem(lineQ({ min: 0, max: 10, step: 1, target: 11 }))).toBe("line");
    expect(questionProblem(lineQ({ min: 0, max: 12, step: 1, target: 7 }))).toBe("line");
    expect(questionProblem(lineQ())).toBe("line");
  });

  it("reads `Câu hỏi | tia số: 7` from a pasted line, picking the first scale where 7 is an unlabelled tick", () => {
    const r = parsePastedQuestions("Bé tìm số 7 | tia số: 7\n| tia số: 15\n| tia số: 700\nSai | tia số: 20000");
    expect(r.questions[0]).toMatchObject({ kind: "line", prompt: "Bé tìm số 7", answers: [], line: { min: 0, max: 10, step: 1, target: 7 } });
    expect(r.questions[1]).toMatchObject({ prompt: "Số 15 nằm ở vạch nào trên tia số? Chạm vào vạch đó nhé!", line: { min: 0, max: 50, step: 5, target: 15 } });
    expect(r.questions[2]).toMatchObject({ line: { min: 0, max: 1000, step: 100, target: 700 } });
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const line = { min: 0, max: 20, step: 2, target: 14 };
    const file = parseQuestionsFile(exportQuestions([lineQ(line)]));
    expect(file.ok && file.value[0].line).toEqual(line);
    expect(parseSharedQuestions([lineQ(line)])[0].line).toEqual(line);
  });
});

describe("spell a word", () => {
  const spellQ = (spell?: { letters: string[]; distractors: string[] }, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "s1", prompt: "Con gì đây?", answers: [], kind: "spell", ...(spell ? { spell } : {}), ...extra });

  it("turns into a spell-word item with the picture, saying the whole word when done", () => {
    const item = previewItem(spellQ({ letters: ["m", "è", "o"], distractors: ["é"] }, { image: "cat" }))!;
    expect(item.minigame).toBe("spell-word");
    expect(item.payload).toEqual({ letters: ["m", "è", "o"], distractors: ["é"], asset: "cat", say: "mèo" });
    expect(item.hints[2]).toBe("Ghép lần lượt: m – è – o.");
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem(spellQ({ letters: ["c", "a", "t"], distractors: [] }, { lang: "en-US" }))!.payload).toEqual({ letters: ["c", "a", "t"], say: "cat", lang: "en-US" });
  });

  it("needs 2–8 short tiles, and extra tiles that are not in the word", () => {
    expect(questionProblem(spellQ({ letters: ["ng", "ự", "a"], distractors: ["ừ", "ư"] }))).toBeNull();
    expect(questionProblem(spellQ({ letters: ["a"], distractors: [] }))).toBe("spell");
    expect(questionProblem(spellQ({ letters: ["m", "èooo"], distractors: [] }))).toBe("spell");
    expect(questionProblem(spellQ({ letters: ["m", "è", "o"], distractors: ["o"] }))).toBe("spell");
    expect(questionProblem(spellQ({ letters: ["m", "è", "o"], distractors: ["a", "b", "c", "d", "e"] }))).toBe("spell");
    expect(questionProblem(spellQ())).toBe("spell");
  });

  it("reads `Câu hỏi | ghép: m-è-o / é, e` from a pasted line", () => {
    const r = parsePastedQuestions("Con gì kêu meo meo? | ghép: m-è-o / é, e\n| ghép: ng-ự-a\nSai | ghép: a");
    expect(r.questions[0]).toMatchObject({ kind: "spell", prompt: "Con gì kêu meo meo?", answers: [], spell: { letters: ["m", "è", "o"], distractors: ["é", "e"] } });
    expect(r.questions[1]).toMatchObject({ prompt: "Chạm các chữ theo thứ tự để ghép thành từ nhé!", spell: { letters: ["ng", "ự", "a"], distractors: [] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const spell = { letters: ["g", "à"], distractors: ["á"] };
    const file = parseQuestionsFile(exportQuestions([spellQ(spell)]));
    expect(file.ok && file.value[0].spell).toEqual(spell);
    expect(parseSharedQuestions([spellQ(spell)])[0].spell).toEqual(spell);
  });
});

describe("shade a fraction", () => {
  const fracQ = (fraction?: { parts: number; num: number; den: number; shape: "circle" | "bar" }): CustomQuestion => ({ id: "f1", prompt: "Tô 3/4 nhé", answers: [], kind: "fraction", ...(fraction ? { fraction } : {}) });

  it("turns into a fraction-shade item", () => {
    const item = previewItem(fracQ({ parts: 8, num: 1, den: 2, shape: "circle" }))!;
    expect(item.minigame).toBe("fraction-shade");
    expect(item.payload).toEqual({ parts: 8, num: 1, den: 2, shape: "circle" });
    expect(item.hints[2]).toBe("Tô đúng 4 phần rồi bấm Xong.");
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a proper fraction on a shape cut into a multiple of the denominator, at most 12 parts", () => {
    expect(questionProblem(fracQ({ parts: 6, num: 2, den: 3, shape: "bar" }))).toBeNull();
    expect(questionProblem(fracQ({ parts: 4, num: 4, den: 4, shape: "bar" }))).toBe("fraction");
    expect(questionProblem(fracQ({ parts: 5, num: 1, den: 2, shape: "bar" }))).toBe("fraction");
    expect(questionProblem(fracQ({ parts: 14, num: 1, den: 7, shape: "bar" }))).toBe("fraction");
    expect(questionProblem(fracQ())).toBe("fraction");
  });

  it("reads `Câu hỏi | tô phân số: 3/4` and `… 1/2 trên 8` from a pasted line", () => {
    const r = parsePastedQuestions("Tô ba phần tư cái bánh | tô phân số: 3/4\n| tô phân số: 1/2 trên 8\nSai | tô phân số: 5/4");
    expect(r.questions[0]).toMatchObject({ kind: "fraction", prompt: "Tô ba phần tư cái bánh", answers: [], fraction: { parts: 4, num: 3, den: 4, shape: "circle" } });
    expect(r.questions[1]).toMatchObject({ prompt: "Tô màu 1/2 cái bánh nhé! Chạm vào từng phần để tô, rồi bấm Xong.", fraction: { parts: 8, num: 1, den: 2, shape: "circle" } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const fraction = { parts: 10, num: 3, den: 5, shape: "bar" as const };
    const file = parseQuestionsFile(exportQuestions([fracQ(fraction)]));
    expect(file.ok && file.value[0].fraction).toEqual(fraction);
    expect(parseSharedQuestions([fracQ(fraction)])[0].fraction).toEqual(fraction);
  });
});

describe("pick them all", () => {
  const pickQ = (pick?: { right: string[]; wrong: string[] }, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "p1", prompt: "Chọn hết số chẵn", answers: [], kind: "pick", ...(pick ? { pick } : {}), ...extra });

  it("turns into a pick-all item with the cards mixed the same way each time", () => {
    const item = previewItem(pickQ({ right: ["2", "4", "8"], wrong: ["3", "7"] }, { image: "book" }))!;
    expect(item.minigame).toBe("pick-all");
    const p = item.payload as { scene?: string; cards: { text: string; ok: boolean }[] };
    expect(p.scene).toBe("book");
    expect(p.cards.filter((c) => c.ok).map((c) => c.text).sort()).toEqual(["2", "4", "8"]);
    expect(p.cards.filter((c) => !c.ok).map((c) => c.text).sort()).toEqual(["3", "7"]);
    expect(previewItem(pickQ({ right: ["2", "4", "8"], wrong: ["3", "7"] }))!.payload).toEqual(previewItem(pickQ({ right: ["2", "4", "8"], wrong: ["3", "7"] }))!.payload);
    expect(item.hints[2]).toBe("Chọn: 2, 4, 8.");
    expect(previewItem(pickQ({ right: ["cat", "dog"], wrong: ["book"] }, { lang: "en-US" }))!.payload).toMatchObject({ lang: "en-US" });
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs at least two right cards, one wrong card, at most eight in all, no repeats", () => {
    expect(questionProblem(pickQ({ right: ["a", "b"], wrong: ["c"] }))).toBeNull();
    expect(questionProblem(pickQ({ right: ["a"], wrong: ["c"] }))).toBe("pick");
    expect(questionProblem(pickQ({ right: ["a", "b"], wrong: [] }))).toBe("pick");
    expect(questionProblem(pickQ({ right: ["a", "b", "c", "d", "e"], wrong: ["f", "g", "h", "i"] }))).toBe("pick");
    expect(questionProblem(pickQ({ right: ["a", "B"], wrong: ["b"] }))).toBe("pick");
    expect(questionProblem(pickQ())).toBe("pick");
  });

  it("reads `Câu hỏi | chọn hết: đúng, đúng / sai` from a pasted line", () => {
    const r = parsePastedQuestions("Chọn hết con vật | chọn hết: con mèo, con gà / cái bàn, quả cam\n| chọn hết: 2, 4 / 5\nSai | chọn hết: 2 / 5");
    expect(r.questions[0]).toMatchObject({ kind: "pick", prompt: "Chọn hết con vật", answers: [], pick: { right: ["con mèo", "con gà"], wrong: ["cái bàn", "quả cam"] } });
    expect(r.questions[1]).toMatchObject({ prompt: "Chạm vào TẤT CẢ thẻ đúng, rồi bấm Xong.", pick: { right: ["2", "4"], wrong: ["5"] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const pick = { right: ["a", "b"], wrong: ["c"] };
    const file = parseQuestionsFile(exportQuestions([pickQ(pick)]));
    expect(file.ok && file.value[0].pick).toEqual(pick);
    expect(parseSharedQuestions([pickQ(pick)])[0].pick).toEqual(pick);
  });
});

describe("balance the scale", () => {
  const balQ = (balance?: { mass: number; unit: "kg" | "g"; weights: number[] }, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "b1", prompt: "Cân vật", answers: [], kind: "balance", ...(balance ? { balance } : {}), ...extra });

  it("turns into a balance-scale item with the picture as the thing weighed", () => {
    const item = previewItem(balQ({ mass: 7, unit: "kg", weights: [1, 2, 2, 5] }, { image: "watermelon", prompt: "Cân quả dưa" }))!;
    expect(item.minigame).toBe("balance-scale");
    expect(item.payload).toEqual({ object: { asset: "watermelon", mass: 7 }, unit: "kg", weights: [1, 2, 2, 5] });
    expect(item.hints[2]).toBe("Đặt 5 kg + 2 kg = 7 kg.");
    expect(validateItem(item).ok).toBe(true);
    expect((previewItem(balQ({ mass: 300, unit: "g", weights: [100, 200] }))!.payload as { object: { asset: string } }).object.asset).toBe(BALANCE_THING);
  });

  it("needs 2–8 weights that can make the mass exactly", () => {
    expect(questionProblem(balQ({ mass: 7, unit: "kg", weights: [2, 5] }))).toBeNull();
    expect(questionProblem(balQ({ mass: 7, unit: "kg", weights: [2, 4] }))).toBe("balance");
    expect(questionProblem(balQ({ mass: 7, unit: "kg", weights: [7] }))).toBe("balance");
    expect(questionProblem(balQ({ mass: 0, unit: "kg", weights: [1, 2] }))).toBe("balance");
    expect(questionProblem(balQ({ mass: 9, unit: "kg", weights: [1, 1, 1, 1, 1, 1, 1, 1, 1] }))).toBe("balance");
    expect(questionProblem(balQ())).toBe("balance");
  });

  it("reads `Câu hỏi | cân: 7 kg / 1, 2, 2, 5` from a pasted line", () => {
    const r = parsePastedQuestions("Cân con mèo | cân: 4 kg / 1, 2, 2\n| cân: 700 g / 100, 200, 500\nSai | cân: 9 kg / 2, 4");
    expect(r.questions[0]).toMatchObject({ kind: "balance", prompt: "Cân con mèo", balance: { mass: 4, unit: "kg", weights: [1, 2, 2] } });
    expect(r.questions[1]).toMatchObject({ prompt: balancePrompt(700, "g"), balance: { mass: 700, unit: "g", weights: [100, 200, 500] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const balance = { mass: 7, unit: "kg" as const, weights: [2, 5] };
    const file = parseQuestionsFile(exportQuestions([balQ(balance)]));
    expect(file.ok && file.value[0].balance).toEqual(balance);
    expect(parseSharedQuestions([balQ(balance)])[0].balance).toEqual(balance);
  });
});

describe("build a picture from shapes", () => {
  const buildQ = (build?: { picture: string; spares: number }): CustomQuestion => ({ id: "g1", prompt: "Ghép hình", answers: [], kind: "build", ...(build ? { build } : {}) });

  it("turns into a shape-build item of the chosen picture, with the asked number of spare pieces", () => {
    const item = previewItem(buildQ({ picture: "ngôi nhà", spares: 2 }))!;
    expect(item.minigame).toBe("shape-build");
    const p = item.payload as { name: string; slots: unknown[]; extras?: unknown[] };
    expect(p.name).toBe("ngôi nhà");
    expect(p.slots).toHaveLength(3);
    expect(p.extras).toHaveLength(2);
    expect(item.hints[1]).toContain("1 hình vuông");
    expect(validateItem(item).ok).toBe(true);
    expect((previewItem(buildQ({ picture: "ngôi nhà", spares: 0 }))!.payload as { extras?: unknown[] }).extras).toBeUndefined();
  });

  it("needs a known picture and 0–3 spare pieces", () => {
    expect(questionProblem(buildQ({ picture: "tên lửa", spares: 3 }))).toBeNull();
    expect(questionProblem(buildQ({ picture: "lâu đài", spares: 0 }))).toBe("build");
    expect(questionProblem(buildQ({ picture: "tên lửa", spares: 4 }))).toBe("build");
    expect(questionProblem(buildQ())).toBe("build");
  });

  it("reads `Câu hỏi | ghép hình: ngôi nhà / 1` from a pasted line", () => {
    const r = parsePastedQuestions("Ghép ô tô | ghép hình: chiếc ô tô / 2\n| ghép hình: cái cây\nSai | ghép hình: lâu đài");
    expect(r.questions[0]).toMatchObject({ kind: "build", prompt: "Ghép ô tô", build: { picture: "chiếc ô tô", spares: 2 } });
    expect(r.questions[1]).toMatchObject({ prompt: buildPrompt("cái cây"), build: { picture: "cái cây", spares: 0 } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const build = { picture: "con cá", spares: 1 };
    const file = parseQuestionsFile(exportQuestions([buildQ(build)]));
    expect(file.ok && file.value[0].build).toEqual(build);
    expect(parseSharedQuestions([buildQ(build)])[0].build).toEqual(build);
  });
});

describe("grown-ups' guide", () => {
  it("says how many question kinds the studio has", async () => {
    const adult = (await import("../i18n/vi.adult.json")).default as { guide: Record<string, string> };
    for (const k of ["studio", "teacher_studio"]) expect(adult.guide[k], k).toContain(`${CUSTOM_KINDS.length} dạng câu`);
  });
});

describe("safe way to school", () => {
  const map = { rows: ["....", "RZRR", "...."], start: [0, 0] as [number, number], goal: [2, 3] as [number, number] };
  const pathQ = (path?: CustomQuestion["path"]): CustomQuestion => ({ id: "p1", prompt: "Đi tới trường", answers: [], kind: "path", ...(path ? { path } : {}) });

  it("turns into a safe-path item", () => {
    const item = previewItem(pathQ(map))!;
    expect(item.minigame).toBe("safe-path");
    expect(item.payload).toEqual(map);
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a map with a safe way from home to school", () => {
    expect(questionProblem(pathQ(map))).toBeNull();
    expect(questionProblem(pathQ({ ...map, rows: ["....", "RRRR", "...."] }))).toBe("path");
    expect(questionProblem(pathQ({ ...map, goal: [1, 0] }))).toBe("path");
    expect(questionProblem(pathQ())).toBe("path");
  });

  it("reads `Câu hỏi | đường: ...., RZRR, .... / 1-1 / 3-4` (rows, then home and school counted from 1)", () => {
    const r = parsePastedQuestions("Tới trường | đường: ...., RZRR, .... / 1-1 / 3-4\n| đường: ..., RZR, ...\nSai | đường: ..., RRR, ...");
    expect(r.questions[0]).toMatchObject({ kind: "path", prompt: "Tới trường", path: map });
    // Không ghi nhà, trường: nhà ở góc trên bên trái, trường ở góc dưới bên phải.
    expect(r.questions[1]).toMatchObject({ prompt: PATH_PROMPT, path: { rows: ["...", "RZR", "..."], start: [0, 0], goal: [2, 2] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([pathQ(map)]));
    expect(file.ok && file.value[0].path).toEqual(map);
    expect(parseSharedQuestions([pathQ(map)])[0].path).toEqual(map);
  });
});

describe("hundred chart questions", () => {
  const chartQ = (chart?: CustomQuestion["chart"]): CustomQuestion => ({ id: "h1", prompt: "Bảng số", answers: [], kind: "chart", ...(chart ? { chart } : {}) });

  it("find: the number's gap plus the gaps above, below and beside it", () => {
    const item = previewItem(chartQ({ from: 41, rows: 3, find: 57 }))!;
    expect(item.minigame).toBe("hundred-chart");
    const p = item.payload as { from: number; rows: number; find: { target: number; blanks: number[] } };
    expect(p.find.target).toBe(57);
    expect([...p.find.blanks].sort()).toEqual([47, 56, 57, 58, 67]);
    expect(validateItem(item).ok).toBe(true);
    // Số ở đầu hàng: không có ô "bên trái" cùng hàng.
    const edge = previewItem(chartQ({ from: 1, rows: 3, find: 11 }))!.payload as { find: { blanks: number[] } };
    expect([...edge.find.blanks].sort((a, b) => a - b)).toEqual([1, 11, 12, 21]);
  });

  it("skip: colour the numbers counting on", () => {
    const item = previewItem(chartQ({ from: 1, rows: 3, skip: { start: 5, step: 5 } }))!;
    expect(item.payload).toEqual({ from: 1, rows: 3, skip: { start: 5, step: 5 } });
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs the number inside the chart, or at least four numbers to colour", () => {
    expect(questionProblem(chartQ({ from: 41, rows: 3, find: 57 }))).toBeNull();
    expect(questionProblem(chartQ({ from: 41, rows: 3, find: 75 }))).toBe("chart");
    expect(questionProblem(chartQ({ from: 1, rows: 2, skip: { start: 9, step: 9 } }))).toBe("chart");
    expect(questionProblem(chartQ({ from: 95, rows: 2, find: 96 }))).toBe("chart");
    expect(questionProblem(chartQ())).toBe("chart");
  });

  it("reads `| bảng số: 41-70 / tìm 57` and `| bảng số: 1-30 / đếm thêm 5 (từ 3)`", () => {
    const r = parsePastedQuestions("| bảng số: 41-70 / tìm 57\nĐếm nào | bảng số: 1-30 / đếm thêm 5\n| bảng số: 1-50 / đếm thêm 4 từ 3\n| bảng số: 41-70 / tìm 99");
    expect(r.questions[0]).toMatchObject({ kind: "chart", prompt: chartPrompt({ from: 41, rows: 3, find: 57 }), chart: { from: 41, rows: 3, find: 57 } });
    expect(r.questions[1]).toMatchObject({ prompt: "Đếm nào", chart: { from: 1, rows: 3, skip: { start: 5, step: 5 } } });
    expect(r.questions[2]).toMatchObject({ chart: { from: 1, rows: 5, skip: { start: 3, step: 4 } } });
    expect(r.errors.map((e) => e.line)).toEqual([4]);
    // Bảng không bắt đầu từ 1: đếm từ bội đầu tiên có trong bảng.
    expect(parsePastedQuestions("| bảng số: 41-70 / đếm thêm 5").questions[0]!.chart).toEqual({ from: 41, rows: 3, skip: { start: 45, step: 5 } });
  });

  it("travels in question files and class sets", () => {
    const chart = { from: 1, rows: 3, skip: { start: 5, step: 5 } };
    const file = parseQuestionsFile(exportQuestions([chartQ(chart)]));
    expect(file.ok && file.value[0].chart).toEqual(chart);
    expect(parseSharedQuestions([chartQ(chart)])[0].chart).toEqual(chart);
  });
});

describe("touch-your-body questions", () => {
  const bodyQ = (body?: CustomQuestion["body"], lang?: "en-US"): CustomQuestion => ({ id: "b1", prompt: "Chạm vào", answers: [], kind: "body", ...(body ? { body } : {}), ...(lang ? { lang } : {}) });

  it("turns into a body-map item, in English when the question is English", () => {
    const item = previewItem(bodyQ({ parts: ["nose", "knee"] }))!;
    expect(item.minigame).toBe("body-map");
    expect(item.payload).toEqual({ asks: ["nose", "knee"] });
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem(bodyQ({ parts: ["nose"] }, "en-US"))!.payload).toEqual({ asks: ["nose"], lang: "en-US" });
  });

  it("needs 1–4 different known parts", () => {
    expect(questionProblem(bodyQ({ parts: ["nose"] }))).toBeNull();
    expect(questionProblem(bodyQ({ parts: [] }))).toBe("body");
    expect(questionProblem(bodyQ({ parts: ["nose", "ear", "eye", "hand", "foot"] }))).toBe("body");
    expect(questionProblem(bodyQ({ parts: ["tail"] }))).toBe("body");
    expect(questionProblem(bodyQ())).toBe("body");
  });

  it("reads `| cơ thể: mũi, tai, đầu gối` (with or without “cái”, “đôi”), English names too", () => {
    const r = parsePastedQuestions("| cơ thể: mũi, cái tai, đầu gối\n| cơ thể: nose, shoulders\n| cơ thể: đuôi");
    expect(r.questions[0]).toMatchObject({ kind: "body", prompt: BODY_PROMPT, body: { parts: ["nose", "ear", "knee"] } });
    expect(r.questions[1]).toMatchObject({ body: { parts: ["nose", "shoulder"] } });
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const body = { parts: ["hand", "foot"] };
    const file = parseQuestionsFile(exportQuestions([bodyQ(body)]));
    expect(file.ok && file.value[0].body).toEqual(body);
    expect(parseSharedQuestions([bodyQ(body)])[0].body).toEqual(body);
  });
});

describe("science lab questions (float or sink, magnet, melt)", () => {
  const labQ = (lab?: CustomQuestion["lab"], image?: string): CustomQuestion => ({ id: "l1", prompt: lab ? labPrompt(lab) : "Thí nghiệm", answers: [], kind: "lab", ...(lab ? { lab } : {}), ...(image ? { image } : {}) });

  it("turns into the matching lab, with the picture and a capitalised name", () => {
    const float = previewItem(labQ({ lab: "float", name: "khúc gỗ", yes: true }, "log"))!;
    expect(float.minigame).toBe("float-sink-lab");
    expect(float.payload).toEqual({ object: { asset: "log", name: "Khúc gỗ" }, floats: true });
    expect(float.prompt).toBe(labPrompt({ lab: "float", name: "khúc gỗ", yes: true }));
    const magnet = previewItem(labQ({ lab: "magnet", name: "cái đinh", yes: true }, "nail"))!;
    expect(magnet).toMatchObject({ minigame: "magnet-lab", payload: { object: { name: "Cái đinh" }, magnetic: true } });
    const melt = previewItem(labQ({ lab: "melt", name: "cây nến", yes: true, heat: "fire" }))!;
    // Không có hình: dùng kính lúp.
    expect(melt).toMatchObject({ minigame: "melt-lab", payload: { object: { asset: "magnifier", name: "Cây nến" }, melts: true, heat: "fire" } });
    const light = previewItem(labQ({ lab: "light", name: "tấm kính", yes: true }))!;
    expect(light).toMatchObject({ minigame: "light-lab", payload: { object: { name: "Tấm kính" }, transparent: true } });
    const circuit = previewItem(labQ({ lab: "circuit", name: "chiếc thìa nhựa", yes: false }))!;
    expect(circuit).toMatchObject({ minigame: "circuit-lab", payload: { object: { name: "Chiếc thìa nhựa" }, conducts: false } });
    for (const item of [float, magnet, melt, light, circuit]) expect(validateItem(item).ok).toBe(true);
  });

  it("has a water lab: soaks up water or not; pasted as `thấm nước` / `không thấm`", () => {
    const sock = previewItem(labQ({ lab: "absorb", name: "chiếc tất", yes: true }, "sock"))!;
    expect(sock).toMatchObject({ minigame: "absorb-lab", payload: { object: { asset: "sock", name: "Chiếc tất" }, absorbs: true } });
    expect(validateItem(sock).ok).toBe(true);
    expect(labPrompt({ lab: "absorb", name: "chiếc tất", yes: true })).toMatch(/Nhỏ nước lên chiếc tất/);
    const r = parsePastedQuestions("| thí nghiệm: thấm nước / tờ giấy\n| thí nghiệm: không thấm / chiếc ô");
    expect(r.questions.map((q) => q.lab)).toEqual([{ lab: "absorb", name: "tờ giấy", yes: true }, { lab: "absorb", name: "chiếc ô", yes: false }]);
  });

  it("needs a lab and the thing's name", () => {
    expect(questionProblem(labQ({ lab: "float", name: "khúc gỗ", yes: true }))).toBeNull();
    expect(questionProblem(labQ({ lab: "float", name: " ", yes: true }))).toBe("lab");
    expect(questionProblem(labQ())).toBe("lab");
  });

  it("reads `| thí nghiệm: nổi / khúc gỗ`, `chìm`, `hút`, `không hút`, `tan`, `không tan … / gần lửa`", () => {
    const r = parsePastedQuestions(
      "| thí nghiệm: nổi / khúc gỗ\n| thí nghiệm: chìm / hòn đá\n| thí nghiệm: không hút / chiếc nhẫn vàng\n| thí nghiệm: tan chảy / cây nến / gần lửa\n| thí nghiệm: không tan / hòn đá\n| thí nghiệm: bay / con chim\n| thí nghiệm: trong suốt / tấm kính\n| thí nghiệm: chắn sáng / quyển sách\n| thí nghiệm: dẫn điện / chiếc đinh\n| thí nghiệm: không dẫn điện / cục tẩy",
    );
    expect(r.questions.map((q) => q.lab)).toEqual([
      { lab: "float", name: "khúc gỗ", yes: true },
      { lab: "float", name: "hòn đá", yes: false },
      { lab: "magnet", name: "chiếc nhẫn vàng", yes: false },
      { lab: "melt", name: "cây nến", yes: true, heat: "fire" },
      { lab: "melt", name: "hòn đá", yes: false },
      { lab: "light", name: "tấm kính", yes: true },
      { lab: "light", name: "quyển sách", yes: false },
      { lab: "circuit", name: "chiếc đinh", yes: true },
      { lab: "circuit", name: "cục tẩy", yes: false },
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([6]);
  });

  it("travels in question files and class sets", () => {
    const lab = { lab: "magnet" as const, name: "cái đinh", yes: true };
    const file = parseQuestionsFile(exportQuestions([labQ(lab, "nail")]));
    expect(file.ok && file.value[0].lab).toEqual(lab);
    expect(parseSharedQuestions([labQ(lab)])[0].lab).toEqual(lab);
  });
});

describe("put-it-in-its-place questions", () => {
  const placeQ = (place?: CustomQuestion["place"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "p1", prompt: PLACE_PROMPT, answers: [], kind: "place", ...(place ? { place } : {}), ...extra });

  it("turns into the place game, read in Vietnamese; the thing is said in the set's language", () => {
    const vi = previewItem(placeQ({ name: "con mèo", place: "table", where: "under" }, { image: "cat" }))!;
    expect(vi).toMatchObject({ minigame: "place-it", promptLang: "vi-VN", payload: { thing: { asset: "cat", name: "con mèo" }, place: "table", where: "under" } });
    expect(vi.payload).not.toHaveProperty("lang");
    const en = previewItem(placeQ({ name: "ball", place: "box", where: "in" }, { lang: "en-US" }))!;
    expect(en).toMatchObject({ promptLang: "vi-VN", payload: { thing: { asset: PLACE_FALLBACK_ASSET, name: "ball" }, where: "in", lang: "en-US" } });
    for (const item of [vi, en]) expect(validateItem(item).ok).toBe(true);
  });

  it("needs the thing's name and a spot the place has", () => {
    expect(questionProblem(placeQ({ name: "con mèo", place: "box", where: "in" }))).toBeNull();
    expect(questionProblem(placeQ({ name: "con mèo", place: "box", where: "under" }))).toBe("place");
    expect(questionProblem(placeQ({ name: "", place: "bed", where: "on" }))).toBe("place");
    expect(questionProblem(placeQ())).toBe("place");
  });

  it("reads `| đặt: con mèo / dưới / cái bàn`", () => {
    const r = parsePastedQuestions("| đặt: con mèo / dưới / cái bàn\n| đặt: quả bóng / trong / hộp\n| đặt: gấu bông / bên cạnh / giường\n| đặt: quyển sách / trên / ghế\n| đặt: con mèo / trong / bàn\n| đặt: con mèo / sau / bàn");
    expect(r.questions.map((q) => q.place)).toEqual([
      { name: "con mèo", place: "table", where: "under" },
      { name: "quả bóng", place: "box", where: "in" },
      { name: "gấu bông", place: "bed", where: "beside" },
      { name: "quyển sách", place: "chair", where: "on" },
    ]);
    expect(r.questions[0].prompt).toBe(PLACE_PROMPT);
    expect(r.errors.map((e) => e.line)).toEqual([5, 6]);
  });

  it("travels in question files and class sets", () => {
    const place = { name: "con mèo", place: "bed" as const, where: "under" as const };
    const file = parseQuestionsFile(exportQuestions([placeQ(place)]));
    expect(file.ok && file.value[0].place).toEqual(place);
    expect(parseSharedQuestions([placeQ(place)])[0].place).toEqual(place);
  });
});

describe("tone-mark questions", () => {
  const toneQ = (word?: string, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "t1", prompt: TONE_PROMPT, answers: [], kind: "tone", ...(word !== undefined ? { tone: { word } } : {}), ...extra });

  it("turns into the tone game with the picture", () => {
    const item = previewItem(toneQ("thỏ", { image: "rabbit" }))!;
    expect(item).toMatchObject({ minigame: "tone-mark", promptLang: "vi-VN", payload: { word: "thỏ", asset: "rabbit" } });
    expect(item.hints[2]).toContain("dấu hỏi");
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem(toneQ(" cá "))!.payload).toEqual({ word: "cá" });
  });

  it("needs one syllable with its mark where the rules put it", () => {
    expect(questionProblem(toneQ("ngựa"))).toBeNull();
    expect(questionProblem(toneQ("con cá"))).toBe("tone");
    expect(questionProblem(toneQ("hòa"))).toBe("tone");
    expect(questionProblem(toneQ(""))).toBe("tone");
    expect(questionProblem(toneQ())).toBe("tone");
  });

  it("reads `| dấu thanh: cá`", () => {
    const r = parsePastedQuestions("| dấu thanh: cá\nCon gì kêu meo meo? | dấu thanh: mèo\n| dấu thanh: con cá");
    expect(r.questions.map((q) => q.tone)).toEqual([{ word: "cá" }, { word: "mèo" }]);
    expect(r.questions.map((q) => q.prompt)).toEqual([TONE_PROMPT, "Con gì kêu meo meo?"]);
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([toneQ("sữa")]));
    expect(file.ok && file.value[0].tone).toEqual({ word: "sữa" });
    expect(parseSharedQuestions([toneQ("sữa")])[0].tone).toEqual({ word: "sữa" });
  });
});

describe("picture-graph questions", () => {
  const rows = [
    { name: "táo", count: 3, image: "apple" },
    { name: "chuối", count: 2 },
  ];
  const graphQ = (graph?: CustomQuestion["graph"]): CustomQuestion => ({ id: "g1", prompt: GRAPH_PROMPT, answers: [], kind: "graph", ...(graph ? { graph } : {}) });

  it("turns into the picture graph; rows without a picture get a shape of their own", () => {
    const item = previewItem(graphQ({ rows }))!;
    expect(item.minigame).toBe("picture-graph");
    expect(item.payload).toEqual({ rows: [{ asset: "apple", name: "táo", count: 3 }, { asset: "shape-circle", name: "chuối", count: 2 }] });
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs 2–4 rows with different names, 0–8 each, something to count", () => {
    expect(questionProblem(graphQ({ rows }))).toBeNull();
    expect(questionProblem(graphQ({ rows: [rows[0]!] }))).toBe("graph");
    expect(questionProblem(graphQ({ rows: [rows[0]!, { name: "táo", count: 1 }] }))).toBe("graph");
    expect(questionProblem(graphQ({ rows: [rows[0]!, { name: "chuối", count: 9 }] }))).toBe("graph");
    expect(questionProblem(graphQ({ rows: [{ name: "táo", count: 0 }, { name: "chuối", count: 0 }] }))).toBe("graph");
    expect(questionProblem(graphQ())).toBe("graph");
  });

  it("reads `| biểu đồ: táo 3, chuối 2, nho 5`", () => {
    const r = parsePastedQuestions("| biểu đồ: táo 3, chuối 2, nho 5\n| biểu đồ: táo 3\n| biểu đồ: táo 3, chuối mười");
    expect(r.questions.map((q) => q.graph)).toEqual([{ rows: [{ name: "táo", count: 3 }, { name: "chuối", count: 2 }, { name: "nho", count: 5 }] }]);
    expect(r.errors.map((e) => e.line)).toEqual([2, 3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([graphQ({ rows })]));
    expect(file.ok && file.value[0].graph).toEqual({ rows });
    expect(parseSharedQuestions([graphQ({ rows })])[0].graph).toEqual({ rows });
  });
});

describe("area-grid questions", () => {
  const areaQ = (area?: CustomQuestion["area"]): CustomQuestion => ({ id: "a1", prompt: area ? areaPrompt(area) : "Tô", answers: [], kind: "area", ...(area ? { area } : {}) });

  it("turns into the square grid; the prompt says the area and the perimeter", () => {
    const a = { cols: 8, rows: 5, area: 6, perimeter: 14 };
    expect(areaPrompt(a)).toContain("diện tích 6 ô vuông và chu vi 14 cạnh ô");
    const item = previewItem(areaQ(a))!;
    expect(item).toMatchObject({ minigame: "area-grid", payload: a });
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a rectangle on the grid with that area (and perimeter)", () => {
    expect(questionProblem(areaQ({ cols: 8, rows: 5, area: 12 }))).toBeNull();
    expect(questionProblem(areaQ({ cols: 4, rows: 3, area: 7 }))).toBe("area");
    expect(questionProblem(areaQ({ cols: 8, rows: 5, area: 6, perimeter: 11 }))).toBe("area");
    expect(questionProblem(areaQ())).toBe("area");
  });

  it("reads `| diện tích: 6`, `| diện tích: 6 / chu vi 14`, `| diện tích: 12 / lưới 6x4`", () => {
    const r = parsePastedQuestions("| diện tích: 6\n| diện tích: 6 / chu vi 14\n| diện tích: 12 / lưới 6x4\n| diện tích: 7 / lưới 4x3");
    expect(r.questions.map((q) => q.area)).toEqual([
      { cols: 8, rows: 5, area: 6 },
      { cols: 8, rows: 5, area: 6, perimeter: 14 },
      { cols: 6, rows: 4, area: 12 },
    ]);
    expect(r.questions[1]!.prompt).toBe(areaPrompt({ cols: 8, rows: 5, area: 6, perimeter: 14 }));
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const a = { cols: 8, rows: 5, area: 6, perimeter: 14 };
    const file = parseQuestionsFile(exportQuestions([areaQ(a)]));
    expect(file.ok && file.value[0].area).toEqual(a);
    expect(parseSharedQuestions([areaQ(a)])[0].area).toEqual(a);
  });
});

describe("question kinds in groups", () => {
  it("puts every kind in exactly one group", () => {
    const all = KIND_GROUPS.flatMap((g) => g.kinds);
    expect([...all].sort()).toEqual([...CUSTOM_KINDS].sort());
    expect(new Set(all).size).toBe(all.length);
    expect(KIND_GROUPS.map((g) => g.id)).toEqual(["basic", "math", "words", "world"]);
  });
});

describe("sun-and-shadow questions", () => {
  const shadowQ = (shadow?: CustomQuestion["shadow"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "s1", prompt: shadow ? shadowPrompt(shadow, "cái cây") : "Bóng", answers: [], kind: "shadow", ...(shadow ? { shadow } : {}), ...extra });

  it("turns into the shadow lab — a tree unless a picture is chosen", () => {
    const item = previewItem(shadowQ({ sun: "morning" }))!;
    expect(item).toMatchObject({ minigame: "shadow-lab", payload: { sun: "morning", object: { asset: "tree", name: "cái cây" } } });
    expect(item.prompt).toContain("Mặt Trời ở phía Đông");
    const sun = previewItem(shadowQ({ sun: "noon", ask: "sun" }, { image: "house" }))!;
    expect(sun.payload).toMatchObject({ sun: "noon", ask: "sun", object: { asset: "house" } });
    for (const i of [item, sun]) expect(validateItem(i).ok).toBe(true);
  });

  it("needs a time of day", () => {
    expect(questionProblem(shadowQ({ sun: "afternoon" }))).toBeNull();
    expect(questionProblem(shadowQ())).toBe("shadow");
  });

  it("reads `| bóng nắng: sáng`, `trưa`, `chiều / tìm Mặt Trời`", () => {
    const r = parsePastedQuestions("| bóng nắng: sáng\n| bóng nắng: trưa\n| bóng nắng: chiều / tìm Mặt Trời\n| bóng nắng: tối");
    expect(r.questions.map((q) => q.shadow)).toEqual([{ sun: "morning" }, { sun: "noon" }, { sun: "afternoon", ask: "sun" }]);
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([shadowQ({ sun: "noon", ask: "sun" })]));
    expect(file.ok && file.value[0].shadow).toEqual({ sun: "noon", ask: "sun" });
    expect(parseSharedQuestions([shadowQ({ sun: "noon" })])[0].shadow).toEqual({ sun: "noon" });
  });
});

describe("map questions", () => {
  const places = [
    { name: "nhà em", at: [2, 0] as [number, number] },
    { name: "chợ", at: [2, 3] as [number, number] },
    { name: "trường học", at: [0, 0] as [number, number] },
  ];
  const mapQ = (map?: CustomQuestion["map"]): CustomQuestion => ({ id: "m1", prompt: map ? mapPrompt(map) : "Bản đồ", answers: [], kind: "map", ...(map ? { map } : {}) });

  it("turns into the compass map, with place pictures guessed from the names", () => {
    const m = { cols: 4, rows: 3, places, ask: { kind: "dir" as const, from: 0, to: 1 } };
    expect(mapPrompt(m)).toBe("Nhìn bản đồ: chợ ở phía nào của nhà em?");
    const item = previewItem(mapQ(m))!;
    expect(item.minigame).toBe("compass-map");
    expect(item.payload).toMatchObject({ cols: 4, rows: 3, ask: { kind: "dir", from: 0, to: 1 }, places: [{ asset: "place-home" }, { asset: "place-market" }, { asset: "school" }] });
    expect(validateItem(item).ok).toBe(true);
    const walk = { ...m, ask: { kind: "walk" as const, from: 0, steps: [{ dir: "n" as const, n: 2 }, { dir: "e" as const, n: 1 }] } };
    expect(mapPrompt(walk)).toBe("Từ nhà em, đi 2 ô về phía Bắc rồi 1 ô về phía Đông. Em đến ô nào? Chạm vào ô đó nhé!");
    expect(validateItem(previewItem(mapQ(walk))!).ok).toBe(true);
  });

  it("refuses places off the map, not in a line for four directions, or a walk off the map", () => {
    expect(questionProblem(mapQ({ cols: 4, rows: 3, places, ask: { kind: "dir", from: 1, to: 2 } }))).toBe("map");
    expect(questionProblem(mapQ({ cols: 4, rows: 3, places, ask: { kind: "dir", from: 1, to: 2, eight: true } }))).toBeNull();
    expect(questionProblem(mapQ({ cols: 4, rows: 3, places, ask: { kind: "walk", from: 0, steps: [{ dir: "s", n: 1 }] } }))).toBe("map");
    expect(questionProblem(mapQ({ cols: 3, rows: 3, places, ask: { kind: "dir", from: 0, to: 2 } }))).toBe("map");
    expect(questionProblem(mapQ())).toBe("map");
  });

  it("reads `| bản đồ: nhà em 3,1; chợ 3,4; trường học 1,1 / hướng: nhà em > chợ` and `/ đi: nhà em, 2 bắc, 1 đông`", () => {
    const r = parsePastedQuestions(
      "| bản đồ: nhà em 3,1; chợ 3,4; trường học 1,1 / hướng: nhà em > chợ\n| bản đồ: nhà em 3,1; chợ 3,4; trường học 1,1 / đi: nhà em, 2 bắc, 1 đông\n| bản đồ: nhà em 3,1; chợ 1,4 / hướng 8: nhà em > chợ\n| bản đồ: nhà em 3,1; chợ 1,4 / hướng: nhà em > chợ",
    );
    expect(r.questions.map((q) => q.map)).toEqual([
      { cols: 4, rows: 3, places, ask: { kind: "dir", from: 0, to: 1 } },
      { cols: 4, rows: 3, places, ask: { kind: "walk", from: 0, steps: [{ dir: "n", n: 2 }, { dir: "e", n: 1 }] } },
      { cols: 4, rows: 3, places: [places[0], { name: "chợ", at: [0, 3] }], ask: { kind: "dir", from: 0, to: 1, eight: true } },
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const m = { cols: 4, rows: 3, places, ask: { kind: "dir" as const, from: 0, to: 1 } };
    const file = parseQuestionsFile(exportQuestions([mapQ(m)]));
    expect(file.ok && file.value[0].map).toEqual(m);
    expect(parseSharedQuestions([mapQ(m)])[0].map).toEqual(m);
  });
});

describe("calendar questions", () => {
  const calQ = (calendar?: CustomQuestion["calendar"]): CustomQuestion => ({ id: "c1", prompt: calendar ? calendarPrompt(calendar) : "Lịch", answers: [], kind: "calendar", ...(calendar ? { calendar } : {}) });

  it("turns into the calendar game, with a prompt for each kind of question", () => {
    const w = { year: 2027, month: 1, ask: { kind: "weekday" as const, day: 15 } };
    expect(calendarPrompt(w)).toBe("Xem lịch tháng 1: ngày 15 là thứ mấy? Chạm vào tên thứ ở hàng trên cùng.");
    expect(calendarPrompt({ year: 2027, month: 1, ask: { kind: "shift", from: 12, by: -7 } })).toBe("Hôm nay là ngày 12. Một tuần trước là ngày nào? Chạm vào ngày đó trên lịch.");
    expect(calendarPrompt({ year: 2027, month: 1, ask: { kind: "find", weekday: 6, last: true } })).toBe("Chủ nhật cuối cùng của tháng 1 là ngày nào? Chạm vào ngày đó trên lịch.");
    const item = previewItem(calQ(w))!;
    expect(item).toMatchObject({ minigame: "calendar-read", payload: w });
    expect(item.hints[2]).toBe("Ngày 15 là Thứ Sáu.");
    expect(validateItem(item).ok).toBe(true);
  });

  it("refuses days outside the month", () => {
    expect(questionProblem(calQ({ year: 2027, month: 2, ask: { kind: "weekday", day: 29 } }))).toBe("calendar");
    expect(questionProblem(calQ({ year: 2027, month: 1, ask: { kind: "shift", from: 30, by: 3 } }))).toBe("calendar");
    expect(questionProblem(calQ())).toBe("calendar");
  });

  it("reads `| lịch: 1/2027, ngày 15`, `từ 12, 3 ngày nữa`, `từ 12, 1 tuần trước`, `chủ nhật cuối cùng`", () => {
    const r = parsePastedQuestions("| lịch: 1/2027, ngày 15\n| lịch: 1/2027, từ 12, 3 ngày nữa\n| lịch: 1/2027, từ 12, 1 tuần trước\n| lịch: 1/2027, chủ nhật cuối cùng\n| lịch: 1/2027, thứ hai đầu tiên\n| lịch: 2/2027, ngày 30");
    expect(r.questions.map((q) => q.calendar!.ask)).toEqual([
      { kind: "weekday", day: 15 },
      { kind: "shift", from: 12, by: 3 },
      { kind: "shift", from: 12, by: -7 },
      { kind: "find", weekday: 6, last: true },
      { kind: "find", weekday: 0 },
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([6]);
  });

  it("travels in question files and class sets", () => {
    const c = { year: 2027, month: 1, ask: { kind: "find" as const, weekday: 0 } };
    const file = parseQuestionsFile(exportQuestions([calQ(c)]));
    expect(file.ok && file.value[0].calendar).toEqual(c);
    expect(parseSharedQuestions([calQ(c)])[0].calendar).toEqual(c);
  });
});

describe("share-equally questions", () => {
  const shareQ = (share?: CustomQuestion["share"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "s1", prompt: share ? sharePrompt(share) : "Chia", answers: [], kind: "share", ...(share ? { share } : {}), ...extra });

  it("turns into the share game — sweets unless a thing is named; a remainder is allowed when it doesn't divide", () => {
    expect(sharePrompt({ total: 12, groups: 3 })).toBe("Chia đều 12 cái kẹo cho 3 bạn nhé! Chạm vào đĩa của từng bạn để chia, xong thì bấm Xong.");
    const item = previewItem(shareQ({ total: 12, groups: 3 }))!;
    expect(item).toMatchObject({ minigame: "share-equal", payload: { total: 12, groups: 3, thing: { asset: "candy", name: "cái kẹo" } } });
    const odd = previewItem(shareQ({ total: 7, groups: 3, name: "quả táo" }, { image: "apple" }))!;
    expect(odd.payload).toMatchObject({ total: 7, groups: 3, remainder: true, thing: { asset: "apple", name: "quả táo" } });
    expect(odd.prompt).toContain("để lại trong bát");
    for (const i of [item, odd]) expect(validateItem(i).ok).toBe(true);
  });

  it("needs at least one each", () => {
    expect(questionProblem(shareQ({ total: 2, groups: 3 }))).toBe("share");
    expect(questionProblem(shareQ())).toBe("share");
  });

  it("reads `| chia đều: 12 / 3` and `| chia đều: 14 quả táo / 4 bạn`", () => {
    const r = parsePastedQuestions("| chia đều: 12 / 3\n| chia đều: 14 quả táo / 4 bạn\n| chia đều: 2 / 5");
    expect(r.questions.map((q) => q.share)).toEqual([{ total: 12, groups: 3 }, { total: 14, groups: 4, name: "quả táo" }]);
    expect(r.questions[1]!.prompt).toBe(sharePrompt({ total: 14, groups: 4, name: "quả táo" }));
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([shareQ({ total: 9, groups: 3, name: "quả dâu" })]));
    expect(file.ok && file.value[0].share).toEqual({ total: 9, groups: 3, name: "quả dâu" });
    expect(parseSharedQuestions([shareQ({ total: 9, groups: 3 })])[0].share).toEqual({ total: 9, groups: 3 });
  });
});

describe("size-order questions", () => {
  const sizeQ = (size?: CustomQuestion["size"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "z1", prompt: size ? sizePrompt(size) : "Xếp", answers: [], kind: "size", ...(size ? { size } : {}), ...extra });

  it("turns into the size game, sizes mixed up; towers when asked", () => {
    expect(sizePrompt({ count: 4, order: "small-first", name: "gấu bông" })).toBe("Chạm vào các gấu bông từ nhỏ nhất đến lớn nhất nhé!");
    expect(sizePrompt({ count: 3, order: "big-first", tower: true })).toBe("Chạm vào các tháp từ cao nhất đến thấp nhất nhé!");
    const item = previewItem(sizeQ({ count: 4, order: "small-first", name: "gấu bông" }, { image: "teddy" }))!;
    expect(item).toMatchObject({ minigame: "size-order", payload: { asset: "teddy", name: "gấu bông", order: "small-first", sizes: SIZE_SHUFFLES[4] } });
    const tower = previewItem(sizeQ({ count: 5, order: "big-first", tower: true }))!;
    expect(tower.payload).toMatchObject({ style: "tower", sizes: SIZE_SHUFFLES[5] });
    for (const i of [item, tower]) expect(validateItem(i).ok).toBe(true);
  });

  it("needs 3 to 5 things", () => {
    expect(questionProblem(sizeQ({ count: 6, order: "small-first" }))).toBe("size");
    expect(questionProblem(sizeQ())).toBe("size");
  });

  it("reads `| xếp cỡ: 4 gấu bông / nhỏ trước` and `| xếp cỡ: 5 tháp / cao trước`", () => {
    const r = parsePastedQuestions("| xếp cỡ: 4 gấu bông / nhỏ trước\n| xếp cỡ: 5 tháp / cao trước\n| xếp cỡ: 3 quả bóng / lớn trước\n| xếp cỡ: 7 quả bóng / lớn trước");
    expect(r.questions.map((q) => q.size)).toEqual([
      { count: 4, order: "small-first", name: "gấu bông" },
      { count: 5, order: "big-first", tower: true },
      { count: 3, order: "big-first", name: "quả bóng" },
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([4]);
  });

  it("travels in question files and class sets", () => {
    const file = parseQuestionsFile(exportQuestions([sizeQ({ count: 3, order: "big-first", tower: true })]));
    expect(file.ok && file.value[0].size).toEqual({ count: 3, order: "big-first", tower: true });
    expect(parseSharedQuestions([sizeQ({ count: 4, order: "small-first", name: "cá" })])[0].size).toEqual({ count: 4, order: "small-first", name: "cá" });
  });
});

describe("spot-the-difference questions", () => {
  const spotQ = (spot?: CustomQuestion["spot"]): CustomQuestion => ({ id: "s1", prompt: spot ? spotPrompt(spot.diffs) : "Tìm", answers: [], kind: "spot", ...(spot ? { spot } : {}) });

  it("turns into two pictures from the theme, the same every time for one seed", () => {
    expect(spotPrompt(2)).toBe("Hai bức tranh có 2 chỗ khác nhau. Chạm vào chỗ khác ở tranh bên phải nhé!");
    const q = spotQ({ cols: 3, rows: 3, diffs: 2, theme: "fruits", seed: 42 });
    const item = previewItem(q)!;
    expect(item.minigame).toBe("spot-difference");
    expect(validateItem(item).ok).toBe(true);
    const p = item.payload as { left: (string | null)[]; right: (string | null)[] };
    expect(p.left.filter((a, k) => a !== p.right[k])).toHaveLength(2);
    expect(previewItem({ ...q, id: "other" })!.payload).toEqual(item.payload);
    expect(previewItem(spotQ({ cols: 3, rows: 3, diffs: 2, theme: "fruits", seed: 43 }))!.payload).not.toEqual(item.payload);
  });

  it("can compare look-alike letters (b d p q)", () => {
    const item = previewItem(spotQ({ cols: 3, rows: 3, diffs: 2, theme: "letters", seed: 7 }))!;
    const p = item.payload as { left: (string | null)[]; glyphs?: boolean };
    expect(p.glyphs).toBe(true);
    for (const a of p.left) if (a) expect(["b", "d", "p", "q"]).toContain(a);
    expect(validateItem(item).ok).toBe(true);
    expect(parsePastedQuestions("| điểm khác: 3x3, 2 chỗ, chữ cái").questions[0].spot!.theme).toBe("letters");
  });

  it("needs a 2–5 × 2–4 grid and 1–5 differences", () => {
    expect(questionProblem(spotQ({ cols: 6, rows: 3, diffs: 2, theme: "shapes", seed: 1 }))).toBe("spot");
    expect(questionProblem(spotQ({ cols: 2, rows: 2, diffs: 5, theme: "shapes", seed: 1 }))).toBe("spot");
    expect(questionProblem(spotQ())).toBe("spot");
  });

  it("reads `| điểm khác: 3x3, 2 chỗ, con vật`", () => {
    const r = parsePastedQuestions("| điểm khác: 3x3, 2 chỗ, con vật\n| điểm khác: 4×3, 3 chỗ\n| điểm khác: 2x2, 6 chỗ");
    expect(r.questions.map((q) => ({ ...q.spot, seed: undefined }))).toEqual([
      { cols: 3, rows: 3, diffs: 2, theme: "animals", seed: undefined },
      { cols: 4, rows: 3, diffs: 3, theme: "shapes", seed: undefined },
    ]);
    expect(r.questions[0].spot!.seed).not.toBe(r.questions[1].spot!.seed);
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files", () => {
    const file = parseQuestionsFile(exportQuestions([spotQ({ cols: 3, rows: 2, diffs: 1, theme: "toys", seed: 9 })]));
    expect(file.ok && file.value[0].spot).toEqual({ cols: 3, rows: 2, diffs: 1, theme: "toys", seed: 9 });
  });
});

describe("English questions in the newer kinds", () => {
  it("pass English to the game, so its buttons and labels are in English", () => {
    const qs: CustomQuestion[] = [
      { id: "e1", prompt: "Set the clock", answers: [], kind: "clock", clock: { hour: 3, minute: 0 }, lang: "en-US" },
      { id: "e2", prompt: "Find them", answers: [], kind: "spot", spot: { cols: 2, rows: 2, diffs: 1, theme: "animals", seed: 1 }, lang: "en-US" },
      { id: "e3", prompt: "Small to big", answers: [], kind: "size", size: { count: 3, order: "small-first", name: "cats" }, lang: "en-US" },
      { id: "e4", prompt: "Share", answers: [], kind: "share", share: { total: 6, groups: 3, name: "apples" }, lang: "en-US" },
      { id: "e5", prompt: "What day?", answers: [], kind: "calendar", calendar: { year: 2027, month: 1, ask: { kind: "weekday", day: 15 } }, lang: "en-US" },
      { id: "e6", prompt: "Count", answers: [], kind: "graph", graph: { rows: [{ name: "cats", count: 2 }, { name: "dogs", count: 1 }] }, lang: "en-US" },
    ];
    for (const q of qs) {
      const item = previewItem(q)!;
      expect(item, q.kind).toBeTruthy();
      expect(item.promptLang, q.kind).toBe("en-US");
      expect((item.payload as { lang?: string }).lang, q.kind).toBe("en-US");
      expect(validateItem(item).ok, q.kind).toBe(true);
    }
  });
});

describe("code-a-path questions", () => {
  const code = { cols: 4, rows: 3, start: [2, 0] as [number, number], goal: [0, 3] as [number, number], walls: [[1, 1], [2, 2]] as [number, number][] };
  const codeQ = (c?: CustomQuestion["code"]): CustomQuestion => ({ id: "c1", prompt: CODE_PROMPT, answers: [], kind: "code", ...(c ? { code: c } : {}) });

  it("turns into the coding game with two spare steps", () => {
    const item = previewItem(codeQ(code))!;
    expect(item).toMatchObject({ minigame: "code-path", payload: { ...code, maxSteps: 7 } });
    expect(validateItem(item).ok).toBe(true);
    expect(codeSteps(code)).toBe(5);
  });

  it("can be the way to school: a child, the school, rows of trees", () => {
    const item = previewItem({ ...codeQ({ ...code, scene: "school" }), prompt: CODE_SCHOOL_PROMPT })!;
    expect(item.payload).toMatchObject({ hero: "girl", goalAsset: "school", wallAsset: "tree" });
    expect(validateItem(item).ok).toBe(true);
  });

  it("needs a carrot the rabbit can reach", () => {
    expect(questionProblem(codeQ({ ...code, walls: [[1, 0], [2, 1]] }))).toBe("code");
    expect(questionProblem(codeQ({ ...code, goal: [2, 0] }))).toBe("code");
    expect(questionProblem(codeQ())).toBe("code");
  });

  it("reads `| lập trình: 4x3; thỏ 3,1; cà rốt 1,4; đá 2,2 3,3` (row, column from 1)", () => {
    const r = parsePastedQuestions("| lập trình: 4x3; thỏ 3,1; cà rốt 1,4; đá 2,2 3,3\n| lập trình: 3x3; thỏ 1,1; cà rốt 3,3\n| lập trình: 3x3; thỏ 1,1; cà rốt 1,1\n| lập trình: 3x3; thỏ 1,1; cà rốt 3,3; trường");
    expect(r.questions.map((q) => q.code)).toEqual([code, { cols: 3, rows: 3, start: [0, 0], goal: [2, 2], walls: [] }, { cols: 3, rows: 3, start: [0, 0], goal: [2, 2], walls: [], scene: "school" }]);
    expect(r.questions[2].prompt).toBe(CODE_SCHOOL_PROMPT);
    expect(r.errors.map((e) => e.line)).toEqual([3]);
  });

  it("travels in question files", () => {
    const file = parseQuestionsFile(exportQuestions([codeQ(code)]));
    expect(file.ok && file.value[0].code).toEqual(code);
  });
});

describe("word-search questions", () => {
  const wsQ = (words?: CustomQuestion["words"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "w1", prompt: WORDS_PROMPT, answers: [], kind: "words", ...(words ? { words } : {}), ...extra });

  it("hides the words in a grid the same way every time for one seed; English questions fill with English letters", () => {
    const q = wsQ({ list: ["mèo", "vịt", "thỏ"], size: 5, seed: 3 });
    const item = previewItem(q)!;
    expect(item.minigame).toBe("word-search");
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem({ ...q, id: "other" })!.payload).toEqual(item.payload);
    const en = previewItem(wsQ({ list: ["cat", "dog"], size: 5, seed: 3 }, { lang: "en-US" }))!;
    expect((en.payload as { lang?: string; grid: string[][] }).lang).toBe("en-US");
    for (const ch of (en.payload as { grid: string[][] }).grid.flat()) expect(ch).toMatch(/^[A-Z]$/);
  });

  it("needs 2–5 words of 2–7 letters that fit the grid", () => {
    expect(questionProblem(wsQ({ list: ["mèo"], size: 5, seed: 1 }))).toBe("words");
    expect(questionProblem(wsQ({ list: ["elephant", "cat"], size: 7, seed: 1 }))).toBe("words");
    expect(questionProblem(wsQ({ list: ["horse", "zebra"], size: 4, seed: 1 }))).toBe("words");
    expect(questionProblem(wsQ({ list: ["con mèo", "cá"], size: 5, seed: 1 }))).toBe("words");
  });

  it("reads `| tìm chữ: mèo, vịt, thỏ` (grid sized to the longest word)", () => {
    const r = parsePastedQuestions("| tìm chữ: mèo, vịt, thỏ\n| tìm chữ: apple, lemon, pear, fig");
    expect(r.questions[0]!.words).toMatchObject({ list: ["mèo", "vịt", "thỏ"], size: 5 });
    expect(r.questions[1]!.words).toMatchObject({ list: ["apple", "lemon", "pear", "fig"], size: 6 });
    expect(r.errors).toEqual([]);
  });

  it("travels in question files", () => {
    const file = parseQuestionsFile(exportQuestions([wsQ({ list: ["cat", "dog"], size: 5, seed: 9 })]));
    expect(file.ok && file.value[0].words).toEqual({ list: ["cat", "dog"], size: 5, seed: 9 });
  });
});

describe("ten-frame questions", () => {
  const fq = (frame: CustomQuestion["frame"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "f1", prompt: "", answers: [], kind: "frame", ...(frame ? { frame } : {}), ...extra });

  it("plays on one frame up to ten and on two frames past ten; the prompt follows the numbers", () => {
    const one = previewItem(fq({ given: 6, target: 10 }, { prompt: framePrompt({ given: 6, target: 10 }) }))!;
    expect(one.minigame).toBe("ten-frame");
    expect(one.payload).toMatchObject({ frames: 1, given: 6, target: 10 });
    expect(validateItem(one).ok).toBe(true);
    expect(previewItem(fq({ given: 8, target: 13 }, { prompt: "x" }))!.payload).toMatchObject({ frames: 2 });
    expect(framePrompt({ given: 0, target: 7 })).toMatch(/Đặt 7 chấm/);
    expect(framePrompt({ given: 6, target: 10 })).toMatch(/cho đủ 10/);
    expect(framePrompt({ given: 8, target: 13 })).toMatch(/8 \+ 5/);
    const apples = previewItem(fq({ given: 0, target: 4 }, { prompt: "x", image: "apple" }))!;
    expect(apples.payload).toMatchObject({ asset: "apple" });
  });

  it("can take away: `| khung mười: 13 − 5` crosses out counters on two frames", () => {
    const r = parsePastedQuestions("| khung mười: 13 − 5\n| khung mười: 7 - 2");
    expect(r.questions.map((q) => q.frame)).toEqual([{ given: 13, target: 8, take: true }, { given: 7, target: 5, take: true }]);
    expect(r.questions[0]!.prompt).toMatch(/13 − 5/);
    const item = previewItem(r.questions[0]!)!;
    expect(item.payload).toMatchObject({ frames: 2, given: 13, target: 8, take: true });
    expect(validateItem(item).ok).toBe(true);
    expect(questionProblem(fq({ given: 4, target: 6, take: true }, { prompt: "x" }))).toBe("frame");
  });

  it("needs given < target ≤ 20", () => {
    expect(questionProblem(fq({ given: 5, target: 5 }, { prompt: "x" }))).toBe("frame");
    expect(questionProblem(fq({ given: 3, target: 21 }, { prompt: "x" }))).toBe("frame");
    expect(questionProblem(fq({ given: 3, target: 9 }, { prompt: "x" }))).toBeNull();
  });

  it("reads `| khung mười: 8 + 5`, `| khung mười: 7` and `| khung mười: 6 → 10`", () => {
    const r = parsePastedQuestions("| khung mười: 8 + 5\n| khung mười: 7\n| khung mười: 6 → 10");
    expect(r.questions.map((q) => q.frame)).toEqual([{ given: 8, target: 13 }, { given: 0, target: 7 }, { given: 6, target: 10 }]);
    expect(r.questions[2]!.prompt).toMatch(/cho đủ 10/);
  });
});

describe("copy-a-picture questions", () => {
  const cq = (copy: CustomQuestion["copy"]): CustomQuestion => ({ id: "c1", prompt: "x", answers: [], kind: "copy", ...(copy ? { copy } : {}) });

  it("plays the model as a grid-copy item; mirror keeps the model on the left half", () => {
    const item = previewItem(cq({ cols: 3, rows: 3, cells: [[0, 1], [1, 1]] }))!;
    expect(item.minigame).toBe("grid-copy");
    expect(validateItem(item).ok).toBe(true);
    const m = previewItem(cq({ cols: 4, rows: 3, cells: [[0, 0], [2, 1]], mirror: true }))!;
    expect(m.payload).toMatchObject({ mirror: true, cols: 4 });
    expect(validateItem(m).ok).toBe(true);
  });

  it("needs at least one model cell, inside the grid (left half when mirrored, with an even number of columns)", () => {
    expect(questionProblem(cq({ cols: 3, rows: 3, cells: [] }))).toBe("copy");
    expect(questionProblem(cq({ cols: 4, rows: 3, cells: [[0, 3]], mirror: true }))).toBe("copy");
    expect(questionProblem(cq({ cols: 5, rows: 3, cells: [[0, 0]], mirror: true }))).toBe("copy");
  });

  it("reads `| vẽ theo mẫu: 3x3; 1,2 2,2` (rows and columns from 1) and `; đối xứng`", () => {
    const r = parsePastedQuestions("| vẽ theo mẫu: 3x3; 1,2 2,1 2,2\n| vẽ theo mẫu: 4x3; 1,1 3,2; đối xứng");
    expect(r.questions[0]!.copy).toEqual({ cols: 3, rows: 3, cells: [[0, 1], [1, 0], [1, 1]] });
    expect(r.questions[1]!.copy).toEqual({ cols: 4, rows: 3, cells: [[0, 0], [2, 1]], mirror: true });
    expect(r.questions[1]!.prompt).toMatch(/đối xứng/);
  });
});

describe("punctuation questions", () => {
  const pq = (text: string, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "p1", prompt: PUNCT_PROMPT, answers: [], kind: "punct", punct: { text }, ...extra });

  it("splits the typed sentence into words and the marks after them; the palette adds a look-alike choice", () => {
    expect(splitPunct("Em thích cam, xoài.")).toEqual({ words: ["Em", "thích", "cam", "xoài"], marks: [null, null, ",", "."] });
    expect(splitPunct("Mẹ ơi , con về !")).toEqual({ words: ["Mẹ", "ơi", "con", "về"], marks: [null, ",", null, "!"] });
    const item = previewItem(pq("Bạn tên là gì?"))!;
    expect(item.minigame).toBe("punctuate");
    expect(item.payload).toMatchObject({ words: ["Bạn", "tên", "là", "gì"], palette: [".", "?"] });
    expect(validateItem(item).ok).toBe(true);
    expect((previewItem(pq("I like cats.", { lang: "en-US" }))!.payload as { lang?: string }).lang).toBe("en-US");
  });

  it("needs at least one mark, no two marks in a row, and 2–14 words", () => {
    expect(questionProblem(pq("Em đi học"))).toBe("punct");
    expect(questionProblem(pq("Ồ!!"))).toBe("punct");
    expect(questionProblem(pq(", em đi."))).toBe("punct");
    expect(questionProblem(pq("Em đi học."))).toBeNull();
  });

  it("reads `| dấu câu: …`", () => {
    const r = parsePastedQuestions("| dấu câu: Mẹ ơi, con đi học nhé.");
    expect(r.questions[0]).toMatchObject({ kind: "punct", punct: { text: "Mẹ ơi, con đi học nhé." } });
  });
});

describe("clap questions", () => {
  const cq = (text: string, extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "c1", prompt: "x", answers: [], kind: "clap", clap: { text }, ...extra });

  it("splits Vietnamese at spaces and English at hyphens or dots into the parts to clap", () => {
    expect(clapParts("quả bóng  bay")).toEqual(["quả", "bóng", "bay"]);
    expect(clapParts("el-e-phant")).toEqual(["el", "e", "phant"]);
    expect(clapParts("but·ter·fly")).toEqual(["but", "ter", "fly"]);
    const item = previewItem(cq("con mèo", { image: "cat" }))!;
    expect(item).toMatchObject({ minigame: "clap-syllables", payload: { parts: ["con", "mèo"], asset: "cat" } });
    expect(validateItem(item).ok).toBe(true);
    expect(previewItem(cq("ti-ger", { lang: "en-US" }))!.payload).toMatchObject({ parts: ["ti", "ger"], lang: "en-US" });
    expect(clapPrompt({ text: "con mèo" })).toMatch(/con mèo/);
  });

  it("needs 1–6 parts", () => {
    expect(questionProblem(cq(" "))).toBe("clap");
    expect(questionProblem(cq("một hai ba bốn năm sáu bảy"))).toBe("clap");
  });

  it("reads `| vỗ tay: quả bóng bay`", () => {
    const r = parsePastedQuestions("| vỗ tay: quả bóng bay");
    expect(r.questions[0]).toMatchObject({ kind: "clap", clap: { text: "quả bóng bay" } });
    expect(r.questions[0]!.prompt).toMatch(/quả bóng bay/);
  });
});

describe("paint questions", () => {
  const pq = (things: NonNullable<CustomQuestion["paint"]>["things"], extra: Partial<CustomQuestion> = {}): CustomQuestion => ({ id: "p1", prompt: "", answers: [], kind: "paint", paint: { things }, ...extra });

  it("turns into paint-it: the palette is the colours used plus one more; the prompt names each colour", () => {
    const things = [{ name: "quả bóng", color: "red" as const, image: "ball" }, { name: "con mèo", color: "yellow" as const }, { name: "ngôi sao", color: null }];
    const q = pq(things, { prompt: paintPrompt({ things }) });
    expect(q.prompt).toBe("Tô quả bóng màu đỏ, con mèo màu vàng nhé!");
    const item = previewItem(q)!;
    expect(item.minigame).toBe("paint-it");
    const p = item.payload as { palette: string[]; targets: (string | null)[]; objects: { asset: string }[] };
    expect(p.targets).toEqual(["red", "yellow", null]);
    expect(p.palette).toHaveLength(3);
    expect(p.palette).toEqual(expect.arrayContaining(["red", "yellow"]));
    expect(p.objects[0]!.asset).toBe("ball");
    // Chưa có hình: hình khối thay thế, mỗi đồ vật một hình.
    expect(new Set(p.objects.map((o) => o.asset)).size).toBe(3);
    expect(validateItem(item).ok).toBe(true);
    expect(paintPrompt({ things: [{ name: "ball", color: "red" }, { name: "cat", color: "blue" }] }, "en-US")).toBe("Colour the ball red and the cat blue!");
  });

  it("draws shapes to paint into when a thing is named after a shape", () => {
    const item = previewItem(pq([{ name: "Hình tròn", color: "red" }, { name: "hình tam giác", color: null }, { name: "con mèo", color: "blue", image: "cat" }], { prompt: "x" }))!;
    expect((item.payload as { objects: unknown[] }).objects).toEqual([{ shape: "circle", name: "Hình tròn" }, { shape: "triangle", name: "hình tam giác" }, { asset: "cat", name: "con mèo" }]);
  });

  it("needs 2–6 things, at least one to paint", () => {
    expect(questionProblem(pq([{ name: "quả bóng", color: "red" }], { prompt: "x" }))).toBe("paint");
    expect(questionProblem(pq([{ name: "quả bóng", color: null }, { name: "con mèo", color: null }], { prompt: "x" }))).toBe("paint");
    expect(questionProblem(pq([{ name: " ", color: "red" }, { name: "con mèo", color: null }], { prompt: "x" }))).toBe("paint");
  });

  it("reads `| tô màu: quả bóng = đỏ; con mèo = xanh lá; ngôi sao` (English colour names too)", () => {
    const r = parsePastedQuestions("| tô màu: quả bóng = đỏ; con mèo = xanh lá; ngôi sao\n| tô màu: ball = red; cat = blue");
    expect(r.questions[0]!.paint!.things).toEqual([{ name: "quả bóng", color: "red" }, { name: "con mèo", color: "green" }, { name: "ngôi sao", color: null }]);
    expect(r.questions[0]!.prompt).toMatch(/xanh lá/);
    expect(r.questions[1]!.paint!.things).toEqual([{ name: "ball", color: "red" }, { name: "cat", color: "blue" }]);
  });
});
