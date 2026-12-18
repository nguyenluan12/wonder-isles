import { describe, expect, it } from "vitest";
import { homeItem, roomDef, ROOMS, unlockedRooms } from "../../../core/home";
import type { CompanionAction } from "../../../core/home";
import { doorsFor, floorBounds, logicalY, standAt, viewY, walkMs, walkTarget, wanderPlan, WALK_ORDER } from "./walk";

describe("walking around a room", () => {
  it("keeps the companion on the floor, never on the wall or past the edges", () => {
    const b = floorBounds(false);
    expect(walkTarget(50, 20, false)).toEqual({ x: 50, y: b.minY });
    expect(walkTarget(-5, 99, false)).toEqual({ x: 6, y: b.maxY });
    expect(walkTarget(70, 80, true)).toEqual({ x: 70, y: 80 });
  });

  it("takes longer to walk further, within sensible limits", () => {
    const near = walkMs({ x: 50, y: 86 }, { x: 55, y: 86 });
    const far = walkMs({ x: 6, y: 86 }, { x: 94, y: 86 });
    expect(near).toBeLessThan(far);
    expect(near).toBeGreaterThanOrEqual(350);
    expect(far).toBeLessThanOrEqual(1400);
  });

  it("sits on a sofa and lies on a bed, but stands beside other things", () => {
    const f1 = roomDef("living")!.spots.find((s) => s.id === "f1")!;
    const sofa = standAt(f1, homeItem("sofa")!, 86);
    expect(sofa.on).toBe(true);
    expect(sofa.x).toBe(f1.x);
    const tv = standAt(f1, homeItem("tivi")!, 86);
    expect(tv.on).toBe(false);
    expect(tv.x).toBeGreaterThan(f1.x);
  });

  it("links rooms like a real house: yard → front door → rooms inside", () => {
    const open = unlockedRooms(2);
    expect(doorsFor("living", open).left?.id).toBe("garden");
    expect(doorsFor("living", open).right?.id).toBe("bedroom");
    expect(doorsFor("garden", open).left?.id).toBe("playground");
    expect(doorsFor("bedroom", open).right).toBeUndefined();
    // Phòng chưa mở bị bỏ qua: ao cá chưa mở thì sân chơi là đầu chuỗi
    expect(doorsFor("playground", open).left).toBeUndefined();
    expect(doorsFor("attic", ROOMS).left?.id).toBe("pet");
    expect(WALK_ORDER).toHaveLength(ROOMS.length);
  });

  it("gives a tall (portrait) room more floor: the wall line moves up, and taps map back exactly", () => {
    expect(viewY(59, true)).toBe(40);
    expect(viewY(100, true)).toBe(100);
    expect(viewY(30, false)).toBe(30);
    for (const y of [10, 40, 59, 70, 86, 97]) expect(logicalY(viewY(y, true), true)).toBeCloseTo(y);
  });
});

describe("what the companion does when left alone", () => {
  const items: [string, string, CompanionAction][] = [
    ["f1", "giuong", "sleep"],
    ["f2", "gau-bong", "play"],
  ];
  const always = (v: number) => () => v;

  it("by day uses a toy now and then, otherwise strolls", () => {
    expect(wanderPlan(items, false, null, always(0.1))).toMatchObject({ kind: "use" });
    expect(wanderPlan(items, false, null, always(0.9))).toEqual({ kind: "stroll" });
    expect(wanderPlan([], false, null, always(0.1))).toEqual({ kind: "stroll" });
  });

  it("at night goes to bed and stays asleep", () => {
    expect(wanderPlan(items, true, null, always(0.9))).toEqual({ kind: "use", spotId: "f1", itemId: "giuong" });
    expect(wanderPlan(items, true, "sleep", always(0.9))).toEqual({ kind: "stay" });
  });

  it("at night without a bed mostly rests in place", () => {
    expect(wanderPlan([items[1]!], true, null, always(0.2))).toEqual({ kind: "stay" });
  });
});
