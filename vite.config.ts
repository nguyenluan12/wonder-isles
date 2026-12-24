import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { buildServiceWorker, cacheVersion } from "./src/pwa/swSource.ts";

/** Sinh sw.js với danh sách file của bản build để chơi offline. */
function serviceWorker(): Plugin {
  return {
    name: "qdtt-service-worker",
    apply: "build",
    generateBundle(_options, bundle) {
      // File trong public/ không nằm trong bundle — thêm thủ công.
      const files = [...Object.keys(bundle), "icon.svg", "manifest.webmanifest"];
      this.emitFile({ type: "asset", fileName: "sw.js", source: buildServiceWorker(files, cacheVersion(files)) });
    },
  };
}

export default defineConfig({
  // Đường dẫn tương đối: chạy được ở thư mục con và trong Capacitor sau này.
  base: "./",
  plugins: [react(), serviceWorker()],
  // Tách gói chính thành các chunk tĩnh tải song song (modulepreload): thư viện, hình SVG, bài Khám phá, code game.
  // Lợi ích chính: cập nhật code thì máy đã tải trước không phải tải lại hình + thư viện (tên file theo nội dung).
  // Supabase vẫn là chunk động riêng, chỉ tải khi có cấu hình đồng bộ — nhóm "vendor" liệt kê đích danh thư viện
  // để không kéo Supabase vào gói tải ngay.
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "art", test: /art\.generated/ },
            { name: "content", test: /src[\\/]subjects[\\/].*lessons\.json$/ },
            // Ngân hàng câu (items.json) không vào nhóm nào: mỗi môn thành một chunk động (`content/bank.ts`), không modulepreload.
            {
              name: "vendor",
              test: /node_modules[\\/](react|react-dom|react-router|scheduler|motion|motion-dom|motion-utils|framer-motion|zod|dexie|i18next|react-i18next|zustand)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
