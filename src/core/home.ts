/**
 * "Ngôi Nhà Trên Đảo" — mô hình thuần của khu nhà (spec: docs/superpowers/specs/2026-12-18-ngoi-nha-tren-dao.md).
 *
 * - Sở hữu đồ & cấp nhà suy ra từ sổ cái vỏ sò (`core/wallet.ts`): mua đồ = khoản chi "home:<id>",
 *   nâng cấp = khoản chi "house:<cấp>". Nhờ vậy gộp nhiều máy không mất gì.
 * - Bố trí: mỗi phòng là map điểm đặt → món, kèm `at` (bản sửa sau thắng khi gộp, theo từng phòng).
 * - Kho = đã mua − đang đặt (không lưu riêng nên không bao giờ lệch).
 */
import { BADGES } from "./badges";
import { countOwned, type Ledger, type Purchase } from "./wallet";

export type RoomId = "living" | "garden" | "playground" | "pond" | "bedroom" | "kitchen" | "bath" | "study" | "pet" | "attic";
export type SpotKind = "wall" | "floor" | "yard";
export type Level = 1 | 2 | 3 | 4 | 5;
/** Hành động thú làm với món đồ (để ngôi nhà "sống"). */
export type CompanionAction = "sit" | "sleep" | "eat" | "play" | "read" | "watch" | "smell" | "dress" | "water";

/** x, y: % trong khung cảnh phòng; y là chân món đồ (đồ đứng trên điểm này). */
export type Spot = { id: string; kind: SpotKind; x: number; y: number };
/** `region`: phòng chỉ mở khi đã chinh phục vùng này (ngoài điều kiện cấp nhà). */
export type RoomDef = { id: RoomId; name: string; asset: string; level: Level; spots: readonly Spot[]; region?: string };
export type HouseLevelDef = { level: Level; name: string; asset: string; price: number; stars: number; regions: number };
export type HomeItem = {
  id: string;
  asset: string;
  name: string;
  price: number;
  kind: SpotKind;
  rooms: readonly RoomId[];
  action?: CompanionAction;
  /** Món to (sofa, giường…) vẽ lớn hơn. */
  big?: boolean;
  /** Đồ thành tích: không bán, tự đến nhà khi đạt huy hiệu tương ứng. */
  award?: string;
};

export type RoomLayout = { placed: Record<string, string>; at: number; wall?: string; floor?: string };

/** Sơn tường / lát sàn: mua một lần, dùng cho mọi phòng trong nhà (không áp cho Vườn). */
export type Paint = { id: string; kind: "wall" | "floor"; name: string; price: number; colors: readonly [string, string] };

export const PAINTS: readonly Paint[] = [
  { id: "tuong-kem", kind: "wall", name: "Tường kem", price: 0, colors: ["#fef3c7", "#fde68a"] },
  { id: "tuong-hong", kind: "wall", name: "Tường hồng", price: 6, colors: ["#fce7f3", "#f9a8d4"] },
  { id: "tuong-bien", kind: "wall", name: "Tường xanh biển", price: 6, colors: ["#e0f2fe", "#7dd3fc"] },
  { id: "tuong-la", kind: "wall", name: "Tường xanh lá", price: 6, colors: ["#dcfce7", "#86efac"] },
  { id: "tuong-tim", kind: "wall", name: "Tường tím", price: 8, colors: ["#f3e8ff", "#c4b5fd"] },
  { id: "tuong-vang", kind: "wall", name: "Tường nắng vàng", price: 8, colors: ["#fef9c3", "#fcd34d"] },
  { id: "san-go", kind: "floor", name: "Sàn gỗ", price: 0, colors: ["#c98d57", "#a3693a"] },
  { id: "san-go-sang", kind: "floor", name: "Sàn gỗ sáng", price: 6, colors: ["#e8c39e", "#d1a374"] },
  { id: "san-xanh", kind: "floor", name: "Thảm xanh", price: 8, colors: ["#93c5fd", "#60a5fa"] },
  { id: "san-co", kind: "floor", name: "Thảm cỏ", price: 8, colors: ["#86efac", "#4ade80"] },
  { id: "san-hong", kind: "floor", name: "Thảm hồng", price: 8, colors: ["#fbcfe8", "#f472b6"] },
  { id: "san-da", kind: "floor", name: "Sàn đá", price: 10, colors: ["#e2e8f0", "#94a3b8"] },
];

export const paintDef = (id: string | undefined): Paint | undefined => PAINTS.find((p) => p.id === id);

export function ownsPaint(ledger: Ledger, id: string): boolean {
  const p = paintDef(id);
  return !!p && (p.price === 0 || countOwned(ledger, `paint:${id}`) > 0);
}

/** Sơn/lát một phòng (trong nhà) bằng mẫu đã sở hữu. */
export function paintRoom(home: HomeState, ledger: Ledger, level: number, room: RoomId, paintId: string, at: number): HomeState | null {
  const def = roomDef(room);
  const p = paintDef(paintId);
  if (!def || !p || isOutdoor(room) || def.level > level || !ownsPaint(ledger, paintId)) return null;
  const current = home.rooms[room] ?? { placed: {}, at };
  return { ...home, rooms: { ...home.rooms, [room]: { ...current, [p.kind]: paintId, at } } };
}
export type HomeState = {
  rooms: Partial<Record<RoomId, RoomLayout>>;
  /** Món bé đang để dành mua (hiện thanh để dành trên bản đồ). */
  goal: string | null;
  seenIntro: boolean;
  /** Xe đang chọn (thú lái tới các đảo trên bản đồ). */
  vehicle?: string | null;
};

