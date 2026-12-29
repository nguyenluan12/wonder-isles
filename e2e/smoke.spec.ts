import { expect, test, type Page } from "@playwright/test";

/**
 * Giọng đọc giả: E2E không phụ thuộc giọng hệ thống. Trên macOS, Chromium headless có thể treo
 * khoảng 15 giây ở speechSynthesis.cancel() khi đang đọc bằng giọng hệ thống, làm mỗi lần đổi câu bị chậm.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const fake = {
      speaking: false,
      pending: false,
      paused: false,
      onvoiceschanged: null,
      getVoices: () => [],
      speak(u: SpeechSynthesisUtterance) {
        setTimeout(() => {
          u.onstart?.(new Event("start") as SpeechSynthesisEvent);
          setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 50);
        }, 0);
      },
      cancel() {},
      pause() {},
      resume() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => true,
    };
    Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
  });
});

/**
 * Chạm lựa chọn còn bật đầu tiên cho đến khi `done` xuất hiện (lựa chọn sai sẽ bị khóa).
 * Lật thẻ: lật thẻ úp đầu tiên rồi dò lần lượt các thẻ úp khác (cặp sai tự úp lại).
 */
/** Tô chữ: kéo chuột qua các điểm mốc của từng nét (theo thứ tự nét). */
async function traceLetter(page: Page) {
  const pad = page.locator(".trace-pad:not([data-finished])").first();
  const strokes = await pad.locator("[data-cp]").evaluateAll((els) => {
    const by: Record<string, [number, number][]> = {};
    for (const e of els as HTMLElement[]) {
      const r = e.getBoundingClientRect();
      (by[e.dataset.stroke!] ??= []).push([r.x + r.width / 2, r.y + r.height / 2]);
    }
    return Object.keys(by)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => by[k]!);
  });
  for (const pts of strokes) {
    await page.mouse.move(pts[0]![0], pts[0]![1]);
    await page.mouse.down();
    for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y, { steps: 2 });
    await page.mouse.up();
  }
}

