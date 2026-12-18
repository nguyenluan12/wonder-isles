import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../../content/registry";
import { emptyProgress, type Profile } from "../../platform/storage/model";
import type { ProfileReport } from "../../state/gameStore";
import { classRow, classCsv } from "./classReport";

function report(name: string, patch: Partial<ProfileReport> = {}): ProfileReport {
  const profile = { id: name, name, age: 6, tier: "choi" } as Profile;
  return {
    profile,
    progress: emptyProgress(name),
    settings: { dailyLimitMinutes: null },
    playedToday: 0,
    week: [{ date: "2026-12-17", seconds: 600 }, { date: "2026-12-18", seconds: 330 }],
    homeWeek: 120,
    ...patch,
  };
}

describe("class report", () => {
  it("summarises a child: stars, regions, minutes this week, weakest skill, most common mistake", () => {
    const r = report("An");
    r.progress.nodes = { "rung-cong-tru.lesson": { completed: true, stars: 3 } };
    r.progress.skills = {
      "math.add": { mastery: 82, difficulty: 2, correctStreak: 0, wrongStreak: 0 },
      "math.sub": { mastery: 31, difficulty: 1, correctStreak: 0, wrongStreak: 0 },
    };
    r.progress.errorTags = { "count.only-one-group": 4, "en.twelve-twenty": 1 };
    const row = classRow(r, SUBJECTS);
    expect(row).toMatchObject({ name: "An", age: 6, stars: 3, weekMinutes: 16, topError: "count.only-one-group" });
    expect(row.regionsTotal).toBeGreaterThan(0);
    expect(row.weakest?.mastery).toBe(31);
  });

  it("shows the assigned region and how far the child is", () => {
    const r = report("Mi", { settings: { dailyLimitMinutes: null, assignedRegion: "cho-cang" } });
    r.progress.nodes = { "cho-cang.lesson": { completed: true, stars: 2 } };
    const row = classRow(r, SUBJECTS);
    expect(row.assigned).toMatchObject({ regionName: "Chợ Cảng", done: 1, total: 5, conquered: false });
    expect(classCsv([row], (t) => t).split("\r\n")[1]!.endsWith(",Chợ Cảng (1/5)")).toBe(true);
  });

  it("leaves weakest skill and mistake empty for a child who has not started", () => {
    const row = classRow(report("Bo"), SUBJECTS);
    expect(row.weakest).toBeNull();
    expect(row.topError).toBeNull();
  });

  it("exports CSV that Excel opens with Vietnamese intact, quoting commas and quotes", () => {
    const rows = [classRow(report('Na, "Bé"'), SUBJECTS)];
    const csv = classCsv(rows, (tag) => tag);
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe("Tên,Tuổi,Sao,Vùng chinh phục,Phút tuần này,Kỹ năng cần luyện,Lỗi hay gặp,Bài được giao");
    expect(lines[1].startsWith('"Na, ""Bé""",6,0,0/')).toBe(true);
  });
});
