import { customQuestionId } from "../content/custom";
import type { Region } from "../content/types";
import { onPatrol, onRegionConquered } from "../core/fog";
import { mergeNodeResult } from "../core/progression";
import { lessonReward, sessionReward } from "../core/rewards";
import { earn } from "../core/wallet";
import type { SessionSummary } from "../core/session";
import { withLedger, type Profile, type ProfileProgress } from "../platform/storage/model";

/** `earned`: số vỏ thật sự nhận (đã trừ phần chơi lại không được thưởng). */
type Applied = { progress: ProfileProgress; profile: Profile; earned: number };

export function applyLessonComplete(
  progress: ProfileProgress,
  profile: Profile,
  nodeId: string,
  event: { id?: string; at?: number } = {},
): Applied {
  const at = event.at ?? 0;
  const earned = lessonReward(progress.nodes[nodeId]);
  return {
    progress: { ...progress, nodes: { ...progress.nodes, [nodeId]: mergeNodeResult(progress.nodes[nodeId], 0) } },
    profile: withLedger(profile, earn(profile.ledger, event.id ?? `lesson:${nodeId}:${at}`, earned, "lesson", at)),
    earned,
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
  eventId?: string,
): Applied {
  const earned = sessionReward(summary, nodeId ? progress.nodes[nodeId] : undefined);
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

  let questions = progress.questions;
  for (const [itemId, right] of Object.entries(summary.firstTries ?? {})) {
    const qid = customQuestionId(itemId);
    if (!qid) continue;
    const t = questions?.[qid] ?? { right: 0, wrong: 0 };
    questions = { ...questions, [qid]: right ? { ...t, right: t.right + 1 } : { ...t, wrong: t.wrong + 1 } };
  }

  return {
    progress: { ...progress, nodes, regions, errorTags, skills: { ...progress.skills, ...summary.skills }, ...(questions ? { questions } : {}) },
    profile: withLedger(profile, earn(profile.ledger, eventId ?? `session:${nodeId ?? region.id}:${now}`, earned, summary.kind === "patrol" ? "patrol" : "session", now)),
    earned,
  };
}
