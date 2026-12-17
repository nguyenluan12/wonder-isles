# Kế hoạch 2 — Bản demo chơi được (Quần Đảo Tri Thức, mốc A)

> Kế hoạch này mô tả **task, hợp đồng giữa các khối và tiêu chí kiểm thử**. Code được viết trực tiếp theo TDD trong từng task (khác Kế hoạch 1, nơi code nằm sẵn trong tài liệu), vì khối lượng UI lớn.

**Goal:** Trẻ mở web, tạo hồ sơ, nở trứng thú đồng hành, chinh phục 3 vùng (Toán, Tiếng Anh, Vật Lý) qua Khám phá → Luyện tập → Thử thách; phụ huynh xem tiến độ và đặt giới hạn thời gian.

**Architecture:** Nền móng của Kế hoạch 1 giữ nguyên. Thêm: `minigames/` (6 plugin React), `subjects/english` + `subjects/physics` (ngân hàng JSON), `state/` (Zustand nối core ↔ storage), `shell/` (màn hình, router), `assets/` (theme pack emoji), `i18n/`, `platform/audio`.

**Tech Stack bổ sung:** react-router 7 (HashRouter — hợp với Capacitor sau này), zustand, motion, i18next + react-i18next, Playwright.

## Global Constraints

- Mọi giá trị luật chơi lấy từ Kế hoạch 1 / spec mục 4 (không đặt lại con số).
- Quy tắc import: `minigames` chỉ import `content` (kiểu), `assets`, `platform/audio`, `lib`; không import `core`/`state`/`shell`.
- Mọi chuỗi UI nằm trong `src/i18n/vi.json`; nội dung câu hỏi nằm trong dữ liệu môn học.
- Ưu tiên cảm ứng: vùng chạm ≥ 56px, không phụ thuộc hover; kéo-thả được thay bằng **chạm-để-ghép** (chạm thẻ trái rồi chạm thẻ phải) — dùng tốt trên cảm ứng, chuột và cho trẻ nhỏ.
- Dải Mầm: mọi lựa chọn có hình; nút loa đọc câu hỏi.
- Không màn hình lỗi cho trẻ: plugin lỗi → bỏ qua câu (`skip`), không tính điểm.

---

### Task 1: Bổ sung lõi — bỏ qua câu, áp kết quả, tiệm phụ kiện, thống kê lỗi
- `core/session.ts`: `skip(state, source)` — sang câu sau, không tính lần thử, không trừ máu Hộ Vệ, không đổi kỹ năng.
- `platform/storage/model.ts`: `ProfileProgress.errorTags: Record<string, number>` (đếm số lần mỗi kiểu lỗi); `emptyProgress` cập nhật.
- `core/apply.ts` (thuần):
  - `applyLessonComplete(progress, profile, nodeId) → { progress, profile }` — nút hoàn thành (0 sao), +5 vỏ sò.
  - `applySessionSummary(progress, profile, region, nodeId | null, summary, now) → { progress, profile }` — gộp kỹ năng, cộng dồn errorTags, vỏ sò; practice/challenge: `mergeNodeResult`; challenge lần đầu thắng: `onRegionConquered`; patrol (`nodeId = null`): `onPatrol`.
- `core/shop.ts`: `ACCESSORIES` (6 món, giá 10/15/20/25/30/40), `buyAccessory(profile, id)` → profile mới hoặc lỗi `"not-enough-shells" | "already-owned" | "unknown"`.
- Test: mọi nhánh trên.

### Task 2: Nền UI — theme pack, âm thanh, i18n, style, thành phần dùng chung
- `assets/theme.ts`: `THEME` key → `{ emoji, label }`, `assetEmoji(key)` (thiếu → "❓").
- `platform/audio.ts`: `canSpeak(lang)`, `speak(text, lang)`, `stopSpeaking()` qua Web Speech API, an toàn khi không có API.
- `i18n/index.ts` + `vi.json`; `styles.css` (token màu, font Baloo 2 có tiếng Việt, nút to).
- `shell/components`: `Asset`, `VisualRow`, `SpeakButton`, `Companion` (loài × giai đoạn × phụ kiện, bóng thoại).
- Test: `assetEmoji` fallback; `canSpeak` false khi không có API.

### Task 3: Hợp đồng plugin + 6 mini-game
- `minigames/types.ts`: `MiniGamePlugin<P>`, `MiniGameProps<P>` (theo spec).
- `minigames/registry.ts`: `getPlugin(type)`; `payloadSchema` dùng lại từ `content/payloads.ts`.
- Plugin: `multiple-choice`, `number-input` (bàn phím số trên màn hình), `drag-match` (chạm-để-ghép), `order-sequence`, `listen-choose` (tự đọc khi mở; không có giọng → hiện chữ), `float-sink-lab` (đoán → hoạt cảnh thả vào nước → báo kết quả sau `REVEAL_MS`).
- Gợi ý: bậc 2 loại bớt một phương án sai (nơi có phương án); bậc 3 làm nổi bật đáp án đúng (`data-hint="true"`).
- Test mỗi plugin: đúng → `onAnswer({correct:true})`; sai → `correct:false` kèm đúng `errorTag`; bậc 3 hiện đáp án.

### Task 4: Nội dung Tiếng Anh + Vật Lý + bài Khám phá
- `subjects/english` (Đảo Ngôn Từ / Chợ Cảng; kỹ năng `en.vocab`, `en.numbers`, `en.sentences`) và `subjects/physics` (Đảo Năng Lượng / Hồ Chìm Nổi; `phys.float-sink`, `phys.materials`, `phys.density`), ngân hàng JSON theo dải tuổi.
- Bài Khám phá JSON cho 3 vùng × 3 dải.
- Đăng ký trong `content/registry.ts`.
- Test registry bổ sung: mỗi vùng có đúng 1 bài Khám phá cho mỗi dải; với môn dùng ngân hàng, mỗi vùng × dải có ≥ 14 câu (đủ cho Thử thách); mỗi dải mà kỹ năng khai báo đều có câu hỏi.

### Task 5: Store trạng thái
- `state/gameStore.ts` (Zustand, tạo qua `createGameStore(repo, persistent, now)` để test được): `profiles`, `activeProfile`, `progress`, `settings`, `playedToday`, các action `loadProfiles`, `createProfile`, `selectProfile`, `completeLesson`, `finishSession`, `buyAccessory`, `equipAccessory`, `saveSettings`, `addPlaytime`, `deleteProfile`; selector `isSleeping`.
- Test với `MemoryRepo`: tạo hồ sơ → dải tuổi đúng; hoàn thành nút → lưu xuống repo; giới hạn thời gian → `isSleeping`.

### Task 6: Màn hình
- Router: `/` hồ sơ, `/new` tạo hồ sơ + nở trứng, `/map`, `/region/:regionId`, `/play/:regionId/:nodeId`, `/patrol/:regionId`, `/shop`, `/parent`.
- `LessonPlayer` (say/show/try, gợi ý không giới hạn), `SessionPlayer` (plugin + bóng thoại gợi ý + Hộ Vệ có thanh máu + ErrorBoundary → `skip`), `ResultScreen`, `SleepScreen`, `ParentGate`.
- Đếm thời gian chơi mỗi 15 giây khi tab đang hiển thị.
- Test: luồng tạo hồ sơ; RegionScreen khóa/mở nút; ParentGate.

### Task 7: Smoke test E2E (Playwright)
- Tạo hồ sơ 4 tuổi → nở trứng → bản đồ → Rừng Cộng Trừ → hoàn thành Khám phá → chơi Luyện tập 1 → thấy sao trên nút.
