import { mulberry32, pick } from "../lib/random";
import type { Item, ItemSource, SubjectModule, Tier } from "./types";

const GENERATOR_ATTEMPTS = 10;

/**
 * `playable`: câu máy này chơi được (vd. không có giọng đọc tiếng Việt thì câu "nghe rồi chọn" không chơi được).
 * Ưu tiên câu chơi được; chỉ khi không còn câu nào như vậy mới dùng câu còn lại, để phiên chơi không bao giờ cạn câu.
 */
export function createItemSource(subject: SubjectModule, tier: Tier, seed: number, playable: (item: Item) => boolean = () => true): ItemSource {
  const rng = mulberry32(seed);

  return (req) => {
    if (subject.generate) {
      for (let i = 0; i < GENERATOR_ATTEMPTS; i++) {
        const [item] = subject.generate({
          skillId: req.skillId,
          tier,
          difficulty: req.difficulty,
          count: 1,
          seed: Math.floor(rng() * 2 ** 31),
        });
        if (item && !req.excludeIds.has(item.id)) return item;
      }
      return null;
    }

    const all = (subject.items ?? []).filter(
      (i) => i.skillId === req.skillId && i.tier === tier && !req.excludeIds.has(i.id),
    );
    if (all.length === 0) return null;
    const ok = all.filter(playable);
    const pool = ok.length > 0 ? ok : all;
    const distance = (d: number) => Math.abs(d - req.difficulty);
    const best = Math.min(...pool.map((i) => distance(i.difficulty)));
    return pick(rng, pool.filter((i) => distance(i.difficulty) === best));
  };
}
