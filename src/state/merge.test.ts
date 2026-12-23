import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { ProfileProgress } from "../platform/storage/model";
import { mergeProfile, mergeProgress } from "./merge";
import { normalizeProfile } from "../platform/storage/model";

const stars = fc.constantFrom(0 as const, 1 as const, 2 as const, 3 as const);
const progressArb: fc.Arbitrary<ProfileProgress> = fc.record({
  profileId: fc.constant("p"),
  nodes: fc.dictionary(fc.constantFrom("a", "b", "c"), fc.record({ completed: fc.boolean(), stars })),
  skills: fc.dictionary(
    fc.constantFrom("s1", "s2"),
    fc.record({
      mastery: fc.integer({ min: 0, max: 100 }),
      difficulty: fc.constantFrom(1 as const, 2 as const, 3 as const, 4 as const, 5 as const),
      correctStreak: fc.integer({ min: 0, max: 2 }),
      wrongStreak: fc.integer({ min: 0, max: 1 }),
    }),
  ),
  regions: fc.dictionary(fc.constantFrom("r1", "r2"), fc.record({ intervalDays: fc.integer({ min: 1, max: 30 }), nextReviewAt: fc.integer({ min: 0, max: 1e6 }) })),
  errorTags: fc.dictionary(fc.constantFrom("x", "y"), fc.integer({ min: 1, max: 9 })),
});

describe("mergeProgress", () => {
  it("is commutative", () => {
    fc.assert(
      fc.property(progressArb, progressArb, (a, b) => {
        expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
      }),
    );
  });

  it("is idempotent", () => {
    fc.assert(
      fc.property(progressArb, (a) => {
        expect(mergeProgress(a, a)).toEqual(a);
      }),
    );
  });

  it("never loses an achievement", () => {
    fc.assert(
      fc.property(progressArb, progressArb, (a, b) => {
        const m = mergeProgress(a, b);
        for (const [id, n] of Object.entries(a.nodes)) {
          expect(m.nodes[id].stars).toBeGreaterThanOrEqual(n.stars);
          if (n.completed) expect(m.nodes[id].completed).toBe(true);
        }
      }),
    );
  });

  it("keeps the later review schedule and the larger error counts", () => {
    const a: ProfileProgress = { profileId: "p", nodes: {}, skills: {}, regions: { r: { intervalDays: 2, nextReviewAt: 10 } }, errorTags: { x: 2 } };
    const b: ProfileProgress = { profileId: "p", nodes: {}, skills: {}, regions: { r: { intervalDays: 4, nextReviewAt: 50 } }, errorTags: { x: 5, y: 1 } };
    expect(mergeProgress(a, b)).toMatchObject({ regions: { r: { intervalDays: 4, nextReviewAt: 50 } }, errorTags: { x: 5, y: 1 } });
  });
});

describe("mergeProfile", () => {
  it("keeps earnings and purchases made offline on both devices", () => {
    const base = normalizeProfile({ id: "p", name: "Na", createdAt: 0 });
    const a = normalizeProfile({ ...base, accessories: ["no"], ledger: { earned: { e1: { amount: 20, reason: "x", at: 1 } }, spent: { b1: { item: "acc:no", price: 10, at: 2 } } } });
    const b = normalizeProfile({ ...base, ledger: { earned: { e2: { amount: 7, reason: "x", at: 3 } }, spent: {} } });
    const m = mergeProfile(a, b);
    expect(m.shells).toBe(17);
    expect(m.accessories).toEqual(["no"]);
    expect(mergeProfile(b, a).shells).toBe(17);
  });
});

describe("mergeProgress — question results", () => {
  const base = (questions?: ProfileProgress["questions"]): ProfileProgress => ({ profileId: "p", nodes: {}, skills: {}, regions: {}, errorTags: {}, ...(questions ? { questions } : {}) });
  it("keeps the larger count per question and works when one side has none", () => {
    const a = base({ q1: { right: 2, wrong: 1 } });
    const b = base({ q1: { right: 1, wrong: 3 }, q2: { right: 1, wrong: 0 } });
    expect(mergeProgress(a, b).questions).toEqual({ q1: { right: 2, wrong: 3 }, q2: { right: 1, wrong: 0 } });
    expect(mergeProgress(base(), b).questions).toEqual(b.questions);
    expect(mergeProgress(base(), base()).questions).toBeUndefined();
  });
});

describe("mergeProgress — kept badges", () => {
  const base = (badges?: string[]): ProfileProgress => ({ profileId: "p", nodes: {}, skills: {}, regions: {}, errorTags: {}, ...(badges ? { badges } : {}) });
  it("unions the badges from both devices and leaves the field out when neither has any", () => {
    expect(mergeProgress(base(["a", "b"]), base(["b", "c"])).badges).toEqual(["a", "b", "c"]);
    expect(mergeProgress(base(), base(["c"])).badges).toEqual(["c"]);
    expect(mergeProgress(base(), base()).badges).toBeUndefined();
  });
});