export const EMPTY_HOME: HomeState = { rooms: {}, goal: null, seenIntro: false };

export const HOUSE_LEVELS: readonly HouseLevelDef[] = [
  { level: 1, name: "Lều nhỏ", asset: "house-1", price: 0, stars: 0, regions: 0 },
  { level: 2, name: "Nhà gỗ", asset: "house-2", price: 150, stars: 12, regions: 0 },
  { level: 3, name: "Nhà gạch", asset: "house-3", price: 300, stars: 30, regions: 2 },
  { level: 4, name: "Nhà hai tầng", asset: "house-4", price: 500, stars: 50, regions: 4 },
  { level: 5, name: "Lâu đài bên biển", asset: "house-5", price: 800, stars: 75, regions: 6 },
];

const INDOOR: readonly Spot[] = [
  { id: "w1", kind: "wall", x: 20, y: 40 },
  { id: "w2", kind: "wall", x: 50, y: 34 },
  { id: "w3", kind: "wall", x: 80, y: 40 },
  { id: "f1", kind: "floor", x: 16, y: 84 },
  { id: "f2", kind: "floor", x: 38, y: 90 },
  { id: "f3", kind: "floor", x: 62, y: 90 },
  { id: "f4", kind: "floor", x: 84, y: 84 },
  { id: "f5", kind: "floor", x: 50, y: 72 },
];

const YARD: readonly Spot[] = [
  { id: "y1", kind: "yard", x: 12, y: 58 },
  { id: "y2", kind: "yard", x: 32, y: 54 },
  { id: "y3", kind: "yard", x: 52, y: 56 },
  { id: "y4", kind: "yard", x: 72, y: 54 },
  { id: "y5", kind: "yard", x: 90, y: 58 },
  { id: "y6", kind: "yard", x: 20, y: 82 },
  { id: "y7", kind: "yard", x: 42, y: 90 },
  { id: "y8", kind: "yard", x: 64, y: 90 },
  { id: "y9", kind: "yard", x: 84, y: 82 },
];

export const ROOMS: readonly RoomDef[] = [
  { id: "living", name: "Phòng khách", asset: "room-living", level: 1, spots: INDOOR },
  { id: "garden", name: "Vườn", asset: "room-garden", level: 1, spots: YARD },
  { id: "playground", name: "Sân chơi", asset: "room-playground", level: 2, spots: YARD },
  { id: "pond", name: "Ao cá", asset: "room-pond", level: 1, spots: YARD, region: "ho-chim-noi" },
  { id: "bedroom", name: "Phòng ngủ", asset: "room-bedroom", level: 2, spots: INDOOR },
  { id: "kitchen", name: "Bếp", asset: "room-kitchen", level: 3, spots: INDOOR },
  { id: "bath", name: "Phòng tắm", asset: "room-bath", level: 3, spots: INDOOR },
  { id: "study", name: "Phòng học", asset: "room-study", level: 4, spots: INDOOR },
  { id: "pet", name: "Phòng của thú", asset: "room-pet", level: 4, spots: INDOOR },
  { id: "attic", name: "Gác mái ngắm sao", asset: "room-attic", level: 5, spots: INDOOR },
];

const ALL_IN: readonly RoomId[] = ["living", "bedroom", "kitchen", "bath", "study", "pet", "attic"];

const item = (
  id: string,
  name: string,
  price: number,
  kind: SpotKind,
  rooms: readonly RoomId[],
  extra: Partial<Pick<HomeItem, "action" | "big">> = {},
): HomeItem => ({ id, asset: `hi-${id}`, name, price, kind, rooms, ...extra });

