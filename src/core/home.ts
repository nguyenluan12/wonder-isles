export type HomeItem = { id: string; asset: string; name: string; price: number };
export type HomeState = { placed: { item: string; slot: number }[] };

export const HOME_SLOTS = 12;
export const EMPTY_HOME: HomeState = { placed: [] };

export const HOME_ITEMS: readonly HomeItem[] = [
  { id: "hoa", asset: "home-flower", name: "Hoa hướng dương", price: 8 },
  { id: "den-long", asset: "home-lantern", name: "Đèn lồng", price: 10 },
  { id: "cay-dua", asset: "home-palm", name: "Cây dừa", price: 12 },
  { id: "ca-canh", asset: "home-fish", name: "Bể cá", price: 15 },
  { id: "ruong-bau", asset: "home-chest", name: "Rương báu", price: 18 },
  { id: "leu", asset: "home-tent", name: "Lều cắm trại", price: 20 },
  { id: "ngua-go", asset: "home-carousel", name: "Ngựa gỗ", price: 25 },
  { id: "cau-vong", asset: "home-rainbow", name: "Cầu vồng", price: 30 },
  { id: "lau-dai", asset: "home-castle", name: "Lâu đài cát", price: 35 },
];

type Wallet = { shells: number; home: HomeState };
export type HomeBuyError = "not-enough-shells" | "home-full" | "unknown";

export function buyHomeItem<W extends Wallet>(
  wallet: W,
  id: string,
): { ok: true; value: W } | { ok: false; error: HomeBuyError } {
  const item = HOME_ITEMS.find((i) => i.id === id);
  if (!item) return { ok: false, error: "unknown" };
  if (wallet.shells < item.price) return { ok: false, error: "not-enough-shells" };
  const used = new Set(wallet.home.placed.map((p) => p.slot));
  const slot = Array.from({ length: HOME_SLOTS }, (_, i) => i).find((i) => !used.has(i));
  if (slot === undefined) return { ok: false, error: "home-full" };
  return {
    ok: true,
    value: { ...wallet, shells: wallet.shells - item.price, home: { placed: [...wallet.home.placed, { item: id, slot }] } },
  };
}

/** Chuyển đồ sang ô khác; ô đích có đồ thì đổi chỗ. */
export function moveHomeItem(home: HomeState, from: number, to: number): HomeState {
  if (to < 0 || to >= HOME_SLOTS || from === to) return home;
  if (!home.placed.some((p) => p.slot === from)) return home;
  return {
    placed: home.placed.map((p) => (p.slot === from ? { ...p, slot: to } : p.slot === to ? { ...p, slot: from } : p)),
  };
}
