# Kế hoạch: đóng gói app (Capacitor) — mốc C

Đã chuẩn bị sẵn: `base: "./"` trong Vite, HashRouter, chạy offline, giọng đọc và lưu trữ nằm sau interface (`platform/audio.ts`, `ProgressRepo`).

## Các bước
1. `npm i @capacitor/core && npm i -D @capacitor/cli`, rồi `npx cap init "Quần Đảo Tri Thức" vn.quandaotrithuc.app --web-dir dist`.
2. `npm i @capacitor/android @capacitor/ios`, `npx cap add android`, `npx cap add ios`. Mỗi lần build: `npm run build && npx cap sync`.
3. **Service worker:** không đăng ký trong app native. Trong `main.tsx`, thêm điều kiện `!Capacitor.isNativePlatform()`.
4. **Giọng đọc:** WebView Android thường không có Web Speech. Cài `@capacitor-community/text-to-speech`, rồi trong `platform/audio.ts` chọn cách đọc theo nền tảng (giữ nguyên chữ ký `canSpeak` / `speak` / `stopSpeaking`).
5. **Font chữ:** đóng gói font Baloo 2 cục bộ (`@fontsource/baloo-2`, import trong `main.tsx`), bỏ link Google Fonts trong `index.html`.
6. **Icon và splash:** từ `public/icon.svg`, xuất PNG 1024×1024 rồi chạy `npx @capacitor/assets generate`.
7. **Hướng màn hình:** cho xoay tự do. Giao diện đã kiểm tra ở 820×1180 (tablet) và desktop. Nên kiểm thêm điện thoại 390×844 bằng Playwright (thêm project `phone` trong `playwright.config.ts`).
8. **Cửa hàng ứng dụng:** app dành cho trẻ em cần khai báo Families Policy (Google Play) / Kids Category (App Store). App không có quảng cáo, không thu thập dữ liệu ngoài máy (cho đến khi bật đồng bộ).
