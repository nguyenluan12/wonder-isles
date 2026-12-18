import type { SubjectModule, Tier } from "../content/types";
import { isFoggy } from "../core/fog";
import { isNodeUnlocked, isRegionConquered, isRegionUnlocked } from "../core/progression";
import type { ProfileProgress } from "../platform/storage/model";
import { regionsForTier } from "./hooks";

export type Suggestion =
  | { kind: "patrol"; regionId: string; regionName: string }
  | { kind: "node"; regionId: string; regionName: string; nodeId: string; nodeTitle: string; assigned?: true }
  | { kind: "done" };

/** Việc nên làm tiếp: tuần tra vùng có sương trước, rồi nút chưa xong đầu tiên theo thứ tự đảo → vùng. */
export function suggestNext(
  subjects: readonly SubjectModule[],
  tier: Tier,
  progress: ProfileProgress,
  now: number,
  assigned?: string | null,
): Suggestion {
  const regions = subjects.flatMap((s) => regionsForTier(s, tier).map((r) => ({ subject: s, region: r })));

  // Bài người lớn giao đi trước; vùng còn khóa thì dẫn theo đường đảo tới nó.
  const target = assigned ? regions.find(({ region }) => region.id === assigned) : undefined;
  if (target && !isRegionConquered(target.region, progress.nodes)) {
    const path = regionsForTier(target.subject, tier);
    const upTo = path.slice(0, path.findIndex((r) => r.id === target.region.id) + 1);
    for (const region of upTo) {
      if (isRegionConquered(region, progress.nodes) || !isRegionUnlocked(path, region.id, progress.nodes)) continue;
      const node = region.nodes.find((n) => !progress.nodes[n.id]?.completed && isNodeUnlocked(region, n.id, progress.nodes));
      if (node) return { kind: "node", regionId: region.id, regionName: region.name, nodeId: node.id, nodeTitle: node.title, assigned: true };
    }
  }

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

export type AssignmentStatus = { regionId: string; regionName: string; done: number; total: number; conquered: boolean };

/** Tiến độ bài được giao (null nếu không giao hoặc vùng không có ở dải tuổi của bé). */
export function assignmentStatus(
  subjects: readonly SubjectModule[],
  tier: Tier,
  progress: ProfileProgress,
  assigned: string | null | undefined,
): AssignmentStatus | null {
  if (!assigned) return null;
  const region = subjects.flatMap((s) => regionsForTier(s, tier)).find((r) => r.id === assigned);
  if (!region) return null;
  return {
    regionId: region.id,
    regionName: region.name,
    done: region.nodes.filter((n) => progress.nodes[n.id]?.completed).length,
    total: region.nodes.length,
    conquered: isRegionConquered(region, progress.nodes),
  };
}
