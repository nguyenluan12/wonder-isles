import { afterEach, describe, expect, it, vi } from "vitest";
import { DexieRepo } from "./dexieRepo";
import { MemoryRepo } from "./memoryRepo";
import { normalizeProfile } from "./model";
import { openRepo } from "./openRepo";
import { runRepoContract } from "./repoContract";

runRepoContract("Memory", () => new MemoryRepo());

let dbCounter = 0;
runRepoContract("Dexie", () => new DexieRepo(`test-db-${dbCounter++}`));

describe("openRepo", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses IndexedDB when available", async () => {
    const { repo, persistent } = await openRepo("open-test");
    expect(persistent).toBe(true);
    expect(repo).toBeInstanceOf(DexieRepo);
  });

  it("falls back to memory when IndexedDB cannot open", async () => {
    vi.spyOn(DexieRepo.prototype, "open").mockRejectedValue(new Error("blocked"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { repo, persistent } = await openRepo("blocked-test");
    expect(persistent).toBe(false);
    expect(repo).toBeInstanceOf(MemoryRepo);
  });
});

describe("normalizeProfile", () => {
  it("moves the old shell count into the ledger so the balance is kept", () => {
    const p = normalizeProfile({ id: "p", name: "Na", shells: 42, createdAt: 5 });
    expect(p.ledger.earned.legacy).toEqual({ amount: 42, reason: "legacy", at: 5 });
    expect(p.shells).toBe(42);
  });
});
