# Quần Đảo Tri Thức — Thiết kế

Ngày: 2026-12-17
Trạng thái: Đã duyệt hướng tổng thể; tài liệu này chốt chi tiết cho **mốc A**.

## 1. Tầm nhìn

Game giáo dục cho trẻ 4–11 tuổi, biến việc học các môn (bắt đầu với Toán, Tiếng Anh, Vật Lý) thành một hành trình chinh phục quần đảo. Thêm môn mới = thêm một hòn đảo, không sửa lõi game.

### Các quyết định nền tảng

| Chủ đề | Quyết định |
|---|---|
| Độ tuổi | 4–11, chia 3 dải: Mầm (4–6), Chồi (6–8), Tán (8–11) |
| Nền tảng | Web ưu tiên cảm ứng; đóng gói app (Capacitor) ở mốc C |
| Người dùng | Trẻ + phụ huynh (mốc A–B); giáo viên/lớp học (mốc C) |
| Hình thức | Bản đồ quần đảo + thú đồng hành + (sau) khu nhà |
| Ngôn ngữ/chương trình | Tiếng Việt, bám GDPT 2018; mọi chuỗi UI nằm trong file ngôn ngữ |
| Nội dung | Toán: bộ sinh câu hỏi theo tham số; Anh & Lý: ngân hàng câu hỏi JSON; cùng một định dạng `Item` |
| AI | Mốc A: không có AI trong game. AI chỉ hỗ trợ biên soạn ngoài game (người duyệt). AI trong game để sau, có rào chắn |
| Tài nguyên | Tạm thời (emoji/SVG), truy cập qua theme pack để thay sau |
| Lộ trình | Mốc A (demo) → B (tài khoản phụ huynh, khu nhà, xếp lớp đầu vào) → C (giáo viên, CMS, app) |

## 2. Thế giới game

**Câu chuyện:** Màn Sương Lãng Quên phủ kín quần đảo. Trẻ là Nhà Thám Hiểm nhí, cùng thú đồng hành thắp lại các Ngọn Hải Đăng.

**Sương mù = ôn tập ngắt quãng:** vùng đã chinh phục mà quá hạn ôn sẽ bị sương phủ lại (chỉ về hình ảnh — không mất sao). Trẻ làm một lượt "Tuần tra" ngắn để xua sương.

**Vòng lặp mỗi vùng:** Khám phá (dạy) → Luyện tập ×3 → Thử thách Hộ Vệ (kiểm tra). Hạ Hộ Vệ → Hải Đăng sáng.

**Triết lý không thua:** không mất mạng, không thua. Sai → Hộ Vệ dựng khiên, thú đồng hành gợi ý 3 bậc (nhắc nhẹ → chỉ hướng → làm mẫu). Hệ thống ghi `errorTag` để báo phụ huynh.

**Phần thưởng lành mạnh:** Sao (thành thạo), Vỏ sò (tiền mua phụ kiện cho thú), thú tiến hóa 3 giai đoạn. Không hộp quà ngẫu nhiên, không chuỗi ngày gây áp lực. Phụ huynh đặt giới hạn thời gian; hết giờ thú "đi ngủ".

## 3. Phạm vi mốc A

### Có trong mốc A
- **Hồ sơ cục bộ:** nhiều hồ sơ trên một thiết bị (anh chị em). Tạo hồ sơ: tên, tuổi (→ dải tuổi), chọn 1 trong 3 trứng thú đồng hành, cảnh nở trứng.
- **Bản đồ quần đảo:** 3 đảo, mỗi đảo 1 vùng, mỗi vùng 5 nút: `Khám phá → Luyện tập 1 → Luyện tập 2 → Luyện tập 3 → Thử thách`. Nút sau mở khi nút trước hoàn thành.
- **Ba vùng mẫu:**

