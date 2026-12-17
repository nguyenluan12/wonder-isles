// Chụp ảnh khu nhà để kiểm tra bằng mắt: tạo hồ sơ, bơm vỏ/sao/đồ vào IndexedDB rồi chụp bản đồ, nhà, phòng, chế độ thử đồ, vườn.
// Cách chạy (cần dev server): node scripts/shot-home.mjs <thư-mục-ảnh> [url]
import { chromium } from "playwright";
const D = process.argv[2] ?? ".";
const URL = process.argv[3] ?? "http://localhost:5173/";
const b = await chromium.launch();
const errors = [];
for (const [w, h, tag] of [[1000, 760, "wide"], [390, 800, "phone"]]) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.getByRole("button", { name: /Thêm nhà thám hiểm/ }).click();
  await page.getByRole("textbox", { name: "Nhập tên" }).fill("Bi");
  await page.getByRole("button", { name: /Tiếp/ }).click();
  await page.getByRole("button", { name: "7 tuổi" }).click();
  await page.getByRole("button", { name: "Rồng Lửa" }).click();
  await page.getByRole("button", { name: /Bắt đầu phiêu lưu/ }).click({ timeout: 10000 });
  await page.getByRole("button", { name: /Bỏ qua/ }).click();
  await page.waitForTimeout(500);
  // Cho nhiều vỏ + sao + nhà cấp 3 để xem đủ
  await page.evaluate(async () => {
    const db = await new Promise((r) => { const q = indexedDB.open("quan-dao-tri-thuc"); q.onsuccess = () => r(q.result); });
    const tx = db.transaction(["profiles", "progress"], "readwrite");
    const ps = tx.objectStore("profiles");
    const all = await new Promise((r) => { const q = ps.getAll(); q.onsuccess = () => r(q.result); });
    const p = all[0];
    p.ledger = { earned: { gift: { amount: 900, reason: "test", at: 1 }, "session:a": { amount: 6, reason: "session", at: 2 }, "session:b": { amount: 6, reason: "session", at: 3 } }, spent: {
      h2: { item: "house:2", price: 150, at: 2 }, h3: { item: "house:3", price: 300, at: 3 },
      a: { item: "home:sofa", price: 0, at: 4 }, b: { item: "home:tivi", price: 0, at: 4 }, c: { item: "home:chau-cay", price: 0, at: 4 },
      d: { item: "home:tranh", price: 0, at: 4 }, e: { item: "home:dong-ho", price: 0, at: 4 }, f: { item: "home:giuong", price: 0, at: 4 }, f9: { item: "home:tu-quan-ao", price: 0, at: 4 }, p1: { item: "home:xich-du", price: 0, at: 4 }, p2: { item: "home:bap-benh", price: 0, at: 4 }, p3: { item: "home:phao-boi", price: 0, at: 4 }, p4: { item: "home:ngua-quay", price: 0, at: 4 }, q1: { item: "home:hoa-sen", price: 0, at: 4 }, q2: { item: "home:thuyen-buom", price: 0, at: 4 }, q3: { item: "home:hai-dang", price: 0, at: 4 }, q4: { item: "home:ech-xanh", price: 0, at: 4 },
      g: { item: "home:gau-bong", price: 0, at: 4 }, h: { item: "home:cay-xanh", price: 0, at: 4 }, i: { item: "home:hoa", price: 0, at: 4 },
      j: { item: "home:ngua-go", price: 0, at: 4 }, k: { item: "home:cau-truot", price: 0, at: 4 }, l: { item: "home:banh-kem", price: 0, at: 4 }, m: { item: "home:cua-so", price: 0, at: 4 }, v: { item: "vehicle:o-to", price: 0, at: 4 }, v2: { item: "vehicle:xe-dap", price: 0, at: 4 }, n1: { item: "home:dan-guitar", price: 0, at: 4 }, n2: { item: "home:dan-piano", price: 0, at: 4 } } };
    p.home = { goal: "cau-vong", seenIntro: true, vehicle: "o-to", rooms: {
      living: { at: 5, placed: { f1: "sofa", f4: "tivi", f3: "chau-cay", f2: "dan-guitar", f5: "dan-piano", w1: "tranh", w2: "dong-ho", w3: "cua-so" } },
      bedroom: { at: 5, placed: { f1: "giuong", f3: "gau-bong", f5: "tu-quan-ao" } },
      kitchen: { at: 5, placed: { f5: "banh-kem" } },
      garden: { at: 5, placed: { y1: "cay-xanh", y3: "hoa", y7: "ngua-go", y5: "cau-truot" } },
      playground: { at: 5, placed: { y2: "xich-du", y4: "bap-benh", y6: "phao-boi", y8: "ngua-quay" } },
      pond: { at: 5, placed: { y1: "hai-dang", y5: "thuyen-buom", y6: "hoa-sen", y8: "ech-xanh" } } } };
    ps.put(p);
    const pr = tx.objectStore("progress");
    const prog = await new Promise((r) => { const q = pr.get(p.id); q.onsuccess = () => r(q.result); });
    const base = prog ?? { profileId: p.id, nodes: {}, skills: {}, regions: {}, errorTags: {} };
    base.nodes = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`x${i}`, { completed: true, stars: 3 }]));
    base.regions = { "rung-cong-tru": { intervalDays: 1, nextReviewAt: 9e15 }, "cho-cang": { intervalDays: 1, nextReviewAt: 9e15 }, "ho-chim-noi": { intervalDays: 1, nextReviewAt: 9e15 } };
    base.skills = Object.fromEntries(["math.add", "math.sub", "en.words", "phys.float", "x5"].map((k, i) => [k, { mastery: 70 + i * 6, difficulty: 3, correctStreak: 0, wrongStreak: 0 }]));
    pr.put(base);
    await new Promise((r) => (tx.oncomplete = r));
  });
  await page.reload();
  await page.getByRole("button", { name: /Bi/ }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${D}/h-map-${tag}.png` });
  await page.getByRole("button", { name: "Khu nhà" }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${D}/h-home-${tag}.png`, fullPage: true });
  const award = page.getByRole("button", { name: "Tuyệt quá!" });
  if (await award.isVisible().catch(() => false)) {
    await page.screenshot({ path: `${D}/h-award-${tag}.png` });
    await award.click();
  }
  const visitor = page.getByRole("button", { name: /ghé chơi/ });
  if (await visitor.isVisible().catch(() => false)) {
    await visitor.click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${D}/h-visit-${tag}.png` });
    await page.getByRole("button", { name: "Tạm biệt" }).click();
  }
  await page.getByRole("button", { name: /Vào Phòng khách/ }).click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${D}/h-living-${tag}.png` });
  await page.getByRole("button", { name: /Trang trí/ }).click();
  await page.getByRole("tab", { name: /Cửa hàng/ }).click();
  await page.getByRole("button", { name: "Bể cá, 15 vỏ sò" }).click();
  await page.getByRole("button", { name: /chỗ 5\)|Chỗ đặt 5/ }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${D}/h-trial-${tag}.png`, fullPage: true });
  await page.goto(URL + "#/home/garden");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${D}/h-garden-${tag}.png` });
  await page.goto(URL + "#/home/playground");
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${D}/h-playground-${tag}.png` });
  await page.goto(URL + "#/home/pond");
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${D}/h-pond-${tag}.png` });
  await page.goto(URL + "#/home/bedroom");
  await page.getByRole("button", { name: /Trang trí/ }).click();
  await page.getByRole("tab", { name: /Sơn/ }).click();
  await page.getByRole("button", { name: "Tường tím, 8 vỏ sò" }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${D}/h-paint-${tag}.png`, fullPage: true });
  await page.close();
}
console.log("errors:", errors.join("\n") || "none");
await b.close();
