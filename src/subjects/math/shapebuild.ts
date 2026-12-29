import { SHAPE_PICTURES, shapeList, sparesFor } from "../../content/shapes";
import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, shuffle, type Rng } from "../../lib/random";

/** Phần câu Nhận biết hình (Mầm, Chồi; khi xin 1 câu) là "Ghép hình". */
export const SHAPE_BUILD_SHARE = 0.3;

/** Mầm mức 1: ≤ 3 mảnh, không mảnh thừa; càng lên mức càng nhiều mảnh và mảnh thừa (Chồi tới 6 mảnh + 3 thừa). */
export function shapeBuildItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const level = tier === "choi" ? d + 1 : d;
  const maxSlots = level <= 1 ? 3 : level <= 2 ? 3 : level <= 3 ? 4 : level <= 4 ? 5 : 6;
  const minSlots = level >= 4 ? 3 : 2;
  const picture = pick(rng, SHAPE_PICTURES.filter((p) => p.slots.length <= maxSlots && p.slots.length >= minSlots));
  const spareCount = level <= 1 ? 0 : level <= 3 ? 1 : level <= 5 ? 2 : 3;
  const extras = shuffle(rng, sparesFor(picture.slots)).slice(0, spareCount);
  const list = shapeList(picture.slots);
  return {
    id: `${skillId}:${tier}:build:${picture.name}:${extras.map((e) => e.shape).join(",")}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "shape-build",
    prompt: `Ghép các hình thành ${picture.name} nhé! Chạm một hình, rồi chạm vào chỗ của nó.`,
    promptLang: "vi-VN",
    hints: [
      "Nhìn hình dạng của từng chỗ trống: tròn, vuông, tam giác hay chữ nhật?",
      `${picture.name[0]!.toUpperCase()}${picture.name.slice(1)} gồm ${list}.`,
      "Chọn hình đang sáng rồi đặt vào chỗ đang sáng nhé!",
    ],
    payload: { name: picture.name, slots: picture.slots.map((s) => ({ ...s })), ...(extras.length ? { extras } : {}) },
  };
}