| Đảo | Vùng | Mầm (4–6) | Chồi (6–8) | Tán (8–11) |
|---|---|---|---|---|
| Số Học | Rừng Cộng Trừ | Đếm & cộng/trừ trong phạm vi 10 bằng hình | Cộng/trừ trong phạm vi 100 | Cộng/trừ trong phạm vi 10 000, bài toán lời văn một bước |
| Ngôn Từ | Chợ Cảng | Nghe từ → chọn hình (trái cây, màu sắc) | Ghép từ–hình, số đếm 1–20 | Sắp xếp câu ("I would like…", "How much is…") |
| Năng Lượng | Hồ Chìm Nổi | Đoán vật chìm hay nổi | Phân loại theo vật liệu | Giải thích bằng khối lượng/thể tích (so sánh với nước) |

- **6 plugin mini-game:** `multiple-choice`, `drag-match`, `order-sequence`, `number-input`, `listen-choose`, `float-sink-lab`.
- **Lõi:** mastery, độ khó thích ứng, sương mù/tuần tra, phần thưởng, tiến hóa thú.
- **Tiệm phụ kiện mini:** 6 phụ kiện cho thú đồng hành, mua bằng Vỏ sò.
- **Góc phụ huynh:** chặn bằng câu đố người lớn (phép nhân 2 chữ số ngẫu nhiên). Xem độ thành thạo theo kỹ năng, các `errorTag` hay gặp, tổng thời gian chơi; đặt giới hạn phút/ngày.
- **Giọng đọc:** Web Speech API (`vi-VN`, `en-US`) qua interface `platform/audio`; nếu thiết bị không có giọng thì hiện chữ to và nút loa bị ẩn.
- **Chạy offline hoàn toàn**, lưu IndexedDB.

### Ngoài phạm vi mốc A (đã có chỗ trong kiến trúc)
Tài khoản/đồng bộ, khu nhà, bài kiểm tra xếp lớp đầu vào, giáo viên/lớp học, CMS, AI trong game, đa ngôn ngữ UI ngoài tiếng Việt, đóng gói app, PixiJS/Matter.js (plugin canvas đầu tiên sẽ đến khi thật sự cần).

## 4. Kiến trúc

### Công nghệ
Vite + React 19 + TypeScript (strict), React Router, Zustand, i18next, Framer Motion, Zod, Dexie (IndexedDB). Test: Vitest + Testing Library + fast-check + Playwright.

### Cấu trúc thư mục và trách nhiệm

```
src/
├─ core/         Logic thuần (không React, không I/O). Hàm thuần, dễ test.
│   ├─ mastery.ts      cập nhật độ thành thạo kỹ năng
│   ├─ difficulty.ts   điều chỉnh độ khó thích ứng
│   ├─ fog.ts          lịch ôn tập, trạng thái sương mù
│   ├─ rewards.ts      sao, vỏ sò, giai đoạn tiến hóa
│   ├─ session.ts      máy trạng thái của một lượt chơi
│   └─ hints.ts        bậc gợi ý
├─ content/      Schema Zod (Item, Subject, Region, Lesson) + registry nội dung
├─ subjects/     Mỗi môn một thư mục, export một SubjectModule
│   ├─ math/       manifest + generators
│   ├─ english/    manifest + items/*.json + lessons/*.json
│   └─ physics/    manifest + items/*.json + lessons/*.json
├─ minigames/    Mỗi thư mục một MiniGamePlugin + registry
├─ shell/        Màn hình & UI game (bản đồ, vùng, lượt chơi, thú, tiệm, phụ huynh)
├─ platform/     storage (Dexie), audio (Web Speech), clock — sau interface
├─ state/        Zustand stores nối core ↔ platform ↔ shell
├─ i18n/         vi.json
└─ assets/       theme pack mặc định (map key → emoji/SVG)
```

Quy tắc phụ thuộc: `core` không import gì ngoài `content` types. `minigames` không import `core`/`state`. `subjects` chỉ import `content`. `shell` được import mọi thứ.

### Mô hình nội dung

