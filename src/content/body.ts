/** Bộ phận cơ thể cho trò "Cơ thể em": mã, tên tiếng Việt và tiếng Anh. */
export const BODY_PARTS = [
  { id: "head", vi: "cái đầu", en: "head" },
  { id: "hair", vi: "mái tóc", en: "hair" },
  { id: "eye", vi: "đôi mắt", en: "eyes" },
  { id: "ear", vi: "cái tai", en: "ears" },
  { id: "nose", vi: "cái mũi", en: "nose" },
  { id: "mouth", vi: "cái miệng", en: "mouth" },
  { id: "neck", vi: "cái cổ", en: "neck" },
  { id: "shoulder", vi: "đôi vai", en: "shoulders" },
  { id: "arm", vi: "cánh tay", en: "arm" },
  { id: "hand", vi: "bàn tay", en: "hand" },
  { id: "tummy", vi: "cái bụng", en: "tummy" },
  { id: "leg", vi: "cái chân", en: "leg" },
  { id: "knee", vi: "đầu gối", en: "knee" },
  { id: "foot", vi: "bàn chân", en: "foot" },
] as const;

export type BodyPartId = (typeof BODY_PARTS)[number]["id"];
export const BODY_PART_IDS = BODY_PARTS.map((p) => p.id) as [BodyPartId, ...BodyPartId[]];
/** Tìm bộ phận theo tên gõ tay: tên đầy đủ, bỏ "cái/đôi/mái", hoặc tên tiếng Anh (số ít/số nhiều). "tay" = bàn tay. */
export function findBodyPart(text: string): BodyPartId | undefined {
  const s = text.trim().toLocaleLowerCase("vi").replace(/\s+/g, " ");
  if (s === "tay") return "hand";
  return BODY_PARTS.find((p) => p.vi === s || p.vi.replace(/^(cái|đôi|mái) /, "") === s || p.en === s || p.id === s)?.id;
}
export const bodyPartName = (id: string, lang: "vi-VN" | "en-US" = "vi-VN") => {
  const p = BODY_PARTS.find((x) => x.id === id);
  return p ? (lang === "en-US" ? p.en : p.vi) : id;
};
