export type Accessory = { id: string; asset: string; name: string; price: number };

export const ACCESSORIES: readonly Accessory[] = [
  { id: "no", asset: "acc-bow", name: "Nơ xinh", price: 10 },
  { id: "kinh-ram", asset: "acc-sunglasses", name: "Kính râm", price: 15 },
  { id: "khan-choang", asset: "acc-scarf", name: "Khăn choàng", price: 20 },
  { id: "mu-phu-thuy", asset: "acc-hat", name: "Mũ ảo thuật", price: 25 },
  { id: "ngoi-sao", asset: "acc-star", name: "Ngôi sao", price: 30 },
  { id: "vuong-mien", asset: "acc-crown", name: "Vương miện", price: 40 },
];

type Wallet = { shells: number; accessories: string[] };
export type BuyError = "not-enough-shells" | "already-owned" | "unknown";

export function buyAccessory<W extends Wallet>(
  wallet: W,
  id: string,
): { ok: true; value: W } | { ok: false; error: BuyError } {
  const acc = ACCESSORIES.find((a) => a.id === id);
  if (!acc) return { ok: false, error: "unknown" };
  if (wallet.accessories.includes(id)) return { ok: false, error: "already-owned" };
  if (wallet.shells < acc.price) return { ok: false, error: "not-enough-shells" };
  return { ok: true, value: { ...wallet, shells: wallet.shells - acc.price, accessories: [...wallet.accessories, id] } };
}
