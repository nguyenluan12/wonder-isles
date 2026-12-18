import { describe, expect, it } from "vitest";
import type { Region } from "../content/types";
import { DAY_MS } from "../core/fog";
import type { SessionSummary } from "../core/session";
import { NEW_SKILL } from "../core/skill";
import { emptyProgress, type Profile } from "../platform/storage/model";
import { applyLessonComplete, applySessionSummary } from "./apply";

const NOW = 1_000_000_000_000;

const region: Region = {
  id: "r",
  islandId: "i",
  name: "Vùng",
  skills: ["s"],
  nodes: [
    { id: "r.lesson", kind: "lesson", title: "Khám phá" },
    { id: "r.practice-1", kind: "practice", title: "Luyện tập 1" },
    { id: "r.challenge", kind: "challenge", title: "Hộ Vệ" },
  ],
};

const profile: Profile = {
  id: "p",
  name: "Bé",
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  accessories: [],
  equippedAccessory: null,
  shells: 3,
  home: { rooms: {}, goal: null, seenIntro: false },
  createdAt: 0,
  ledger: { earned: { start: { amount: 3, reason: "test", at: 0 } }, spent: {} },
};

const summary = (over: Partial<SessionSummary>): SessionSummary => ({
  kind: "practice",
  firstTryCorrect: 5,
  firstTryTotal: 6,
  ratio: 5 / 6,
  itemsUsed: 6,
  stars: 2,
  shells: 10,
  errorTags: [],
  skills: { s: { ...NEW_SKILL, mastery: 40 } },
  ...over,
});

describe("applyLessonComplete", () => {
  it("completes the node with no stars and awards 5 shells", () => {
    const r = applyLessonComplete(emptyProgress("p"), profile, "r.lesson");
    expect(r.progress.nodes["r.lesson"]).toEqual({ completed: true, stars: 0 });
    expect(r.profile.shells).toBe(8);
    expect(r.earned).toBe(5);
  });

  it("pays nothing when the lesson is replayed", () => {
    const progress = { ...emptyProgress("p"), nodes: { "r.lesson": { completed: true, stars: 0 as const } } };
    const r = applyLessonComplete(progress, profile, "r.lesson", { id: "x", at: NOW });
    expect(r.earned).toBe(0);
    expect(r.profile.shells).toBe(3);
  });

  it("keeps stars already earned", () => {
    const progress = { ...emptyProgress("p"), nodes: { "r.lesson": { completed: true, stars: 2 as const } } };
    expect(applyLessonComplete(progress, profile, "r.lesson").progress.nodes["r.lesson"].stars).toBe(2);
  });
});

describe("applySessionSummary", () => {
  it("records stars, skills, shells and error tag counts for a practice", () => {
    const progress = { ...emptyProgress("p"), errorTags: { "add.forgot-carry": 2 } };
    const r = applySessionSummary(
      progress,
      profile,
      region,
      "r.practice-1",
      summary({ errorTags: ["add.forgot-carry", "sub.smaller-from-larger"] }),
      NOW,
    );
    expect(r.progress.nodes["r.practice-1"]).toEqual({ completed: true, stars: 2 });
    expect(r.progress.skills.s.mastery).toBe(40);
    expect(r.progress.errorTags).toEqual({ "add.forgot-carry": 3, "sub.smaller-from-larger": 1 });
    expect(r.profile.shells).toBe(13);
    expect(r.earned).toBe(10);
    expect(r.profile.ledger.earned[`session:r.practice-1:${NOW}`]).toMatchObject({ amount: 10, reason: "session" });
    expect(r.progress.regions).toEqual({});
  });

  it("pays only per correct answer when a stop is replayed without new stars", () => {
    const progress = { ...emptyProgress("p"), nodes: { "r.practice-1": { completed: true, stars: 2 as const } } };
    const r = applySessionSummary(progress, profile, region, "r.practice-1", summary({}), NOW);
    expect(r.earned).toBe(5);
    expect(r.profile.shells).toBe(8);
  });

  it("conquers the region on the first challenge win", () => {
    const r = applySessionSummary(emptyProgress("p"), profile, region, "r.challenge", summary({ kind: "challenge", stars: 3 }), NOW);
    expect(r.progress.regions.r).toEqual({ intervalDays: 1, nextReviewAt: NOW + DAY_MS });
  });

  it("does not reset the fog schedule when the challenge is replayed", () => {
    const progress = { ...emptyProgress("p"), regions: { r: { intervalDays: 8, nextReviewAt: 5 } } };
    const r = applySessionSummary(progress, profile, region, "r.challenge", summary({ kind: "challenge" }), NOW);
    expect(r.progress.regions.r.intervalDays).toBe(8);
  });

  it("reschedules the fog after a patrol without touching nodes", () => {
    const progress = { ...emptyProgress("p"), regions: { r: { intervalDays: 2, nextReviewAt: 5 } } };
    const r = applySessionSummary(progress, profile, region, null, summary({ kind: "patrol", ratio: 1, stars: 0 }), NOW);
    expect(r.progress.regions.r).toEqual({ intervalDays: 4, nextReviewAt: NOW + 4 * DAY_MS });
    expect(r.progress.nodes).toEqual({});
  });

  it("records nothing on a node when the session had no items", () => {
    const r = applySessionSummary(emptyProgress("p"), profile, region, "r.practice-1", summary({ itemsUsed: 0, stars: 0, shells: 0 }), NOW);
    expect(r.progress.nodes).toEqual({});
  });
});

describe("question results for home-made sets", () => {
  it("adds first-try results of home-made questions by question id; other items are not stored", () => {
    const firstTries = { "custom:choi:q1": false, "custom:mam:q2": true, "math.add-d1-n0": true };
    const a = applySessionSummary(emptyProgress("p"), profile, region, "r.practice-1", summary({ firstTries }), NOW);
    expect(a.progress.questions).toEqual({ q1: { right: 0, wrong: 1 }, q2: { right: 1, wrong: 0 } });
    const b = applySessionSummary(a.progress, a.profile, region, "r.practice-1", summary({ firstTries: { "custom:tan:q1": true } }), NOW + 1);
    expect(b.progress.questions).toEqual({ q1: { right: 1, wrong: 1 }, q2: { right: 1, wrong: 0 } });
  });
});
