import type { TFunction } from "i18next";
import { BADGES, newBadges } from "../../core/badges";

/** Dòng "Huy hiệu mới" cho màn kết quả. */
export function badgeLines(before: string[], after: string[], t: TFunction): string[] {
  return newBadges(before, after).map((id) => t("badges.new", { name: BADGES.find((b) => b.id === id)?.name ?? id }));
}
