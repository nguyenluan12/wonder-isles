import type { Region } from "../content/types";
import type { FogState } from "./fog";
import type { NodeResults } from "./progression";
import { isRegionConquered } from "./progression";

/** Dữ liệu đủ để tính huy hiệu: tính lại từ tiến trình, cộng với huy hiệu đã đạt trước đây (`kept`). */
export type BadgeInput = {
  /** Các vùng dành cho dải tuổi của trẻ. */
  regions: Region[];
  nodes: NodeResults;
  fog: Record<string, FogState>;
  homeItems: number;
  companionStage: 1 | 2 | 3;
  /** Huy hiệu đã từng đạt — giữ mãi, kể cả khi đảo có thêm vùng mới. */
  kept?: readonly string[];
};

export type Badge = { id: string; asset: string; name: string; description: string; earned(i: BadgeInput): boolean };

const conquered = (i: BadgeInput) => i.regions.filter((r) => isRegionConquered(r, i.nodes));

export const BADGES: readonly Badge[] = [
  {
    id: "nha-tham-hiem",
    asset: "badge-explorer",
    name: "Nhà Thám Hiểm",
    description: "Hoàn thành bài Khám phá đầu tiên",
    earned: (i) => i.regions.some((r) => r.nodes.some((n) => n.kind === "lesson" && i.nodes[n.id]?.completed)),
  },
  {
    id: "ngoi-sao-dau-tien",
    asset: "badge-star",
    name: "Ba Ngôi Sao",
    description: "Đạt 3 sao ở một màn",
    earned: (i) => Object.values(i.nodes).some((n) => n.stars === 3),
  },
  {
    id: "hai-dang-dau-tien",
    asset: "badge-lighthouse",
    name: "Người Thắp Đèn",
    description: "Hạ Hộ Vệ đầu tiên, thắp sáng Hải Đăng",
    earned: (i) => conquered(i).length > 0,
  },
  {
    id: "ba-dao",
    asset: "badge-islands",
    name: "Chinh Phục Ba Đảo",
    description: "Thắp Hải Đăng trên ba hòn đảo khác nhau",
    earned: (i) => new Set(conquered(i).map((r) => r.islandId)).size >= 3,
  },
  {
    id: "sieu-sao",
    asset: "badge-super",
    name: "Siêu Sao",
    description: "Đạt 3 sao ở mọi màn của một vùng",
    earned: (i) => i.regions.some((r) => r.nodes.filter((n) => n.kind !== "lesson").every((n) => i.nodes[n.id]?.stars === 3)),
  },
  {
    id: "nguoi-gac-den",
    asset: "badge-guard",
    name: "Người Gác Đèn",
    description: "Tuần tra giỏi, xua tan sương mù",
    earned: (i) => Object.values(i.fog).some((f) => f.intervalDays >= 2),
  },
  {
    id: "nha-dep",
    asset: "badge-home",
    name: "Nhà Đẹp Nhất Đảo",
    description: "Trang trí 5 món trong khu nhà",
    earned: (i) => i.homeItems >= 5,
  },
  {
    id: "thu-truong-thanh",
    asset: "badge-dragon",
    name: "Bạn Đồng Hành Trưởng Thành",
    description: "Thú đồng hành tiến hóa lần cuối",
    earned: (i) => i.companionStage === 3,
  },
  ...[
    { islandId: "so-hoc", id: "bac-thay-so-hoc", asset: "badge-math", name: "Bậc Thầy Số Học" },
    { islandId: "ngon-tu", id: "bac-thay-ngon-tu", asset: "badge-english", name: "Bậc Thầy Ngôn Từ" },
    { islandId: "chu-viet", id: "bac-thay-chu-viet", asset: "badge-vietnamese", name: "Bậc Thầy Chữ Việt" },
    { islandId: "cuoc-song", id: "bac-thay-cuoc-song", asset: "badge-life", name: "Bậc Thầy Cuộc Sống" },
    { islandId: "nang-luong", id: "bac-thay-nang-luong", asset: "badge-physics", name: "Bậc Thầy Năng Lượng" },
  ].map(
    ({ islandId, ...b }): Badge => ({
      ...b,
      description: "Thắp sáng mọi Hải Đăng trên đảo",
      earned: (i) => {
        const own = i.regions.filter((r) => r.islandId === islandId);
        return own.length > 0 && own.every((r) => isRegionConquered(r, i.nodes));
      },
    }),
  ),
];

export function earnedBadges(input: BadgeInput): string[] {
  return BADGES.filter((b) => input.kept?.includes(b.id) || b.earned(input)).map((b) => b.id);
}

export function newBadges(before: string[], after: string[]): string[] {
  return after.filter((id) => !before.includes(id));
}
