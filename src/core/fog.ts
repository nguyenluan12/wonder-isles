export type FogState = {
  intervalDays: number;
  /** epoch ms */
  nextReviewAt: number;
};

export const DAY_MS = 86_400_000;
const MAX_INTERVAL_DAYS = 30;

export function onRegionConquered(now: number): FogState {
  return { intervalDays: 1, nextReviewAt: now + DAY_MS };
}

export function isFoggy(state: FogState | undefined, now: number): boolean {
  return state !== undefined && now >= state.nextReviewAt;
}

/** `ratio` = tỉ lệ đúng lần đầu của lượt tuần tra (0–1). */
export function onPatrol(state: FogState, ratio: number, now: number): FogState {
  let intervalDays = state.intervalDays;
  if (ratio >= 0.8) intervalDays = Math.min(MAX_INTERVAL_DAYS, intervalDays * 2);
  else if (ratio < 0.5) intervalDays = 1;
  return { intervalDays, nextReviewAt: now + intervalDays * DAY_MS };
}
