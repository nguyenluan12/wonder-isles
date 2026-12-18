import { describe, expect, it, vi } from "vitest";
import { emptyProgress, normalizeProfile } from "../platform/storage/model";
import type { ProfileReport } from "./gameStore";
import { memberReport, memberToReport } from "./classSync";
import { MemoryClassServer, newClassCode, newMemberLink } from "../platform/remote/classes";

const report = (): ProfileReport => ({
  profile: normalizeProfile({ id: "p1", name: "An", age: 7, tier: "choi", companionSpecies: "cu-meo" }),
  progress: { ...emptyProgress("p1"), nodes: { "rung-cong-tru.lesson": { completed: true, stars: 0 } }, skills: { "math.add": { mastery: 60, difficulty: 2, correctStreak: 0, wrongStreak: 0 } }, errorTags: { "add.forgot-carry": 2 } },
  settings: { dailyLimitMinutes: 30, assignedRegion: "rung-cong-tru" },
  playedToday: 120,
  week: [{ date: "2026-12-18", seconds: 600 }],
  homeWeek: 60,
});

describe("class codes and links", () => {
  it("makes 6-character codes without look-alike letters, and long random member secrets", () => {
    for (let i = 0; i < 50; i++) expect(newClassCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    const link = newMemberLink();
    expect(link.memberId.length).toBeGreaterThanOrEqual(8);
    expect(link.secret.length).toBeGreaterThanOrEqual(16);
    expect(newMemberLink().secret).not.toBe(link.secret);
  });
});

describe("member report", () => {
  it("sends only learning progress (no shells, home or settings beyond the assignment) and rebuilds a report for the teacher", () => {
    const sent = memberReport(report());
    expect(JSON.stringify(sent)).not.toMatch(/ledger|home|dailyLimit/);
    const back = memberToReport({ id: "m1", name: "An", report: sent, updatedAt: 5 });
    expect(back.profile).toMatchObject({ id: "m1", name: "An", age: 7, tier: "choi", companionSpecies: "cu-meo" });
    expect(back.progress.nodes).toEqual(report().progress.nodes);
    expect(back.progress.skills["math.add"]!.mastery).toBe(60);
    expect(back.week).toEqual(report().week);
    expect(back.settings.assignedRegion).toBe("rung-cong-tru");
  });

  it("shows a member who has not reported yet as a fresh child", () => {
    const back = memberToReport({ id: "m2", name: "Bình", report: null, updatedAt: 0 });
    expect(back.profile.name).toBe("Bình");
    expect(back.progress.nodes).toEqual({});
  });
});

describe("MemoryClassServer (same rules as the SQL functions)", () => {
  it("lets a teacher create a class; a family joins by code without an account and reports; the teacher sees it", async () => {
    const server = new MemoryClassServer();
    const teacher = server.api("teacher-1");
    const family = server.api(null);
    const cls = await teacher.createClass("Lớp 1A");
    expect(cls.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    await teacher.setAssignment(cls.id, { regionId: "rung-cong-tru", note: "Tuần này" });

    const link = newMemberLink();
    expect(await family.join("nope00", link, "An")).toBeNull();
    expect(await family.join(cls.code.toLowerCase(), link, "An")).toEqual({ className: "Lớp 1A", assignment: { regionId: "rung-cong-tru", note: "Tuần này" }, sets: [], visits: false });
    expect(await family.report(link, memberReport(report()))).toMatchObject({ className: "Lớp 1A" });
    expect(await family.report({ ...link, secret: "x".repeat(20) }, memberReport(report()))).toBeNull();

    const members = await teacher.listMembers(cls.id);
    expect(members.map((m) => m.name)).toEqual(["An"]);
    expect(memberToReport(members[0]!).progress.skills["math.add"]!.mastery).toBe(60);
  });

  it("keeps classes private to their teacher and lets the teacher remove a member, or the family leave", async () => {
    const server = new MemoryClassServer();
    const t1 = server.api("t1");
    const t2 = server.api("t2");
    const cls = await t1.createClass("Lớp 2B");
    const link = newMemberLink();
    await server.api(null).join(cls.code, link, "Chi");
    expect(await t2.listClasses()).toEqual([]);
    expect(await t2.listMembers(cls.id)).toEqual([]);
    await t1.removeMember((await t1.listMembers(cls.id))[0]!.id);
    expect(await t1.listMembers(cls.id)).toEqual([]);
    expect(await server.api(null).report(link, memberReport(report()))).toBeNull();

    const link2 = newMemberLink();
    await server.api(null).join(cls.code, link2, "Dũng");
    await server.api(null).leave(link2);
    expect(await t1.listMembers(cls.id)).toEqual([]);
  });
});

describe("store: joining a class from a family device", () => {
  it("joins by code, reports progress after a session, and takes the teacher's assignment", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");

    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });

    expect(await store.getState().joinClass(an.id, "WRONG1")).toBe("bad-code");
    expect(await store.getState().joinClass(an.id, cls.code)).toBe("ok");
    expect(store.getState().settings.classLink).toMatchObject({ code: cls.code, className: "Lớp 1A" });
    expect((await teacher.listMembers(cls.id)).map((m) => m.name)).toEqual(["An"]);

    await teacher.setAssignment(cls.id, { regionId: "rung-cong-tru", note: "Ôn cộng" });
    await store.getState().completeLesson("rung-cong-tru.lesson");
    await store.getState().reportClass(an.id);
    const [member] = await teacher.listMembers(cls.id);
    expect(member!.report?.progress.nodes["rung-cong-tru.lesson"]?.completed).toBe(true);
    expect(store.getState().settings).toMatchObject({ assignedRegion: "rung-cong-tru", assignedNote: "Ôn cộng" });

    // Phụ huynh tự đổi bài giao: lần báo cáo sau không ghi đè (bài của cô không đổi).
    await store.getState().saveSettings(an.id, { ...store.getState().settings, assignedRegion: null });
    await store.getState().reportClass(an.id);
    expect(store.getState().settings.assignedRegion).toBeNull();

    await store.getState().leaveClass(an.id);
    expect(store.getState().settings.classLink).toBeUndefined();
    expect(await teacher.listMembers(cls.id)).toEqual([]);
  });

  it("forgets the class when the teacher has removed the child", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await store.getState().joinClass(an.id, cls.code);
    await teacher.removeMember((await teacher.listMembers(cls.id))[0]!.id);
    await store.getState().reportClass(an.id);
    expect(store.getState().settings.classLink).toBeUndefined();
  });
});

