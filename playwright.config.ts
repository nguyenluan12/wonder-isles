import { defineConfig, devices } from "@playwright/test";

const PORT = 5199;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  // Trên CI: thử lại 1 lần (máy CI chậm hơn, test có hẹn giờ đôi khi chập chờn) và báo lỗi thành annotation của GitHub
  // (xem được công khai, không cần đăng nhập để tải log).
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    // E2E_PREVIEW=1: chạy trên bản build thật (dist/, cần `vite build` trước) — bắt lỗi chỉ có ở bản build.
    command: process.env.E2E_PREVIEW ? `npx vite preview --port ${PORT} --strictPort` : `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
