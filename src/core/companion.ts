export type CompanionSpecies = "rong-lua" | "cu-meo" | "rua-bien" | "tho-ngoc" | "gau-truc" | "cao-nho" | "chim-canh-cut";
export const COMPANION_SPECIES: readonly CompanionSpecies[] = ["rong-lua", "cu-meo", "rua-bien", "tho-ngoc", "gau-truc", "cao-nho", "chim-canh-cut"];

export type CompanionStage = 1 | 2 | 3;

export function companionStage(totalStars: number): CompanionStage {
  if (totalStars >= 24) return 3;
  if (totalStars >= 9) return 2;
  return 1;
}
