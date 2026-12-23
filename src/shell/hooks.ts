import { placedTotal } from "../core/home";
import { useEffect, useState } from "react";
import { findRegion, getSubjects } from "../content/registry";
import type { Region, SpeechLang, SubjectModule, Tier } from "../content/types";
import type { BadgeInput } from "../core/badges";
import { companionStage } from "../core/companion";
import { isFoggy } from "../core/fog";
import { isRegionConquered, totalStars } from "../core/progression";
import { ACCESSORIES } from "../core/shop";
import { canSpeak, speak } from "../platform/audio";
import type { Profile, ProfileProgress } from "../platform/storage/model";
import { useGame } from "../state/GameProvider";

/** Hồ sơ và tiến trình đang chọn — chỉ dùng dưới <RequireProfile>. */
export function useActive(): { profile: Profile; progress: ProfileProgress } {
  const profile = useGame((s) => s.profile);
  const progress = useGame((s) => s.progress);
  if (!profile || !progress) throw new Error("No active profile");
  return { profile, progress };
}

export function companionOf(profile: Profile, progress: ProfileProgress) {
  return {
    species: profile.companionSpecies,
    stage: companionStage(totalStars(progress.nodes)),
    accessoryAsset: ACCESSORIES.find((a) => a.id === profile.equippedAccessory)?.asset ?? null,
  };
}

export function badgeInputOf(profile: Profile, progress: ProfileProgress): BadgeInput {
  return {
    regions: getSubjects().flatMap((s) => regionsForTier(s, profile.tier)),
    nodes: progress.nodes,
    fog: progress.regions,
    homeItems: placedTotal(profile.home),
    companionStage: companionStage(totalStars(progress.nodes)),
    kept: progress.badges ?? [],
  };
}

export function regionStatus(region: Region, progress: ProfileProgress, now = Date.now()) {
  return {
    conquered: isRegionConquered(region, progress.nodes),
    foggy: isFoggy(progress.regions[region.id], now),
  };
}

/** Kỹ năng của vùng phù hợp với dải tuổi. */
export function skillsForTier(subject: SubjectModule, region: Region, tier: Tier): string[] {
  const ok = new Set(subject.skills.filter((s) => s.tiers.includes(tier)).map((s) => s.id));
  return region.skills.filter((id) => ok.has(id));
}

/** Các vùng của đảo có kỹ năng dành cho dải tuổi (theo thứ tự khai báo). */
export function regionsForTier(subject: SubjectModule, tier: Tier): Region[] {
  return subject.regions.filter((r) => skillsForTier(subject, r, tier).length > 0);
}

export function islandPath(subject: SubjectModule, tier: Tier): string {
  const regions = regionsForTier(subject, tier);
  return regions.length === 1 ? `/region/${regions[0].id}` : `/island/${subject.island.id}`;
}

export { findRegion, getSubjects };

/** Tự đọc to khi `key` đổi (nếu thiết bị có giọng đọc). */
export function useAutoSpeak(text: string | null | undefined, lang: SpeechLang, key: unknown) {
  useEffect(() => {
    if (text && canSpeak(lang)) speak(text, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Khớp media query (vd. điện thoại dọc), cập nhật khi xoay máy. Không có matchMedia (test) → false. */
export function useMediaQuery(query: string): boolean {
  const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
  const [matches, setMatches] = useState(() => mq?.matches ?? false);
  useEffect(() => {
    if (!mq) return;
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  return matches;
}