```ts
type Tier = "mam" | "choi" | "tan";

type Item = {
  id: string;
  skillId: string;
  tier: Tier;
  difficulty: 1 | 2 | 3 | 4 | 5;
  minigame: string;          // type của plugin
  payload: unknown;          // plugin tự kiểm tra bằng payloadSchema
  prompt: LocalizedText;     // câu hỏi/hướng dẫn, có thể đọc thành tiếng
  hints: [string, string, string];
  media?: { image?: AssetKey; audio?: AssetKey };
};

type Skill   = { id; name; gdptRef?: string; tiers: Tier[] };
type Lesson  = { id; regionId; tier; steps: LessonStep[] };  // kịch bản Khám phá
type Region  = { id; islandId; name; skills: string[]; nodes: NodeDef[] };
type SubjectModule = {
  id; island: IslandDef; regions: Region[]; skills: Skill[];
  lessons: Lesson[];
  items?: Item[];                                   // ngân hàng
  generate?(req: GenerateRequest): Item[];          // bộ sinh
};
type GenerateRequest = { skillId; tier; difficulty; count; seed: number };
type IslandDef = { id; name; icon: AssetKey; color: string; mapPosition: { x: number; y: number } }; // % trên bản đồ
```

`LessonStep` là một trong: `say` (thú nói, có đọc), `show` (hiện hình/nhóm hình), `try` (một `Item` dễ, bắt buộc làm đúng mới đi tiếp, gợi ý vô hạn).

Mỗi môn đăng ký vào `content/registry.ts` bằng một dòng. Session engine lấy câu hỏi qua `getItems({skillIds, tier, difficulty, count, seed})`: nếu môn có `generate` thì gọi nó, nếu không thì lọc ngân hàng theo tier/độ khó gần nhất (±1, mở rộng dần nếu thiếu) và tránh lặp câu trong cùng một lượt.

### Chuẩn plugin mini-game

```ts
interface MiniGamePlugin<P> {
  type: string;
  payloadSchema: z.ZodType<P>;
  Component: React.FC<MiniGameProps<P>>;
}
type MiniGameProps<P> = {
  item: Item & { payload: P };
  tier: Tier;
  hintLevel: 0 | 1 | 2 | 3;     // 3 = làm mẫu: plugin tự làm nổi bật đáp án đúng
  onAnswer(r: AnswerResult): void;
};
type AnswerResult = { correct: boolean; errorTag?: string };
```

Plugin chỉ hiển thị và chấm một câu. Với dải Mầm, plugin không được yêu cầu đọc chữ: mọi lựa chọn phải có hình hoặc âm thanh.

### Cơ chế lõi (giá trị cụ thể cho mốc A)

- **Mastery** (0–100, theo kỹ năng): chỉ tính lần trả lời đầu tiên của mỗi câu. `m ← round(0.8·m + 0.2·(đúng ? 100 : 0))`.
- **Độ khó** (1–5, theo kỹ năng, bắt đầu 1): 3 câu đúng lần đầu liên tiếp → +1; 2 câu sai liên tiếp → −1.
- **Gợi ý:** mỗi lần sai trong cùng một câu tăng `hintLevel` 1 bậc (tối đa 3). Ở bậc 3 trẻ vẫn phải tự chạm đáp án đúng để qua câu.
- **Lượt luyện tập:** 6 câu. Sao = 3 nếu ≥ 90% đúng lần đầu, 2 nếu ≥ 70%, ngược lại 1. Lưu sao cao nhất của mỗi nút.
- **Thử thách Hộ Vệ:** Hộ Vệ có 6 máu, mỗi câu đúng lần đầu −1 máu; câu đúng sau gợi ý vẫn qua câu nhưng không trừ máu. Tối đa 14 câu; nếu hết 14 câu mà Hộ Vệ chưa gục thì Hộ Vệ "mệt và nhường đường" (vẫn thắng, 1 sao). Sao Thử thách: 3 nếu ≤ 7 câu, 2 nếu ≤ 10, còn lại 1.
- **Vỏ sò:** +1 cho mỗi câu đúng lần đầu, +5 khi hoàn thành một nút.
- **Tiến hóa thú:** giai đoạn 1 khi nở; giai đoạn 2 khi tổng sao ≥ 9; giai đoạn 3 khi tổng sao ≥ 24 (tối đa mốc A = 3 vùng × 4 nút có sao × 3 = 36).
- **Sương mù / Tuần tra:** khi vùng được chinh phục, `interval = 1 ngày`, `nextReviewAt = now + interval`. Khi `now ≥ nextReviewAt` vùng phủ sương. Tuần tra = 5 câu trộn từ các kỹ năng của vùng, chọn kỹ năng mastery thấp trước. ≥ 80% đúng lần đầu → `interval ×= 2` (tối đa 30 ngày); < 50% → `interval = 1 ngày`; còn lại giữ nguyên. Sau tuần tra `nextReviewAt = now + interval`.
- **Giới hạn thời gian:** đếm thời gian chơi theo ngày (giờ địa phương). Khi vượt giới hạn, lượt chơi đang dở được chơi nốt, sau đó thú "đi ngủ" và chặn bắt đầu lượt mới đến ngày hôm sau. Mặc định: không giới hạn.

