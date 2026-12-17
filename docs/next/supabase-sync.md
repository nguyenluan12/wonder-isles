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
- Mốc C: giáo viên/lớp học, gồm bảng `classes`, `class_members`, `assignments` và RLS dựa trên `class_members`.