export const HOME_ITEMS: readonly HomeItem[] = [
  // Phòng khách
  item("ghe", "Ghế gỗ", 20, "floor", ["living", "kitchen", "study"], { action: "sit" }),
  item("sofa", "Ghế sofa", 45, "floor", ["living"], { action: "sit", big: true }),
  item("tivi", "Tivi", 50, "floor", ["living"], { action: "watch" }),
  item("dan-piano", "Đàn piano", 80, "floor", ["living"], { action: "play", big: true }),
  item("dan-guitar", "Đàn guitar", 35, "floor", ["living", "bedroom"], { action: "play" }),
  item("chau-cay", "Chậu cây xanh", 12, "floor", ALL_IN, { action: "water" }),
  item("binh-hoa", "Bình hoa", 10, "floor", ALL_IN, { action: "smell" }),
  item("ca-canh", "Bể cá", 15, "floor", ["living", "bedroom"], { action: "watch" }),
  item("tranh", "Tranh treo tường", 12, "wall", ALL_IN),
  item("dong-ho", "Đồng hồ", 15, "wall", ALL_IN),
  item("cua-so", "Cửa sổ", 10, "wall", ALL_IN),
  // Phòng ngủ
  item("giuong", "Giường", 50, "floor", ["bedroom"], { action: "sleep", big: true }),
  item("gau-bong", "Gấu bông", 18, "floor", ["bedroom", "living"], { action: "play" }),
  item("yoyo", "Yo-yo", 8, "floor", ["bedroom"], { action: "play" }),
  item("guong", "Gương", 20, "wall", ["bedroom", "bath"]),
  item("chuong-gio", "Chuông gió", 12, "wall", ["bedroom", "living"]),
  item("cap-sach", "Cặp sách", 10, "floor", ["bedroom", "study"]),
  item("den-ngu", "Đèn ngủ", 14, "floor", ["bedroom"]),
  /** Chạm tủ (ngoài chế độ trang trí) → thú mở tủ, sang tiệm phụ kiện để thay đồ. */
  item("tu-quan-ao", "Tủ quần áo", 40, "floor", ["bedroom"], { action: "dress", big: true }),
  // Bếp
  item("dua-hau", "Dưa hấu", 10, "floor", ["kitchen"], { action: "eat" }),
  item("banh-kem", "Bánh kem", 25, "floor", ["kitchen", "living"], { action: "eat" }),
  item("noi-lau", "Nồi canh", 20, "floor", ["kitchen"], { action: "eat" }),
  item("am-tra", "Ấm trà", 15, "floor", ["kitchen", "living"]),
  item("hu-mat", "Hũ mật ong", 12, "floor", ["kitchen"], { action: "eat" }),
  item("chao", "Chảo", 10, "wall", ["kitchen"]),
  // Góc Chợ Phiên (đi cùng Chợ Đồng Hồ): bé chơi bán hàng, xem giờ.
  item("dong-ho-qua-lac", "Đồng hồ quả lắc", 18, "floor", ["living", "study"], { action: "watch" }),
  item("dong-ho-bao-thuc", "Đồng hồ báo thức", 9, "floor", ["bedroom", "study"], { action: "play" }),
  item("can-dia", "Cân đĩa", 12, "floor", ["kitchen", "living"], { action: "play" }),
  item("xe-day-hang", "Xe đẩy hàng", 16, "floor", ["kitchen", "living"], { action: "play" }),
  item("tui-mua-sam", "Túi mua sắm", 7, "floor", ["kitchen", "living", "bedroom"]),
  item("quay-hang", "Quầy hàng nhỏ", 30, "floor", ["living", "kitchen"], { action: "play", big: true }),
  // Phòng học
  item("qua-dia-cau", "Quả địa cầu", 30, "floor", ["study", "attic"], { action: "read" }),
  item("ke-sach", "Chồng sách", 15, "floor", ["study", "bedroom", "living"], { action: "read" }),
  item("kinh-hien-vi", "Kính hiển vi", 45, "floor", ["study"], { action: "read" }),
  item("kinh-thien-van", "Kính thiên văn", 60, "floor", ["study", "attic"], { action: "watch" }),
  item("ban-tinh", "Bàn tính", 20, "floor", ["study"], { action: "read" }),
  item("bang-mau", "Bảng màu vẽ", 15, "wall", ["study", "bedroom"]),
  item("so-tay", "Sổ tay", 8, "floor", ["study", "bedroom"], { action: "read" }),
  item("but-long", "Bút máy", 10, "floor", ["study"]),
  item("truyen-co-tich", "Truyện cổ tích", 12, "floor", ["study", "bedroom", "living"], { action: "read" }),
  item("den-dau", "Đèn dầu", 14, "floor", ["study", "attic"]),
  item("bang-chu-cai", "Bảng chữ cái", 14, "wall", ["study", "bedroom"]),
  item("cuon-thu", "Cuộn thư cổ", 16, "wall", ["study", "attic"]),
  // Phòng tắm
  item("bon-tam", "Bồn tắm", 60, "floor", ["bath"], { action: "sit", big: true }),
  item("vit-cao-su", "Vịt cao su", 8, "floor", ["bath"], { action: "play" }),
  item("xa-phong", "Xà phòng", 6, "floor", ["bath"], { action: "smell" }),
  item("ban-chai", "Bàn chải đánh răng", 6, "floor", ["bath"]),
  item("voi-sen", "Vòi sen", 25, "wall", ["bath"]),
  item("bot-bien", "Bọt biển", 5, "floor", ["bath"], { action: "play" }),
  item("sua-tam", "Chai sữa tắm", 8, "floor", ["bath"], { action: "smell" }),
  item("bong-xa-phong", "Bong bóng xà phòng", 10, "wall", ["bath"]),
  item("xo-nuoc", "Xô nước", 9, "floor", ["bath", "kitchen"], { action: "water" }),
  // Phòng của thú
  item("gio-ngu", "Giỏ ngủ êm", 30, "floor", ["pet"], { action: "sleep", big: true }),
  item("qua-bong", "Quả bóng", 10, "floor", ["pet", "bedroom"], { action: "play" }),
  item("banh-quy", "Hộp bánh quy", 12, "floor", ["pet", "kitchen"], { action: "eat" }),
  item("den-sao", "Đèn ngôi sao", 15, "wall", ["pet", "attic", "bedroom"]),
  item("bat-an", "Bát ăn của thú", 8, "floor", ["pet"], { action: "eat" }),
  item("xuong", "Khúc xương", 6, "floor", ["pet"], { action: "eat" }),
  item("cuon-len", "Cuộn len", 7, "floor", ["pet"], { action: "play" }),
  item("long-vu", "Lông vũ đồ chơi", 6, "floor", ["pet"], { action: "play" }),
  item("dau-chan", "Tranh dấu chân", 12, "wall", ["pet"]),
  item("bong-tennis", "Bóng tennis", 6, "floor", ["pet"], { action: "play" }),
  item("chuot-do-choi", "Chuột đồ chơi", 6, "floor", ["pet"], { action: "play" }),
  item("coc-sua", "Cốc sữa của thú", 8, "floor", ["pet", "kitchen"], { action: "eat" }),
  item("no-xinh", "Nơ xinh", 7, "wall", ["pet", "bedroom"]),
  // Gác mái ngắm sao
  item("vali", "Va li thám hiểm", 25, "floor", ["attic"]),
  item("ban-do", "Bản đồ kho báu", 20, "wall", ["attic", "study"]),
  item("may-anh", "Máy ảnh", 30, "floor", ["attic"], { action: "watch" }),
  item("dong-ho-cat", "Đồng hồ cát", 15, "floor", ["attic", "study"], { action: "read" }),
  item("kinh-lup", "Kính lúp", 12, "floor", ["attic", "study"], { action: "read" }),
  item("den-pin", "Đèn pin", 10, "floor", ["attic"], { action: "watch" }),
  item("mo-hinh-hanh-tinh", "Mô hình hành tinh", 35, "floor", ["attic", "study"], { action: "watch" }),
  item("ten-lua", "Tên lửa đồ chơi", 30, "floor", ["attic", "bedroom"], { action: "play" }),
  // Vườn (giữ id đồ của khu nhà cũ)
  item("hoa", "Hoa hướng dương", 8, "yard", ["garden"], { action: "smell" }),
  item("den-long", "Đèn lồng", 10, "yard", ["garden"]),
  item("cay-dua", "Cây dừa", 12, "yard", ["garden"], { action: "water", big: true }),
  item("ruong-bau", "Rương báu", 18, "yard", ["garden"]),
  item("leu", "Lều cắm trại", 20, "yard", ["garden", "playground"], { action: "sleep", big: true }),
  item("ngua-go", "Ngựa gỗ", 25, "yard", ["garden", "playground"], { action: "play" }),
  item("cau-vong", "Cầu vồng", 30, "yard", ["garden"], { big: true }),
  item("lau-dai", "Lâu đài cát", 35, "yard", ["garden", "playground"], { action: "play" }),
  item("hoa-tulip", "Hoa tulip", 6, "yard", ["garden"], { action: "smell" }),
  item("nam", "Cây nấm", 5, "yard", ["garden"]),
  item("cay-xanh", "Cây cổ thụ", 20, "yard", ["garden"], { action: "water", big: true }),
  item("dieu", "Con diều", 15, "yard", ["garden", "playground"], { action: "play" }),
  item("to-chim", "Tổ chim", 10, "yard", ["garden"], { action: "watch" }),
  item("cau-truot", "Cầu trượt", 70, "yard", ["garden", "playground"], { action: "play", big: true }),
  // Sân chơi (nhà cấp 2)
  item("xich-du", "Xích đu", 45, "yard", ["playground", "garden"], { action: "play", big: true }),
  item("bap-benh", "Bập bênh", 40, "yard", ["playground"], { action: "play", big: true }),
  item("phao-boi", "Phao bơi", 12, "yard", ["playground", "pond"], { action: "play" }),
  // Ao cá (mở khi chinh phục Hồ Chìm Nổi)
  item("ca-vang", "Cá vàng", 8, "yard", ["pond"], { action: "watch" }),
  item("hoa-sen", "Hoa sen", 10, "yard", ["pond"], { action: "smell" }),
  item("ech-xanh", "Chú ếch", 12, "yard", ["pond"], { action: "watch" }),
  item("can-cau", "Cần câu", 15, "yard", ["pond"], { action: "play" }),
  item("thuyen-buom", "Thuyền buồm", 30, "yard", ["pond"], { action: "play", big: true }),
  item("hai-dang", "Hải đăng mini", 60, "yard", ["pond"], { action: "watch", big: true }),
  item("vit-con", "Vịt con", 10, "yard", ["pond", "garden"], { action: "watch" }),
  item("rua-con", "Chú rùa", 12, "yard", ["pond", "garden"], { action: "watch" }),
  item("cua", "Bạn cua", 8, "yard", ["pond"], { action: "watch" }),
  item("ca-ro", "Cá rô", 6, "yard", ["pond"], { action: "watch" }),
  item("da-cuoi", "Đá cuội", 4, "yard", ["pond", "garden"]),
  item("thien-nga", "Thiên nga", 35, "yard", ["pond"], { action: "watch", big: true }),
  item("hong-hac", "Hồng hạc", 30, "yard", ["pond"], { action: "watch", big: true }),
  item("xuong-nho", "Xuồng nhỏ", 28, "yard", ["pond"], { action: "play", big: true }),
  item("rai-ca", "Bạn rái cá", 22, "yard", ["pond"], { action: "watch" }),
  item("oc-sen", "Ốc sên", 5, "yard", ["pond", "garden"], { action: "watch" }),
  item("vo-oc", "Vỏ ốc biển", 6, "yard", ["pond"]),
  item("bong-ro", "Quả bóng rổ", 10, "yard", ["playground"], { action: "play" }),
  item("dia-nem", "Đĩa ném", 8, "yard", ["playground"], { action: "play" }),
  item("van-truot", "Ván trượt", 20, "yard", ["playground"], { action: "play" }),
  item("xe-truot", "Xe trượt scooter", 25, "yard", ["playground"], { action: "play" }),
  item("ngua-quay", "Ngựa quay", 120, "yard", ["playground"], { action: "play", big: true }),
  item("bong-da", "Quả bóng đá", 10, "yard", ["playground"], { action: "play" }),
  item("cau-long", "Vợt cầu lông", 12, "yard", ["playground"], { action: "play" }),
  item("giay-patin", "Giày patin", 18, "yard", ["playground"], { action: "play" }),
  item("bong-bay", "Quả bóng bay", 6, "yard", ["playground", "garden"], { action: "play" }),
  item("dai-phun-nuoc", "Đài phun nước", 90, "yard", ["garden"], { action: "watch", big: true }),
  // Vườn rau nhỏ (đi cùng Đảo Cuộc Sống): bé trồng, tưới, ngắm bọ rùa và sóc.
  // Đêm Trung Thu (đi cùng Làng Của Em): đặt ở Vườn cùng đèn lồng, con diều.
  item("mam-co", "Mâm cỗ Trung thu", 14, "yard", ["garden"], { action: "eat" }),
  item("den-ong-sao", "Đèn ông sao", 9, "yard", ["garden", "playground"], { action: "play" }),
  item("mat-na", "Mặt nạ Trung thu", 8, "yard", ["garden", "playground"], { action: "play" }),
  item("trong-lan", "Trống múa lân", 16, "yard", ["garden", "playground"], { action: "play" }),
  // Tết Sum Vầy: trang trí nhà ngày Tết.
  item("canh-dao", "Cành đào", 15, "floor", ["living", "bedroom"], { action: "smell" }),
  item("cay-quat", "Cây quất", 15, "floor", ["living", "bedroom"], { action: "water" }),
  item("li-xi", "Bao lì xì", 6, "floor", ["living", "bedroom"]),
  item("hop-mut", "Hộp mứt Tết", 10, "floor", ["living", "kitchen"], { action: "eat" }),
  item("mam-ngu-qua", "Mâm ngũ quả", 14, "floor", ["living", "kitchen"], { action: "smell" }),
  item("tranh-phao-hoa", "Tranh pháo hoa", 12, "wall", ["living", "bedroom"]),
  // Mùa Đông Ấm Áp (đi cùng Vườn Nhiệt Độ): giữ ấm cả nhà khi trời rét.
  item("coc-ca-cao", "Cốc ca cao nóng", 8, "floor", ["living", "kitchen", "bedroom"], { action: "eat" }),
  item("khan-len", "Khăn len", 9, "floor", ["living", "bedroom"], { action: "dress" }),
  item("gang-tay-len", "Găng tay len", 8, "floor", ["bedroom", "living"], { action: "dress" }),
  item("nen-thom", "Nến thơm", 10, "floor", ["living", "bedroom", "bath"], { action: "smell" }),
  item("nhiet-ke", "Nhiệt kế treo tường", 12, "wall", ["living", "study", "bedroom"]),
  item("nguoi-tuyet", "Người tuyết", 15, "yard", ["garden", "playground"], { action: "play" }),
  // Góc Bạn Bè (đi cùng Nhà Cây Bạn Bè): đồ chơi chung, quà tặng bạn.
  item("thiep-cam-on", "Thiệp cảm ơn", 6, "wall", ["living", "bedroom", "study"]),
  item("vong-tay", "Vòng tay tình bạn", 7, "floor", ["bedroom", "living"], { action: "dress" }),
  item("xep-hinh", "Bộ xếp hình", 10, "floor", ["living", "bedroom", "study"], { action: "play" }),
  item("ban-co", "Bàn cờ", 14, "floor", ["living", "study", "bedroom"], { action: "play" }),
  item("goi-trai-tim", "Gối trái tim", 9, "floor", ["living", "bedroom"], { action: "sit" }),
  item("hop-thu", "Hộp thư bạn bè", 12, "yard", ["garden", "playground"]),
  item("luong-ca-rot", "Luống cà rốt", 7, "yard", ["garden"], { action: "water" }),
  item("bap-cai", "Cây cải xanh", 7, "yard", ["garden"], { action: "water" }),
  item("ca-chua", "Giàn cà chua", 9, "yard", ["garden"], { action: "water" }),
  item("bap-ngo", "Cây ngô", 9, "yard", ["garden"], { action: "water" }),
  item("bo-rua", "Bọ rùa", 6, "yard", ["garden"], { action: "watch" }),
  item("soc-nho", "Sóc nhỏ", 14, "yard", ["garden"], { action: "watch" }),
  // Đồ thành tích: mỗi huy hiệu đạt được thành một món treo tường (không bán).
  ...BADGES.map((b): HomeItem => ({ id: `huy-hieu-${b.id}`, asset: b.asset, name: b.name, price: 0, kind: "wall", rooms: ALL_IN, award: b.id })),
];