async function answerUntil(page: Page, done: () => Promise<boolean>, maxTaps = 80) {
  let probe = 0;
  let peeks = 0;
  for (let i = 0; i < maxTaps; i++) {
    if (await done()) return;
    // Lúc xem trước thẻ: chờ úp xong, không tính lượt.
    const peek = page.locator(".memory[data-peek]");
    if (peeks < 20 && (await peek.count())) {
      peeks++;
      await peek.waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
      i--;
      continue;
    }
    const down = await page.locator('.memory-card[data-face="down"]').elementHandles();
    if (down.length >= 2) {
      await down[0]!.click();
      await down[1 + (probe++ % (down.length - 1))]!.click();
      await page.waitForTimeout(1100);
      continue;
    }
    if (await page.locator(".trace-pad:not([data-finished])").first().isVisible().catch(() => false)) {
      await traceLetter(page);
      await page.waitForTimeout(1000);
      continue;
    }
    const sortPool = page.locator(".sort-pool .card").first();
    if (await sortPool.isVisible().catch(() => false)) {
      // Xếp nhóm: chọn một món rồi thả vào thùng; sai thì gợi ý tăng dần và chỉ ra thùng đúng (data-hint), không thì thử thùng kế.
      const lit = page.locator('.sort-pool .card[data-hint="true"]');
      await ((await lit.count()) ? lit.first() : sortPool).click({ timeout: 2000 }).catch(() => {});
      const bins = page.locator(".sort-bins .bin");
      const hinted = page.locator('.sort-bins .bin[data-hint="true"]');
      const n = await bins.count();
      await ((await hinted.count()) ? hinted.first() : bins.nth(i % Math.max(n, 1))).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const paint = page.locator(".paint-it:not([data-done])").first();
    if (await paint.isVisible().catch(() => false)) {
      // data-next="i:màu": đồ vật (đếm từ 0) cần sửa và màu đúng (rỗng = bỏ màu); trống thì bấm Xong.
      const want = await paint.getAttribute("data-next");
      if (want) {
        const [i, color] = want.split(":");
        const thing = paint.locator(".pt-thing").nth(Number(i));
        const current = await thing.getAttribute("data-painted");
        await paint.locator(`.pt-color[data-color="${color || current}"]`).click({ timeout: 2000 }).catch(() => {});
        await thing.click({ timeout: 2000 }).catch(() => {});
      } else await paint.locator(".btn-primary").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      continue;
    }
    const claps = page.locator(".clap-syllables:not([data-done])").first();
    if (await claps.isVisible().catch(() => false)) {
      // data-need: số tiếng còn thiếu (âm là vỗ thừa).
      const need = Number(await claps.getAttribute("data-need"));
      const btn = claps.locator(need > 0 ? ".cs-drum" : ".cs-less");
      for (let k = 0; k < Math.abs(need); k++) await btn.click({ timeout: 2000 }).catch(() => {});
      await claps.locator(".btn-primary").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      continue;
    }
    const punct = page.locator(".punctuate:not([data-done])").first();
    if (await punct.isVisible().catch(() => false)) {
      // data-next="i:dấu": chỗ (đếm từ 0) cần sửa và dấu đúng (rỗng = bỏ dấu); trống thì bấm Xong.
      const want = await punct.getAttribute("data-next");
      if (want) {
        const [i, mark] = want.split(":");
        const gaps = punct.locator(".pu-gap");
        const current = (await gaps.nth(Number(i)).textContent()) ?? "";
        if (mark) await punct.locator(".pu-mark", { hasText: mark }).first().click({ timeout: 2000 }).catch(() => {});
        else await punct.locator(".pu-mark", { hasText: current }).first().click({ timeout: 2000 }).catch(() => {});
        await gaps.nth(Number(i)).click({ timeout: 2000 }).catch(() => {});
      } else await punct.locator(".btn-primary").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      continue;
    }
    const copy = page.locator(".grid-copy:not([data-done])").first();
    if (await copy.isVisible().catch(() => false)) {
      // data-next="r,c": ô cần tô/bỏ tô tiếp theo (đếm từ 0); trống thì bấm Xong.
      const want = await copy.getAttribute("data-next");
      if (want) {
        const [r, c] = want.split(",").map(Number);
        await copy.getByRole("button", { name: new RegExp(`^(Hàng ${r! + 1}, cột ${c! + 1}|Row ${r! + 1}, column ${c! + 1})$`) }).click({ timeout: 2000 }).catch(() => {});
      } else await copy.locator(".btn-primary").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      continue;
    }
    const frame = page.locator(".ten-frame:not([data-done])").first();
    if (await frame.isVisible().catch(() => false)) {
      const need = Number(await frame.getAttribute("data-target")) - Number(await frame.getAttribute("data-total"));
      // Thêm: chạm ô trống; bớt (need < 0): chạm chấm chưa gạch — cả hai đều là ô aria-pressed="false" bấm được.
      const open = frame.locator('.tf-cell:not([data-given])[aria-pressed="false"]');
      for (let k = 0; k < Math.abs(need); k++) await open.first().click({ timeout: 2000 }).catch(() => {});
      await frame.locator(".btn-primary").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const words = page.locator(".word-search:not([data-done])").first();
    if (await words.isVisible().catch(() => false)) {
      // data-next="r,c;r,c": chữ đầu và chữ cuối của một từ còn giấu (đếm từ 0).
      const want = await words.getAttribute("data-next");
      if (want) {
        const cells = words.locator(".ws-cell");
        const cols = await words.locator(".ws-grid").evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
        for (const part of want.split(";")) {
          const [r, c] = part.split(",").map(Number);
          await cells.nth(r! * cols + c!).click({ timeout: 2000 }).catch(() => {});
        }
      }
      await page.waitForTimeout(150);
      continue;
    }
    const code = page.locator(".code-path:not([data-done])").first();
    if (await code.isVisible().catch(() => false)) {
      // data-next: mũi tên nên thêm, "back" (xóa bước cuối) hay "run" (bấm Chạy); trống khi đang chạy.
      const want = await code.getAttribute("data-next");
      const target = want === "run" ? code.locator(".cp-run") : want === "back" ? code.locator(".cp-back") : want ? code.locator(`.cp-arrow[data-dir="${want}"]`) : null;
      if (target) await target.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(want === "run" ? 600 : 100);
      continue;
    }
    const spot = page.locator(".spot-difference:not([data-done])").first();
    if (await spot.isVisible().catch(() => false)) {
      // So hai tranh từng ô; chạm ô đầu tiên của tranh phải khác tranh trái mà chưa tìm.
      const k = await spot.evaluate((el) => {
        const [l, r] = [...el.querySelectorAll(".sd-panel")].map((p) => [...p.querySelectorAll(".sd-cell")]);
        return r!.findIndex((c, i) => !c.hasAttribute("data-found") && c.innerHTML !== l![i]!.innerHTML);
      });
      if (k >= 0) await spot.locator(".sd-panel").nth(1).locator(".sd-cell").nth(k).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const sizes = page.locator(".size-order:not([data-done])").first();
    if (await sizes.isVisible().catch(() => false)) {
      // Đọc cỡ trong tên nút ("… cỡ 3") và chiều xếp, rồi chạm vật nhỏ nhất / lớn nhất còn lại.
      const open = sizes.locator(".so-thing:not([disabled])");
      const labels = await open.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? ""));
      const nums = labels.map((l) => Number(/cỡ (\d+)/.exec(l)?.[1]));
      const smallFirst = (await sizes.locator(".so-direction").textContent())?.startsWith("Nhỏ");
      const want = smallFirst ? Math.min(...nums) : Math.max(...nums);
      await open.nth(nums.indexOf(want)).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const share = page.locator(".share-equal:not([data-done])").first();
    if (await share.isVisible().catch(() => false)) {
      // Chia lần lượt từng đĩa tới khi bát còn ít hơn số đĩa, rồi bấm Xong.
      const plates = share.locator(".se-plate");
      const n = await plates.count();
      for (let k = 0; ; k = (k + 1) % n) {
        const left = Number(await share.getByTestId("share-bowl").getAttribute("data-left"));
        if (left < n && k === 0) break;
        await plates.nth(k).click();
      }
      await share.getByRole("button", { name: "Xong" }).click();
      await page.waitForTimeout(150);
      continue;
    }
    const calendar = page.locator(".calendar-read:not([data-done])").first();
    if (await calendar.isVisible().catch(() => false)) {
      // Thử lần lượt các thứ / ngày chưa bị khóa.
      await calendar.locator("button:not([disabled])").first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const compass = page.locator(".compass-map:not([data-done])").first();
    if (await compass.isVisible().catch(() => false)) {
      // Thử lần lượt các hướng / ô chưa bị khóa.
      await compass.locator(".cm-dir:not([disabled]), button.cm-cell:not([disabled])").first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const shadow = page.locator(".shadow-lab:not([data-done])").first();
    if (await shadow.isVisible().catch(() => false)) {
      // Thử lần lượt các chỗ chưa bị khóa.
      await shadow.locator(".sl-pick:not([disabled])").first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const areaGrid = page.locator(".area-grid:not([data-solved])").first();
    if (await areaGrid.isVisible().catch(() => false)) {
      const [w, h] = ((await areaGrid.getAttribute("data-answer")) ?? "1x1").split("x").map(Number);
      for (let r = 1; r <= h!; r++) for (let c = 1; c <= w!; c++) await areaGrid.getByRole("button", { name: `Hàng ${r}, cột ${c}`, exact: true }).click({ timeout: 2000 }).catch(() => {});
      await areaGrid.getByRole("button", { name: "Xong" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const graph = page.locator(".picture-graph:not([data-solved])").first();
    if (await graph.isVisible().catch(() => false)) {
      // Không biết số đúng: đếm đồ vật theo tên hàng trong cảnh rồi tô.
      const rows = graph.locator(".pg-row");
      for (let r = 0; r < (await rows.count()); r++) {
        const name = ((await rows.nth(r).getAttribute("aria-label")) ?? "").replace(/^Hàng /, "");
        const n = await graph.locator(".pg-thing").evaluateAll((els, nm) => els.filter((e) => (e.getAttribute("aria-label") ?? "").replace(/ \d+$/, "") === nm).length, name);
        if (n > 0) await rows.nth(r).locator(".pg-cell").nth(n - 1).click({ timeout: 2000 }).catch(() => {});
      }
      await graph.getByRole("button", { name: "Xong" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const toneMark = page.locator(".tone-mark:not([data-solved])").first();
    if (await toneMark.isVisible().catch(() => false)) {
      await toneMark.locator('.tm-tone[data-right="true"]').click({ timeout: 2000 }).catch(() => {});
      await toneMark.locator(".tm-done").click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const placeIt = page.locator(".place-it:not([data-solved])").first();
    if (await placeIt.isVisible().catch(() => false)) {
      await placeIt.locator('.pi-zone[data-right="true"]').click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const body = page.locator(".body-map:not([data-solved])").first();
    if (await body.isVisible().catch(() => false)) {
      const ask = await body.getAttribute("data-ask").catch(() => null);
      // Bộ phận nhỏ nằm đè lên bộ phận to (mũi trên đầu): bấm thẳng vào phần tử, không theo tọa độ.
      if (ask) await body.locator(`[data-part="${ask}"]`).dispatchEvent("click").catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const chart = page.locator(".hundred-chart:not([data-solved])").first();
    if (await chart.isVisible().catch(() => false)) {
      const target = await chart.getAttribute("data-target").catch(() => null);
      if (target) await chart.locator(`[data-cell="${target}"]`).click({ timeout: 2000 }).catch(() => {});
      else {
        for (const cell of await chart.locator('[data-answer="true"][aria-pressed="false"]').all()) await cell.click({ timeout: 2000 }).catch(() => {});
        await chart.getByRole("button", { name: "Xong" }).click({ timeout: 2000 }).catch(() => {});
      }
      await page.waitForTimeout(150);
      continue;
    }
    const path = page.locator(".safe-path:not([data-solved])").first();
    if (await path.isVisible().catch(() => false)) {
      const step = await path.getAttribute("data-next").catch(() => null);
      if (step) await path.locator(`[data-cell="${step}"]`).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      continue;
    }
    const build = page.locator(".shape-build:not([data-solved])").first();
    if (await build.isVisible().catch(() => false)) {
      // Chỗ vẽ sau cùng nằm trên cùng: tâm của nó không bị chỗ khác che.
      const slot = build.locator(".sb-slot").last();
      const key = await slot.getAttribute("data-key").catch(() => null);
      if (key) {
        await build.locator(`.sb-piece[data-key="${key}"]`).first().click({ timeout: 2000 }).catch(() => {});
        await slot.click({ timeout: 2000 }).catch(() => {});
      }
      await page.waitForTimeout(150);
      continue;
    }
    const scale = page.locator(".balance-scale:not([data-solved])").first();
    if (await scale.isVisible().catch(() => false)) {
      for (const w of await scale.locator(".bal-pan .bal-weight:not([data-right])").all()) await w.click();
      for (const w of await scale.locator(".bal-tray .bal-weight[data-right]").all()) await w.click();
      const pickRight = scale.locator(".bal-pick[data-right]:not([disabled])");
      if (await pickRight.count()) await pickRight.first().click();
      else await scale.getByRole("button", { name: "Thả cân" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(1300);
      continue;
    }
    const pick = page.locator(".pick-all:not([data-solved])").first();
    if (await pick.isVisible().catch(() => false)) {
      for (const c of await pick.locator('.pick-card[data-right][aria-pressed="false"]').all()) await c.click();
      for (const c of await pick.locator('.pick-card:not([data-right])[aria-pressed="true"]').all()) await c.click();
      await pick.getByRole("button", { name: "Xong" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const shade = page.locator(".fraction-shade:not([data-solved])").first();
    if (await shade.isVisible().catch(() => false)) {
      const need = Number(await shade.getAttribute("data-need"));
      const shaded = shade.locator(".fs-part[data-shaded]");
      while ((await shaded.count()) > need) await shaded.first().click();
      while ((await shaded.count()) < need) await shade.locator(".fs-part:not([data-shaded])").first().click();
      await shade.getByRole("button", { name: "Xong" }).click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const spell = page.locator(".spell-word[data-next]").first();
    if (await spell.isVisible().catch(() => false)) {
      const want = await spell.getAttribute("data-next");
      await spell.locator(".spell-tile:not([disabled])", { hasText: new RegExp(`^${want}$`) }).first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const choice = page.locator("[data-choice]:not([disabled])").first();
    if (await choice.isVisible().catch(() => false)) await choice.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(150);
  }
  throw new Error("Did not reach the expected screen");
}

test("a 4-year-old hatches a companion, finishes Khám phá and earns stars in practice", async ({ page }) => {
  // Câu hỏi theo seed thời gian: có lượt gặp nhiều câu lật thẻ (dò cặp mất thời gian), nên cho luồng dài này 2 phút.
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByRole("button", { name: /Thêm nhà thám hiểm/ }).click();
  await page.getByRole("textbox", { name: "Nhập tên" }).fill("Bé Na");
  await page.getByRole("button", { name: /Tiếp/ }).click();
  await page.getByRole("button", { name: "4 tuổi" }).click();
  await page.getByRole("button", { name: "Rồng Lửa" }).click();
  await page.getByRole("button", { name: /Bắt đầu phiêu lưu/ }).click();
  await page.getByRole("button", { name: /Bỏ qua/ }).click();

  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: "Rừng Cộng Trừ" }).click();
  // Truyện mở đầu vùng (lần đầu)
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Lên đường!" }).click();
  await page.getByRole("button", { name: "Khám phá" }).click();

  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const lessonDone = page.getByRole("heading", { name: "Khám phá xong!" });
  await answerUntil(page, () => lessonDone.isVisible());
  await page.getByRole("button", { name: /Tiếp tục/ }).click();

  await page.getByRole("button", { name: "Luyện tập 1" }).click();
  const practiceDone = page.getByRole("heading", { name: "Hoàn thành!" });
  await answerUntil(page, () => practiceDone.isVisible());
  await page.getByRole("button", { name: /Tiếp tục/ }).click();

  const stars = page.getByRole("button", { name: "Luyện tập 1" }).locator(".node-stars");
  await expect(stars).toHaveAttribute("aria-label", /^[123] Sao$/);
  await expect(page.getByRole("button", { name: "Luyện tập 2" })).toBeEnabled();

  // Tiến trình còn sau khi tải lại trang (IndexedDB).
  await page.reload();
  await page.getByRole("button", { name: /Bé Na/ }).click();
  await expect(page.getByLabel(/Vỏ sò: \d+/)).not.toHaveText("🐚 0");
});

test("a 5-year-old explores Làng Chữ Cái on Đảo Chữ Việt and meets the owl guardian", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Thêm nhà thám hiểm/ }).click();
  await page.getByRole("textbox", { name: "Nhập tên" }).fill("Bé Mai");
  await page.getByRole("button", { name: /Tiếp/ }).click();
  await page.getByRole("button", { name: "5 tuổi" }).click();
  await page.getByRole("button", { name: "Rồng Lửa" }).click();
  await page.getByRole("button", { name: /Bắt đầu phiêu lưu/ }).click();
  await page.getByRole("button", { name: /Bỏ qua/ }).click();

  await page.getByRole("button", { name: /Đảo Chữ Việt/ }).click();
  await page.getByRole("button", { name: /Làng Chữ Cái/ }).click();
  await expect(page.getByText(/Hộ Vệ Làng Chữ Cái|Cú Hộ Vệ/).first()).toBeVisible();
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Lên đường!" }).click();
  await page.getByRole("button", { name: "Khám phá" }).click();

  await expect(page.getByText(/Chào mừng đến Làng Chữ Cái/)).toBeVisible();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  while (await next.isVisible()) await next.click();
  const lessonDone = page.getByRole("heading", { name: "Khám phá xong!" });
  await answerUntil(page, () => lessonDone.isVisible());
});

test("a 9-year-old in Xưởng Ánh Sáng guesses a coin leaves the bulb dark, sees it light up, then finds the afternoon shadow", async ({ page }) => {
  await restoreChild(page, "Khoa", 9, ["ho-chim-noi", "thung-lung-nam-cham"]);
  await page.getByRole("button", { name: /Đảo Năng Lượng/ }).click();
  await page.getByRole("button", { name: /Xưởng Ánh Sáng/ }).click();
  await listenToStory(page, "Xưởng Ánh Sáng");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Đường thẳng" }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: /Đèn không sáng/ }).click();
  await expect(page.locator(".lab-result")).toContainText("Đèn sáng! Đồng xu cho dòng điện đi qua");
  await page.getByRole("button", { name: /^Đèn sáng/ }).click();
  // Bóng nắng buổi chiều: phía Tây là phía Mặt Trời (sai), bóng dài phía Đông (đúng).
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Bóng dài phía Tây" }).click();
  await expect(page.getByRole("button", { name: "Bóng dài phía Tây" })).toBeDisabled();
  await page.getByRole("button", { name: "Bóng dài phía Đông" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old learns the tones in Làng Chữ Cái, spells “gà” with the right tile, then puts the tone mark on “thỏ”", async ({ page }) => {
  await restoreChild(page, "Ly", 7, []);
  await page.getByRole("button", { name: /Đảo Chữ Việt/ }).click();
  await page.getByRole("button", { name: /Làng Chữ Cái/ }).click();
  await listenToStory(page, "Làng Chữ Cái");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "dấu sắc" }).click();
  const tiles = page.locator(".spell-tiles");
  await tiles.getByRole("button", { name: "Chữ g" }).click();
  await tiles.getByRole("button", { name: "Chữ á" }).click();
  await expect(page.locator(".spell-slot").nth(1)).toBeEmpty();
  await tiles.getByRole("button", { name: "Chữ à" }).click();
  await expect(page.locator(".spell-slot").nth(1)).toHaveText("à");
  // Đặt dấu thanh (câu thử kế tiếp hiện ngay): nghe "thõ" rồi chọn lại dấu hỏi.
  await expect(page.getByTestId("tone-word")).toHaveText("tho");
  await page.getByRole("button", { name: "Dấu ngã" }).click();
  await expect(page.getByTestId("tone-word")).toHaveText("thõ");
  await page.getByRole("button", { name: "Xong" }).click();
  await page.getByRole("button", { name: "Dấu hỏi" }).click();
  await expect(page.getByTestId("tone-word")).toHaveText("thỏ");
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("an 8-year-old explores Vườn Cơ Thể on Đảo Cuộc Sống and matches organs to their jobs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Thêm nhà thám hiểm/ }).click();
  await page.getByRole("textbox", { name: "Nhập tên" }).fill("Na");
  await page.getByRole("button", { name: /Tiếp/ }).click();
  await page.getByRole("button", { name: "8 tuổi" }).click();
  await page.getByRole("button", { name: "Rồng Lửa" }).click();
  await page.getByRole("button", { name: /Bắt đầu phiêu lưu/ }).click();
  await page.getByRole("button", { name: /Bỏ qua/ }).click();

  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Vườn Cơ Thể/ }).click();
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Nghe tiếp" }).click();
  await page.getByRole("button", { name: "Lên đường!" }).click();
  await page.getByRole("button", { name: "Khám phá" }).click();

  await expect(page.getByText(/Bên trong cơ thể có những cơ quan/)).toBeVisible();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  while (await next.isVisible()) await next.click();
  // Chạm-để-ghép: chạm cơ quan rồi chạm nhiệm vụ của nó.
  for (const [organ, job] of [["Tim", "bơm máu"], ["Phổi", "hít thở"], ["Não", "suy nghĩ"], ["Dạ dày", "tiêu hóa thức ăn"]]) {
    await page.getByRole("button", { name: organ, exact: true }).click();
    await page.getByRole("button", { name: job, exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

/**
 * Các vùng mở lần lượt: dựng sẵn một bé đã chinh phục `conquered` bằng file sao lưu (Tài khoản → Khôi phục từ file),
 * rồi chọn bé ở màn hồ sơ.
 */
async function restoreChild(page: Page, name: string, age: number, conquered: string[]) {
  const id = `e2e-${name}`;
  const tier = age <= 5 ? "mam" : age <= 7 ? "choi" : "tan";
  const nodes = Object.fromEntries(conquered.map((r) => [`${r}.challenge`, { completed: true, stars: 3 }]));
  const backup = {
    format: "qdtt-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles: [{ profile: { id, name, age, tier, companionSpecies: "rong-lua", createdAt: Date.now() }, progress: { profileId: id, nodes, skills: {}, regions: {}, errorTags: {} }, settings: {}, playtime: [] }],
    custom: [],
  };
  await page.goto("/#/parent");
  const gate = (await page.getByText(/Để vào, hãy tính/).textContent())!;
  const [, a, b] = /(\d+) × (\d+)/.exec(gate)!;
  await page.getByLabel(/Để vào, hãy tính/).fill(String(Number(a) * Number(b)));
  await page.getByRole("button", { name: "Vào" }).click();
  await page.getByRole("button", { name: /Tôi là phụ huynh/ }).click();
  await page.getByRole("button", { name: /Đã hiểu/ }).click({ timeout: 2000 }).catch(() => {});
  await page.getByRole("tab", { name: "Tài khoản" }).click();
  await page.locator('input[type="file"][accept*="json"]').setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByText(/Đã khôi phục: thêm 1 hồ sơ/)).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(name) }).click();
}

async function listenToStory(page: Page, region: string, guardianLine?: RegExp) {
  const story = page.getByRole("dialog", { name: `Chuyện ở ${region}` });
  await story.getByRole("button", { name: "Nghe tiếp" }).click();
  if (guardianLine) await expect(story.getByText(guardianLine)).toBeVisible();
  await story.getByRole("button", { name: "Nghe tiếp" }).click();
  await story.getByRole("button", { name: "Lên đường!" }).click();
}

test("an 8-year-old in Vườn Nhiệt Độ meets the penguin and reads a thermometer marked every 2 degrees", async ({ page }) => {
  await restoreChild(page, "Khoa", 8, ["ho-chim-noi", "thung-lung-nam-cham", "xuong-anh-sang", "doi-am-thanh"]);
  await page.getByRole("button", { name: /Đảo Năng Lượng/ }).click();
  await page.getByRole("button", { name: /Vườn Nhiệt Độ/ }).click();
  await listenToStory(page, "Vườn Nhiệt Độ", /Chim Cánh Cụt Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await expect(page.getByRole("img", { name: /Nhiệt kế đo lớp học buổi sáng: từ 0 đến 50 độ C, mỗi vạch nhỏ 2 độ/ })).toBeVisible();
  // Đếm mỗi vạch là 1 độ → 23: sai; mỗi vạch 2 độ → 26.
  await page.getByRole("button", { name: "23", exact: true }).click();
  await page.getByRole("button", { name: "26", exact: true }).click();
  await expect(next).toBeVisible();
});

test("an 8-year-old in Phố Từ Ngữ orders a sentence, then puts a comma and a full stop in a list of fruit", async ({ page }) => {
  await restoreChild(page, "Hà", 8, ["lang-chu-cai"]);
  await page.getByRole("button", { name: /Đảo Chữ Việt/ }).click();
  await page.getByRole("button", { name: /Phố Từ Ngữ/ }).click();
  await listenToStory(page, "Phố Từ Ngữ");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  for (const w of ["Em", "đi", "học", "đúng", "giờ", "."]) await page.getByRole("button", { name: w, exact: true }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  // Em thích ăn cam, xoài và chuối. — chỉ đặt dấu chấm thì chưa đủ.
  const gap = (w: string) => page.getByRole("button", { name: new RegExp(`^Chỗ sau “${w}”`) });
  await page.getByRole("button", { name: "Dấu chấm", exact: true }).click();
  await gap("chuối").click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("button", { name: "Dấu phẩy", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Dấu phẩy", exact: true }).click();
  await gap("cam").click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 6-year-old in Hồ Chìm Nổi guesses whether a sponge soaks up water, and watches it soak in", async ({ page }) => {
  await restoreChild(page, "Tú", 6, []);
  await page.getByRole("button", { name: /Đảo Năng Lượng/ }).click();
  await page.getByRole("button", { name: /Hồ Chìm Nổi/ }).click();
  await listenToStory(page, "Hồ Chìm Nổi");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  const soak = page.getByRole("button", { name: /^Thấm nước/ });
  for (let i = 0; i < 10 && !(await soak.isVisible()); i++) {
    await answerUntil(page, async () => (await soak.isVisible()) || (await next.isVisible()));
    while (await next.isVisible()) await next.click();
  }
  await soak.click();
  await expect(page.getByRole("status").filter({ hasText: "Miếng bọt biển thấm nước" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 5-year-old in Phố Từ Ngữ hears a word, then claps once for each tiếng of “quả bóng bay”", async ({ page }) => {
  await restoreChild(page, "Bin", 5, ["lang-chu-cai"]);
  await page.getByRole("button", { name: /Đảo Chữ Việt/ }).click();
  await page.getByRole("button", { name: /Phố Từ Ngữ/ }).click();
  await listenToStory(page, "Phố Từ Ngữ");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  const clap = page.getByRole("button", { name: "Vỗ tay" });
  for (let i = 0; i < 10 && !(await clap.isVisible()); i++) {
    await answerUntil(page, async () => (await clap.isVisible()) || (await next.isVisible()));
    while (await next.isVisible()) await next.click();
  }
  await clap.click();
  await clap.click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(clap).toBeEnabled();
  await clap.click();
  await expect(page.getByRole("status").filter({ hasText: "Đã vỗ 3 lần" })).toBeVisible();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 4-year-old in Chợ Cảng paints the ball red and the cat blue — English colour words", async ({ page }) => {
  await restoreChild(page, "Su", 4, []);
  await page.getByRole("button", { name: /Đảo Ngôn Từ/ }).click();
  await page.getByRole("button", { name: /Chợ Cảng/ }).click();
  await listenToStory(page, "Chợ Cảng");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  const red = page.getByRole("button", { name: "Red", exact: true });
  for (let i = 0; i < 10 && !(await red.isVisible()); i++) {
    await answerUntil(page, async () => (await red.isVisible()) || (await next.isVisible()));
    while (await next.isVisible()) await next.click();
  }
  await red.click();
  await page.getByRole("button", { name: /^ball/ }).click();
  await page.getByRole("button", { name: /^cat/ }).click();
  // Con mèo phải màu xanh: còn sai.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: "Blue", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Blue", exact: true }).click();
  await page.getByRole("button", { name: /^cat/ }).click();
  await expect(page.getByRole("button", { name: "cat: blue" })).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 9-year-old in Vườn Thú hunts for animal words in a letter grid", async ({ page }) => {
  await restoreChild(page, "Lan", 9, ["cho-cang"]);
  await page.getByRole("button", { name: /Đảo Ngôn Từ/ }).click();
  await page.getByRole("button", { name: /Vườn Thú/ }).click();
  await listenToStory(page, "Vườn Thú");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  // Sắp xếp câu "Rabbits can hop", rồi tới bảng chữ.
  for (const w of ["Rabbits", "can", "hop"]) await page.getByRole("button", { name: w, exact: true }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const grid = page.getByRole("group", { name: "Letter grid" });
  const cell = (r: number, c: number) => grid.getByRole("button", { name: new RegExp(`row ${r}, column ${c}$`) });
  const pick = async (a: [number, number], b: [number, number]) => {
    await cell(...a).click();
    await cell(...b).click();
  };
  // L D Y không phải từ nào.
  await pick([2, 3], [2, 5]);
  await expect(page.getByText("4 words to find")).toBeVisible();
  await pick([1, 1], [1, 3]);
  await pick([3, 1], [1, 1]);
  await pick([2, 4], [4, 4]);
  await expect(page.getByText("1 word to find")).toBeVisible();
  await pick([5, 1], [5, 4]);
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old in Rừng Cộng Trừ adds 8 + 5 on two ten frames — fill the first, then move on", async ({ page }) => {
  await restoreChild(page, "Vy", 7, []);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Rừng Cộng Trừ/ }).click();
  await listenToStory(page, "Rừng Cộng Trừ");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  // Hai câu tính nhẩm trước: 7 + 6 và 15 − 7.
  const type = async (digits: string) => {
    for (const d of digits) await page.getByRole("button", { name: d, exact: true }).click();
    await page.getByRole("button", { name: "OK" }).click();
  };
  await type("13");
  await expect(page.getByText("Tính 15 − 7")).toBeVisible();
  await type("8");
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const frame = page.getByRole("group", { name: "Khung mười", exact: true });
  await frame.getByRole("button", { name: "Ô 9" }).click();
  await frame.getByRole("button", { name: "Ô 10" }).click();
  // Chỉ thêm 2: chưa đủ 13.
  await page.getByRole("button", { name: "Xong" }).click();
  const second = page.getByRole("group", { name: "Khung mười thứ hai" });
  await expect(second.getByRole("button", { name: "Ô 11" })).toBeEnabled();
  for (const n of [11, 12, 13]) await second.getByRole("button", { name: `Ô ${n}` }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 9-year-old in Bãi Hình Khối programs the rabbit to the carrot — the first try bumps a stone", async ({ page }) => {
  await restoreChild(page, "Ki", 9, ["rung-cong-tru"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Bãi Hình Khối/ }).click();
  await listenToStory(page, "Bãi Hình Khối", /Bạch Tuộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  const map = page.getByRole("group", { name: "Bản đồ" });
  for (let i = 0; i < 10 && !(await map.isVisible()); i++) {
    await answerUntil(page, async () => (await map.isVisible()) || (await next.isVisible()), 40);
    while (await next.isVisible()) await next.click();
  }
  const add = (dir: string) => page.getByRole("button", { name: `Thêm bước: ${dir}` }).click();
  // Sang phải hai lần: lần thứ hai đâm vào tảng đá.
  await add("sang phải");
  await add("sang phải");
  await page.getByRole("button", { name: "Chạy" }).click();
  const back = page.getByRole("button", { name: "Xóa bước cuối" });
  await expect(back).toBeEnabled();
  await back.click();
  await back.click();
  for (const d of ["lên", "lên", "sang phải", "sang phải", "sang phải"]) await add(d);
  await page.getByRole("button", { name: "Chạy" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 6-year-old in Bãi Hình Khối sorts shapes, continues a pattern, then spots the two differences between pictures", async ({ page }) => {
  await restoreChild(page, "Bo", 6, ["rung-cong-tru"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Bãi Hình Khối/ }).click();
  await listenToStory(page, "Bãi Hình Khối", /Bạch Tuộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const right = page.getByRole("group", { name: "Tranh bên phải" });
  // Xếp nhóm và tìm quy luật: để bộ trả lời tự làm, bấm "Tiếp" qua các đoạn kể.
  for (let i = 0; i < 10 && !(await right.isVisible()); i++) {
    await answerUntil(page, async () => (await right.isVisible()) || (await next.isVisible()), 40);
    while (await next.isVisible()) await next.click();
  }
  await expect(page.getByText("Còn 2 chỗ khác")).toBeVisible();
  // Ô 1 giống nhau → chưa tính; Ô 2 (vuông thành tam giác) và Ô 5 (thêm trái tim) là chỗ khác.
  await right.getByRole("button", { name: "Ô 1" }).click();
  await expect(page.getByText("Còn 2 chỗ khác")).toBeVisible();
  await right.getByRole("button", { name: "Ô 2" }).click();
  await expect(page.getByText("Còn 1 chỗ khác")).toBeVisible();
  await right.getByRole("button", { name: "Ô 5" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 5-year-old in Bãi Hình Khối finds the missing fruit in a repeating row, builds a house from shapes, then copies a picture", async ({ page }) => {
  await restoreChild(page, "Na", 5, ["rung-cong-tru"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Bãi Hình Khối/ }).click();
  await listenToStory(page, "Bãi Hình Khối", /Bạch Tuộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "hình tròn" }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const row = page.getByRole("list", { name: "Dãy có quy luật" });
  await expect(row.getByText("?")).toBeVisible();
  // táo, chuối, táo, chuối, táo, ? → chuối
  await page.getByRole("button", { name: "quả táo" }).click();
  await page.getByRole("button", { name: "quả chuối" }).click();
  await expect(row.locator("[data-filled]")).toBeVisible();
  // Ghép ngôi nhà: hình chữ nhật không vừa thân nhà; đặt đúng cả ba hình thì xong.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const tray = page.getByRole("group", { name: "Các hình" });
  // Cửa nằm đè giữa thân nhà: chạm thân nhà ở góc trên bên trái.
  const corner = { position: { x: 12, y: 12 } };
  await tray.getByRole("button", { name: "Hình chữ nhật" }).click();
  await page.getByRole("button", { name: "Chỗ trống 1" }).click(corner);
  await expect(page.getByRole("button", { name: "Chỗ trống 1" })).toBeVisible();
  await page.getByRole("button", { name: "Chỗ trống 3" }).click();
  await tray.getByRole("button", { name: "Hình vuông" }).click();
  await page.getByRole("button", { name: "Chỗ trống 1" }).click(corner);
  await tray.getByRole("button", { name: "Hình tam giác" }).click();
  await page.getByRole("button", { name: "Chỗ trống 2" }).click();
  // Vẽ theo mẫu: dấu cộng — tô thiếu một ô thì chưa đúng, tô đủ thì xong.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const mine = page.getByRole("group", { name: "Hình của em" });
  for (const [r, c] of [[1, 2], [2, 1], [2, 2], [2, 3]]) await mine.getByRole("button", { name: `Hàng ${r}, cột ${c}` }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(mine.getByRole("button", { name: "Hàng 3, cột 2" })).toBeEnabled();
  await mine.getByRole("button", { name: "Hàng 3, cột 2" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 5-year-old in Vườn Nhiệt Độ guesses whether an ice cream melts in the sun, and watches it melt", async ({ page }) => {
  await restoreChild(page, "Mi", 5, ["ho-chim-noi", "thung-lung-nam-cham", "xuong-anh-sang", "doi-am-thanh"]);
  await page.getByRole("button", { name: /Đảo Năng Lượng/ }).click();
  await page.getByRole("button", { name: /Vườn Nhiệt Độ/ }).click();
  await listenToStory(page, "Vườn Nhiệt Độ", /Chim Cánh Cụt Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await answerUntil(page, () => page.getByText("Nắng hè rất nóng!", { exact: false }).isVisible());
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: /^Vẫn cứng/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Que kem tan chảy rồi!" })).toBeVisible();
  await page.getByRole("button", { name: /^Tan chảy/ }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old in Núi Nhân Chia multiplies, divides, colours counting on by 2 on the number chart, then shares 6 sweets between 3 friends", async ({ page }) => {
  await restoreChild(page, "Ti", 7, ["rung-cong-tru", "bai-hinh-khoi"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Núi Nhân Chia/ }).click();
  await listenToStory(page, "Núi Nhân Chia");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  for (const digit of ["8", "5"]) {
    // 2 × 4 = 8, rồi 10 : 2 = 5 (bàn phím số).
    await expect(next).toBeVisible();
    while (await next.isVisible()) await next.click();
    await page.getByRole("button", { name: digit, exact: true }).click();
    await page.getByRole("button", { name: "OK" }).click();
  }
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const chart = page.getByRole("group", { name: "Bảng số từ 1 đến 20" });
  for (const n of [2, 4, 6, 8, 10, 12, 14, 16, 18]) await chart.getByRole("button", { name: String(n), exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByText(/mỗi số tô cách số trước/)).toBeVisible();
  await chart.getByRole("button", { name: "20", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  // Chia đều 6 cái kẹo cho 3 bạn: cho bạn 1 hai cái trước thì chưa đều.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const plate = (k: number) => page.getByRole("button", { name: new RegExp(`^Đĩa của bạn ${k}`) });
  await plate(1).click();
  await plate(1).click();
  await plate(2).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByTestId("share-bowl")).toHaveAttribute("data-left", "3");
  await plate(2).click();
  await plate(3).click();
  await plate(3).click();
  await expect(page.getByTestId("share-bowl")).toHaveAttribute("data-left", "0");
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old in Chợ Đồng Hồ sets the short hand to 4 o'clock, reads a clock, pays for sweets, finds 7 on the number line, fills a picture graph and reads the weekday of the 15th", async ({ page }) => {
  // Sáu hoạt động liền nhau: khi máy bận (chạy song song), 60 giây có lúc không đủ.
  test.setTimeout(120_000);
  await restoreChild(page, "Ti", 7, ["rung-cong-tru", "bai-hinh-khoi", "nui-nhan-chia"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Chợ Đồng Hồ/ }).click();
  await listenToStory(page, "Chợ Đồng Hồ");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const dial = page.getByRole("group", { name: "Mặt đồng hồ" });
  await dial.getByRole("button", { name: "Số 5" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByText("Kim ngắn chỉ giờ — chạm vào một số để đặt kim ngắn.")).toBeVisible();
  await dial.getByRole("button", { name: "Số 4" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "8 giờ" }).click();
  // Trả đúng 7.000 đồng cho gói kẹo: 5.000 + 2.000.
  const wallet = page.getByRole("group", { name: "Ví của em" });
  await wallet.getByRole("button", { name: "Tờ 5.000 đồng" }).click();
  await wallet.getByRole("button", { name: "Tờ 2.000 đồng" }).click();
  await expect(page.getByRole("group", { name: "Em đưa" })).toContainText("7.000 đồng");
  await page.getByRole("button", { name: "Trả tiền" }).click();
  // Tia số: chạm nhầm vạch số 8 (hiện số), rồi chạm đúng vạch số 7.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const line = page.getByRole("group", { name: "Tia số" });
  await line.getByRole("button", { name: "Vạch thứ 9" }).click();
  await expect(line.getByText("8", { exact: true })).toBeVisible();
  await line.getByRole("button", { name: "Vạch thứ 8" }).click();
  // Biểu đồ tranh: 3 táo, 2 chuối — tô thiếu một ô táo thì chưa đúng.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const apples = page.getByRole("group", { name: "Hàng táo" });
  await page.getByRole("button", { name: "táo 1" }).click();
  await apples.getByRole("button", { name: "Ô 2" }).click();
  await page.getByRole("group", { name: "Hàng chuối" }).getByRole("button", { name: "Ô 2" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.locator(".picture-graph")).not.toHaveAttribute("data-solved", "true");
  await apples.getByRole("button", { name: "Ô 3" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  // Lịch tháng 1/2027: ngày 15 là thứ Sáu — chạm nhầm thứ Năm (lệch một ngày) trước.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Thứ Năm" }).click();
  await expect(page.getByRole("button", { name: "Thứ Năm" })).toBeDisabled();
  await page.getByRole("button", { name: "Thứ Sáu" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old in Rừng Thiên Nhiên picks every animal that lays eggs — forgetting the duck is not enough", async ({ page }) => {
  await restoreChild(page, "Bin", 7, ["vuon-co-the", "pho-an-toan"]);
  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Rừng Thiên Nhiên/ }).click();
  await listenToStory(page, "Rừng Thiên Nhiên", /Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Rễ", exact: true }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Con gà", exact: true }).click();
  await page.getByRole("button", { name: "Con rùa", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Con gà", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Con vịt", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old reaches Làng Của Em, meets the rooster and learns who “ông nội” is", async ({ page }) => {
  await restoreChild(page, "Bin", 7, ["vuon-co-the", "pho-an-toan", "rung-thien-nhien"]);
  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Làng Của Em/ }).click();
  await listenToStory(page, "Làng Của Em", /Gà Trống Hộ Vệ.*gáy gọi cả làng/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  await expect(page.getByText(/Chào mừng đến Làng Của Em/)).toBeVisible();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Ông nội", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 9-year-old in Làng Của Em counts three generations, then reads the village map — the market is east of home, not west", async ({ page }) => {
  await restoreChild(page, "Khoa", 9, ["vuon-co-the", "pho-an-toan", "rung-thien-nhien"]);
  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Làng Của Em/ }).click();
  await listenToStory(page, "Làng Của Em", /Gà Trống Hộ Vệ.*gáy gọi cả làng/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Ba thế hệ" }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Phía Tây" }).click();
  await expect(page.getByRole("button", { name: "Phía Tây" })).toBeDisabled();
  await page.getByRole("button", { name: "Phía Đông" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 5-year-old in Xưởng Thước Đo picks the bigger animal, then lines the teddies up from smallest to biggest", async ({ page }) => {
  await restoreChild(page, "Na", 5, ["rung-cong-tru", "bai-hinh-khoi", "cho-dong-ho"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Xưởng Thước Đo/ }).click();
  await listenToStory(page, "Xưởng Thước Đo", /Hải Ly Thợ Mộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "con voi" }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "gấu bông cỡ 1" }).click();
  await page.getByRole("button", { name: "gấu bông cỡ 3" }).click();
  await expect(page.getByRole("button", { name: "gấu bông cỡ 3" })).not.toHaveAttribute("data-rank");
  await page.getByRole("button", { name: "gấu bông cỡ 2" }).click();
  await page.getByRole("button", { name: "gấu bông cỡ 3" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 9-year-old in Xưởng Thước Đo reads a fraction, shades 3/4 of a cake — two slices are not enough — then colours a rectangle of 6 squares", async ({ page }) => {
  await restoreChild(page, "Vy", 9, ["rung-cong-tru", "bai-hinh-khoi", "nui-nhan-chia", "cho-dong-ho"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Xưởng Thước Đo/ }).click();
  await listenToStory(page, "Xưởng Thước Đo", /Hải Ly Thợ Mộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "1/3" }).click();
  await page.getByRole("button", { name: "Phần 1", exact: true }).click();
  await page.getByRole("button", { name: "Phần 2", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByText("Đã tô 2 / 4 phần")).toBeVisible();
  await page.getByRole("button", { name: "Phần 3", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  // Lưới diện tích: 5 ô chưa đủ; thêm ô thứ 6 thành hình 2 × 3.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const grid = page.getByRole("group", { name: "Lưới ô vuông" });
  for (const [r, c] of [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2]]) await grid.getByRole("button", { name: `Hàng ${r}, cột ${c}`, exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Diện tích: 5 ô vuông" })).toBeVisible();
  await grid.getByRole("button", { name: "Hàng 2, cột 3", exact: true }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 7-year-old in Xưởng Thước Đo picks the unit, reads a pencil off the ruler, then balances a 7 kg watermelon", async ({ page }) => {
  await restoreChild(page, "Su", 7, ["rung-cong-tru", "bai-hinh-khoi", "nui-nhan-chia", "cho-dong-ho"]);
  await page.getByRole("button", { name: /Đảo Số Học/ }).click();
  await page.getByRole("button", { name: /Xưởng Thước Đo/ }).click();
  await listenToStory(page, "Xưởng Thước Đo", /Hải Ly Thợ Mộc Hộ Vệ/);
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "cm", exact: true }).click();
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await expect(page.getByRole("img", { name: "Thước kẻ: bút chì đặt từ vạch 0 đến vạch 6" })).toBeVisible();
  await page.getByRole("button", { name: "7", exact: true }).click();
  await page.getByRole("button", { name: "6", exact: true }).click();
  // Cân đĩa: 5 kg chưa đủ — cân nghiêng về quả dưa; thêm 2 kg thì thăng bằng.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  const tray = page.getByRole("group", { name: "Quả cân" });
  await tray.getByRole("button", { name: "Quả cân 5 kg" }).click();
  await page.getByRole("button", { name: "Thả cân" }).click();
  await expect(page.locator(".lab-result")).toHaveText(/Bên vật nặng hơn/);
  await tray.getByRole("button", { name: "Quả cân 2 kg" }).click();
  await page.getByRole("button", { name: "Thả cân" }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 5-year-old in Vườn Cơ Thể plays “touch your nose” on a picture of a child", async ({ page }) => {
  await restoreChild(page, "Bi", 5, []);
  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Vườn Cơ Thể/ }).click();
  await listenToStory(page, "Vườn Cơ Thể");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await answerUntil(page, () => next.isVisible());
  while (await next.isVisible()) await next.click();
  const kid = page.getByRole("group", { name: "Hình bạn nhỏ" });
  // Bộ phận đôi (hai tai) có tâm khung ở giữa mặt: bấm vào một bên.
  const part = (name: string) => kid.getByRole("button", { name }).locator(":scope > *").first();
  await expect(page.locator(".bm-ask strong")).toHaveText("cái mũi");
  await part("cái tai").click();
  await expect(page.locator(".bm-ask strong")).toHaveText("cái mũi");
  await part("cái mũi").click();
  await expect(page.locator(".bm-ask strong")).toHaveText("cái tai");
  await part("cái tai").click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("a 4-year-old on Phố An Toàn finds the dangerous things at home, hears why, then walks to school on the pavement", async ({ page }) => {
  await restoreChild(page, "Na", 4, ["vuon-co-the"]);
  await page.getByRole("button", { name: /Đảo Cuộc Sống/ }).click();
  await page.getByRole("button", { name: /Phố An Toàn/ }).click();
  await listenToStory(page, "Phố An Toàn");
  await page.getByRole("button", { name: "Khám phá" }).click();
  const next = page.getByRole("button", { name: /^Tiếp ▶/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  // Câu thử thứ nhất: đèn đỏ thì dừng lại.
  await answerUntil(page, () => next.isVisible());
  while (await next.isVisible()) await next.click();
  await expect(page.getByTestId("hazard-scene")).toBeVisible();
  await page.getByRole("button", { name: /con dao/ }).click();
  await expect(page.getByText("Dao sắc làm đứt tay — để người lớn dùng.")).toBeVisible();
  await page.getByRole("button", { name: /ổ cắm điện/ }).click();
  // Đường an toàn: bước xuống lòng đường thì bị nhắc; đi vỉa hè → vạch kẻ → vỉa hè thì tới trường.
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  await page.getByRole("button", { name: "Hàng 2, cột 1: lòng đường" }).click();
  await expect(page.getByText(/lòng đường nhiều xe lắm/)).toBeVisible();
  for (const name of ["Hàng 1, cột 2: vỉa hè", "Hàng 2, cột 2: vạch kẻ đường", "Hàng 3, cột 2: vỉa hè", /Hàng 3, cột 3: vỉa hè — Đích đến/]) await page.getByRole("button", { name }).click();
  await expect(page.getByRole("heading", { name: "Khám phá xong!" })).toBeVisible();
});

test("the child opens the home island, gets the welcome gift and places it in the garden", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Thêm nhà thám hiểm/ }).click();
  await page.getByRole("textbox", { name: "Nhập tên" }).fill("Bin");
  await page.getByRole("button", { name: /Tiếp/ }).click();
  await page.getByRole("button", { name: "7 tuổi" }).click();
  await page.getByRole("button", { name: "Cú Mèo" }).click();
  await page.getByRole("button", { name: /Bắt đầu phiêu lưu/ }).click();
  await page.getByRole("button", { name: /Bỏ qua/ }).click();

  await page.getByRole("button", { name: /Đảo Nhà Của Em/ }).click();
  await page.getByRole("button", { name: "Tiếp" }).click();
  await page.getByRole("button", { name: "Tiếp" }).click();
  await page.getByRole("button", { name: "Nhận quà" }).click();

  await page.getByRole("button", { name: /Vào Vườn/ }).click();
  await page.getByRole("button", { name: /Trang trí/ }).click();
  await page.getByRole("button", { name: "Đèn lồng, Có 1 trong kho" }).click();
  await page.getByRole("button", { name: "Chỗ đặt 3" }).click();
  await expect(page.getByRole("button", { name: "Đèn lồng (chỗ 3)" })).toBeVisible();

  // Còn nguyên sau khi tải lại (IndexedDB). Chờ bản ghi xuống đĩa trước khi tải lại.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const q = indexedDB.open("quan-dao-tri-thuc");
            q.onsuccess = () => {
              const r = q.result.transaction("profiles").objectStore("profiles").getAll();
              r.onsuccess = () => resolve(JSON.stringify(r.result.map((p: { home?: unknown }) => p.home)));
            };
          }),
      ),
    )
    .toContain("den-long");
  await page.reload();
  await page.getByRole("button", { name: /Bin/ }).click();
  await page.getByRole("button", { name: /Đảo Nhà Của Em/ }).click();
  await expect(page.getByRole("button", { name: /Vào Vườn · 1 món/ })).toBeVisible();
});

test("a teacher adds the class, starts a question set from a sample, assigns it, and a student is led to it", async ({ page }) => {
  await page.goto("/#/parent");
  const gate = await page.getByText(/Để vào, hãy tính/).textContent();
  const [, a, b] = gate!.match(/(\d+) × (\d+)/)!;
  await page.getByLabel(/Để vào, hãy tính/).fill(String(Number(a) * Number(b)));
  await page.getByRole("button", { name: "Vào" }).click();
  await page.getByRole("button", { name: /Tôi là giáo viên/ }).click();

  await page.getByLabel("Tên học sinh, mỗi dòng một bạn").fill("1. Trần Bình\n2. Nguyễn An");
  await page.getByRole("button", { name: "Thêm 2 học sinh" }).click();
  await expect(page.getByRole("table", { name: "Tổng quan lớp" })).toBeVisible();

  await page.getByRole("tab", { name: /Soạn bài/ }).click();
  await page.getByRole("button", { name: /Dùng bộ mẫu “Thế giới quanh em”/ }).click();
  await expect(page.getByText(/đang mở trên Đảo Của Em với 39 câu/)).toBeVisible();

  await page.getByRole("tab", { name: /Lớp học/ }).click();
  await page.getByLabel(/Giao cho cả lớp:/).selectOption({ label: "Thế giới quanh em" });
  await page.getByRole("button", { name: "Giao cho cả lớp" }).click();
  await expect(page.getByText(/Đã giao cho 2 bạn/)).toBeVisible();

  await page.goto("/#/");
  await page.getByRole("button", { name: /Nguyễn An/ }).click();
  await expect(page.getByText(/Có bài được giao nè: Thế giới quanh em/)).toBeVisible();
});
