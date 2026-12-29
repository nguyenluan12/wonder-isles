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
- **5 đảo, 25 vùng:**
  - **Đảo Số Học (Toán):** Rừng Cộng Trừ, Bãi Hình Khối (hình phẳng, khối, góc, tìm quy luật), Núi Nhân Chia, Chợ Đồng Hồ (so sánh số, xem giờ, tiền Việt Nam), Xưởng Thước Đo (so sánh to–nhỏ, đọc thước, đổi đơn vị, phân số, chu vi – diện tích). Câu hỏi sinh tự động, không giới hạn.
  - **Đảo Chữ Việt:** Làng Chữ Cái, Phố Từ Ngữ, Vườn Vần, Thư Viện Truyện, Sân Đình Câu Đố (745 câu).
  - **Đảo Ngôn Từ (Tiếng Anh):** Chợ Cảng, Vườn Thú, Nhà Của Em, Góc Truyện Tranh, Lớp Học Vui (709 câu).
  - **Đảo Năng Lượng (Khoa học):** Hồ Chìm Nổi, Thung Lũng Nam Châm, Xưởng Ánh Sáng, Đồi Âm Thanh, Vườn Nhiệt Độ (630 câu).
  - **Đảo Cuộc Sống (Tự nhiên & Xã hội, kỹ năng an toàn):** Vườn Cơ Thể, Phố An Toàn, Rừng Thiên Nhiên, Làng Của Em, Nhà Cây Bạn Bè — cảm xúc & ứng xử (649 câu).
- **Đảo Của Em:** do bố mẹ hoặc thầy cô tự soạn câu hỏi trong Xưởng câu hỏi — 40 dạng câu (trắc nghiệm, đúng/sai, điền số, sắp xếp, nối cặp, xếp nhóm, đọc thước, đọc nhiệt kế, tìm quy luật, chỉnh đồng hồ, trả tiền, chạm để đếm, tô chữ, tia số, ghép chữ, tô phân số, chọn hết, cân đĩa, ghép hình, đường an toàn, bảng số, cơ thể em, thí nghiệm, đặt đồ vật, đặt dấu thanh, biểu đồ tranh, lưới diện tích, bóng nắng, bản đồ, xem lịch, chia đều, xếp lớn nhỏ, tìm điểm khác, lập trình đường đi, tìm chữ, khung mười, vẽ theo mẫu, đặt dấu câu, vỗ tay theo tiếng, tô màu theo lời), dán nhiều câu một lúc, tạo nhanh đề Toán, chép từ ngân hàng câu, in phiếu bài tập.
- **3 dải tuổi:** Mầm 4–5 (không cần biết đọc, có giọng đọc), Chồi 6–7, Tán 8–11. Sau khi tạo hồ sơ có bài "Kiểm tra hành trang" để xếp trình độ.
- **Mỗi vùng có các bước:** Khám phá (dạy) → Luyện tập ×3 → Thử thách Hộ Vệ (mỗi vùng một Hộ Vệ vẽ riêng, có đòn đánh). Độ khó tự điều chỉnh, có gợi ý 3 bậc, Sương Mù Lãng Quên nhắc ôn tập.
- **49 kiểu chơi:** chọn đáp án, bàn phím số, ghép cặp, xếp thứ tự, nghe-chọn, phân loại, lật thẻ, nối số, tìm chỗ nguy hiểm, đọc thước kẻ, đọc nhiệt kế, tìm quy luật, chỉnh đồng hồ, trả tiền, chạm để đếm, tô chữ, tia số, ghép chữ, tô phân số, chọn hết, cân đĩa, ghép hình, đường an toàn, bảng số, cơ thể em, đặt đồ vật, đặt dấu thanh, biểu đồ tranh, lưới diện tích, bản đồ phương hướng, xem lịch, chia đều, xếp theo thứ tự lớn nhỏ, tìm điểm khác nhau, lập trình đường đi, tìm chữ, khung mười, vẽ theo mẫu, đặt dấu câu, vỗ tay theo tiếng, tô màu theo lời và 8 phòng thí nghiệm (chìm nổi, nam châm, đèn pin, âm thanh, mạch điện, tan chảy, bóng nắng).
- **Thú đồng hành:** 7 loài, nở từ trứng, tiến hóa theo số sao. "Thở cùng thú": bài hít thở chậm để bình tĩnh (ở Nhà Cây Bạn Bè, trong nhà, trước khi ngủ; thú cũng rủ bé thở khi bé sai liền mấy câu).
- **Ngôi Nhà Trên Đảo:** đi lại trong nhà như Avatar, mua đồ bằng vỏ sò, trang trí phòng, bộ sưu tập, vườn, ao cá, xe.
- **Phần thưởng lành mạnh:** sao, vỏ sò (có sổ cái), huy hiệu. Không có hộp quà ngẫu nhiên hay chuỗi ngày gây áp lực.
- **Khu người lớn** (vào bằng một phép nhân, chọn vai trò):
  - **Phụ huynh:** báo cáo thành thạo theo đảo, lỗi hay gặp kèm mẹo ở nhà, thời gian chơi 7 ngày, giới hạn phút mỗi ngày, in báo cáo, đồng bộ nhiều máy qua tài khoản.
  - **Giáo viên:** lớp học trên một máy hoặc qua mạng (mã lớp), bảng kết quả, giao bài, soạn và chia sẻ bộ đề.
- **Chơi offline:** cài được như app (PWA); đồng bộ Supabase là tùy chọn.

## Triển khai
- **CI** (`.github/workflows/ci.yml`): mỗi lần đẩy code chạy typecheck, unit test, build và E2E.
- **GitHub Pages** (`.github/workflows/pages.yml`, bấm tay):
  1. Settings → Pages → Source = **GitHub Actions**.
  2. (Tùy chọn, để đồng bộ) Settings → Secrets and variables → Actions → **Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Thêm địa chỉ Pages vào Redirect URLs của Supabase.
  3. Actions → **Deploy to GitHub Pages** → Run workflow.

## Thêm nội dung
- **Môn hoặc vùng mới:** khai báo trong `src/subjects/<môn>/index.ts`, câu hỏi để trong `items.json`, bài Khám phá trong `lessons.json`. Lệnh `npm run validate:content` kiểm tra toàn bộ nội dung.
- **Kiểu chơi mới:** thêm plugin trong `src/minigames/`.
- **Đồ họa:** khóa tài nguyên trong `src/assets/theme.ts` → `npm run art` sinh SVG (Fluent Emoji + hình vẽ tay trong `custom-art.ts`).

Chi tiết kiến trúc ở `CLAUDE.md`. Trạng thái và lộ trình ở `docs/HANDOFF.md`. Thiết kế ban đầu ở `docs/superpowers/specs/`.
