import { describe, expect, it } from "vitest";
import { MemoryRepo } from "../platform/storage/memoryRepo";
import { emptyProgress, normalizeProfile } from "../platform/storage/model";
import { exportBackup, parseBackup, restoreBackup } from "./backup";

async function seeded() {
  const repo = new MemoryRepo();
  const na = normalizeProfile({ id: "na", name: "Na", age: 6, tier: "choi", companionSpecies: "cu-meo", createdAt: 1 });
  await repo.saveProfile(na);
  await repo.saveProgress({ ...emptyProgress("na"), nodes: { "rung-cong-tru.lesson": { completed: true, stars: 2 } }, errorTags: { "math.x": 2 } });
  await repo.saveSettings("na", { dailyLimitMinutes: 30, assignedRegion: "cho-cang" });
  await repo.addPlaytime("na", "2026-12-17", 300);
  await repo.saveCustomQuestions([{ id: "q1", prompt: "Câu 1?", answers: ["A", "B"] }]);
  return repo;
}

describe("backup files", () => {
  it("moves everything to a fresh device", async () => {
    const text = JSON.stringify(await exportBackup(await seeded()));
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    const target = new MemoryRepo();
    const result = await restoreBackup(target, parsed.ok ? parsed.value : (null as never));
    expect(result).toEqual({ added: 1, merged: 0, questions: 1 });
    expect((await target.listProfiles()).map((p) => p.name)).toEqual(["Na"]);
    expect((await target.getProgress("na")).nodes["rung-cong-tru.lesson"]).toEqual({ completed: true, stars: 2 });
    expect(await target.getSettings("na")).toMatchObject({ dailyLimitMinutes: 30, assignedRegion: "cho-cang" });
    expect(await target.getPlaytime("na", "2026-12-17")).toBe(300);
    expect(await target.getCustomQuestions()).toHaveLength(1);
  });

  it("merges into a device that already has the child, never losing progress or double-counting time", async () => {
    const backup = await exportBackup(await seeded());
    const target = await seeded();
    await target.saveProgress({ ...emptyProgress("na"), nodes: { "rung-cong-tru.lesson": { completed: true, stars: 3 }, "rung-cong-tru.practice-1": { completed: true, stars: 1 } } });
    await target.saveSettings("na", { dailyLimitMinutes: 15 });
    const result = await restoreBackup(target, backup);
    expect(result).toEqual({ added: 0, merged: 1, questions: 0 });
    const nodes = (await target.getProgress("na")).nodes;
    expect(nodes["rung-cong-tru.lesson"]!.stars).toBe(3);
    expect(nodes["rung-cong-tru.practice-1"]!.completed).toBe(true);
    expect((await target.getProgress("na")).errorTags).toEqual({ "math.x": 2 });
    expect(await target.getPlaytime("na", "2026-12-17")).toBe(300);
    expect((await target.getSettings("na")).dailyLimitMinutes).toBe(15);
  });

  it("rejects files that are not backups", () => {
    expect(parseBackup("nope").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "qdtt-questions", version: 2, questions: [] })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "qdtt-backup", version: 1, profiles: [{ profile: { name: "x" } }], custom: [] })).ok).toBe(false);
  });
});
