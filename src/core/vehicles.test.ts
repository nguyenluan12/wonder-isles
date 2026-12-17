import { describe, expect, it } from "vitest";
import { ownsVehicle, VEHICLES, vehicleStatus } from "./vehicles";
import { EMPTY_LEDGER, type Ledger } from "./wallet";

describe("vehicles", () => {
  it("are bought once through the ledger", () => {
    const l: Ledger = { earned: {}, spent: { b: { item: "vehicle:xe-dap", price: 60, at: 1 } } };
    expect(ownsVehicle(l, "xe-dap")).toBe(true);
    expect(ownsVehicle(EMPTY_LEDGER, "xe-dap")).toBe(false);
  });

  it("unlock bigger vehicles with house level and conquered regions", () => {
    const car = VEHICLES.find((v) => v.id === "o-to")!;
    expect(vehicleStatus(car, { level: 1, regions: 0, shells: 999 })).toMatchObject({ unlocked: false });
    expect(vehicleStatus(car, { level: car.level ?? 1, regions: car.regions ?? 0, shells: car.price })).toEqual({ unlocked: true, affordable: true });
    expect(vehicleStatus(VEHICLES[0], { level: 1, regions: 0, shells: 0 })).toEqual({ unlocked: true, affordable: false });
  });
});
