import { describe, expect, it } from "vitest";
import { DAY_MS, isFoggy, onPatrol, onRegionConquered } from "./fog";

const NOW = 1_000_000_000_000;

describe("fog", () => {
  it("schedules the first review one day after conquering", () => {
    expect(onRegionConquered(NOW)).toEqual({ intervalDays: 1, nextReviewAt: NOW + DAY_MS });
  });

  it("is foggy only once the review is due", () => {
    const s = onRegionConquered(NOW);
    expect(isFoggy(s, NOW + DAY_MS - 1)).toBe(false);
    expect(isFoggy(s, NOW + DAY_MS)).toBe(true);
  });

  it("is never foggy for an unconquered region", () => {
    expect(isFoggy(undefined, NOW)).toBe(false);
  });

  it("doubles the interval after a good patrol (≥ 80%)", () => {
    expect(onPatrol({ intervalDays: 4, nextReviewAt: 0 }, 0.8, NOW)).toEqual({
      intervalDays: 8,
      nextReviewAt: NOW + 8 * DAY_MS,
    });
  });

  it("caps the interval at 30 days", () => {
    expect(onPatrol({ intervalDays: 16, nextReviewAt: 0 }, 1, NOW).intervalDays).toBe(30);
  });

  it("resets to 1 day after a poor patrol (< 50%)", () => {
    expect(onPatrol({ intervalDays: 8, nextReviewAt: 0 }, 0.4, NOW).intervalDays).toBe(1);
  });

  it("keeps the interval for a middling patrol", () => {
    const s = onPatrol({ intervalDays: 4, nextReviewAt: 0 }, 0.6, NOW);
    expect(s).toEqual({ intervalDays: 4, nextReviewAt: NOW + 4 * DAY_MS });
  });
});