/** Khu ngoài trời (Vườn, Sân chơi): chỉ có điểm đặt kiểu sân, không sơn tường/sàn. */
export function isOutdoor(room: RoomId): boolean {
  return room === "garden" || room === "playground" || room === "pond";
}

/** Bộ sưu tập: đặt đủ THEME_SIZE món cùng chủ đề trong một phòng → phòng "bừng sáng" (không thưởng vỏ). */
export type ThemeDef = { id: string; name: string; items: readonly string[] };
export const THEME_SIZE = 3;
export const THEMES: readonly ThemeDef[] = [
  { id: "am-nhac", name: "Phòng Âm Nhạc", items: ["dan-piano", "dan-guitar", "tivi", "chuong-gio"] },
  { id: "khoa-hoc", name: "Góc Nhà Khoa Học", items: ["qua-dia-cau", "kinh-hien-vi", "kinh-thien-van", "ban-tinh", "ke-sach"] },
  { id: "tiec-ngot", name: "Bữa Tiệc Ngọt", items: ["banh-kem", "dua-hau", "hu-mat", "am-tra", "noi-lau"] },
  { id: "do-choi", name: "Thế Giới Đồ Chơi", items: ["gau-bong", "yoyo", "ngua-go", "dieu", "cau-truot"] },
  { id: "vuon-hoa", name: "Vườn Hoa Thơm", items: ["hoa", "hoa-tulip", "chau-cay", "binh-hoa", "nam", "to-chim", "cay-xanh"] },
  { id: "bien-xanh", name: "Bờ Biển Xanh", items: ["cay-dua", "ruong-bau", "lau-dai", "ca-canh", "cau-vong"] },
  { id: "gio-tam", name: "Giờ Tắm Vui Vẻ", items: ["bon-tam", "vit-cao-su", "xa-phong", "ban-chai", "voi-sen", "bot-bien", "sua-tam", "bong-xa-phong"] },
  { id: "san-choi", name: "Sân Chơi Sôi Động", items: ["xich-du", "bap-benh", "cau-truot", "ngua-quay", "van-truot", "xe-truot", "phao-boi"] },
  { id: "ao-sen", name: "Ao Sen Yên Bình", items: ["hoa-sen", "ca-vang", "ech-xanh", "thuyen-buom", "can-cau", "hai-dang"] },
  { id: "ban-cua-ao", name: "Bạn Của Ao", items: ["vit-con", "rua-con", "cua", "ca-ro", "thien-nga", "hong-hac"] },
  { id: "goc-thu-cung", name: "Góc Thú Cưng", items: ["gio-ngu", "bat-an", "xuong", "cuon-len", "long-vu", "dau-chan"] },
  { id: "the-thao", name: "Góc Thể Thao", items: ["bong-da", "cau-long", "giay-patin", "bong-ro", "dia-nem", "van-truot"] },
  { id: "vuon-rau", name: "Vườn Rau Nhỏ", items: ["luong-ca-rot", "bap-cai", "ca-chua", "bap-ngo", "bo-rua", "soc-nho"] },
  { id: "trung-thu", name: "Đêm Trung Thu", items: ["den-long", "dieu", "mam-co", "den-ong-sao", "mat-na", "trong-lan"] },
  { id: "tet", name: "Tết Sum Vầy", items: ["canh-dao", "cay-quat", "li-xi", "hop-mut", "mam-ngu-qua", "tranh-phao-hoa"] },
  { id: "mua-dong", name: "Mùa Đông Ấm Áp", items: ["coc-ca-cao", "khan-len", "gang-tay-len", "nen-thom", "nhiet-ke", "nguoi-tuyet"] },
  { id: "ban-be", name: "Góc Bạn Bè", items: ["thiep-cam-on", "vong-tay", "xep-hinh", "ban-co", "goi-trai-tim", "hop-thu"] },
  { id: "cho-phien", name: "Góc Chợ Phiên", items: ["quay-hang", "can-dia", "xe-day-hang", "tui-mua-sam", "dong-ho-qua-lac", "dong-ho-bao-thuc"] },
  { id: "goc-doc-sach", name: "Góc Đọc Sách", items: ["ke-sach", "truyen-co-tich", "so-tay", "but-long", "bang-chu-cai", "cuon-thu", "den-dau"] },
  { id: "tham-hiem", name: "Góc Nhà Thám Hiểm", items: ["vali", "ban-do", "may-anh", "kinh-thien-van", "dong-ho-cat", "qua-dia-cau"] },
  { id: "thanh-tich", name: "Phòng Truyền Thống", items: BADGES.map((b) => `huy-hieu-${b.id}`) },
];

