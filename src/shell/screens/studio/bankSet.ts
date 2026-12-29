import { assetDef } from "../../../assets/theme";
import { questionProblem, wordsSize, type CustomPlace, type CustomQuestion } from "../../../content/custom";
import { hashString } from "../../../lib/random";
import type { PaintItPayload, ClapSyllablesPayload, SizeOrderPayload, CodePathPayload, GridCopyPayload, PunctuatePayload, TenFramePayload, WordSearchPayload, CalendarReadPayload, Card, ClockSetPayload, CompassMapPayload, ShareEqualPayload, PictureGraphPayload, ShadowLabPayload, BodyMapPayload, PickAllPayload, SafePathPayload, SpellWordPayload, TapCountPayload, DragMatchPayload, Item, MultipleChoicePayload, OrderSequencePayload, Region, SortBinsPayload, SubjectModule, ThermometerReadPayload, Tier } from "../../../content/types";
import { thermoContext } from "../../../content/thermo";
import { mulberry32, shuffle } from "../../../lib/random";

const COPYABLE = new Set(["multiple-choice", "thermometer-read", "clock-set", "order-sequence", "drag-match", "memory-flip", "sort-bins", "tap-count", "spell-word", "pick-all", "safe-path", "body-map", "float-sink-lab", "magnet-lab", "melt-lab", "light-lab", "circuit-lab", "place-it", "tone-mark", "shadow-lab", "picture-graph", "compass-map", "calendar-read", "share-equal", "word-search", "punctuate", "absorb-lab", "ten-frame", "grid-copy", "code-path", "size-order", "clap-syllables", "paint-it"]);
const usable = (s: SubjectModule, region: Region, tier: Tier) => (s.items ?? []).filter((i) => COPYABLE.has(i.minigame) && i.tier === tier && region.skills.includes(i.skillId));

/** Chữ của một thẻ: chữ có sẵn, không thì tên hình. Thẻ lặp hình nhiều lần (3 quả táo) không chép được → null. */
const cardText = (c: Card) => ((c.count ?? 1) > 1 ? null : (c.text ?? (c.asset ? assetDef(c.asset).label : null)));
const english = (item: Item) => (item.promptLang === "en-US" ? { lang: "en-US" as const } : {});

