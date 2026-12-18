# Giai đoạn 4: Tham quan nhà bạn bè (thiết kế, chưa làm phía máy chủ)

> **2026-12-18:** đã làm bản trong lớp học — "Nhà các bạn cùng lớp" (xem `docs/next/supabase-sync.md` mục "Lớp học trên mạng"). Tài liệu dưới đây là bậc kết bạn ngoài lớp (mã mời giữa hai phụ huynh), vẫn chưa làm.

Spec gốc: `docs/superpowers/specs/2026-12-18-ngoi-nha-tren-dao.md` mục 7 (bậc A + B). Phía máy khách đã có:

- **`core/snapshot.ts`:**
  - `homeSnapshot(owner, stage)` tạo bản chụp nhà chỉ đọc. Bản chụp không có tên, tuổi, tiến trình hay sổ cái; chỉ có các phòng đã mở (món hợp lệ + sơn), cấp nhà, xe, loài và giai đoạn thú.
  - `nicknameFor(id, species)` ghép biệt danh từ danh sách có sẵn.
- **Góc phụ huynh → "Bạn bè sẽ thấy gì (xem trước)":** hiển thị đúng bản chụp đó.

## Nguyên tắc (không thỏa hiệp)
1. **Chỉ kết bạn qua mã mời giữa hai phụ huynh.** Cả hai cùng xác nhận. Không có tìm kiếm người lạ, không có danh sách công khai.
2. **Chỉ xem, không sửa.** Thứ được gửi lên là bản chụp, không phải dữ liệu thật của bé.
3. **Tương tác giới hạn ở mức tối thiểu:**
   - Chỉ dùng sticker định sẵn (tim, sao, vỗ tay).
   - Mỗi ngày tặng được tối đa một bông hoa.
   - Không chat tự do, không trao đổi đồ hay vỏ sò, không bảng xếp hạng.
4. **Phụ huynh xóa kết bạn bất cứ lúc nào.** Khi xóa hồ sơ thì xóa luôn bản chụp và các quan hệ.

## Phía máy chủ (Supabase; đặt vào migration mới trong `supabase/migrations/`)
```sql
-- Bản chụp nhà: mỗi hồ sơ một dòng, chủ là tài khoản phụ huynh.
create table home_snapshots (
  profile_id uuid primary key references profiles(id) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,           -- HomeSnapshot (v: 1)
  updated_at timestamptz not null default now()
);

-- Lời mời: phụ huynh A tạo mã ngắn (6 ký tự, hết hạn 7 ngày) cho một hồ sơ của mình.
create table friend_invites (
  code text primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

-- Quan hệ bạn bè giữa hai hồ sơ (lưu một chiều a<b), chỉ tạo qua hàm accept_invite.
create table friendships (
  a uuid not null references profiles(id) on delete cascade,
  b uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);

-- Sticker / hoa: sự kiện có giới hạn tần suất (trigger chặn >1 hoa/ngày/cặp).
create table home_reactions (
  id bigserial primary key,
  from_profile uuid not null references profiles(id) on delete cascade,
  to_profile uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('heart','star','clap','flower')),
  created_at timestamptz not null default now()
);
```

**RLS:**
- **Bảng `home_snapshots`:**
  - Ghi được khi `owner = auth.uid()`.
  - Đọc được khi `owner = auth.uid()` hoặc có dòng `friendships` nối một hồ sơ của `auth.uid()` với `profile_id`.
- **Bảng `friend_invites`:** chủ mã có toàn quyền. Người khác không đọc trực tiếp; chỉ dùng qua hàm `accept_invite(code, my_profile_id)`. Hàm này là `security definer`: kiểm tra hạn dùng và quyền sở hữu `my_profile_id`, tạo `friendships`, rồi xóa mã.
- **Bảng `friendships`:** đọc hoặc xóa khi một trong hai hồ sơ thuộc `auth.uid()`. Không cho insert trực tiếp.
- **Bảng `home_reactions`:**
  - Insert khi `from_profile` thuộc `auth.uid()` và hai hồ sơ là bạn.
  - Đọc khi `to_profile` hoặc `from_profile` thuộc `auth.uid()`.

## Máy khách (việc còn lại)
1. `platform/remote`:
   - `pushSnapshot` gọi sau mỗi lần đồng bộ hồ sơ; chỉ chạy khi phụ huynh đã đăng nhập và đã bật tính năng.
   - `listFriends`, `getSnapshot`, `createInvite`, `acceptInvite`, `react`.
   - `memoryRemote` cho test.
2. **Góc phụ huynh:**
   - Bật/tắt "Cho bạn bè tham quan".
   - Tạo mã mời, nhập mã của phụ huynh khác, xem danh sách bạn và xóa bạn.
3. **Màn trẻ em `/friends`:**
   - Danh sách nhà bạn bè: biệt danh và hình cấp nhà.
   - Vào xem bằng `RoomScene` (mini và toàn cảnh), chỉ đọc, kèm thú của bạn.
   - Thả sticker hoặc tặng một bông hoa mỗi ngày. Hoa được tặng xuất hiện trong Vườn: món `hoa-tang` không bán, đến qua sự kiện, dùng id cố định theo sự kiện.
4. **Test:**
   - Chuỗi JSON của snapshot không bao giờ chứa tên hay ledger (đã có ở `core/snapshot.test.ts`).
   - Thêm test RLS bằng `supabase.integration.test.ts` khi đã có tài khoản thử.
