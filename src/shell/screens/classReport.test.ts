import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../../content/registry";
import { emptyProgress, type Profile } from "../../platform/storage/model";
import type { ProfileReport } from "../../state/gameStore";
import { classCsv, classInsights, classRow, questionResults, regionResults, regionResultsCsv, reviewQuestions, type ClassRow } from "./classReport";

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

describe("region results", () => {
  it("shows, for one region, each child's stars per stage and mastery; children whose band lacks the region are left out", () => {
    const an = report("An");
    an.progress.nodes = { "rung-cong-tru.lesson": { completed: true, stars: 3 }, "rung-cong-tru.practice-1": { completed: true, stars: 2 } };
    an.progress.skills = { "math.add": { mastery: 70, difficulty: 2, correctStreak: 0, wrongStreak: 0 }, "math.sub": { mastery: 50, difficulty: 1, correctStreak: 0, wrongStreak: 0 } };
    const binh = report("Bình");
    const table = regionResults([an, binh], "rung-cong-tru", SUBJECTS)!;
    expect(table.nodes.map((n) => n.title)).toEqual(["Khám phá", "Luyện tập 1", "Luyện tập 2", "Luyện tập 3", "Hộ Vệ Rừng"]);
    expect(table.rows[0]).toMatchObject({ name: "An", stars: [3, 2, null, null, null], mastery: 60 });
    expect(table.rows[1]).toMatchObject({ name: "Bình", stars: [null, null, null, null, null], mastery: null });
    expect(regionResults([an], "nope", SUBJECTS)).toBeNull();
  });
});

describe("classInsights", () => {
  const row = (over: Partial<ClassRow>): ClassRow => ({
    id: "x", name: "x", age: 6, stars: 0, conquered: 0, regionsTotal: 3, weekMinutes: 0, weakest: null, topError: null, assigned: null, ...over,
  });

  it("counts who played this week and groups shared weak skills and slips, most common first", () => {
    const rows = [
      row({ weekMinutes: 12, weakest: { name: "Phép trừ", mastery: 40 }, topError: "sub.borrow" }),
      row({ weekMinutes: 5, weakest: { name: "Phép trừ", mastery: 60 }, topError: "sub.borrow" }),
      row({ weekMinutes: 0, weakest: { name: "Phép cộng", mastery: 55 }, topError: "add.carry" }),
      row({ weekMinutes: 3, weakest: { name: "Phép nhân", mastery: 90 } }),
    ];
    expect(classInsights(rows)).toEqual({
      played: 3,
      total: 4,
      weakSkills: [{ name: "Phép trừ", count: 2 }, { name: "Phép cộng", count: 1 }],
      errors: [{ tag: "sub.borrow", count: 2 }, { tag: "add.carry", count: 1 }],
    });
  });
});

describe("questionResults", () => {
  it("lists a set's questions by how many students missed them on the first try, hardest first", () => {
    const an = report("An");
    an.progress.questions = { q1: { right: 1, wrong: 1 }, q2: { right: 2, wrong: 0 } };
    const binh = report("Bình");
    binh.progress.questions = { q1: { right: 0, wrong: 2 }, q2: { right: 0, wrong: 1 } };
    const chi = report("Chi");
    const qs = [
      { id: "q1", prompt: "Một", answers: ["a", "b"] },
      { id: "q2", prompt: "Hai", answers: ["a", "b"] },
      { id: "q3", prompt: "Ba", answers: ["a", "b"] },
    ];
    expect(questionResults([an, binh, chi], qs)).toEqual([
      { id: "q1", prompt: "Một", tried: 2, missed: 2, missedBy: ["An", "Bình"] },
      { id: "q2", prompt: "Hai", tried: 2, missed: 1, missedBy: ["Bình"] },
      { id: "q3", prompt: "Ba", tried: 0, missed: 0, missedBy: [] },
    ]);
  });
});

describe("reviewQuestions", () => {
  const set = Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, prompt: `Câu ${i}`, answers: ["a", "b"], setId: "s", setName: "Bộ A" }));
  it("copies the missed questions (hardest first) into a new review set, topped up to the minimum so it can be played", () => {
    const results = [
      { id: "q3", prompt: "Câu 3", tried: 2, missed: 2, missedBy: [] },
      { id: "q5", prompt: "Câu 5", tried: 2, missed: 1, missedBy: [] },
      ...["q0", "q1", "q2", "q4", "q6", "q7"].map((id) => ({ id, prompt: id, tried: 2, missed: 0, missedBy: [] })),
    ];
    const out = reviewQuestions(set, results, "on1", "Ôn lại: Bộ A");
    expect(out).toHaveLength(6);
    expect(out.slice(0, 2).map((q) => q.prompt)).toEqual(["Câu 3", "Câu 5"]);
    expect(new Set(out.map((q) => q.id)).size).toBe(6);
    expect(out.every((q) => q.setId === "on1" && q.setName === "Ôn lại: Bộ A" && !set.some((s) => s.id === q.id))).toBe(true);
  });
});

describe("regionResultsCsv", () => {
  it("writes one row per student with stars per stage (empty when not done) and mastery, Excel-friendly", () => {
    const csv = regionResultsCsv({
      regionName: "Rừng",
      nodes: [{ id: "a", title: "Khám phá" }, { id: "b", title: "Luyện tập 1" }],
      rows: [
        { id: "1", name: "Lê, An", stars: [3, null], mastery: 60 },
        { id: "2", name: "Bình", stars: [null, null], mastery: null },
      ],
    });
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.slice(1).split("\r\n")).toEqual(["Tên,Khám phá,Luyện tập 1,Thành thạo (%)", '"Lê, An",3,,60', "Bình,,,"]);
  });
});