export type ThemeProgress = { theme: ThemeDef; items: string[]; have: number; done: boolean };

/** Tiến độ các bộ sưu tập có thể làm trong một phòng (chủ đề đã bắt đầu lên trước, nhiều món hơn lên trước). */
export function themeProgress(room: RoomId, layout: Record<string, string>): ThemeProgress[] {
  const placed = Object.values(layout);
  return THEMES.map((theme) => {
    const items = theme.items.filter((id) => homeItem(id)?.rooms.includes(room));
    const have = Math.min(THEME_SIZE, placed.filter((id) => items.includes(id)).length);
    return { theme, items, have, done: have >= THEME_SIZE };
  })
    .filter((p) => p.items.length >= THEME_SIZE || p.have > 0)
    .sort((a, b) => b.have - a.have);
}

/** Chủ đề đang "bừng sáng" của một phòng (nhiều chủ đề đủ thì lấy chủ đề có nhiều món nhất). */
export function roomTheme(layout: Record<string, string>): ThemeDef | null {
  let best: ThemeDef | null = null;
  let bestCount = 0;
  const placed = Object.values(layout);
  for (const theme of THEMES) {
    const n = placed.filter((id) => theme.items.includes(id)).length;
    if (n >= THEME_SIZE && n > bestCount) {
      best = theme;
      bestCount = n;
    }
  }
  return best;
}

