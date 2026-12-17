import { beforeEach, describe, expect, it } from "vitest";
import { findRegion, getSubjects } from "../content/registry";
import { HOUSE_LEVELS, inventory } from "../core/home";
import { ACCESSORIES } from "../core/shop";
import type { SessionSummary } from "../core/session";
import { MemoryRepo } from "../platform/storage/memoryRepo";
import { createGameStore, isHomeResting, isSleeping } from "./gameStore";

const NOW = new Date(2026, 11, 17, 10, 0).getTime();

const practice: SessionSummary = {
  kind: "practice",
  firstTryCorrect: 6,
  firstTryTotal: 6,
  ratio: 1,
  itemsUsed: 6,
  stars: 3,
  shells: 11,
  errorTags: [],
  skills: {},
};

describe("gameStore", () => {
  let repo: MemoryRepo;
  let ids: number;
  const make = () => createGameStore(repo, { persistent: true, now: () => NOW, newId: () => `p${ids++}` });

  beforeEach(() => {
    repo = new MemoryRepo();
    ids = 1;
  });

  it("creates a profile with the tier for its age and makes it active", async () => {
    const store = make();
    const p = await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    expect(p).toMatchObject({ id: "p1", tier: "mam", shells: 0, companionSpecies: "rong-lua" });
    expect(store.getState().profile?.id).toBe("p1");
    expect(await repo.listProfiles()).toHaveLength(1);
  });

  it("accepts a tier from the placement check", async () => {
    const store = make();
    const p = await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua", tier: "choi" });
    expect(p.tier).toBe("choi");
  });

  it("lets a parent change a child's tier", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().setTier("p1", "tan");
    expect(store.getState().profile?.tier).toBe("tan");
    expect(store.getState().profiles[0].tier).toBe("tan");
    expect((await repo.listProfiles())[0].tier).toBe("tan");
  });

  it("loads profiles and selects one with its progress, settings and playtime", async () => {
    await make().getState().createProfile({ name: "Na", age: 7, species: "cu-meo" });
    await repo.saveSettings("p1", { dailyLimitMinutes: 30 });
    await repo.addPlaytime("p1", "2026-12-17", 90);
    const store = make();
    await store.getState().loadProfiles();
    expect(store.getState().profiles.map((p) => p.name)).toEqual(["Na"]);
    await store.getState().selectProfile("p1");
    expect(store.getState().settings.dailyLimitMinutes).toBe(30);
    expect(store.getState().playedToday).toBe(90);
    expect(store.getState().progress?.profileId).toBe("p1");
  });

  it("completes a lesson and persists it", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().completeLesson("rung-cong-tru.lesson");
    expect(store.getState().profile?.shells).toBe(5);
    expect((await repo.getProgress("p1")).nodes["rung-cong-tru.lesson"].completed).toBe(true);
    expect((await repo.listProfiles())[0].shells).toBe(5);
  });

  it("applies a finished session", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", practice);
    expect(store.getState().progress?.nodes["rung-cong-tru.practice-1"].stars).toBe(3);
    expect(store.getState().profile?.shells).toBe(11);
    expect(findRegion("rung-cong-tru")).not.toBeNull();
  });

  it("buys and equips accessories", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    expect(await store.getState().buyAccessory(ACCESSORIES[0].id)).toBe("not-enough-shells");
    await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", practice);
    expect(await store.getState().buyAccessory(ACCESSORIES[0].id)).toBeNull();
    await store.getState().equipAccessory(ACCESSORIES[0].id);
    expect(store.getState().profile).toMatchObject({ shells: 1, equippedAccessory: ACCESSORIES[0].id });
  });

  it("buys, places, moves and stores home decorations", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", practice);
    expect(store.getState().profile?.shells).toBe(11);
    expect(await store.getState().buyHomeItem("giuong")).toBe("unknown"); // phòng ngủ chưa mở
    expect(await store.getState().buyHomeItem("hoa")).toBeNull();
    await store.getState().placeHomeItem("garden", "y1", "hoa");
    await store.getState().moveHomeItem("garden", "y1", "y4");
    expect(store.getState().profile?.home.rooms.garden?.placed).toEqual({ y4: "hoa" });
    expect((await repo.listProfiles())[0].home.rooms.garden?.placed).toEqual({ y4: "hoa" });
    expect(await store.getState().placeHomeItem("living", "f1", "ghe", true)).toBe("not-enough-shells");
    expect(await store.getState().placeHomeItem("garden", "y2", "nam", true)).toBe("not-enough-shells");
    await store.getState().storeHomeItem("garden", "y4");
    const p = (await repo.listProfiles())[0];
    expect(p.shells).toBe(3);
    expect(inventory(p.ledger, p.home).map((i) => i.item.id)).toEqual(["hoa"]);
  });

  it("gives the welcome gift once and upgrades the house only with enough learning", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().finishHomeIntro();
    await store.getState().finishHomeIntro();
    const p = store.getState().profile!;
    expect(p.home.seenIntro).toBe(true);
    expect(inventory(p.ledger, p.home).map((i) => [i.item.id, i.free])).toEqual([["den-long", 1]]);
    expect(await store.getState().upgradeHouse()).toBe(false);
    expect(HOUSE_LEVELS[1].stars).toBeGreaterThan(3);
  });

  it("rewards at most three guardian quiz answers a day", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    const paid = [];
    for (let i = 0; i < 4; i++) paid.push(await store.getState().rewardGuardianVisit());
    expect(paid).toEqual([true, true, true, false]);
    expect(store.getState().profile?.shells).toBe(3);
  });

  it("clears the savings goal when the goal item is bought", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().setHomeGoal("hoa");
    expect(store.getState().profile?.home.goal).toBe("hoa");
    await store.getState().finishSession("rung-cong-tru", "rung-cong-tru.practice-1", practice);
    await store.getState().buyHomeItem("hoa");
    expect(store.getState().profile?.home.goal).toBeNull();
  });

  it("tracks playtime and goes to sleep at the daily limit", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().saveSettings("p1", { dailyLimitMinutes: 1 });
    expect(isSleeping(store.getState())).toBe(false);
    await store.getState().addPlaytime(60);
    expect(isSleeping(store.getState())).toBe(true);
    expect(await repo.getPlaytime("p1", "2026-12-17")).toBe(60);
  });

  it("rests the home island once the parent's home-time limit is used, while learning stays open", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().saveSettings("p1", { dailyLimitMinutes: null, homeLimitMinutes: 1 });
    await store.getState().addPlaytime(60);
    expect(isHomeResting(store.getState())).toBe(false);
    await store.getState().addPlaytime(60, "home");
    expect(isHomeResting(store.getState())).toBe(true);
    expect(isSleeping(store.getState())).toBe(false);
    // Chọn lại hồ sơ: số phút ở nhà hôm nay được nạp lại từ kho
    await store.getState().selectProfile("p1");
    expect(store.getState().homeToday).toBe(60);
  });

  it("reports on any profile for the parent corner", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().addPlaytime(120);
    const report = await store.getState().getReport("p1");
    expect(report).toMatchObject({ playedToday: 120, settings: { dailyLimitMinutes: null } });
    expect(report?.week).toHaveLength(7);
    expect(report?.week[6]).toEqual({ date: "2026-12-17", seconds: 120 });
    expect(report?.week[0]).toEqual({ date: "2026-12-11", seconds: 0 });
  });

  it("counts time on the home island separately, inside the same daily total", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().addPlaytime(120);
    await store.getState().addPlaytime(60, "home");
    expect(store.getState().playedToday).toBe(180);
    const report = await store.getState().getReport("p1");
    expect(report?.week[6]).toEqual({ date: "2026-12-17", seconds: 180 });
    expect(report?.homeWeek).toBe(60);
  });

  it("builds Đảo Của Em once enough custom questions are saved", async () => {
    const store = make();
    const qs = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `q${n}`, prompt: `Câu ${n}?`, answers: ["Đúng", "Sai"] }));
    await store.getState().saveCustomQuestions(qs.slice(0, 5));
    expect(getSubjects().some((s) => s.id === "custom")).toBe(false);
    await store.getState().saveCustomQuestions(qs);
    expect(findRegion("bo-cau-hoi")?.subject.island.name).toBe("Đảo Của Em");
    const fresh = make();
    await fresh.getState().loadCustomQuestions();
    expect(fresh.getState().customQuestions).toHaveLength(6);
    await fresh.getState().saveCustomQuestions([]);
    expect(findRegion("bo-cau-hoi")).toBeNull();
  });

  it("deletes a profile and signs it out", async () => {
    const store = make();
    await store.getState().createProfile({ name: "Na", age: 5, species: "rong-lua" });
    await store.getState().deleteProfile("p1");
    expect(store.getState().profile).toBeNull();
    expect(store.getState().profiles).toEqual([]);
  });
});
