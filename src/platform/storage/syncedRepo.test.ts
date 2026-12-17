import { beforeEach, describe, expect, it } from "vitest";
import { MemoryKeyValue, MemoryRemote } from "../remote/memoryRemote";
import { MemoryRepo } from "./memoryRepo";
import { emptyProgress, type Profile } from "./model";
import { runRepoContract } from "./repoContract";
import { SyncedRepo } from "./syncedRepo";

runRepoContract("Synced (offline)", () => new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "dev"));

const profile = (id: string, name = id): Profile => ({
  id,
  name,
  age: 6,
  tier: "choi",
  companionSpecies: "cu-meo",
  accessories: [],
  equippedAccessory: null,
  shells: 0,
  home: { rooms: {}, goal: null, seenIntro: false },
  createdAt: 1,
  ledger: { earned: {}, spent: {} },
});

describe("SyncedRepo between two devices", () => {
  let remote: MemoryRemote;
  let a: SyncedRepo;
  let b: SyncedRepo;

  beforeEach(() => {
    remote = new MemoryRemote();
    a = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "A");
    b = new SyncedRepo(new MemoryRepo(), new MemoryKeyValue(), "B");
  });

  it("uploads local changes and downloads them on the other device", async () => {
    await a.saveProfile(profile("p1", "Na"));
    await a.saveProgress({ ...emptyProgress("p1"), nodes: { n: { completed: true, stars: 2 } } });
    await a.saveSettings("p1", { dailyLimitMinutes: 30 });
    expect(a.pendingCount()).toBe(3);
    await a.sync(remote);
    expect(a.pendingCount()).toBe(0);

    await b.sync(remote);
    expect((await b.listProfiles()).map((p) => p.name)).toEqual(["Na"]);
    expect((await b.getProgress("p1")).nodes.n.stars).toBe(2);
    expect(await b.getSettings("p1")).toEqual({ dailyLimitMinutes: 30 });
  });

  it("merges progress made on both devices without losing anything", async () => {
    await a.saveProfile(profile("p1"));
    await a.sync(remote);
    await b.sync(remote);
    await a.saveProgress({ ...emptyProgress("p1"), nodes: { x: { completed: true, stars: 3 } } });
    await b.saveProgress({ ...emptyProgress("p1"), nodes: { y: { completed: true, stars: 1 } } });
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    for (const repo of [a, b]) expect(Object.keys((await repo.getProgress("p1")).nodes).sort()).toEqual(["x", "y"]);
    expect(Object.keys(remote.progress.get("p1")!.nodes).sort()).toEqual(["x", "y"]);
  });

  it("keeps shells earned and items bought offline on both devices", async () => {
    await a.saveProfile(profile("p1"));
    await a.sync(remote);
    await b.sync(remote);
    const pa = (await a.listProfiles())[0];
    await a.saveProfile({ ...pa, shells: 20, ledger: { earned: { ea: { amount: 30, reason: "x", at: 1 } }, spent: { ba: { item: "acc:no", price: 10, at: 2 } } }, accessories: ["no"] });
    const pb = (await b.listProfiles())[0];
    await b.saveProfile({ ...pb, shells: 8, ledger: { earned: { eb: { amount: 8, reason: "x", at: 3 } }, spent: {} } });
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    for (const repo of [a, b]) {
      const p = (await repo.listProfiles())[0];
      expect(p.shells).toBe(28);
      expect(p.accessories).toEqual(["no"]);
    }
  });

  it("adds up playtime from every device", async () => {
    await a.saveProfile(profile("p1"));
    await a.addPlaytime("p1", "2026-12-17", 60);
    await a.sync(remote);
    await b.sync(remote);
    await b.addPlaytime("p1", "2026-12-17", 30);
    await b.sync(remote);
    await a.sync(remote);
    expect(await a.getPlaytime("p1", "2026-12-17")).toBe(90);
    expect(await b.getPlaytime("p1", "2026-12-17")).toBe(90);
    expect(await a.listPlaytime("p1")).toEqual([{ date: "2026-12-17", seconds: 90 }]);
  });

  it("syncs the home-island time counter, whose date key contains a colon", async () => {
    await a.saveProfile(profile("p1"));
    await a.addPlaytime("p1", "2026-12-17:home", 45);
    await a.sync(remote);
    await b.sync(remote);
    expect(await b.getPlaytime("p1", "2026-12-17:home")).toBe(45);
    expect(await b.getPlaytime("p1", "2026-12-17")).toBe(0);
  });

  it("propagates a deleted profile to the other device", async () => {
    await a.saveProfile(profile("p1"));
    await a.sync(remote);
    await b.sync(remote);
    await a.deleteProfile("p1");
    await a.sync(remote);
    await b.sync(remote);
    expect(await b.listProfiles()).toEqual([]);
    expect(remote.profiles.size).toBe(0);
  });

  it("keeps unsynced local edits when the server has older data", async () => {
    await a.saveProfile(profile("p1", "Cũ"));
    await a.sync(remote);
    await a.saveProfile(profile("p1", "Mới"));
    await a.sync(remote);
    expect((await a.listProfiles())[0].name).toBe("Mới");
    expect(remote.profiles.get("p1")?.name).toBe("Mới");
  });

  it("shares custom questions", async () => {
    await a.saveCustomQuestions([{ id: "q", prompt: "Một?", answers: ["1", "2"] }]);
    await a.sync(remote);
    await b.sync(remote);
    expect(await b.getCustomQuestions()).toEqual([{ id: "q", prompt: "Một?", answers: ["1", "2"] }]);
  });

  it("uploads everything already on the device after the first sign-in", async () => {
    const local = new MemoryRepo();
    await local.saveProfile(profile("old"));
    await local.addPlaytime("old", "2026-12-01", 10);
    const c = new SyncedRepo(local, new MemoryKeyValue(), "C");
    await c.markAllDirty();
    await c.sync(remote);
    expect(remote.profiles.has("old")).toBe(true);
    expect(remote.playtime.size).toBe(1);
  });

  it("keeps changes queued when the network fails and retries later", async () => {
    await a.saveProfile(profile("p1"));
    remote.failNext = true;
    await expect(a.sync(remote)).rejects.toThrow();
    expect(a.pendingCount()).toBe(1);
    await a.sync(remote);
    expect(a.pendingCount()).toBe(0);
  });

  it("notifies when remote data was applied", async () => {
    await a.saveProfile(profile("p1"));
    await a.sync(remote);
    let calls = 0;
    b.onRemoteChange(() => calls++);
    await b.sync(remote);
    expect(calls).toBe(1);
  });
});
