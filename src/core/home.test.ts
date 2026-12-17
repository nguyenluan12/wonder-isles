import { describe, expect, it } from "vitest";
import { buyHomeItem, EMPTY_HOME, HOME_ITEMS, HOME_SLOTS, moveHomeItem } from "./home";

const wallet = (shells: number) => ({ shells, home: EMPTY_HOME });

describe("home", () => {
  it("has a 12-slot yard and a catalogue of decorations", () => {
    expect(HOME_SLOTS).toBe(12);
    expect(HOME_ITEMS.length).toBeGreaterThanOrEqual(8);
  });

  it("buys an item into the first free slot", () => {
    const item = HOME_ITEMS[0];
    const r = buyHomeItem(wallet(100), item.id);
    expect(r).toEqual({ ok: true, value: { shells: 100 - item.price, home: { placed: [{ item: item.id, slot: 0 }] } } });
  });

  it("allows owning the same decoration more than once", () => {
    const item = HOME_ITEMS[0];
    const once = buyHomeItem(wallet(100), item.id);
    if (!once.ok) throw new Error("expected ok");
    const twice = buyHomeItem(once.value, item.id);
    expect(twice.ok && twice.value.home.placed.map((p) => p.slot)).toEqual([0, 1]);
  });

  it("refuses when shells are not enough or the item is unknown", () => {
    expect(buyHomeItem(wallet(0), HOME_ITEMS[0].id)).toEqual({ ok: false, error: "not-enough-shells" });
    expect(buyHomeItem(wallet(100), "nope")).toEqual({ ok: false, error: "unknown" });
  });

  it("refuses when the yard is full", () => {
    const full = { shells: 999, home: { placed: Array.from({ length: HOME_SLOTS }, (_, slot) => ({ item: HOME_ITEMS[0].id, slot })) } };
    expect(buyHomeItem(full, HOME_ITEMS[0].id)).toEqual({ ok: false, error: "home-full" });
  });

  it("moves an item to an empty slot or swaps with an occupied one", () => {
    const home = { placed: [{ item: "a", slot: 0 }, { item: "b", slot: 1 }] };
    expect(moveHomeItem(home, 0, 5).placed).toEqual([{ item: "a", slot: 5 }, { item: "b", slot: 1 }]);
    expect(moveHomeItem(home, 0, 1).placed).toEqual([{ item: "a", slot: 1 }, { item: "b", slot: 0 }]);
  });

  it("ignores moves from empty or out-of-range slots", () => {
    const home = { placed: [{ item: "a", slot: 0 }] };
    expect(moveHomeItem(home, 3, 4)).toBe(home);
    expect(moveHomeItem(home, 0, HOME_SLOTS)).toBe(home);
  });
});
