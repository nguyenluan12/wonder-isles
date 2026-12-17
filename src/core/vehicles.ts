/**
 * Xe cộ của bé: mua một lần (khoản chi "vehicle:<id>"), chọn một chiếc để thú lái tới các đảo trên bản đồ.
 * Xe lớn cần cấp nhà / số vùng chinh phục (thành tích học), không chỉ vỏ sò.
 */
import { countOwned, type Ledger } from "./wallet";

export type Vehicle = { id: string; name: string; asset: string; price: number; level?: number; regions?: number };

export const VEHICLES: readonly Vehicle[] = [
  { id: "xe-dap", name: "Xe đạp", asset: "veh-xe-dap", price: 60 },
  { id: "thuyen", name: "Thuyền buồm", asset: "veh-thuyen", price: 120 },
  { id: "xe-may", name: "Xe máy điện", asset: "veh-xe-may", price: 180, level: 2 },
  { id: "o-to", name: "Ô tô", asset: "veh-o-to", price: 300, level: 3 },
  { id: "tau-thuy", name: "Tàu thủy", asset: "veh-tau-thuy", price: 400, regions: 4 },
  { id: "truc-thang", name: "Trực thăng", asset: "veh-truc-thang", price: 500, level: 4 },
  { id: "dia-bay", name: "Đĩa bay", asset: "veh-dia-bay", price: 800, level: 5 },
];

export const vehicleDef = (id: string | null | undefined): Vehicle | undefined => VEHICLES.find((v) => v.id === id);

export function ownsVehicle(ledger: Ledger, id: string): boolean {
  return countOwned(ledger, `vehicle:${id}`) > 0;
}

export function vehicleStatus(v: Vehicle, have: { level: number; regions: number; shells: number }) {
  const unlocked = have.level >= (v.level ?? 1) && have.regions >= (v.regions ?? 0);
  return { unlocked, affordable: have.shells >= v.price };
}
