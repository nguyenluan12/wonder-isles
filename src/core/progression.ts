import type { Region } from "../content/types";
import type { Stars } from "./rewards";

export type NodeResult = { completed: boolean; stars: Stars };
export type NodeResults = Record<string, NodeResult>;

export function isNodeUnlocked(region: Region, nodeId: string, nodes: NodeResults): boolean {
  const idx = region.nodes.findIndex((n) => n.id === nodeId);
  if (idx < 0) return false;
  if (idx === 0) return true;
  return nodes[region.nodes[idx - 1].id]?.completed === true;
}

export function isRegionConquered(region: Region, nodes: NodeResults): boolean {
  const last = region.nodes[region.nodes.length - 1];
  return nodes[last.id]?.completed === true;
}

export function mergeNodeResult(prev: NodeResult | undefined, stars: Stars): NodeResult {
  return { completed: true, stars: Math.max(prev?.stars ?? 0, stars) as Stars };
}

export function totalStars(nodes: NodeResults): number {
  return Object.values(nodes).reduce((sum, n) => sum + n.stars, 0);
}

/**
 * `regions`: các vùng của một đảo dành cho dải tuổi, theo thứ tự. Vùng sau mở khi vùng trước đã chinh phục.
 * Vùng bé đã chơi (có nút đã xong) luôn mở — thêm vùng mới chen vào giữa đường không khóa lại việc bé đang làm.
 */
export function isRegionUnlocked(regions: Region[], regionId: string, nodes: NodeResults): boolean {
  const idx = regions.findIndex((r) => r.id === regionId);
  if (idx < 0) return false;
  const region = regions[idx]!;
  return idx === 0 || region.open === true || isRegionConquered(regions[idx - 1]!, nodes) || region.nodes.some((n) => nodes[n.id]?.completed);
}
