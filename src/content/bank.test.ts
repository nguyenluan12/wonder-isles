import { describe, expect, it, vi } from "vitest";
import { itemBanksReady, loadItemBanks, prefetchItemBanks } from "./bank";
import { SUBJECTS } from "./registry";
import type { Item, SubjectModule } from "./types";

const item = { id: "x.1" } as Item;
const fake = (loadItems?: () => Promise<Item[]>): SubjectModule =>
  ({ id: "fake", island: {}, regions: [], skills: [], lessons: [], loadItems }) as unknown as SubjectModule;

describe("item banks", () => {
  it("are loaded on demand, once, into each subject that has one", async () => {
    const load = vi.fn(async () => [item]);
    const subjects = [fake(load), fake()];
    expect(itemBanksReady(subjects)).toBe(false);
    await Promise.all([loadItemBanks(subjects), loadItemBanks(subjects)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(subjects[0]!.items).toEqual([item]);
    expect(itemBanksReady(subjects)).toBe(true);
  });

  it("prefetches a little after start, unless cancelled, and swallows a failed download", async () => {
    vi.useFakeTimers();
    try {
      const load = vi.fn(async () => [item]);
      const cancel = prefetchItemBanks([fake(load)], 1000);
      cancel();
      await vi.advanceTimersByTimeAsync(1500);
      expect(load).not.toHaveBeenCalled();
      const subjects = [fake(load)];
      prefetchItemBanks(subjects, 1000);
      await vi.advanceTimersByTimeAsync(1000);
      expect(subjects[0]!.items).toEqual([item]);
      const failing = vi.fn().mockRejectedValue(new Error("offline"));
      prefetchItemBanks([fake(failing)], 10);
      await vi.advanceTimersByTimeAsync(20);
      expect(failing).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("can try again after a failed download", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([item]);
    const subjects = [fake(load)];
    await expect(loadItemBanks(subjects)).rejects.toThrow("offline");
    await loadItemBanks(subjects);
    expect(subjects[0]!.items).toEqual([item]);
  });

  it("keeps question banks out of the subject modules themselves (they download after the first screen)", () => {
    for (const s of SUBJECTS) {
      if (s.generate) continue;
      expect(s.loadItems, s.id).toBeTypeOf("function");
    }
    expect(itemBanksReady(SUBJECTS)).toBe(true); // test setup đã nạp sẵn
  });
});
