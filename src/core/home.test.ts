import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  roomTheme,
  themeProgress,
  THEMES,
  ownsPaint,
  paintRoom,
  claimAwards,
  EMPTY_HOME,
  isForSale,
  HOME_ITEMS,
  HOUSE_LEVELS,
  ROOMS,
  homeItem,
  houseLevel,
  inventory,
  mergeHome,
  migrateHome,
  moveItem,
  placeItem,
  placedTotal,
  storeItem,
  unlockedRooms,
  isOutdoor,
  roomOpen,
  roomDef,
  upgradeStatus,
  visibleLayout,
  type HomeState,
} from "./home";
import { EMPTY_LEDGER, type Ledger } from "./wallet";

const owning = (...items: string[]): Ledger => ({
  earned: {},
  spent: Object.fromEntries(items.map((id, i) => [`b${i}`, { item: `home:${id}`, price: 0, at: i }])),
});

describe("home catalogue", () => {
  it("has unique ids, valid rooms and every room offers things to buy", () => {
    expect(new Set(HOME_ITEMS.map((i) => i.id)).size).toBe(HOME_ITEMS.length);
    expect(HOME_ITEMS.length).toBeGreaterThanOrEqual(40);
    for (const room of ROOMS) {
      expect(new Set(room.spots.map((s) => s.id)).size).toBe(room.spots.length);
      for (const kind of new Set(room.spots.map((s) => s.kind))) {
        expect(HOME_ITEMS.some((i) => i.rooms.includes(room.id) && i.kind === kind)).toBe(true);
      }
    }
  });

  it("keeps the old yard decorations so earlier purchases survive", () => {
    for (const id of ["hoa", "den-long", "cay-dua", "ca-canh", "ruong-bau", "leu", "ngua-go", "cau-vong", "lau-dai"]) {
      expect(homeItem(id)).toBeDefined();
    }
  });
});

describe("house levels", () => {
  it("starts as a tent and rises with each house purchase in the ledger", () => {
    expect(houseLevel(EMPTY_LEDGER)).toBe(1);
    const l: Ledger = { earned: {}, spent: { a: { item: "house:2", price: 150, at: 1 }, b: { item: "house:3", price: 300, at: 2 } } };
    expect(houseLevel(l)).toBe(3);
  });

  it("unlocks rooms by level", () => {
    expect(unlockedRooms(1).map((r) => r.id)).toEqual(["living", "garden"]);
    expect(unlockedRooms(2).map((r) => r.id)).toContain("bedroom");
    expect(unlockedRooms(2).map((r) => r.id)).toContain("playground");
    // Ao cá mở khi chinh phục Hồ Chìm Nổi (không phụ thuộc cấp nhà)
    expect(unlockedRooms(1).map((r) => r.id)).not.toContain("pond");
    expect(unlockedRooms(1, ["ho-chim-noi"]).map((r) => r.id)).toContain("pond");
    expect(roomOpen(roomDef("pond")!, 5, ["rung-cong-tru"])).toBe(false);
    expect(isOutdoor("pond")).toBe(true);
    expect(isOutdoor("playground") && isOutdoor("garden") && !isOutdoor("living")).toBe(true);
    // Khu ngoài trời không sơn được
    expect(paintRoom({ rooms: {}, goal: null, seenIntro: true }, { earned: {}, spent: {} }, 5, "playground", "tuong-kem", 1)).toBeNull();
  });

  it("needs learning (stars, conquered regions) and shells to upgrade", () => {
    const next = HOUSE_LEVELS[1];
    expect(upgradeStatus(1, { stars: 0, regions: 0, shells: 1000 })).toMatchObject({ next, starsOk: false, ready: false });
    expect(upgradeStatus(1, { stars: next.stars, regions: next.regions, shells: next.price - 1 })).toMatchObject({ starsOk: true, shellsOk: false, ready: false });
    expect(upgradeStatus(1, { stars: next.stars, regions: next.regions, shells: next.price })).toMatchObject({ ready: true });
    expect(upgradeStatus(5, { stars: 999, regions: 99, shells: 9999 })).toBeNull();
  });
});

