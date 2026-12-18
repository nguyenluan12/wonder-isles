# Đồng bộ Supabase — ĐÃ CÀI ĐẶT (2026-12-17)

## Trạng thái
- Project: `https://haazvpgrsqffbvmjqrqn.supabase.co`. Biến môi trường nằm trong `.env.local` (không commit; mẫu ở `.env.example`).
- Schema đã được áp dụng lên database: `supabase/migrations/0001_init.sql` (5 bảng `profiles`, `progress`, `settings`, `playtime`, `custom_questions`; RLS `owner = auth.uid()`). Đã kiểm tra bằng thao tác chỉ đọc: khách chưa đăng nhập không đọc được dòng nào, ghi thì bị chặn (42501).
- **Mật khẩu database không được lưu ở đâu trong repo.** Muốn chạy migration mới thì hỏi chủ dự án, hoặc dùng Supabase SQL Editor.
- **Chưa kiểm tra đăng nhập thật:** cần một tài khoản phụ huynh thử. Cách tạo: trong app vào Góc phụ huynh → ☁️ Đồng bộ → Tạo tài khoản, rồi xác nhận email. Sau đó chạy:
  `QDTT_IT_EMAIL=... QDTT_IT_PASSWORD=... npx vitest run src/platform/remote/supabase.integration.test.ts`

## Kiến trúc
- `platform/storage/syncedRepo.ts` (`SyncedRepo implements ProgressRepo`): bọc kho cục bộ.
  - Mỗi lần ghi đánh dấu một khóa "bẩn" (`profile:id`, `progress:id`, `settings:id`, `playtime:id:date`, `custom`, `delete:id`), lưu trong localStorage.
  - `sync(remote)` gồm hai bước:
    - **pull:** gộp dữ liệu máy chủ về máy. Khóa còn bẩn thì bản trên máy thắng; tiến trình gộp bằng `state/merge.ts` (giao hoán, không mất thành tích); hồ sơ đã bị xóa ở máy khác thì xóa theo; thời gian chơi của các máy khác lưu riêng rồi cộng vào khi đọc.
    - **push:** đẩy các khóa bẩn lên theo thứ tự ưu tiên.
- `platform/remote/supabaseRemote.ts`: các truy vấn bảng. `memoryRemote.ts`: máy chủ giả dùng cho test.
- `platform/remote/syncService.ts`: `createSupabaseSync` (tải `@supabase/supabase-js` khi cần).
  - Đăng nhập bằng email + mật khẩu.
  - Lần đầu một tài khoản đăng nhập trên thiết bị: `markAllDirty()` để đẩy toàn bộ dữ liệu sẵn có lên.
  - Tự đồng bộ khi: mở app, sau mỗi lần ghi (debounce 3 giây), khi có mạng trở lại, khi quay lại tab, và định kỳ 2 phút một lần.
- Store: `sync` (trạng thái), `attachSync`, `signInParent/signUpParent/signOutParent/syncNow`, `reloadFromRepo` (gọi khi dữ liệu máy chủ được gộp vào). Kết nối trong `main.tsx`.
- Giao diện: `shell/screens/SyncPanel.tsx` (tab "☁️ Đồng bộ" trong Góc phụ huynh).

## Cấu hình Supabase cần chủ dự án kiểm tra (Dashboard → Authentication)
- **Email confirmations** đang bật mặc định: sau khi tạo tài khoản phải bấm link trong email trước khi đăng nhập.
- **Site URL / Redirect URLs:** link xác nhận sẽ trỏ về Site URL. Nên đặt địa chỉ web thật của game (khi chạy dev: `http://localhost:5173`). App không cần đọc gì từ link, chỉ cần tài khoản được xác nhận.

## Giới hạn đã biết / việc sau
- `pull()` đọc tối đa 1000 dòng mỗi bảng (giới hạn mặc định của PostgREST). Khi bảng `playtime` lớn sẽ cần phân trang hoặc chỉ lấy 60 ngày gần nhất.
- Hồ sơ, cài đặt và bộ câu hỏi giải quyết xung đột theo quy tắc "bẩn thì bản trên máy thắng". Nếu hai máy cùng sửa offline thì máy đồng bộ sau thắng.
- Mốc C — lớp học trên mạng: ĐÃ VIẾT CODE (2026-12-18), xem mục dưới.

