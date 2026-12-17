import { describe, expect, it } from "vitest";
import { normalizeProfile } from "../platform/storage/model";
import { homeSnapshot, nicknameFor } from "./snapshot";

describe("home snapshot for friends", () => {
  it("gives a stable preset nickname that never contains the child's name", () => {
    const a = nicknameFor("p-123", "rong-lua");
    expect(a).toBe(nicknameFor("p-123", "rong-lua"));
    expect(a.startsWith("Rồng Lửa ")).toBe(true);
    expect(nicknameFor("p-124", "rong-lua")).not.toBe("");
  });

  it("shares only the home, never the name, age, learning data or wallet", () => {
    const profile = normalizeProfile({
      id: "p1",
      name: "Nguyễn Văn Na",
      age: 6,
      companionSpecies: "cu-meo",
      createdAt: 1,
      ledger: { earned: {}, spent: { a: { item: "home:sofa", price: 0, at: 1 } } },
      home: { rooms: { living: { placed: { f1: "sofa", f2: "tivi" }, at: 2, wall: "tuong-hong" } }, goal: "tivi", seenIntro: true, vehicle: null },
    });
    const snap = homeSnapshot(profile, 2);
    const json = JSON.stringify(snap);
    expect(json).not.toContain("Nguyễn");
    expect(json).not.toContain("ledger");
    expect(json).not.toContain("goal");
    expect(snap.rooms.living).toEqual({ placed: { f1: "sofa" }, wall: "tuong-hong" });
    expect(snap).toMatchObject({ v: 1, level: 1, species: "cu-meo", stage: 2 });
  });
});
