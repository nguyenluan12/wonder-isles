# 🏝️ Quần Đảo Tri Thức

Game giáo dục cho trẻ 4–11 tuổi. Trẻ cùng thú đồng hành chinh phục quần đảo các môn học: thắp sáng Hải Đăng, xua tan Sương Mù Lãng Quên (cơ chế ôn tập ngắt quãng) và không bao giờ "thua". Chạy trên trình duyệt, ưu tiên màn hình cảm ứng, cài được như app và chơi offline.

## Chạy thử
```bash
npm install
npm run dev        # http://localhost:5173
npm run verify     # typecheck + unit test + E2E (Playwright)
npm run build      # bản build PWA trong dist/
```
Lần đầu chạy E2E cần cài trình duyệt cho Playwright: `npx playwright install chromium`.

## Có gì trong game
- **3 đảo × 3 vùng:**
  - **Toán:** cộng trừ, hình khối, nhân chia — câu hỏi sinh tự động, không giới hạn.
  - **Tiếng Anh:** chợ, con vật, đồ vật trong nhà.
  - **Vật Lý:** chìm nổi, nam châm, ánh sáng.
- **Đảo Của Em:** do bố mẹ hoặc thầy cô tự soạn câu hỏi trong Xưởng câu hỏi.
- **3 dải tuổi:** Mầm 4–6 (không cần biết đọc, có giọng đọc), Chồi 6–8, Tán 8–11. Sau khi tạo hồ sơ có bài "Kiểm tra hành trang" để xếp trình độ.
- **Mỗi vùng có các bước:** Khám phá (dạy) → Luyện tập ×3 → Thử thách Hộ Vệ. Độ khó tự điều chỉnh, có gợi ý 3 bậc.
- **7 kiểu chơi:** chọn đáp án, bàn phím số, ghép cặp, xếp câu, nghe-chọn, thí nghiệm chìm nổi, phân loại.
- **Phần thưởng lành mạnh:**
  - Sao, vỏ sò.
  - Thú đồng hành tiến hóa.
  - Phụ kiện, khu nhà trang trí, bộ sưu tập huy hiệu.
  - Không có hộp quà ngẫu nhiên hay chuỗi ngày gây áp lực.
- **Góc phụ huynh** (vào bằng một phép nhân):
  - Mức thành thạo từng kỹ năng, lỗi hay gặp.
  - Biểu đồ thời gian chơi 7 ngày, giới hạn phút mỗi ngày.
  - Đổi dải học, Xưởng câu hỏi (xuất/nhập file JSON).

## Thêm nội dung
- **Môn hoặc vùng mới:** khai báo trong `src/subjects/<môn>/index.ts`, câu hỏi để trong `items.json`, bài Khám phá trong `lessons.json`. Lệnh `npm run validate:content` kiểm tra toàn bộ nội dung.
- **Kiểu chơi mới:** thêm plugin trong `src/minigames/`.
- **Đồ họa:** hiện dùng emoji tạm. Thay bằng hình thật trong `src/assets/theme.ts`.

Chi tiết kiến trúc ở `CLAUDE.md`. Trạng thái và lộ trình ở `docs/HANDOFF.md`. Thiết kế ban đầu ở `docs/superpowers/specs/`.
