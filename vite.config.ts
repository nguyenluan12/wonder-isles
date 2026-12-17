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
  // Gói chính gồm nội dung câu hỏi + ~200 kB hình SVG (~310 kB gzip) — chấp nhận được cho app chơi offline.
  // Supabase được tách riêng và chỉ tải khi có cấu hình đồng bộ.
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
