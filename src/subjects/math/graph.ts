import type { Difficulty, Item } from "../../content/types";
import { pick, shuffle, type Rng } from "../../lib/random";

/** Phần câu So sánh số của Chồi (khi xin 1 câu) là "Biểu đồ tranh". */
export const GRAPH_SHARE = 0.15;

const KINDS: readonly (readonly { asset: string; name: string }[])[] = [
  [
    { asset: "apple", name: "táo" },
    { asset: "banana", name: "chuối" },
    { asset: "grapes", name: "nho" },
    { asset: "mango", name: "xoài" },
  ],
  [
    { asset: "cat", name: "mèo" },
    { asset: "dog", name: "chó" },
    { asset: "duck", name: "vịt" },
    { asset: "rabbit", name: "thỏ" },
  ],
  [
    { asset: "ball", name: "bóng" },
    { asset: "kite", name: "diều" },
    { asset: "teddy", name: "gấu bông" },
    { asset: "book", name: "sách" },
  ],
];

/** Mức 1: 2 hàng, mỗi hàng 1–4; mức 2–3: 3 hàng tới 6; mức 4–5: 3–4 hàng tới 8 (có thể có một hàng 0). Các hàng khác số nhau nên luôn có thứ để đếm. */
export function pictureGraphItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const n = d === 1 ? 2 : d <= 3 ? 3 : pick(rng, [3, 4]);
  const max = d === 1 ? 4 : d <= 3 ? 6 : 8;
  const min = d >= 4 ? 0 : 1;
  const kinds = shuffle(rng, pick(rng, KINDS)).slice(0, n);
  const counts = shuffle(rng, Array.from({ length: max - min + 1 }, (_, i) => i + min)).slice(0, n);
  const rows = kinds.map((k, i) => ({ ...k, count: counts[i]! }));
  return {
    id: `${skillId}:choi:graph:${rows.map((r) => `${r.asset}${r.count}`).join(",")}`,
    skillId,
    tier: "choi",
    difficulty: d,
    minigame: "picture-graph",
    prompt: "Đếm từng loại rồi tô biểu đồ tranh nhé! Chạm vào ô để tô, xong thì bấm Xong.",
    promptLang: "vi-VN",
    hints: [
      "Đếm từng loại một. Chạm vào đồ vật đã đếm để đánh dấu.",
      "Mỗi đồ vật là một ô trong hàng của nó.",
      rows.map((r) => `${r.name}: ${r.count}`).join(" · "),
    ],
    payload: { rows },
  };
}
