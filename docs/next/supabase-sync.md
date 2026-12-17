# Thiết kế: tài khoản phụ huynh + đồng bộ (Supabase)

Trạng thái: **chưa làm, đang chờ chủ dự án** tạo project Supabase và cung cấp `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (ghi vào `.env.local`, không commit).

## Nguyên tắc
- **Chạy offline trước:** IndexedDB vẫn là nguồn chính. Máy chủ chỉ để sao lưu và đồng bộ giữa các thiết bị. Không có biến môi trường thì app chạy như hiện tại.
- **Không có tài khoản cho trẻ:** chỉ phụ huynh (hoặc giáo viên) đăng nhập bằng email OTP. Hồ sơ trẻ chỉ có tên gọi và tuổi, không thu thập thêm thông tin cá nhân.
- **Không đổi interface `ProgressRepo`:** thêm `SyncedRepo implements ProgressRepo` bọc `DexieRepo`. Mọi thứ phía trên (store, UI) giữ nguyên.

## Schema (SQL)
```sql
create table profiles  (id uuid primary key, owner uuid not null references auth.users, data jsonb not null, updated_at timestamptz not null default now());
create table progress  (profile_id uuid primary key references profiles on delete cascade, owner uuid not null, data jsonb not null, updated_at timestamptz not null default now());
create table settings  (profile_id uuid primary key references profiles on delete cascade, owner uuid not null, data jsonb not null, updated_at timestamptz not null default now());
-- Mỗi thiết bị một dòng/ngày để cộng dồn đúng khi chơi trên nhiều máy.
create table playtime  (profile_id uuid references profiles on delete cascade, date text, device_id text, owner uuid not null, seconds int not null, primary key (profile_id, date, device_id));
create table custom_questions (id text primary key, owner uuid not null, prompt text not null, answers jsonb not null, position int not null);

alter table profiles enable row level security;  -- lặp lại cho mọi bảng
create policy "owner" on profiles for all using (owner = auth.uid()) with check (owner = auth.uid());
```

## Cài đặt (theo thứ tự, TDD)
1. `npm i @supabase/supabase-js`. Tạo `src/platform/remote/supabaseClient.ts`, trả về `null` khi thiếu biến môi trường.
2. `src/platform/storage/syncedRepo.ts`:
   - **Đọc:** luôn đọc từ `DexieRepo`.
   - **Ghi:** ghi vào Dexie, rồi thêm vào bảng `outbox` (Dexie version 3: `outbox: "++seq"`). Một hàm `flush()` đẩy outbox lên server khi có mạng (`navigator.onLine` + sự kiện `online`).
   - **`pull()`** khi mở app hoặc vừa đăng nhập: tải mọi dòng của `owner`, gộp vào Dexie:
     - `profiles`, `settings`: bản nào có `updated_at` mới hơn thì thắng.
     - `progress`: gộp theo từng nút (`stars` lấy max, `completed` lấy OR), theo kỹ năng (bản `updated_at` mới hơn), `errorTags` cộng dồn theo max, fog lấy `nextReviewAt` lớn hơn.
     - `playtime`: lưu từng dòng theo thiết bị; `getPlaytime` cộng tất cả thiết bị.
   - Viết hàm gộp `mergeProgress(a, b)` dạng thuần trong `src/state/merge.ts` và test kỹ (fast-check: gộp có tính giao hoán và lũy đẳng).
3. `openRepo()`: có client thì trả `SyncedRepo`.
4. UI: trong Góc phụ huynh thêm tab "☁️ Đồng bộ" (nhập email, nhập mã OTP, trạng thái, nút Đăng xuất). Chuỗi UI đặt trong `vi.json`.
5. Test: contract test hiện có chạy với `SyncedRepo` dùng remote giả (in-memory). Thêm test gộp dữ liệu và test outbox khi mất mạng.

## Mốc C — giáo viên (sau khi có đồng bộ)
Thêm `classes (id, owner)`, `class_members (class_id, profile_id)`, `assignments (class_id, region_id | custom_set_id, due)`. Giáo viên chỉ đọc được `progress` của trẻ trong lớp mình, qua RLS join `class_members`. "Xưởng câu hỏi" nâng cấp thành bộ câu hỏi theo lớp (`custom_question_sets`).