### Luồng dữ liệu một lượt chơi

```
Shell (nút vùng) → state.startSession(nodeId)
  → content.getItems(...) → core/session tạo SessionState
  → Shell render plugin theo item.minigame
  → plugin.onAnswer → core/session.answer → (mastery, difficulty, hints)
  → khi kết thúc: core/rewards tính sao/vỏ sò/tiến hóa, core/fog cập nhật
  → platform/storage lưu ProfileProgress → Shell hiện màn kết quả
```

### Lưu trữ (Dexie)

Bảng `profiles` (id, name, age, tier, companionSpecies, accessories, equippedAccessory, shells, createdAt), bảng `progress` (profileId → node stars, skill mastery/difficulty, region fog state), bảng `playtime` (profileId, date, seconds), bảng `settings` (profileId, dailyLimitMinutes). Có trường `schemaVersion` để migrate về sau. Tầng `platform/storage` phơi ra interface `ProgressRepo`; mốc B thay bằng bản đồng bộ Supabase mà không đổi interface.

## 5. Xử lý lỗi

- **Nội dung:** script `npm run validate:content` kiểm tra mọi Item/Lesson bằng Zod (gồm `payloadSchema` của plugin tương ứng) và chạy trong `npm test`. Nội dung sai không qua được CI.
- **Bộ sinh Toán:** có property test bảo đảm đáp án đúng, nằm trong phạm vi của dải tuổi, không âm.
- **Plugin lỗi khi chạy:** ErrorBoundary quanh plugin → bỏ qua câu đó ("Ồ, câu này bị gió cuốn mất rồi!"), không tính điểm, ghi `console.error`.
- **Thiếu câu hỏi** (ngân hàng không đủ): session lấy ít câu hơn; nếu 0 câu thì hiện thông báo thân thiện và quay về bản đồ.
- **Thiếu tài nguyên:** theme pack trả về hình giữ chỗ mặc định.
- **IndexedDB không khả dụng** (vd. trình duyệt riêng tư): fallback sang bộ nhớ tạm, hiện dải báo nhỏ "Tiến trình sẽ không được lưu".
- **Không có giọng đọc:** ẩn nút loa, tăng cỡ chữ.

## 6. Kiểm thử

- `core/*`: unit test đầy đủ theo các con số ở mục 4.
- `subjects/math/generators`: property test (fast-check).
- Nội dung JSON: test xác thực schema.
- Mỗi plugin: component test (trả lời đúng, trả lời sai kèm errorTag, hiển thị bậc gợi ý 3).
- Playwright smoke: tạo hồ sơ → nở trứng → vào Rừng Cộng Trừ → hoàn thành Khám phá → chơi một lượt Luyện tập → thấy sao trên bản đồ.

## 7. Thêm một môn mới (hợp đồng mở rộng)

1. Tạo `src/subjects/<mon>/index.ts` export một `SubjectModule` (đảo, vùng, kỹ năng, bài Khám phá, ngân hàng và/hoặc bộ sinh).
2. Đăng ký một dòng trong `content/registry.ts`.
3. Nếu cần kiểu chơi mới: tạo plugin trong `src/minigames/<type>/` và đăng ký trong `minigames/registry.ts`.
4. `npm test` xác thực toàn bộ nội dung mới.

Không file nào trong `core/`, `shell/` hay `state/` phải sửa.