/** Món bán ở cửa hàng (trừ đồ thành tích). */
export const isForSale = (item: HomeItem): boolean => !item.award;

/**
 * Trao đồ thành tích cho các huy hiệu đã đạt mà chưa nhận. Id khoản chi cố định theo huy hiệu
 * nên nhận trên nhiều máy vẫn chỉ tính một lần khi gộp.
 */
export function claimAwards(ledger: Ledger, badgeIds: readonly string[], at: number): { ledger: Ledger; granted: HomeItem[] } {
  const granted: HomeItem[] = [];
  let spent = ledger.spent;
  for (const badge of badgeIds) {
    const it = HOME_ITEMS.find((i) => i.award === badge);
    const key = `award:${badge}`;
    if (!it || spent[key]) continue;
    spent = { ...spent, [key]: { item: `home:${it.id}`, price: 0, at } };
    granted.push(it);
  }
  return { ledger: granted.length ? { ...ledger, spent } : ledger, granted };
}

/** Món tặng ở cảnh mở đầu (miễn phí, một lần). */
export const WELCOME_GIFT = "den-long";

const BY_ID = new Map(HOME_ITEMS.map((i) => [i.id, i]));
export const homeItem = (id: string): HomeItem | undefined => BY_ID.get(id);
export const roomDef = (id: string): RoomDef | undefined => ROOMS.find((r) => r.id === id);
export const levelDef = (level: number): HouseLevelDef => HOUSE_LEVELS[Math.min(Math.max(level, 1), 5) - 1];

