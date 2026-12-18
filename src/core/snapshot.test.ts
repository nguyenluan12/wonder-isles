import { describe, expect, it } from "vitest";
import { normalizeProfile } from "../platform/storage/model";
import { homeSnapshot, nicknameFor, parseSnapshot } from "./snapshot";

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

describe("parseSnapshot (a classmate's house from the network)", () => {
  const good = {
    v: 1,
    nickname: "Cú Mèo Xanh Vui Vẻ",
    species: "cu-meo",
    stage: 2,
    level: 2,
    vehicle: null,
    rooms: { garden: { placed: { y1: "den-long" } }, living: { placed: {}, wall: "tuong-hong" } },
  };

  it("keeps a valid snapshot as is", () => {
    expect(parseSnapshot(good)).toEqual(good);
  });

  it("drops unknown rooms, items, paints and vehicles instead of failing", () => {
    const snap = parseSnapshot({
      ...good,
      vehicle: "ufo",
      rooms: {
        garden: { placed: { y1: "den-long", y2: "bom-hat-nhan", y3: 7, w1: "den-long" }, wall: "neon", floor: 3 },
        living: { placed: { w1: "den-long" } },
        moon: { placed: {} },
      },
    });
    expect(snap?.vehicle).toBeNull();
    // Đèn lồng không đặt được trong phòng khách / chỗ trên tường → bỏ.
    expect(snap?.rooms).toEqual({ garden: { placed: { y1: "den-long" } }, living: { placed: {} } });
  });

  it("refuses anything that is not a snapshot, or a made-up nickname", () => {
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot({ ...good, v: 2 })).toBeNull();
    expect(parseSnapshot({ ...good, species: "khung-long" })).toBeNull();
    expect(parseSnapshot({ ...good, level: 9 })).toBeNull();
    expect(parseSnapshot({ ...good, nickname: "Nguyễn Văn An" })).toBeNull();
  });
});
