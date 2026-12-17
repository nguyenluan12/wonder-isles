import { beforeEach, describe, expect, it } from "vitest";
import { emptyProgress, type Profile, type ProgressRepo } from "./model";

const profile = (id: string, createdAt: number): Profile => ({
  id,
  name: `Bé ${id}`,
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  accessories: [],
  equippedAccessory: null,
  shells: 0,
  home: { rooms: {}, goal: null, seenIntro: false },
  createdAt,
  ledger: { earned: {}, spent: {} },
});

/** Mọi cài đặt ProgressRepo phải qua cùng bộ test này. */
export function runRepoContract(name: string, makeRepo: () => ProgressRepo) {
  describe(`${name} ProgressRepo`, () => {
    let repo: ProgressRepo;
    beforeEach(() => {
      repo = makeRepo();
    });

    it("starts with no profiles", async () => {
      expect(await repo.listProfiles()).toEqual([]);
    });

    it("lists profiles oldest first and updates by id", async () => {
      await repo.saveProfile(profile("b", 2));
      await repo.saveProfile(profile("a", 1));
      await repo.saveProfile({ ...profile("b", 2), shells: 10, ledger: { earned: { e: { amount: 10, reason: "x", at: 0 } }, spent: {} } });
      const list = await repo.listProfiles();
      expect(list.map((p) => p.id)).toEqual(["a", "b"]);
      expect(list[1].shells).toBe(10);
    });

    it("fills in fields missing from profiles saved by older versions", async () => {
      const { home: _home, ...old } = profile("old", 1);
      await repo.saveProfile(old as Profile);
      expect((await repo.listProfiles())[0].home).toEqual({ rooms: {}, goal: null, seenIntro: false });
    });

    it("returns empty progress for a new profile", async () => {
      expect(await repo.getProgress("a")).toEqual(emptyProgress("a"));
    });

    it("round-trips progress without sharing references", async () => {
      const progress = {
        profileId: "a",
        nodes: { "r.lesson": { completed: true, stars: 0 as const } },
        skills: { "math.add": { mastery: 20, difficulty: 2 as const, correctStreak: 1, wrongStreak: 0 } },
        regions: { r: { intervalDays: 2, nextReviewAt: 123 } },
        errorTags: { "add.forgot-carry": 2 },
      };
      await repo.saveProgress(progress);
      progress.nodes["r.lesson"].completed = false;
      const loaded = await repo.getProgress("a");
      expect(loaded.nodes["r.lesson"].completed).toBe(true);
      expect(loaded.skills["math.add"].mastery).toBe(20);
      expect(loaded.regions.r.intervalDays).toBe(2);
      expect(loaded.errorTags).toEqual({ "add.forgot-carry": 2 });
    });

    it("accumulates playtime per profile and day", async () => {
      await repo.addPlaytime("a", "2026-01-01", 30);
      await repo.addPlaytime("a", "2026-01-01", 45);
      await repo.addPlaytime("a", "2026-01-02", 10);
      expect(await repo.getPlaytime("a", "2026-01-01")).toBe(75);
      expect(await repo.getPlaytime("a", "2026-01-02")).toBe(10);
      expect(await repo.getPlaytime("b", "2026-01-01")).toBe(0);
      expect(await repo.listPlaytime("a")).toEqual([
        { date: "2026-01-01", seconds: 75 },
        { date: "2026-01-02", seconds: 10 },
      ]);
      expect(await repo.listPlaytime("b")).toEqual([]);
    });

    it("defaults to no time limit and saves settings", async () => {
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: null });
      await repo.saveSettings("a", { dailyLimitMinutes: 30 });
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: 30 });
      await repo.saveSettings("a", { dailyLimitMinutes: 30, shopMath: false });
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: 30, shopMath: false });
    });

    it("stores custom questions in order", async () => {
      expect(await repo.getCustomQuestions()).toEqual([]);
      const qs = [
        { id: "b", prompt: "Hai?", answers: ["2", "3"] },
        { id: "a", prompt: "Một?", answers: ["1", "0"], image: "cat" },
      ];
      await repo.saveCustomQuestions(qs);
      expect(await repo.getCustomQuestions()).toEqual(qs);
      await repo.saveCustomQuestions([qs[1]]);
      expect(await repo.getCustomQuestions()).toEqual([qs[1]]);
    });

    it("deletes a profile together with its progress, playtime and settings", async () => {
      await repo.saveProfile(profile("a", 1));
      await repo.saveProfile(profile("b", 2));
      await repo.saveProgress({ ...emptyProgress("a"), regions: { r: { intervalDays: 1, nextReviewAt: 1 } } });
      await repo.addPlaytime("a", "2026-01-01", 30);
      await repo.addPlaytime("b", "2026-01-01", 5);
      await repo.saveSettings("a", { dailyLimitMinutes: 30 });
      await repo.deleteProfile("a");
      expect((await repo.listProfiles()).map((p) => p.id)).toEqual(["b"]);
      expect(await repo.getProgress("a")).toEqual(emptyProgress("a"));
      expect(await repo.getPlaytime("a", "2026-01-01")).toBe(0);
      expect(await repo.getPlaytime("b", "2026-01-01")).toBe(5);
      expect(await repo.getSettings("a")).toEqual({ dailyLimitMinutes: null });
    });
  });
}
