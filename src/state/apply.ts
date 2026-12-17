import type { Region } from "../content/types";
import { onPatrol, onRegionConquered } from "../core/fog";
import { mergeNodeResult } from "../core/progression";
import { SHELLS_PER_NODE } from "../core/rewards";
import type { SessionSummary } from "../core/session";
import type { Profile, ProfileProgress } from "../platform/storage/model";

type Applied = { progress: ProfileProgress; profile: Profile };

export function applyLessonComplete(progress: ProfileProgress, profile: Profile, nodeId: string): Applied {
  return {
    progress: { ...progress, nodes: { ...progress.nodes, [nodeId]: mergeNodeResult(progress.nodes[nodeId], 0) } },
    profile: { ...profile, shells: profile.shells + SHELLS_PER_NODE },
  };
}

/** `nodeId = null` nghĩa là lượt tuần tra của vùng. */
export function applySessionSummary(
  progress: ProfileProgress,
  profile: Profile,
  region: Region,
  nodeId: string | null,
  summary: SessionSummary,
  now: number,
): Applied {
  const errorTags = { ...progress.errorTags };
  for (const tag of summary.errorTags) errorTags[tag] = (errorTags[tag] ?? 0) + 1;

  let nodes = progress.nodes;
  let regions = progress.regions;
  if (summary.kind === "patrol") {
    const fog = regions[region.id];
    if (fog) regions = { ...regions, [region.id]: onPatrol(fog, summary.ratio, now) };
  } else if (nodeId && summary.itemsUsed > 0) {
    nodes = { ...nodes, [nodeId]: mergeNodeResult(nodes[nodeId], summary.stars) };
    if (summary.kind === "challenge" && !regions[region.id]) {
      regions = { ...regions, [region.id]: onRegionConquered(now) };
    }
  }

  return {
    progress: { ...progress, nodes, regions, errorTags, skills: { ...progress.skills, ...summary.skills } },
    profile: { ...profile, shells: profile.shells + summary.shells },
  };
}