/** Sắp xếp → `order`; nối cặp, lật thẻ → `pairs`; xếp nhóm → `groups` (giữ hình). Không chép được thì null. */
function structuredQuestion(item: Item): Omit<CustomQuestion, "id"> | null {
  if (item.minigame === "tap-count") {
    const p = item.payload as TapCountPayload;
    const asset = p.groups[0]!.asset;
    if (p.groups.some((g) => g.asset !== asset)) return null;
    return { kind: "count", prompt: item.prompt, answers: [], image: asset, count: { counts: p.groups.map((g) => g.count) }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "spell-word") {
    const p = item.payload as SpellWordPayload;
    return { kind: "spell", prompt: item.prompt, answers: [], ...(p.asset ? { image: p.asset } : {}), spell: { letters: [...p.letters], distractors: [...(p.distractors ?? [])] }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "word-search") {
    // Bảng chữ dựng lại từ danh sách từ (cố định theo id câu gốc).
    const p = item.payload as WordSearchPayload;
    const list = p.words.map((w) => w.text);
    return { kind: "words", prompt: item.prompt, answers: [], words: { list, size: Math.max(wordsSize(list), p.grid.length), seed: hashString(item.id) % 100000 }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "punctuate") {
    const p = item.payload as PunctuatePayload;
    return { kind: "punct", prompt: item.prompt, answers: [], punct: { text: p.words.map((w, i) => w + (p.marks[i] ?? "")).join(" ") }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "ten-frame") {
    const p = item.payload as TenFramePayload;
    return { kind: "frame", prompt: item.prompt, answers: [], ...(p.asset ? { image: p.asset } : {}), frame: { given: p.given, target: p.target, ...(p.take ? { take: true as const } : {}) }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "grid-copy") {
    const p = item.payload as GridCopyPayload;
    return { kind: "copy", prompt: item.prompt, answers: [], copy: { cols: p.cols, rows: p.rows, cells: p.cells.map(([r, c]) => [r, c] as [number, number]), ...(p.mirror ? { mirror: true as const } : {}) } };
  }
  if (item.minigame === "paint-it") {
    const p = item.payload as PaintItPayload;
    return { kind: "paint", prompt: item.prompt, answers: [], paint: { things: p.objects.map((o, i) => ({ name: o.name, color: p.targets[i] ?? null, ...(o.asset ? { image: o.asset } : {}) })) }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "clap-syllables") {
    const p = item.payload as ClapSyllablesPayload;
    const en = p.lang === "en-US";
    return { kind: "clap", prompt: item.prompt, answers: [], ...(p.asset ? { image: p.asset } : {}), clap: { text: p.parts.join(en ? "-" : " ") }, ...(en ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "size-order") {
    const p = item.payload as SizeOrderPayload;
    const tower = p.style === "tower";
    return {
      kind: "size",
      prompt: item.prompt,
      answers: [],
      ...(tower ? {} : { image: p.asset }),
      size: { count: p.sizes.length, order: p.order, ...(tower ? { tower: true } : { name: p.name }) },
      ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}),
    };
  }
  if (item.minigame === "code-path") {
    const p = item.payload as CodePathPayload;
    const school = p.goalAsset === "school" && (p.hero === "girl" || p.hero === "boy");
    return {
      kind: "code",
      prompt: item.prompt,
      answers: [],
      code: { cols: p.cols, rows: p.rows, start: [p.start[0], p.start[1]], goal: [p.goal[0], p.goal[1]], walls: p.walls.map(([r, c]) => [r, c] as [number, number]), ...(school ? { scene: "school" as const } : {}) },
    };
  }
  const LABS = { "float-sink-lab": "float", "magnet-lab": "magnet", "melt-lab": "melt", "light-lab": "light", "circuit-lab": "circuit", "absorb-lab": "absorb" } as const;
  if (item.minigame in LABS) {
    const p = item.payload as { object: { asset: string; name: string }; floats?: boolean; magnetic?: boolean; melts?: boolean; transparent?: boolean; conducts?: boolean; absorbs?: boolean; heat?: "sun" | "fire" };
    const lab = LABS[item.minigame as keyof typeof LABS];
    const yes = !!(p.floats ?? p.magnetic ?? p.melts ?? p.transparent ?? p.conducts ?? p.absorbs);
    return { kind: "lab", prompt: item.prompt, answers: [], image: p.object.asset, lab: { lab, name: p.object.name, yes, ...(p.heat === "fire" ? { heat: "fire" as const } : {}) } };
  }
  if (item.minigame === "calendar-read") {
    const p = item.payload as CalendarReadPayload;
    return { kind: "calendar", prompt: item.prompt, answers: [], calendar: structuredClone(p) };
  }
  if (item.minigame === "share-equal") {
    const p = item.payload as ShareEqualPayload;
    return { kind: "share", prompt: item.prompt, answers: [], image: p.thing.asset, share: { total: p.total, groups: p.groups, name: p.thing.name } };
  }
  if (item.minigame === "compass-map") {
    const p = item.payload as CompassMapPayload;
    return { kind: "map", prompt: item.prompt, answers: [], map: { cols: p.cols, rows: p.rows, places: p.places.map((x) => ({ name: x.name, at: [x.at[0], x.at[1]], image: x.asset })), ask: structuredClone(p.ask) } };
  }
  if (item.minigame === "shadow-lab") {
    const p = item.payload as ShadowLabPayload;
    return { kind: "shadow", prompt: item.prompt, answers: [], image: p.object.asset, shadow: { sun: p.sun, name: p.object.name, ...(p.ask === "sun" ? { ask: "sun" as const } : {}) } };
  }
  if (item.minigame === "picture-graph") {
    const p = item.payload as PictureGraphPayload;
    return { kind: "graph", prompt: item.prompt, answers: [], graph: { rows: p.rows.map((r) => ({ name: r.name, count: r.count, image: r.asset })) }, ...english(item) };
  }
  if (item.minigame === "tone-mark") {
    const p = item.payload as { word: string; asset?: string };
    return { kind: "tone", prompt: item.prompt, answers: [], ...(p.asset ? { image: p.asset } : {}), tone: { word: p.word } };
  }
  if (item.minigame === "place-it") {
    const p = item.payload as { thing: { asset: string; name: string }; place: CustomPlace["place"]; where: CustomPlace["where"]; lang?: "en-US" | "vi-VN" };
    return { kind: "place", prompt: item.prompt, answers: [], image: p.thing.asset, place: { name: p.thing.name, place: p.place, where: p.where }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "body-map") {
    const p = item.payload as BodyMapPayload;
    return { kind: "body", prompt: item.prompt, answers: [], body: { parts: [...p.asks] }, ...(p.lang === "en-US" ? { lang: "en-US" as const } : {}) };
  }
  if (item.minigame === "safe-path") {
    const p = item.payload as SafePathPayload;
    return { kind: "path", prompt: item.prompt, answers: [], path: { rows: [...p.rows], start: [p.start[0], p.start[1]], goal: [p.goal[0], p.goal[1]], ...(p.goalAsset ? { goalAsset: p.goalAsset } : {}) } };
  }
  if (item.minigame === "pick-all") {
    const p = item.payload as PickAllPayload;
    const words = p.cards.map((c) => ({ ok: c.ok, text: c.text ?? (c.asset ? assetDef(c.asset).label : null) }));
    if (words.some((w) => !w.text)) return null;
    const list = (ok: boolean) => words.filter((w) => w.ok === ok).map((w) => w.text!);
    return { kind: "pick", prompt: item.prompt, answers: [], ...(p.scene ? { image: p.scene } : {}), pick: { right: list(true), wrong: list(false) }, ...english(item) };
  }
  if (item.minigame === "order-sequence") {
    const p = item.payload as OrderSequencePayload;
    return { kind: "order", prompt: item.prompt, answers: [...p.tokens], ...(p.lang === "en-US" ? { lang: "en-US" as const } : english(item)) };
  }
  if (item.minigame === "drag-match" || item.minigame === "memory-flip") {
    const pairs = (item.payload as DragMatchPayload).pairs.map((p) => {
      const left = cardText(p.left);
      const right = cardText(p.right);
      return left && right ? { left, right, ...(p.left.asset ? { leftImage: p.left.asset } : {}), ...(p.right.asset ? { rightImage: p.right.asset } : {}) } : null;
    });
    if (pairs.some((p) => !p)) return null;
    return { kind: "pairs", prompt: item.prompt, answers: [], pairs: pairs as NonNullable<(typeof pairs)[number]>[], ...english(item) };
  }
  if (item.minigame === "sort-bins") {
    const p = item.payload as SortBinsPayload;
    const groups = p.bins.map((b) => {
      const cards = p.items.filter((i) => i.bin === b.id).map((i) => ({ text: cardText(i.card), image: i.card.asset ?? null }));
      return { name: b.label, items: cards.map((c) => c.text), images: cards.map((c) => c.image) };
    });
    if (groups.some((g) => g.items.some((t) => !t))) return null;
    return {
      kind: "groups",
      prompt: item.prompt,
      answers: [],
      groups: groups.map((g) => ({ name: g.name, items: g.items as string[], ...(g.images.some(Boolean) ? { images: g.images } : {}) })),
      ...english(item),
    };
  }
  return null;
}

/** Câu đọc nhiệt kế → câu `thermo` (thang ngoài danh sách dựng sẵn sẽ bị lọc bỏ; hình gợi ý lạ thì bỏ hình). */
function thermoQuestion(item: Item): Omit<CustomQuestion, "id"> {
  const { min, max, step, value, context } = item.payload as ThermometerReadPayload;
  const hint = context && thermoContext(context.asset) ? { context: context.asset } : {};
  return { kind: "thermo", prompt: item.prompt, answers: [], thermo: { min, max, step, value, ...hint } };
}

/** Các vùng có câu chép được (trắc nghiệm, nhiệt kế, đồng hồ, sắp xếp, nối cặp, lật thẻ, xếp nhóm) soạn sẵn cho dải tuổi (Toán dùng "Tạo nhanh đề Toán" riêng). */
export function bankRegions(subjects: readonly SubjectModule[], tier: Tier): { subject: SubjectModule; region: Region; count: number }[] {
  return subjects.flatMap((subject) =>
    subject.regions.map((region) => ({ subject, region, count: usable(subject, region, tier).length })).filter((r) => r.count > 0),
  );
}

/**
 * Chép câu trắc nghiệm của ngân hàng sang câu tự soạn (chưa có id/bộ đề): đáp án đúng lên đầu; phương án chỉ có hình
 * → chữ là tên hình + `pictureOnly` để bé vẫn chỉ thấy hình như bản gốc.
 */
export function bankQuestions(subjects: readonly SubjectModule[], regionId: string, tier: Tier, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const subject = subjects.find((s) => s.regions.some((r) => r.id === regionId));
  const region = subject?.regions.find((r) => r.id === regionId);
  if (!subject || !region) return [];
  const picked = shuffle(mulberry32(seed), usable(subject, region, tier));
  return picked
    .map((item): Omit<CustomQuestion, "id"> | null => {
    if (item.minigame === "thermometer-read") return thermoQuestion(item);
    if (item.minigame !== "multiple-choice" && item.minigame !== "clock-set") return structuredQuestion(item);
    if (item.minigame === "clock-set") {
      const { hour, minute, move } = item.payload as ClockSetPayload;
      return { kind: "clock", prompt: item.prompt, answers: [], clock: move === "both" ? { hour, minute, both: true } : { hour, minute }, ...(item.promptLang === "en-US" ? { lang: "en-US" as const } : {}) };
    }
    const p = item.payload as MultipleChoicePayload;
    const ordered = [...p.choices].sort((a, b) => Number(b.id === p.answerId) - Number(a.id === p.answerId));
    const answers = ordered.map((c) => c.text ?? (c.asset ? assetDef(c.asset).label : ""));
    const images = ordered.map((c) => c.asset ?? null);
    const pictureOnly = ordered.some((c) => c.asset && !c.text);
    const visual = p.visuals?.length === 1 ? p.visuals[0]!.asset : undefined;
    return {
      kind: "choice" as const,
      prompt: item.prompt,
      answers,
      ...(visual ? { image: visual } : {}),
      ...(images.some(Boolean) ? { answerImages: images } : {}),
      ...(pictureOnly ? { pictureOnly: true } : {}),
      ...(p.passage ? { passage: p.passage } : {}),
    };
    })
    .filter((q): q is Omit<CustomQuestion, "id"> => q !== null && questionProblem({ id: "check", ...q }) === null)
    .slice(0, count);
}