describe("when the server has no class tables yet", () => {
  it("tells the family the class is not ready rather than blaming their network", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const { CLASSES_NOT_READY } = await import("../platform/remote/classes");
    const api = new MemoryClassServer().api(null);
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses({ ...api, join: async () => Promise.reject(new Error(CLASSES_NOT_READY)) });
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    expect(await store.getState().joinClass(an.id, "ABCDEF")).toBe("not-ready");
    expect(store.getState().settings.classLink).toBeUndefined();
  });
});

describe("store: sets the teacher shares with the online class", () => {
  it("receives the class sets, shows them as islands for that child only, and drops them on leaving", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const { SAMPLE_SETS } = await import("../content/custom");
    const { getSubjects } = await import("../content/registry");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");
    const set = SAMPLE_SETS[0]!.questions.map((q) => ({ ...q, setId: "lop1a-tuan1", setName: "Tuần 1" }));
    await teacher.setSets(cls.id, set);
    await teacher.setAssignment(cls.id, { regionId: "bo-de-lop1a-tuan1" });

    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    const binh = await store.getState().createProfile({ name: "Bình", age: 6, species: "cu-meo", select: false });
    await store.getState().joinClass(an.id, cls.code);

    const regionIds = () => getSubjects().flatMap((s) => s.regions.map((r) => r.id));
    expect(regionIds()).toContain("bo-de-lop1a-tuan1");
    expect(store.getState().settings.assignedRegion).toBe("bo-de-lop1a-tuan1");
    expect(store.getState().customQuestions.some((q) => q.setId === "lop1a-tuan1")).toBe(false);

    await store.getState().selectProfile(binh.id);
    expect(regionIds()).not.toContain("bo-de-lop1a-tuan1");
    await store.getState().selectProfile(an.id);
    expect(regionIds()).toContain("bo-de-lop1a-tuan1");

    // Cô gỡ bộ đề → lần báo cáo sau, bộ đề biến mất khỏi máy bé.
    await teacher.setSets(cls.id, []);
    await store.getState().reportClass(an.id);
    expect(regionIds()).not.toContain("bo-de-lop1a-tuan1");

    await teacher.setSets(cls.id, set);
    await store.getState().reportClass(an.id);
    expect(regionIds()).toContain("bo-de-lop1a-tuan1");
    await store.getState().leaveClass(an.id);
    expect(regionIds()).not.toContain("bo-de-lop1a-tuan1");
  });
});

describe("store: the teacher takes an assignment back", () => {
  it("clears the class assignment on the child's device, but keeps one the parent chose", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");
    await teacher.setAssignment(cls.id, { regionId: "rung-cong-tru", note: "Ôn cộng" });
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await store.getState().joinClass(an.id, cls.code);
    expect(store.getState().settings.assignedRegion).toBe("rung-cong-tru");

    await teacher.setAssignment(cls.id, null);
    await store.getState().reportClass(an.id);
    expect(store.getState().settings).toMatchObject({ assignedRegion: null });
    expect(store.getState().settings.assignedNote).toBeUndefined();

    // Phụ huynh tự giao một vùng khác; cô giao rồi lại bỏ một bài khác → bài của phụ huynh vẫn còn.
    await teacher.setAssignment(cls.id, { regionId: "cho-cang" });
    await store.getState().reportClass(an.id);
    await store.getState().saveSettings(an.id, { ...store.getState().settings, assignedRegion: "rung-cong-tru" });
    await teacher.setAssignment(cls.id, null);
    await store.getState().reportClass(an.id);
    expect(store.getState().settings.assignedRegion).toBe("rung-cong-tru");
  });

  it("keeps the class when a report fails on the server (it is not a removal)", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const cls = await server.api("t1").createClass("Lớp 1A");
    const api = server.api(null);
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses({ ...api, report: async () => Promise.reject(new Error("report too large")) });
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await store.getState().joinClass(an.id, cls.code);
    await store.getState().reportClass(an.id);
    expect(store.getState().settings.classLink?.className).toBe("Lớp 1A");
  });
});

