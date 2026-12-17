import { mulberry32, pick } from "../lib/random";
import type { ItemSource, SubjectModule, Tier } from "./types";

const GENERATOR_ATTEMPTS = 10;

export function createItemSource(subject: SubjectModule, tier: Tier, seed: number): ItemSource {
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

    const pool = (subject.items ?? []).filter(
      (i) => i.skillId === req.skillId && i.tier === tier && !req.excludeIds.has(i.id),
    );
    if (pool.length === 0) return null;
    const distance = (d: number) => Math.abs(d - req.difficulty);
    const best = Math.min(...pool.map((i) => distance(i.difficulty)));
    return pick(rng, pool.filter((i) => distance(i.difficulty) === best));
  };
}
