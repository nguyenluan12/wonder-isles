import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Đăng nhập thật với Supabase trên hai "máy" (hai trình duyệt riêng): giáo viên thêm học sinh ở máy A, đăng nhập
 * máy B thấy cả lớp. Chỉ chạy với QDTT_IT=1 và tài khoản thử trong .env.local (QDTT_IT_EMAIL / QDTT_IT_PASSWORD):
 *   npm run test:supabase
 * Hồ sơ thử (tên bắt đầu bằng "Thử E2E") bị xóa khỏi máy chủ sau khi chạy.
 */
function envFile(): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split("\n")
        .filter((l) => l.includes("="))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
    );
  } catch {
    return {};
  }
}
const env = envFile();
const email = process.env.QDTT_IT_EMAIL ?? env.QDTT_IT_EMAIL;
const password = process.env.QDTT_IT_PASSWORD ?? env.QDTT_IT_PASSWORD;
const PREFIX = "Thử E2E";

test.skip(process.env.QDTT_IT !== "1" || !email || !password || !env.VITE_SUPABASE_URL, "Cần QDTT_IT=1 và tài khoản thử");
test.describe.configure({ mode: "serial" });

async function enterTeacher(page: Page) {
  await page.goto("/#/parent");
  const gate = await page.getByText(/Để vào, hãy tính/).textContent();
  const [, a, b] = gate!.match(/(\d+) × (\d+)/)!;
  await page.getByLabel(/Để vào, hãy tính/).fill(String(Number(a) * Number(b)));
  await page.getByRole("button", { name: "Vào" }).click();
  await page.getByRole("button", { name: /Tôi là giáo viên/ }).click();
}

async function signIn(page: Page) {
  await page.getByRole("tab", { name: /Tài khoản/ }).click();
  await page.getByRole("tab", { name: "Tôi đã có tài khoản" }).or(page.getByRole("button", { name: "Tôi đã có tài khoản" })).first().click();
  await page.getByLabel("Email", { exact: true }).fill(email!);
  await page.getByLabel("Mật khẩu (ít nhất 6 ký tự)", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByText(`Đã đăng nhập: ${email}`)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Đã đồng bộ lúc/)).toBeVisible({ timeout: 30_000 });
}

async function device(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}

test.afterAll(async () => {
  const client = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await client.auth.signInWithPassword({ email: email!, password: password! });
  const { data } = await client.from("profiles").select("id, data");
  const ids = (data ?? []).filter((r) => String((r.data as { name?: string }).name ?? "").startsWith(PREFIX)).map((r) => r.id as string);
  if (ids.length) await client.from("profiles").delete().in("id", ids);
  // Lớp thử (bảng có thể chưa có nếu chưa chạy 0002_classes.sql — bỏ qua lỗi).
  await client.from("classes").delete().like("name", `${PREFIX}%`);
  await client.auth.signOut();
});

test("a teacher signs in on two devices and the class follows", async ({ browser }) => {
  test.setTimeout(120_000);
  const name = `${PREFIX} ${Date.now() % 100000}`;

  const a = await device(browser);
  await enterTeacher(a.page);
  await a.page.getByLabel("Tên học sinh, mỗi dòng một bạn").fill(name);
  await a.page.getByRole("button", { name: "Thêm 1 học sinh" }).click();
  await signIn(a.page);
  await a.page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(a.page.getByText(/Đã đồng bộ lúc/)).toBeVisible({ timeout: 30_000 });

  const b = await device(browser);
  await enterTeacher(b.page);
  await signIn(b.page);
  await b.page.getByRole("tab", { name: /Lớp học/ }).click();
  await expect(b.page.getByRole("table", { name: "Tổng quan lớp" }).getByText(name)).toBeVisible({ timeout: 30_000 });

  await a.ctx.close();
  await b.ctx.close();
});

test("a child at home joins the teacher's online class by code, without an account", async ({ browser }) => {
  test.setTimeout(120_000);
  const className = `${PREFIX} lớp ${Date.now() % 100000}`;
  const child = `${PREFIX} bé ${Date.now() % 100000}`;

  // Máy A: giáo viên đăng nhập, tạo lớp.
  const a = await device(browser);
  await enterTeacher(a.page);
  await signIn(a.page);
  await a.page.getByRole("tab", { name: /Lớp học/ }).click();
  const online = a.page.getByRole("region", { name: "Lớp học trên mạng" });
  await online.getByLabel("Tên lớp mới").fill(className);
  await online.getByRole("button", { name: "Tạo lớp" }).click();
  const made = online.getByText(/^Mã lớp: /).or(online.getByText(/chưa bật lớp học/));
  await expect(made).toBeVisible({ timeout: 20_000 });
  test.skip(!(await online.getByText(/^Mã lớp: /).isVisible()), "Máy chủ chưa chạy supabase/migrations/0002_classes.sql");
  const code = (await online.getByText(/^Mã lớp: /).textContent())!.replace("Mã lớp: ", "").trim();

  // Máy B: không đăng nhập; thêm bé rồi nhập mã lớp ở Bài tập.
  const b = await device(browser);
  await enterTeacher(b.page);
  await b.page.getByLabel("Tên học sinh, mỗi dòng một bạn").fill(child);
  await b.page.getByRole("button", { name: "Thêm 1 học sinh" }).click();
  await b.page.getByRole("table", { name: "Tổng quan lớp" }).getByRole("button", { name: child }).click();
  await b.page.getByRole("tab", { name: "Bài tập" }).click();
  await b.page.getByLabel("Mã lớp (6 ký tự)").fill(code.toLowerCase());
  await b.page.getByRole("button", { name: "Vào lớp" }).click();
  await expect(b.page.getByText(`Bé đang ở lớp ${className} (mã ${code}).`)).toBeVisible({ timeout: 20_000 });

  // Máy A thấy bé.
  await online.getByRole("button", { name: "Tải lại kết quả" }).click();
  await expect(online.getByRole("table", { name: "Tổng quan lớp" }).getByText(child)).toBeVisible({ timeout: 20_000 });

  await a.ctx.close();
  await b.ctx.close();
});
