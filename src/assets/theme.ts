/**
 * Theme pack mặc định: mỗi khóa tài nguyên → emoji tạm thời.
 * Thay đồ họa thật sau này chỉ cần thay file này (vd. trả về đường dẫn ảnh).
 */
export type AssetDef = { emoji: string; label: string; faded?: boolean };

export const THEME: Record<string, AssetDef> = {
  // Toán
  apple: { emoji: "🍎", label: "quả táo" },
  "apple-core": { emoji: "🍎", label: "quả táo đã bị ăn", faded: true },
  dot: { emoji: "🔵", label: "chấm" },
  coconut: { emoji: "🥥", label: "quả dừa" },
  crystal: { emoji: "💎", label: "viên pha lê" },
  // Đảo & Hộ Vệ
  "island-math": { emoji: "🔢", label: "Đảo Số Học" },
  "island-english": { emoji: "🔤", label: "Đảo Ngôn Từ" },
  "island-physics": { emoji: "⚡", label: "Đảo Năng Lượng" },
  "guardian-rung-cong-tru": { emoji: "🐻", label: "Gấu Hộ Vệ" },
  "guardian-cho-cang": { emoji: "🦜", label: "Vẹt Hộ Vệ" },
  "guardian-ho-chim-noi": { emoji: "🐊", label: "Cá Sấu Hộ Vệ" },
  "guardian-nui-nhan-chia": { emoji: "🦅", label: "Đại Bàng Hộ Vệ" },
  // Phụ kiện
  "acc-bow": { emoji: "🎀", label: "nơ" },
  "acc-sunglasses": { emoji: "🕶️", label: "kính râm" },
  "acc-scarf": { emoji: "🧣", label: "khăn choàng" },
  "acc-hat": { emoji: "🎩", label: "mũ ảo thuật" },
  "acc-star": { emoji: "⭐", label: "ngôi sao" },
  "acc-crown": { emoji: "👑", label: "vương miện" },
  // Khu nhà
  "home-flower": { emoji: "🌻", label: "hoa hướng dương" },
  "home-lantern": { emoji: "🏮", label: "đèn lồng" },
  "home-palm": { emoji: "🌴", label: "cây dừa" },
  "home-fish": { emoji: "🐠", label: "bể cá" },
  "home-chest": { emoji: "🧰", label: "rương báu" },
  "home-tent": { emoji: "⛺", label: "lều cắm trại" },
  "home-carousel": { emoji: "🎠", label: "ngựa gỗ" },
  "home-rainbow": { emoji: "🌈", label: "cầu vồng" },
  "home-castle": { emoji: "🏰", label: "lâu đài cát" },
  // Trái cây & đồ ăn
  banana: { emoji: "🍌", label: "quả chuối" },
  orange: { emoji: "🍊", label: "quả cam" },
  grapes: { emoji: "🍇", label: "chùm nho" },
  watermelon: { emoji: "🍉", label: "quả dưa hấu" },
  strawberry: { emoji: "🍓", label: "quả dâu tây" },
  mango: { emoji: "🥭", label: "quả xoài" },
  pineapple: { emoji: "🍍", label: "quả dứa" },
  lemon: { emoji: "🍋", label: "quả chanh" },
  cherry: { emoji: "🍒", label: "quả anh đào" },
  pear: { emoji: "🍐", label: "quả lê" },
  fish: { emoji: "🐟", label: "con cá" },
  bread: { emoji: "🍞", label: "bánh mì" },
  milk: { emoji: "🥛", label: "sữa" },
  cake: { emoji: "🍰", label: "bánh ngọt" },
  "ice-cream": { emoji: "🍦", label: "kem" },
  // Màu sắc
  red: { emoji: "🟥", label: "màu đỏ" },
  blue: { emoji: "🟦", label: "màu xanh dương" },
  yellow: { emoji: "🟨", label: "màu vàng" },
  green: { emoji: "🟩", label: "màu xanh lá" },
  "color-orange": { emoji: "🟧", label: "màu cam" },
  purple: { emoji: "🟪", label: "màu tím" },
  brown: { emoji: "🟫", label: "màu nâu" },
  black: { emoji: "⬛", label: "màu đen" },
  white: { emoji: "⬜", label: "màu trắng" },
  // Vật Lý
  stone: { emoji: "🪨", label: "hòn đá" },
  log: { emoji: "🪵", label: "khúc gỗ" },
  coin: { emoji: "🪙", label: "đồng xu" },
  leaf: { emoji: "🍃", label: "chiếc lá" },
  key: { emoji: "🔑", label: "chiếc chìa khóa" },
  duck: { emoji: "🦆", label: "vịt cao su" },
  ball: { emoji: "🏐", label: "quả bóng" },
  nail: { emoji: "🔩", label: "con ốc sắt" },
  bottle: { emoji: "🧴", label: "chai nhựa rỗng" },
  spoon: { emoji: "🥄", label: "chiếc thìa" },
  sponge: { emoji: "🧽", label: "miếng bọt biển" },
  ice: { emoji: "🧊", label: "viên đá lạnh" },
  egg: { emoji: "🥚", label: "quả trứng" },
  paperclip: { emoji: "📎", label: "cái kẹp giấy" },
  feather: { emoji: "🪶", label: "chiếc lông vũ" },
  pencil: { emoji: "✏️", label: "bút chì" },
  marble: { emoji: "🔮", label: "viên bi thủy tinh" },
  ship: { emoji: "🚢", label: "con tàu" },
  anchor: { emoji: "⚓", label: "mỏ neo" },
  ring: { emoji: "💍", label: "chiếc nhẫn" },
  candle: { emoji: "🕯️", label: "cây nến" },
  potato: { emoji: "🥔", label: "củ khoai tây" },
  boat: { emoji: "⛵", label: "thuyền buồm" },
  scissors: { emoji: "✂️", label: "cái kéo" },
  "mat-metal": { emoji: "🔩", label: "kim loại" },
  "mat-wood": { emoji: "🪵", label: "gỗ" },
  "mat-plastic": { emoji: "🧴", label: "nhựa" },
  "mat-glass": { emoji: "🪟", label: "thủy tinh" },
  "mat-stone": { emoji: "🪨", label: "đá" },
  water: { emoji: "🌊", label: "nước" },
  float: { emoji: "🛟", label: "nổi" },
  sink: { emoji: "⚓", label: "chìm" },
  // Giao diện
  star: { emoji: "⭐", label: "sao" },
  shell: { emoji: "🐚", label: "vỏ sò" },
  lock: { emoji: "🔒", label: "đang khóa" },
  fog: { emoji: "🌫️", label: "sương mù" },
  lighthouse: { emoji: "🗼", label: "hải đăng" },
  speaker: { emoji: "🔊", label: "đọc to" },
};

const FALLBACK: AssetDef = { emoji: "❓", label: "hình" };

export function assetDef(key: string): AssetDef {
  return THEME[key] ?? FALLBACK;
}

export function assetEmoji(key: string): string {
  return assetDef(key).emoji;
}