export function houseLevel(ledger: Ledger): Level {
  let level = 1;
  for (const s of Object.values(ledger.spent)) {
    const m = /^house:(\d)$/.exec(s.item);
    if (m) level = Math.max(level, Number(m[1]));
  }
  return Math.min(level, 5) as Level;
}

export function roomOpen(room: RoomDef, level: number, conquered: readonly string[] = []): boolean {
  return room.level <= level && (!room.region || conquered.includes(room.region));
}

/** Phòng đã mở. `conquered` = id các vùng đã chinh phục (mặc định rỗng: phòng cần vùng sẽ đóng). */
export function unlockedRooms(level: number, conquered: readonly string[] = []): RoomDef[] {
  return ROOMS.filter((r) => roomOpen(r, level, conquered));
}

export type UpgradeStatus = {
  next: HouseLevelDef;
  starsOk: boolean;
  regionsOk: boolean;
  shellsOk: boolean;
  ready: boolean;
};

export function upgradeStatus(level: number, have: { stars: number; regions: number; shells: number }): UpgradeStatus | null {
  const next = HOUSE_LEVELS[level];
  if (!next) return null;
  const starsOk = have.stars >= next.stars;
  const regionsOk = have.regions >= next.regions;
  const shellsOk = have.shells >= next.price;
  return { next, starsOk, regionsOk, shellsOk, ready: starsOk && regionsOk && shellsOk };
}

export function ownedCount(ledger: Ledger, id: string): number {
  return countOwned(ledger, `home:${id}`);
}

/** Bố trí hiển thị: bỏ các món đặt vượt số đã mua (có thể xảy ra sau khi gộp nhiều máy). */
export function visibleLayout(home: HomeState, ledger: Ledger, room: RoomId): Record<string, string> {
  const used = new Map<string, number>();
  for (const r of ROOMS) {
    const placed = home.rooms[r.id]?.placed ?? {};
    const out: Record<string, string> = {};
    for (const spot of r.spots) {
      const id = placed[spot.id];
      if (!id || !BY_ID.has(id)) continue;
      const n = (used.get(id) ?? 0) + 1;
      if (n > ownedCount(ledger, id)) continue;
      used.set(id, n);
      out[spot.id] = id;
    }
    if (r.id === room) return out;
  }
  return {};
}

