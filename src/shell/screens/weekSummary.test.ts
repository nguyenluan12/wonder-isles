import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../../content/registry";
import { emptyProgress, type Profile } from "../../platform/storage/model";
import type { ProfileReport } from "../../state/gameStore";
import { weekSummary } from "./weekSummary";

function report(patch: Partial<ProfileReport> = {}): ProfileReport {
  return {
    profile: { id: "an", name: "An", age: 6, tier: "choi" } as Profile,
    progress: emptyProgress("an"),
    settings: { dailyLimitMinutes: null },
    playedToday: 0,
    week: ["12", "13", "14", "15", "16", "17", "18"].map((d) => ({ date: `2026-12-${d}`, seconds: 0 })),
    homeWeek: 0,
    ...patch,
  };
}

const keys = (r: ProfileReport) => weekSummary(r, SUBJECTS).map((l) => l.key);

describe("weekSummary", () => {
  it("encourages a child who has not started", () => {
    expect(keys(report())).toEqual(["new"]);
  });

  it("describes time, progress, the strongest and weakest skill, and suggests assigning work", () => {
    const r = report();
    r.week = r.week.map((d, i) => ({ ...d, seconds: i < 5 ? 600 : 0 }));
    r.progress.nodes = { "rung-cong-tru.lesson": { completed: true, stars: 3 } };
    r.progress.skills = {
      "math.add": { mastery: 85, difficulty: 2, correctStreak: 0, wrongStreak: 0 },
      "math.sub": { mastery: 40, difficulty: 1, correctStreak: 0, wrongStreak: 0 },
    };
    const lines = weekSummary(r, SUBJECTS);
    expect(lines.map((l) => l.key)).toEqual(["timeSteady", "progress", "strong", "weak", "tipAssign"]);
    expect(lines[0]!.values).toMatchObject({ name: "An", minutes: 50, days: 5 });
    expect(lines[2]!.values).toMatchObject({ skill: "Phép cộng", mastery: 85 });
    expect(lines[3]!.values).toMatchObject({ skill: "Phép trừ", mastery: 40 });
  });

  it("says when the week was quiet, and reports the assigned work instead of suggesting it", () => {
    const r = report({ settings: { dailyLimitMinutes: null, assignedRegion: "cho-cang" } });
    r.progress.nodes = { "cho-cang.lesson": { completed: true, stars: 2 } };
    r.progress.skills = { "en.numbers": { mastery: 30, difficulty: 1, correctStreak: 0, wrongStreak: 0 } };
    const lines = weekSummary(r, SUBJECTS);
    expect(lines.map((l) => l.key)).toEqual(["idle", "progress", "weak", "assigned"]);
    expect(lines[3]!.values).toMatchObject({ region: "Chợ Cảng", done: 1, total: 5 });
  });
});
