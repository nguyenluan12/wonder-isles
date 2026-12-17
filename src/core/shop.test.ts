import { describe, expect, it } from "vitest";
import { ACCESSORIES, buyAccessory } from "./shop";

describe("buyAccessory", () => {
  const wallet = { shells: 20, accessories: [] as string[] };

  it("offers 6 accessories priced 10 to 40", () => {
    expect(ACCESSORIES.map((a) => a.price)).toEqual([10, 15, 20, 25, 30, 40]);
  });

  it("deducts shells and adds the accessory", () => {
    const r = buyAccessory(wallet, ACCESSORIES[1].id);
    expect(r).toEqual({ ok: true, value: { shells: 5, accessories: [ACCESSORIES[1].id] } });
  });

  it("refuses when shells are not enough", () => {
    expect(buyAccessory(wallet, ACCESSORIES[5].id)).toEqual({ ok: false, error: "not-enough-shells" });
  });

  it("refuses an accessory already owned", () => {
    const owned = { shells: 100, accessories: [ACCESSORIES[0].id] };
    expect(buyAccessory(owned, ACCESSORIES[0].id)).toEqual({ ok: false, error: "already-owned" });
  });

  it("refuses unknown accessories", () => {
    expect(buyAccessory(wallet, "nope")).toEqual({ ok: false, error: "unknown" });
  });
});
