import { PLACES, PLACE_IDS, placePhrase, spotLabel, type Spot } from "../../content/place";
import type { Difficulty, Item } from "../../content/types";
import { pick, type Rng } from "../../lib/random";

/** Phần câu Nhận biết hình Mầm (khi xin 1 câu, sau phần "Ghép hình") là "Đặt đồ vật": trên – dưới – trong – bên cạnh. */
export const PLACE_SHARE = 0.25;

const TOYS = [
  { asset: "ball", name: "quả bóng" },
  { asset: "cat", name: "con mèo" },
  { asset: "teddy", name: "gấu bông" },
  { asset: "book", name: "quyển sách" },
  { asset: "apple", name: "quả táo" },
  { asset: "duck", name: "vịt cao su" },
  { asset: "dog", name: "con chó" },
] as const;

/** Mức 1–2: trên, dưới, trong; từ mức 3 thêm "bên cạnh". */
export function placeItItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const thing = pick(rng, TOYS);
  const place = pick(rng, PLACE_IDS);
  const spots = (PLACES[place].spots as readonly Spot[]).filter((s) => d >= 3 || s !== "beside");
  const where = pick(rng, spots);
  return {
    id: `${skillId}:mam:place:${thing.asset}:${place}:${where}`,
    skillId,
    tier: "mam",
    difficulty: d,
    minigame: "place-it",
    prompt: `${placePhrase(thing.name, place, where)} nhé!`,
    promptLang: "vi-VN",
    hints: [
      "Trên là ở phía trên mặt, dưới là ở bên dưới, trong là ở bên trong.",
      `Tìm ô ${spotLabel(place, where)}.`,
      "Chạm vào ô đang sáng nhé!",
    ],
    payload: { thing: { ...thing }, place, where },
  };
}
