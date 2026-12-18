export type CompanionSpecies = "rong-lua" | "cu-meo" | "rua-bien" | "tho-ngoc" | "gau-truc" | "cao-nho" | "chim-canh-cut";
export const COMPANION_SPECIES: readonly CompanionSpecies[] = ["rong-lua", "cu-meo", "rua-bien", "tho-ngoc", "gau-truc", "cao-nho", "chim-canh-cut"];

export type CompanionStage = 1 | 2 | 3;

export function companionStage(totalStars: number): CompanionStage {
  if (totalStars >= 24) return 3;
  if (totalStars >= 9) return 2;
  return 1;
}

/** Loài ít bạn dùng nhất (hòa thì chọn ngẫu nhiên): thêm cả lớp một lúc mà các bạn ít trùng thú, dễ nhận ra thẻ của mình. */
export function leastUsedSpecies(taken: readonly CompanionSpecies[], rand: () => number = Math.random): CompanionSpecies {
  const count = (s: CompanionSpecies) => taken.filter((x) => x === s).length;
  const min = Math.min(...COMPANION_SPECIES.map(count));
  const pool = COMPANION_SPECIES.filter((s) => count(s) === min);
  return pool[Math.floor(rand() * pool.length)]!;
}