function placedCounts(home: HomeState): Map<string, number> {
  const m = new Map<string, number>();
  for (const layout of Object.values(home.rooms)) {
    for (const id of Object.values(layout?.placed ?? {})) m.set(id, (m.get(id) ?? 0) + 1);
  }
  return m;
}

export function placedTotal(home: HomeState): number {
  let n = 0;
  for (const c of placedCounts(home).values()) n += c;
  return n;
}

/** Kho của em: các món đã mua mà chưa đặt ở đâu. */
export function inventory(ledger: Ledger, home: HomeState): { item: HomeItem; free: number }[] {
  const placed = placedCounts(home);
  const out: { item: HomeItem; free: number }[] = [];
  for (const it of HOME_ITEMS) {
    const free = ownedCount(ledger, it.id) - (placed.get(it.id) ?? 0);
    if (free > 0) out.push({ item: it, free });
  }
  return out;
}

export function fits(item: HomeItem, room: RoomId, spot: Spot): boolean {
  return item.rooms.includes(room) && item.kind === spot.kind;
}

function withRoom(home: HomeState, room: RoomId, placed: Record<string, string>, at: number): HomeState {
  return { ...home, rooms: { ...home.rooms, [room]: { ...home.rooms[room], placed, at } } };
}

/** Đặt một món từ kho vào điểm đặt; món cũ ở điểm đó (nếu có) trở về kho. null nếu không hợp lệ. */
export function placeItem(home: HomeState, ledger: Ledger, level: number, room: RoomId, spotId: string, itemId: string, at: number): HomeState | null {
  const def = roomDef(room);
  const spot = def?.spots.find((s) => s.id === spotId);
  const it = homeItem(itemId);
  if (!def || !spot || !it || def.level > level || !fits(it, room, spot)) return null;
  const current = home.rooms[room]?.placed ?? {};
  if (current[spotId] === itemId) return home;
  const free = ownedCount(ledger, itemId) - (placedCounts(home).get(itemId) ?? 0);
  if (free <= 0) return null;
  return withRoom(home, room, { ...current, [spotId]: itemId }, at);
}

/** Dời món sang điểm khác cùng loại trong phòng; điểm đích có đồ thì đổi chỗ. */
export function moveItem(home: HomeState, room: RoomId, from: string, to: string, at: number): HomeState | null {
  const def = roomDef(room);
  const a = def?.spots.find((s) => s.id === from);
  const b = def?.spots.find((s) => s.id === to);
  const placed = home.rooms[room]?.placed ?? {};
  if (!a || !b || a.kind !== b.kind || !placed[from] || from === to) return null;
  const next = { ...placed, [to]: placed[from] };
  if (placed[to]) next[from] = placed[to];
  else delete next[from];
  return withRoom(home, room, next, at);
}

/** Cất món vào kho. */
export function storeItem(home: HomeState, room: RoomId, spotId: string, at: number): HomeState {
  const placed = { ...(home.rooms[room]?.placed ?? {}) };
  if (!(spotId in placed)) return home;
  delete placed[spotId];
  return withRoom(home, room, placed, at);
}

function laterLayout(a: RoomLayout | undefined, b: RoomLayout | undefined): RoomLayout | undefined {
  if (!a || !b) return a ?? b;
  if (a.at !== b.at) return a.at > b.at ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

/** Gộp nhà từ hai máy: từng phòng lấy bản sửa sau cùng; mục tiêu theo `primary`. */
export function mergeHome(primary: HomeState, other: HomeState): HomeState {
  const rooms: HomeState["rooms"] = {};
  for (const r of ROOMS) {
    const l = laterLayout(primary.rooms[r.id], other.rooms[r.id]);
    if (l) rooms[r.id] = l;
  }
  const merged: HomeState = { rooms, goal: primary.goal, seenIntro: primary.seenIntro || other.seenIntro };
  const vehicle = primary.vehicle ?? other.vehicle;
  return vehicle ? { ...merged, vehicle } : merged;
}

type OldHome = { placed: { item: string; slot: number }[] };

export function isOldHome(h: unknown): h is OldHome {
  return !!h && Array.isArray((h as OldHome).placed);
}

/**
 * Chuyển khu nhà 12 ô cũ: mọi món cũ thành khoản chi giá 0 (id cố định theo vị trí để mọi máy chuyển giống nhau);
 * món vườn đặt vào Vườn theo thứ tự ô, món trong nhà (bể cá) vào kho.
 */
export function migrateHome(old: OldHome, at: number): { home: HomeState; spent: Record<string, Purchase> } {
  const spent: Record<string, Purchase> = {};
  const garden: Record<string, string> = {};
  const yard = roomDef("garden")!.spots;
  let next = 0;
  for (const p of [...old.placed].sort((a, b) => a.slot - b.slot)) {
    const it = homeItem(p.item);
    if (!it) continue;
    spent[`legacy:home:${p.slot}`] = { item: `home:${it.id}`, price: 0, at };
    if (it.kind === "yard" && next < yard.length) garden[yard[next++].id] = it.id;
  }
  const rooms: HomeState["rooms"] = Object.keys(garden).length ? { garden: { placed: garden, at } } : {};
  return { home: { rooms, goal: null, seenIntro: old.placed.length > 0 }, spent };
}
