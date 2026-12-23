import { describe, expect, it } from "vitest";
import type { Region } from "../content/types";
import { BADGES, earnedBadges, newBadges, type BadgeInput } from "./badges";

const region = (id: string, islandId: string): Region => ({
  id,
  islandId,
  name: id,
  skills: ["s"],
  nodes: [
    { id: `${id}.lesson`, kind: "lesson", title: "Khám phá" },
    { id: `${id}.practice-1`, kind: "practice", title: "Luyện tập 1" },
    { id: `${id}.challenge`, kind: "challenge", title: "Hộ Vệ" },
  ],
});

const regions = [region("a", "i1"), region("b", "i2"), region("c", "i3")];
const base: BadgeInput = { regions, nodes: {}, fog: {}, homeItems: 0, companionStage: 1 };
const done = (stars: 0 | 1 | 2 | 3) => ({ completed: true, stars });

describe("kept badges", () => {
  it("keeps a badge once earned, even after the island grows a new region", () => {
    const conqueredA = { "a.challenge": done(2) };
    const one = { ...base, regions: [region("a", "i1")], nodes: conqueredA };
    expect(earnedBadges(one)).toContain("hai-dang-dau-tien");
    const grown = { ...one, regions: [region("a", "i1"), region("a2", "i1")] };
    const master = BADGES.find((b) => b.id.startsWith("bac-thay"))!;
    expect(earnedBadges({ ...grown, kept: [master.id] })).toContain(master.id);
    expect(earnedBadges({ ...grown, kept: ["no-such-badge"] })).not.toContain("no-such-badge");
  });
});

describe("badges", () => {
  it("has a catalogue of 13 badges (one master badge per island) with unique ids", () => {
    expect(BADGES).toHaveLength(13);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(13);
  });

  it("awards an island master badge when every region of that island is conquered", () => {
    const math = [region("m1", "so-hoc"), region("m2", "so-hoc")];
    const input: BadgeInput = { ...base, regions: math, nodes: { "m1.challenge": done(1) } };
    expect(earnedBadges(input)).not.toContain("bac-thay-so-hoc");
    expect(earnedBadges({ ...input, nodes: { ...input.nodes, "m2.challenge": done(1) } })).toContain("bac-thay-so-hoc");
  });

  it("earns nothing at the start", () => {
    expect(earnedBadges(base)).toEqual([]);
  });

  it("earns badges from progress", () => {
    const input: BadgeInput = {
      ...base,
      nodes: { "a.lesson": done(0), "a.practice-1": done(3), "a.challenge": done(3), "b.challenge": done(1), "c.challenge": done(1) },
      fog: { a: { intervalDays: 2, nextReviewAt: 0 } },
      homeItems: 5,
      companionStage: 3,
    };
    expect(earnedBadges(input)).toEqual([
      "nha-tham-hiem",
      "ngoi-sao-dau-tien",
      "hai-dang-dau-tien",
      "ba-dao",
      "sieu-sao",
      "nguoi-gac-den",
      "nha-dep",
      "thu-truong-thanh",
    ]);
  });

  it("needs a conquered region on three different islands for ba-dao", () => {
    const input = { ...base, nodes: { "a.challenge": done(1), "b.challenge": done(1) } };
    expect(earnedBadges(input)).not.toContain("ba-dao");
  });

  it("lists badges earned between two snapshots", () => {
    expect(newBadges(["nha-tham-hiem"], ["nha-tham-hiem", "nha-dep"])).toEqual(["nha-dep"]);
  });
});