describe("store: visiting classmates' houses", () => {
  it("shares a nickname-only snapshot when the parent agrees, and shows classmates' houses once the teacher allows visits", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");

    const make = async (name: string) => {
      const store = createGameStore(new MemoryRepo(), { persistent: true });
      store.getState().attachClasses(server.api(null));
      await store.getState().loadProfiles();
      const p = await store.getState().createProfile({ name, age: 6, species: "cu-meo" });
      await store.getState().joinClass(p.id, cls.code);
      return { store, id: p.id };
    };
    const an = await make("An");
    const binh = await make("Bình");

    await binh.store.getState().setShareHome(binh.id, true);
    expect(await an.store.getState().loadClassHomes(an.id)).toEqual([]);

    await teacher.setVisits(cls.id, true);
    await an.store.getState().reportClass(an.id);
    expect(an.store.getState().settings.classLink?.visits).toBe(true);
    const homes = await an.store.getState().loadClassHomes(an.id);
    expect(homes).toHaveLength(1);
    expect(homes![0]!.home.nickname).toMatch(/^Cú Mèo /);
    expect(JSON.stringify(homes)).not.toContain("Bình");

    await binh.store.getState().setShareHome(binh.id, false);
    expect(await an.store.getState().loadClassHomes(an.id)).toEqual([]);
  });

  it("returns null (not an error) when the houses cannot be loaded", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const cls = await server.api("t1").createClass("Lớp 1A");
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses({ ...server.api(null), classHomes: async () => Promise.reject(new Error("offline")) });
    await store.getState().loadProfiles();
    const p = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    await store.getState().joinClass(p.id, cls.code);
    expect(await store.getState().loadClassHomes(p.id)).toBeNull();
  });
});

describe("store: classmates see home changes soon", () => {
  it("reports a few seconds after the child changes the house, once for a burst of changes", async () => {
    vi.useFakeTimers();
    try {
      const { createGameStore } = await import("./gameStore");
      const { MemoryRepo } = await import("../platform/storage/memoryRepo");
      const server = new MemoryClassServer();
      const cls = await server.api("t1").createClass("Lớp 1A");
      const api = server.api(null);
      const report = vi.fn(api.report);
      const store = createGameStore(new MemoryRepo(), { persistent: true });
      store.getState().attachClasses({ ...api, report });
      await store.getState().loadProfiles();
      const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
      await store.getState().joinClass(an.id, cls.code);
      await vi.runAllTimersAsync();
      report.mockClear();

      await store.getState().finishHomeIntro();
      await store.getState().placeHomeItem("garden", "y1", "den-long");
      await store.getState().moveHomeItem("garden", "y1", "y2");
      expect(report).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(3500);
      expect(report).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("MemoryClassServer: a locked class", () => {
  it("lets no new child in, while children already in the class keep reporting and can rejoin", async () => {
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");
    const family = server.api(null);
    const an = newMemberLink();
    expect(await family.join(cls.code, an, "An")).not.toBeNull();
    await teacher.setOpen(cls.id, false);
    expect((await teacher.listClasses())[0]!.open).toBe(false);
    expect(await family.join(cls.code, newMemberLink(), "Người lạ")).toEqual({ closed: true });
    expect(await family.join(cls.code, an, "An")).not.toBeNull();
    expect(await family.report(an, memberReport(report()))).not.toBeNull();
    await teacher.setOpen(cls.id, true);
    expect(await family.join(cls.code, newMemberLink(), "Bình")).not.toBeNull();
  });
});

describe("store: joining a locked class", () => {
  it("tells the parent the class is locked rather than that the code is wrong", async () => {
    const { createGameStore } = await import("./gameStore");
    const { MemoryRepo } = await import("../platform/storage/memoryRepo");
    const server = new MemoryClassServer();
    const teacher = server.api("t1");
    const cls = await teacher.createClass("Lớp 1A");
    await teacher.setOpen(cls.id, false);
    const store = createGameStore(new MemoryRepo(), { persistent: true });
    store.getState().attachClasses(server.api(null));
    await store.getState().loadProfiles();
    const an = await store.getState().createProfile({ name: "An", age: 6, species: "cu-meo" });
    expect(await store.getState().joinClass(an.id, cls.code)).toBe("closed");
    expect(store.getState().settings.classLink).toBeUndefined();
  });
});