describe("placing furniture", () => {
  it("places an owned item on a matching spot and takes it out of storage", () => {
    const ledger = owning("sofa");
    const h = placeItem(EMPTY_HOME, ledger, 1, "living", "f1", "sofa", 5);
    expect(h?.rooms.living).toEqual({ placed: { f1: "sofa" }, at: 5 });
    expect(inventory(ledger, h!)).toEqual([]);
    expect(placedTotal(h!)).toBe(1);
  });

  it("refuses items not owned, wrong spot kind, wrong room or locked room", () => {
    const ledger = owning("sofa", "tranh", "giuong");
    expect(placeItem(EMPTY_HOME, EMPTY_LEDGER, 1, "living", "f1", "sofa", 1)).toBeNull();
    expect(placeItem(EMPTY_HOME, ledger, 1, "living", "w1", "sofa", 1)).toBeNull();
    expect(placeItem(EMPTY_HOME, ledger, 1, "garden", "y1", "sofa", 1)).toBeNull();
    expect(placeItem(EMPTY_HOME, ledger, 1, "bedroom", "f1", "giuong", 1)).toBeNull();
    expect(placeItem(EMPTY_HOME, ledger, 2, "bedroom", "f1", "giuong", 1)).not.toBeNull();
  });

  it("cannot place more copies than owned, and replacing returns the old item to storage", () => {
    const ledger = owning("ghe", "sofa");
    const h1 = placeItem(EMPTY_HOME, ledger, 1, "living", "f1", "ghe", 1)!;
    expect(placeItem(h1, ledger, 1, "living", "f2", "ghe", 2)).toBeNull();
    const h2 = placeItem(h1, ledger, 1, "living", "f1", "sofa", 3)!;
    expect(h2.rooms.living?.placed).toEqual({ f1: "sofa" });
    expect(inventory(ledger, h2)).toEqual([{ item: homeItem("ghe"), free: 1 }]);
  });

  it("moves or swaps items between spots of the same kind and stores them", () => {
    const ledger = owning("ghe", "sofa");
    let h = placeItem(EMPTY_HOME, ledger, 1, "living", "f1", "ghe", 1)!;
    h = placeItem(h, ledger, 1, "living", "f2", "sofa", 2)!;
    h = moveItem(h, "living", "f1", "f2", 3)!;
    expect(h.rooms.living?.placed).toEqual({ f1: "sofa", f2: "ghe" });
    expect(moveItem(h, "living", "f1", "w1", 4)).toBeNull();
    h = storeItem(h, "living", "f1", 5);
    expect(h.rooms.living?.placed).toEqual({ f2: "ghe" });
  });

  it("hides placements that are not backed by a purchase", () => {
    const home: HomeState = { ...EMPTY_HOME, rooms: { living: { placed: { f1: "sofa", f2: "sofa" }, at: 1 } } };
    expect(visibleLayout(home, owning("sofa"), "living")).toEqual({ f1: "sofa" });
  });
});

describe("home sync and migration", () => {
  const layout = fc.record({ placed: fc.dictionary(fc.constantFrom("f1", "f2"), fc.constantFrom("ghe", "sofa")), at: fc.nat(5) });
  const homeArb: fc.Arbitrary<HomeState> = fc.record({
    rooms: fc.record({ living: layout, garden: layout }, { requiredKeys: [] }),
    goal: fc.option(fc.constantFrom("sofa", "tivi"), { nil: null }),
    seenIntro: fc.boolean(),
  });

  it("merges per room by latest edit, commutatively and idempotently for rooms", () => {
    fc.assert(
      fc.property(homeArb, homeArb, (a, b) => {
        const ab = mergeHome(a, b);
        expect(mergeHome(b, a).rooms).toEqual(ab.rooms);
        expect(mergeHome(ab, ab)).toEqual(ab);
        expect(ab.seenIntro).toBe(a.seenIntro || b.seenIntro);
      }),
    );
  });

  it("moves the old 12-slot yard into the garden and records the items as owned", () => {
    const { home, spent } = migrateHome({ placed: [{ item: "hoa", slot: 3 }, { item: "ca-canh", slot: 0 }, { item: "hoa", slot: 7 }] }, 9);
    expect(Object.values(spent).map((s) => s.item).sort()).toEqual(["home:ca-canh", "home:hoa", "home:hoa"]);
    expect(Object.values(spent).every((s) => s.price === 0)).toBe(true);
    expect(Object.values(home.rooms.garden?.placed ?? {})).toEqual(["hoa", "hoa"]);
    expect(home.seenIntro).toBe(true);
  });
});

