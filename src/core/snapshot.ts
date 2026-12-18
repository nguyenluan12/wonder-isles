/**
 * Bản chụp ngôi nhà để bạn bè tham quan (Giai đoạn 4 — spec mục 7).
 * Chỉ chứa thứ nhìn thấy được trong nhà + biệt danh ghép sẵn; KHÔNG có tên thật, tuổi,
 * dữ liệu học, sổ cái vỏ sò hay mục tiêu để dành. Món đặt vượt số đã mua bị bỏ (visibleLayout).
 */
import type { CompanionSpecies, CompanionStage } from "./companion";
import { COMPANION_SPECIES } from "./companion";
import { fits, homeItem, houseLevel, paintDef, roomDef, unlockedRooms, visibleLayout, type HomeState, type Level, type RoomId } from "./home";
import { vehicleDef } from "./vehicles";
import type { Ledger } from "./wallet";

/** Phần hồ sơ cần để chụp nhà (cố ý không có tên, tuổi, tiến trình). */
type HomeOwner = { id: string; companionSpecies: CompanionSpecies; ledger: Ledger; home: HomeState };

export type HomeSnapshot = {
  v: 1;
  nickname: string;
  species: CompanionSpecies;
  stage: CompanionStage;
  level: Level;
  vehicle: string | null;
  rooms: Partial<Record<RoomId, { placed: Record<string, string>; wall?: string; floor?: string }>>;
};

const SPECIES: Record<CompanionSpecies, string> = {
  "rong-lua": "Rồng Lửa", "cu-meo": "Cú Mèo", "rua-bien": "Rùa Biển",
  "tho-ngoc": "Thỏ Ngọc", "gau-truc": "Gấu Trúc", "cao-nho": "Cáo Nhỏ", "chim-canh-cut": "Chim Cánh Cụt",
};
const COLORS = ["Xanh", "Đỏ", "Vàng", "Tím", "Cam", "Hồng", "Bạc", "Ngọc"];
const TRAITS = ["Dũng Cảm", "Vui Vẻ", "Thông Minh", "Tốt Bụng", "Chăm Chỉ", "Tinh Nghịch", "Nhanh Nhẹn", "Hiền Lành"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Biệt danh ghép từ danh sách có sẵn (không gõ tự do), cố định theo hồ sơ. */
export function nicknameFor(profileId: string, species: CompanionSpecies): string {
  const h = hash(profileId);
  return `${SPECIES[species]} ${COLORS[h % COLORS.length]} ${TRAITS[(h >>> 8) % TRAITS.length]}`;
}

export function homeSnapshot(profile: HomeOwner, stage: CompanionStage, conquered: readonly string[] = []): HomeSnapshot {
  const level = houseLevel(profile.ledger);
  const rooms: HomeSnapshot["rooms"] = {};
  for (const room of unlockedRooms(level, conquered)) {
    const layout = profile.home.rooms[room.id];
    const placed = visibleLayout(profile.home, profile.ledger, room.id);
    if (!layout && Object.keys(placed).length === 0) continue;
    rooms[room.id] = { placed, ...(layout?.wall ? { wall: layout.wall } : {}), ...(layout?.floor ? { floor: layout.floor } : {}) };
  }
  return {
    v: 1,
    nickname: nicknameFor(profile.id, profile.companionSpecies),
    species: profile.companionSpecies,
    stage,
    level,
    vehicle: profile.home.vehicle ?? null,
    rooms,
  };
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Đọc bản chụp nhà của bạn cùng lớp (dữ liệu từ mạng): chỉ giữ phòng / món / sơn / xe có thật và đặt đúng chỗ;
 * biệt danh phải đúng dạng ghép sẵn (không cho tên tự gõ lọt qua). Sai cấu trúc thì null.
 */
export function parseSnapshot(data: unknown): HomeSnapshot | null {
  if (!isRecord(data) || data.v !== 1) return null;
  const species = data.species as CompanionSpecies;
  if (!COMPANION_SPECIES.includes(species)) return null;
  const level = data.level as Level;
  if (![1, 2, 3, 4, 5].includes(level)) return null;
  const stage = data.stage as CompanionStage;
  if (![1, 2, 3].includes(stage)) return null;
  const nickname = typeof data.nickname === "string" ? data.nickname : "";
  const [, color, trait] = nickname.match(new RegExp(`^${SPECIES[species]} (\\S+) (.+)$`)) ?? [];
  if (!color || !COLORS.includes(color) || !TRAITS.includes(trait!)) return null;

  const rooms: HomeSnapshot["rooms"] = {};
  for (const [id, raw] of Object.entries(isRecord(data.rooms) ? data.rooms : {})) {
    const room = roomDef(id);
    if (!room || !isRecord(raw)) continue;
    const placed: Record<string, string> = {};
    for (const [spotId, itemId] of Object.entries(isRecord(raw.placed) ? raw.placed : {})) {
      const spot = room.spots.find((s) => s.id === spotId);
      const item = typeof itemId === "string" ? homeItem(itemId) : undefined;
      if (spot && item && fits(item, room.id, spot)) placed[spotId] = item.id;
    }
    const paint = (v: unknown, kind: "wall" | "floor") => (typeof v === "string" && paintDef(v)?.kind === kind ? { [kind]: v } : {});
    rooms[room.id] = { placed, ...paint(raw.wall, "wall"), ...paint(raw.floor, "floor") };
  }
  const vehicle = typeof data.vehicle === "string" && vehicleDef(data.vehicle) ? data.vehicle : null;
  return { v: 1, nickname, species, stage, level, vehicle, rooms };
}
