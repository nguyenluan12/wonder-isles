import { THEME } from "../../../assets/theme";

/** Khóa không phải hình minh họa (giao diện, đồ trong nhà, Hộ Vệ, đảo…) — không gắn vào thẻ câu hỏi. */
const NOT_A_PICTURE = /^(ui-|hi-|guardian-|island-|badge-|acc-|room-|house-|kt-|deco-|clock-|mat-|shape-)/;
/** Từ chỉ loại đứng trước danh từ: "con cá", "quả chuối", "cái ô"… */
const CLASSIFIER = /^(con|quả|trái|cái|chiếc|cây|bông|chùm|củ|hạt|tờ|quyển|cuốn|đôi|bộ|ngôi|tấm|viên|chú|cô|bác|bạn|em|người)\s+/;

const norm = (s: string) => s.trim().toLocaleLowerCase("vi").replace(/\s+/g, " ");
const bare = (s: string) => norm(s).replace(CLASSIFIER, "");

/** Tên (đầy đủ và bỏ từ chỉ loại) → khóa hình; khóa đầu tiên trong theme thắng. */
const BY_NAME = new Map<string, string>();
for (const [key, def] of Object.entries(THEME)) {
  if (NOT_A_PICTURE.test(key)) continue;
  for (const name of [norm(def.label), bare(def.label)]) if (name && !BY_NAME.has(name)) BY_NAME.set(name, key);
}

/** Hình hợp với chữ trên thẻ (vd. "Con cá" → cá), hoặc null nếu không có hình nào trùng tên. */
export function pictureFor(text: string): string | null {
  if (!text.trim()) return null;
  return BY_NAME.get(norm(text)) ?? BY_NAME.get(bare(text)) ?? null;
}