describe("achievement items", () => {
  it("turns each earned badge into a wall item that is never sold, granted once", () => {
    const first = claimAwards(EMPTY_LEDGER, ["nha-tham-hiem", "khong-co"], 1);
    expect(first.granted.map((i) => i.id)).toEqual(["huy-hieu-nha-tham-hiem"]);
    expect(isForSale(first.granted[0])).toBe(false);
    expect(first.granted[0].kind).toBe("wall");
    expect(ownedAward(first.ledger)).toBe(1);
    const again = claimAwards(first.ledger, ["nha-tham-hiem"], 2);
    expect(again.granted).toEqual([]);
    expect(again.ledger).toBe(first.ledger);
  });
});

const ownedAward = (l: Ledger) => inventory(l, EMPTY_HOME).filter((i) => i.item.award).length;

describe("paint", () => {
  it("paints a room with an owned or free colour and keeps the furniture", () => {
    const ledger = owning("sofa");
    let h = placeItem(EMPTY_HOME, ledger, 1, "living", "f1", "sofa", 1)!;
    expect(paintRoom(h, ledger, 1, "living", "tuong-hong", 2)).toBeNull();
    const paid: Ledger = { ...ledger, spent: { ...ledger.spent, p: { item: "paint:tuong-hong", price: 6, at: 2 } } };
    expect(ownsPaint(paid, "tuong-hong")).toBe(true);
    h = paintRoom(h, paid, 1, "living", "tuong-hong", 3)!;
    h = paintRoom(h, paid, 1, "living", "san-go", 4)!;
    expect(h.rooms.living).toEqual({ placed: { f1: "sofa" }, at: 4, wall: "tuong-hong", floor: "san-go" });
    expect(paintRoom(h, paid, 1, "garden", "san-go", 5)).toBeNull();
    h = moveItem(h, "living", "f1", "f2", 6)!;
    expect(h.rooms.living?.wall).toBe("tuong-hong");
  });
});

describe("themed collections", () => {
  it("lights up a room with three items of one theme, choosing the fullest theme", () => {
    expect(roomTheme({ f1: "dan-piano", f2: "dan-guitar" })).toBeNull();
    expect(roomTheme({ f1: "dan-piano", f2: "dan-guitar", f3: "tivi" })?.id).toBe("am-nhac");
    expect(roomTheme({ f1: "dan-piano", f2: "dan-guitar", f3: "tivi", y1: "hoa", y2: "nam", y3: "hoa-tulip", y4: "cay-xanh" })?.id).toBe("vuon-hoa");
  });

  it("shows a room's collection progress: started themes first, only items that fit the room", () => {
    const list = themeProgress("living", { f1: "dan-piano", f2: "tivi", w1: "tranh" });
    expect(list[0]).toMatchObject({ theme: { id: "am-nhac" }, have: 2, done: false });
    expect(list[0].items).toContain("dan-guitar");
    for (const p of list) for (const id of p.items) expect(homeItem(id)!.rooms).toContain("living");
    expect(list.some((p) => p.theme.id === "gio-tam")).toBe(false);
    expect(themeProgress("living", { f1: "dan-piano", f2: "tivi", f3: "dan-guitar" })[0]).toMatchObject({ have: 3, done: true });
  });

  it("has a cosy winter collection (from Vườn Nhiệt Độ) that can be finished in the living room or the bedroom", () => {
    for (const room of ["living", "bedroom"] as const) {
      const winter = themeProgress(room, {}).find((p) => p.theme.id === "mua-dong");
      expect(winter, room).toBeDefined();
      expect(winter!.items.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("only lists rooms that have a spot the item fits (no indoor things in the garden)", () => {
    for (const item of HOME_ITEMS)
      for (const room of item.rooms) expect(roomDef(room)!.spots.some((s) => s.kind === item.kind), `${item.id} in ${room}`).toBe(true);
  });

  it("has a friends' corner (from Nhà Cây Bạn Bè) that can be finished in the living room or the bedroom", () => {
    for (const room of ["living", "bedroom"] as const) {
      const friends = themeProgress(room, {}).find((p) => p.theme.id === "ban-be");
      expect(friends, room).toBeDefined();
      expect(friends!.items.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("only uses real catalogue items", () => {
    for (const theme of THEMES) for (const id of theme.items) expect(homeItem(id)).toBeDefined();
  });
});
