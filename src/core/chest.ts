/**
 * Rương giữa đường: mỗi vùng một rương sau chặng giữa. Luôn cho đúng CHEST_SHELLS vỏ sò — không ngẫu nhiên —
 * và chỉ mở một lần (id khoản cố định `chest:<vùng>` nên gộp nhiều máy không nhân đôi).
 */
import type { Region } from "../content/types";
import type { NodeResults } from "./progression";
import { earn, type Ledger } from "./wallet";

export const CHEST_SHELLS = 5;
export type ChestState = "locked" | "ready" | "opened";

const chestId = (regionId: string) => `chest:${regionId}`;

/** Chỉ số chặng mà rương nằm ngay sau; null nếu đường quá ngắn. */
export function chestAfter(region: Region): number | null {
  if (region.nodes.length < 3) return null;
  return Math.floor((region.nodes.length - 1) / 2);
}

export function chestState(region: Region, nodes: NodeResults, ledger: Ledger): ChestState {
  const at = chestAfter(region);
  if (at === null) return "locked";
  if (ledger.earned[chestId(region.id)]) return "opened";
  return nodes[region.nodes[at]!.id]?.completed ? "ready" : "locked";
}

export function openChest(ledger: Ledger, region: Region, nodes: NodeResults, at: number): Ledger {
  if (chestState(region, nodes, ledger) !== "ready") return ledger;
  return earn(ledger, chestId(region.id), CHEST_SHELLS, "chest", at);
}
