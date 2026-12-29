import { THEME } from "../../../assets/theme";
import type { CustomQuestion } from "../../../content/custom";

/** Khóa không phải hình minh họa (giao diện, đồ trong nhà, Hộ Vệ, đảo…) — không gắn vào thẻ câu hỏi. */
const NOT_A_PICTURE = /^(ui-|hi-|guardian-|island-|badge-|acc-|room-|house-|kt-|deco-|clock-|mat-|shape-)/;
/** Từ chỉ loại đứng trước danh từ: "con cá", "quả chuối", "cái ô"… */
const CLASSIFIER = /^(con|quả|trái|cái|chiếc|cây|bông|chùm|củ|hạt|tờ|quyển|cuốn|đôi|bộ|ngôi|tấm|viên|chú|cô|bác|bạn|em|người|que|thanh|miếng|hòn|khúc|cục|lon|hộp|chai|gói|ổ|lá)\s+/;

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

/**
 * Gắn hình theo chữ cho thẻ "Xếp vào nhóm" và "Nối cặp" (câu soạn bằng form hoặc dán từ văn bản).
 * Giữ hình đã có; câu dạng khác trả về nguyên vẹn.
 */
export function withPictures<Q extends Pick<CustomQuestion, "kind" | "groups" | "pairs"> & Partial<Pick<CustomQuestion, "answers" | "patternImages" | "lab" | "image" | "graph" | "paint">>>(q: Q): Q {
  if (q.kind === "paint" && q.paint) {
    const things = q.paint.things.map((x) => {
      const image = x.image ?? pictureFor(x.name);
      return image ? { ...x, image } : x;
    });
    return { ...q, paint: { things } };
  }
  if (q.kind === "graph" && q.graph) {
    const rows = q.graph.rows.map((r) => {
      const image = r.image ?? pictureFor(r.name);
      return image ? { ...r, image } : r;
    });
    return { ...q, graph: { rows } };
  }
  if (q.kind === "lab" && q.lab && !q.image) {
    const image = pictureFor(q.lab.name);
    return image ? { ...q, image } : q;
  }
  if (q.kind === "pattern" && q.answers && !q.patternImages) {
    const patternImages = q.answers.map(pictureFor);
    return patternImages.some(Boolean) ? { ...q, patternImages } : q;
  }
  if (q.kind === "groups" && q.groups) {
    const groups = q.groups.map((g) => {
      if (g.images) return g;
      const images = g.items.map(pictureFor);
      return images.some(Boolean) ? { ...g, images } : g;
    });
    return { ...q, groups };
  }
  if (q.kind === "pairs" && q.pairs) {
    const pairs = q.pairs.map((p) => {
      const leftImage = p.leftImage ?? pictureFor(p.left);
      const rightImage = p.rightImage ?? pictureFor(p.right);
      return { ...p, ...(leftImage ? { leftImage } : {}), ...(rightImage ? { rightImage } : {}) };
    });
    return { ...q, pairs };
  }
  return q;
}