## Lớp học trên mạng (`supabase/migrations/0002_classes.sql`)
- **CẦN CHỦ DỰ ÁN CHẠY MỘT LẦN:** Supabase Dashboard → SQL Editor → dán toàn bộ `0002_classes.sql` → Run. Chạy lại không sao (idempotent). Chưa chạy thì app báo "Máy chủ chưa bật lớp học trên mạng" (giáo viên) / "chưa sẵn sàng" (phụ huynh), không vỡ gì; `classes.integration.test.ts` tự bỏ qua.
- Đã thử migration trên Postgres 14 cục bộ (giả lập `auth.uid()`, vai trò `anon`/`authenticated`): chạy được, chạy lại được; RLS chặn người lạ đọc lớp/thành viên, giáo viên khác không đọc/sửa/xóa được, không ai chèn thẳng `class_members`, bí mật sai không gửi báo cáo/không chiếm chỗ, xóa lớp xóa theo thành viên.
- Thiết kế: giáo viên (đăng nhập) sở hữu `classes` (mã 6 ký tự không có I/O/0/1, bài giao `assignment` jsonb). Máy của bé **không cần tài khoản**: tạo `memberId` + bí mật 32 ký tự (lưu ở `ProfileSettings.classLink`), gọi RPC `join_class` / `report_to_class` / `leave_class` (security definer, so khớp sha256 của bí mật).
- Báo cáo gửi lên (`MemberReport`, `state/classSync.ts`): tuổi, dải, loài thú, 7 ngày thời gian, `nodes/skills/errorTags/questions`, bài đang giao. Không gửi vỏ sò, nhà, sổ cái, cài đặt khác.
- Khi gửi: sau mỗi bài học/lượt chơi và khi chọn hồ sơ (`reportClass`, lỗi mạng thì bỏ qua). Phản hồi mang bài cô giao: chỉ áp khi bài **mới** (khác lần nhận trước) để phụ huynh vẫn tự đổi được. Cô xóa bé khỏi lớp → máy bé quên lớp.
- Giao diện: giáo viên → Lớp học → "Lớp học trên mạng" (`adult/OnlineClasses.tsx`, dùng chung `ClassResults` với lớp trên máy); phụ huynh → Bài tập → "Lớp học của bé" (`adult/ClassJoinBox.tsx`).
- **Tham quan nhà bạn cùng lớp** (thay cho bậc "kết bạn" của `docs/next/ban-be.md`, an toàn hơn vì chỉ trong lớp do thầy cô quản lý): cô bật `classes.visits`; phụ huynh tích "Cho bạn cùng lớp tham quan nhà của bé" (`classLink.shareHome`) → `report_to_class(..., p_home)` gửi kèm `homeSnapshot` (biệt danh ghép sẵn, không tên/tuổi/kết quả); `class_homes(member, secret)` trả nhà các bạn khác (khóa `md5(id)`). Máy bé kiểm bằng `parseSnapshot` (biệt danh đúng dạng, chỉ phòng/món/sơn/xe có thật, đặt đúng chỗ). Bé xem ở khu nhà: thẻ "Nhà các bạn cùng lớp" (`components/home/ClassHomesCard.tsx`), chỉ xem, không chat/tặng đồ.
- **Bộ đề cho lớp:** cột `classes.sets` (mảng câu hỏi, < 500 KB). Giáo viên tích chọn bộ đề (≥ 6 câu) → "Lưu bộ đề cho lớp" (lớp giữ bản chụp; sửa bộ đề thì hiện nhắc "đã sửa, bấm Lưu"). `join_class`/`report_to_class` trả `sets`; máy bé kiểm bằng `parseSharedQuestions` rồi lưu vào `classLink.sets`. "Đảo Của Em" = câu trên máy + bộ đề lớp của **bé đang chọn** (`refreshCustomIsland` trong store) — không trộn vào `customQuestions` nên không đồng bộ vào tài khoản phụ huynh. Bộ đề lớp có thể được giao như vùng thường (nhóm "Bộ đề của lớp").
