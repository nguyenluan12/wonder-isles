/** Đặt đồ vật: các chỗ (bàn, ghế, giường, hộp), vị trí đặt được của từng chỗ, tên tiếng Việt và tiếng Anh. */
export const SPOTS = ["on", "under", "beside", "in"] as const;
export type Spot = (typeof SPOTS)[number];

export const PLACES = {
  table: { vi: "cái bàn", en: "table", spots: ["on", "under", "beside"] },
  chair: { vi: "cái ghế", en: "chair", spots: ["on", "under", "beside"] },
  bed: { vi: "cái giường", en: "bed", spots: ["on", "under", "beside"] },
  box: { vi: "cái hộp", en: "box", spots: ["in", "beside"] },
} as const satisfies Record<string, { vi: string; en: string; spots: readonly Spot[] }>;
export type PlaceId = keyof typeof PLACES;
export const PLACE_IDS = Object.keys(PLACES) as [PlaceId, ...PlaceId[]];

const SPOT_WORD: Record<Spot, { vi: string; en: string }> = {
  on: { vi: "trên", en: "on" },
  under: { vi: "dưới", en: "under" },
  beside: { vi: "bên cạnh", en: "next to" },
  in: { vi: "trong", en: "in" },
};

/** "dưới cái bàn" / "under the table". */
export function spotLabel(place: PlaceId, spot: Spot, lang: "vi-VN" | "en-US" = "vi-VN"): string {
  const p = PLACES[place];
  return lang === "en-US" ? `${SPOT_WORD[spot].en} the ${p.en}` : `${SPOT_WORD[spot].vi} ${p.vi}`;
}

/** "Đặt quả bóng ở dưới cái bàn" / "Put the ball under the table." */
export function placePhrase(thing: string, place: PlaceId, spot: Spot, lang: "vi-VN" | "en-US" = "vi-VN"): string {
  return lang === "en-US" ? `Put the ${thing} ${spotLabel(place, spot, lang)}.` : `Đặt ${thing} ở ${spotLabel(place, spot, lang)}`;
}
