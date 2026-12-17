import type { SubjectModule, Tier } from "../content/types";
import { isFoggy } from "../core/fog";
import { isNodeUnlocked, isRegionConquered, isRegionUnlocked } from "../core/progression";
import type { ProfileProgress } from "../platform/storage/model";
import { regionsForTier } from "./hooks";

export type Suggestion =
  | { kind: "patrol"; regionId: string; regionName: string }
  | { kind: "node"; regionId: string; regionName: string; nodeId: string; nodeTitle: string }
  | { kind: "done" };

/** Việc nên làm tiếp: tuần tra vùng có sương trước, rồi nút chưa xong đầu tiên theo thứ tự đảo → vùng. */
export function suggestNext(subjects: readonly SubjectModule[], tier: Tier, progress: ProfileProgress, now: number): Suggestion {
  const regions = subjects.flatMap((s) => regionsForTier(s, tier).map((r) => ({ subject: s, region: r })));

  const foggy = regions.find(({ region }) => isFoggy(progress.regions[region.id], now));
  if (foggy) return { kind: "patrol", regionId: foggy.region.id, regionName: foggy.region.name };

  for (const { subject, region } of regions) {
    if (isRegionConquered(region, progress.nodes)) continue;
    if (!isRegionUnlocked(regionsForTier(subject, tier), region.id, progress.nodes)) continue;
    const node = region.nodes.find((n) => !progress.nodes[n.id]?.completed && isNodeUnlocked(region, n.id, progress.nodes));
    if (node) return { kind: "node", regionId: region.id, regionName: region.name, nodeId: node.id, nodeTitle: node.title };
  }
  return { kind: "done" };
}
