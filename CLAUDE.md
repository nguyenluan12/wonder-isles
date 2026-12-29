# Quần Đảo Tri Thức — hướng dẫn cho Claude

Game giáo dục cho trẻ 4–11 tuổi (web, ưu tiên cảm ứng). Mỗi môn là một hòn đảo; trẻ cùng thú đồng hành chinh phục các vùng. Người dùng (chủ dự án) nói tiếng Việt, thích Claude **tự quyết theo khuyến nghị tốt nhất rồi làm luôn**, không hỏi nhiều.

**Đọc trước khi làm:** `docs/HANDOFF.md` (trạng thái hiện tại + việc tiếp theo). Chỉ đọc spec/plan trong `docs/superpowers/` khi cần chi tiết lịch sử.

## Lệnh

```bash
npm run dev            # http://localhost:5173 (người dùng hay tự chạy sẵn — đừng tắt)
npm test               # Vitest (jsdom) — toàn bộ unit/component test
npm run typecheck      # tsc --noEmit (TypeScript 7)
npm run build
npm run test:e2e       # Playwright (cổng 5199, --bypass-lock vì có thể có dev server khác)
E2E_PREVIEW=1 CI=1 npx playwright test …  # E2E trên bản build thật (cần npx vite build trước; CI chạy luồng chính theo cách này)
npm run validate:content  # chỉ test nội dung (src/content)
npm run test:supabase  # thử thật với Supabase (cần tài khoản thử QDTT_IT_EMAIL/PASSWORD trong .env.local)
```
Trước khi commit: `npm run verify` (typecheck → unit → E2E, dừng ở lỗi đầu tiên). Không lọc output bằng `| grep` trong chuỗi `&&`.

## Kiến trúc (src/)

| Thư mục | Vai trò | Được import |
|---|---|---|
| `content/` | Hợp đồng dữ liệu: schema Zod (`schema.ts`, `payloads.ts`), kiểu (`types.ts`), `validate.ts`, `itemSource.ts`, `registry.ts` (danh sách môn) | content, lib, subjects (registry) |
| `core/` | Logic thuần, không React/IO: `skill` (mastery/độ khó), `session` (máy trạng thái lượt chơi), `rewards`, `fog` (ôn tập ngắt quãng), `progression`, `shop`, `companion`, `tier`, `playtime`; khu nhà: `wallet` (sổ cái vỏ sò), `home` (phòng/đồ/cấp nhà/chủ đề), `visits`, `tree`, `checkout`, `vehicles`, `snapshot` | content (kiểu), lib |
| `subjects/<môn>/` | `index.ts` export `SubjectModule`; Toán = bộ sinh (`generator.ts`), Tiếng Việt/Anh/Lý/Cuộc Sống = `items.json` + `lessons.json` | content, lib |
| `minigames/<type>/` | Plugin React theo `MiniGamePlugin` (`types.ts`), đăng ký ở `registry.ts`. Chỉ hiển thị + chấm 1 câu | content, assets, platform/audio, lib, shell/components |
| `state/` | `gameStore.ts` (Zustand, tạo bằng `createGameStore(repo, opts)`), `apply.ts` (áp kết quả — thuần), `GameProvider.tsx` (`useGame`) | mọi thứ trừ shell |
| `platform/` | `storage/` (`ProgressRepo`: Dexie + MemoryRepo + `SyncedRepo`, `openRepo`), `remote/` (Supabase: `syncService`, `supabaseRemote`, `memoryRemote` cho test), `audio.ts`, `sfx.ts` | content, core (kiểu), lib, state/merge |
| `shell/` | Màn hình (`screens/`), người chơi bài (`play/`), thành phần chung (`components/`), `hooks.ts` | mọi thứ |
| `assets/theme.ts` | Theme pack: khóa tài nguyên → emoji tạm | — |
| `i18n/vi.json` | Chuỗi UI phần trẻ em (nạp lúc mở app). Khóa chứa `.` thì thay bằng `_` (vd. errorTags) | — |
| `i18n/vi.adult.json` | Chuỗi khu người lớn (`homeTips`, `errorTags`, `studio`, lớp học, phiếu in…) — `i18n/adult.ts` nạp khi mở ParentScreen; `split.test.ts` bắt màn trẻ em dùng nhầm khóa người lớn | — |

Router: HashRouter (`src/App.tsx`, các màn lazy-load). Luồng: `/` hồ sơ → `/new` (tên → tuổi → trứng → nở → kiểm tra hành trang) → `/map` → `/island/:id` (nếu đảo có >1 vùng cho dải tuổi) → `/region/:id` → `/play/:regionId/:nodeId` | `/patrol/:regionId`; `/shop`, `/home` → `/home/:roomId`, `/parent` (cổng phép nhân → chọn vai trò Phụ huynh/Giáo viên → các mục; code ở `shell/screens/adult/`, soạn đề ở `shell/screens/studio/`).

Thú đồng hành: 7 loài (thêm loài: xem HANDOFF mục "Linh vật"). Khu nhà kiểu Avatar: chạm sàn để đi, cửa sang phòng bên (`shell/components/home/walk.ts`).

Mini-game hiện có (48): multiple-choice, number-input, drag-match (chạm-để-ghép), order-sequence, listen-choose, float-sink-lab, sort-bins, memory-flip (lật thẻ), magnet-lab, light-lab, connect-dots (nối số — Toán sinh qua `subjects/math/dots.ts`), sound-lab (thí nghiệm âm thanh, tiếng tổng hợp bằng `playTone`), spot-hazard (tìm chỗ nguy hiểm trong một cảnh), ruler-read (đọc thước kẻ — Xưởng Thước Đo), thermometer-read (đọc nhiệt kế — Vườn Nhiệt Độ), pattern-next (tìm quy luật — Toán sinh qua `subjects/math/patterns.ts`), clock-set (chỉnh đồng hồ: chạm số để đặt kim — Chợ Đồng Hồ, sinh trong `subjects/math/measure.ts`), money-pay (trả tiền: chạm tờ tiền trong ví để trả đúng giá — `content/money.ts`), tap-count (chạm để đếm — Mầm cộng, sinh qua `subjects/math/tapcount.ts`), trace-letter (tô chữ: kéo ngón tay theo nét chữ thường — nét trong `content/letters.ts` gồm chữ thường, chữ hoa, f j w z và chữ số 0–9; Làng Chữ Cái, Đảo Ngôn Từ, Toán Mầm), number-line (tia số: chạm vạch của một số — Toán Chồi/Tán sinh qua `subjects/math/numberline.ts`), spell-word (ghép chữ: xem hình, chạm thẻ chữ theo thứ tự thành từ; thẻ có thể là âm ghép "ng" hoặc nguyên âm có dấu "ự"), circuit-lab (mạch điện: đoán đặt vật vào chỗ hở thì đèn có sáng — vật dẫn điện/cách điện, kỹ năng `phys.electricity` Chồi/Tán ở Xưởng Ánh Sáng), fraction-shade (tô phân số: chạm tô các phần của bánh/băng giấy rồi bấm Xong — Toán Tán sinh qua `subjects/math/fractionshade.ts`), pick-all (chọn hết: chọn mọi thẻ đúng rồi bấm Xong — mọi đảo, Toán sinh qua `subjects/math/pickall.ts`), balance-scale (cân đĩa: đặt quả cân rồi "Thả cân" — Đo lường Chồi/Tán sinh qua `subjects/math/balance.ts`, tính toán chung ở `content/balance.ts`; Mầm có chế độ so sánh hai vật), shape-build (ghép hình: chạm mảnh rồi chạm chỗ của nó để dựng nhà, ô tô… — Nhận biết hình Mầm/Chồi sinh qua `subjects/math/shapebuild.ts`, bức hình ở `content/shapes.ts`), safe-path (đường an toàn: chạm ô liền kề để đi tới trường chỉ trên vỉa hè/vạch kẻ đường — Phố An Toàn, bản đồ kí tự `.ZRWX`, logic ở `content/safepath.ts`), hundred-chart (bảng số 100: tìm ô trống của một số / tô các số đếm thêm — Toán Chồi/Tán So sánh số và Nhân, sinh qua `subjects/math/chart.ts`), body-map (cơ thể em: gọi tên bộ phận, bé chạm vào hình bạn nhỏ — Vườn Cơ Thể và `en.body` với "Touch your …"; bộ phận ở `content/body.ts`), melt-lab (thí nghiệm tan chảy: đoán vật để dưới nắng/gần lửa có tan không rồi xem — Vườn Nhiệt Độ, kỹ năng `phys.heat`), place-it (đặt đồ vật: chạm ô trên/dưới/trong/bên cạnh bàn, ghế, giường, hộp — Toán Mầm Nhận biết hình sinh qua `subjects/math/placeit.ts`, `en.house` "Put the … under the table.", `life.family` dọn đồ chơi; chỗ đặt ở `content/place.ts`), tone-mark (đặt dấu thanh: tiếng chưa dấu + hình, chạm một trong 6 dấu để thấy và nghe tiếng đổi, rồi Xong — `vi.tones`, Làng Chữ Cái; tách/đặt dấu theo quy tắc mới ở `content/tones.ts`), picture-graph (biểu đồ tranh: đếm đồ vật lẫn lộn trong cảnh — chạm để đánh dấu — rồi tô số ô mỗi hàng, bấm Xong — Toán Chồi So sánh số sinh qua `subjects/math/graph.ts`; Cuộc Sống: kiểm đếm thời tiết, con vật), area-grid (lưới diện tích: tô một hình chữ nhật có diện tích — và chu vi — cho trước, đếm trực tiếp; Toán Tán Chu vi – diện tích sinh qua `subjects/math/areagrid.ts`, đo hình ở `content/area.ts`), shadow-lab (bóng nắng: Mặt Trời sáng/trưa/chiều, bé chạm chỗ bóng đổ — hoặc thấy bóng, chạm chỗ Mặt Trời; Đông trái, Tây phải — Xưởng Ánh Sáng `phys.light`), compass-map (bản đồ phương hướng: Bắc trên, Đông phải — hỏi nơi này ở phía nào của nơi kia trên hoa gió 4/8 hướng, hoặc đi theo chỉ dẫn "2 ô về phía Bắc rồi…" rồi chạm ô đến; logic ở `content/compass.ts` — Làng Của Em `life.community` Chồi/Tán), calendar-read (xem lịch tháng, tuần từ thứ Hai: ngày này là thứ mấy, "3 ngày nữa / một tuần trước là ngày nào", thứ … đầu tiên/cuối cùng của tháng — Toán Chồi/Tán `math.time` sinh qua `subjects/math/calendar.ts`, tính ngày ở `content/calendar.ts`), share-equal (chia đều: chạm đĩa của từng bạn để chuyển đồ vật từ bát sang, "−" để bớt, rồi Xong — đều nhau và bát còn ít hơn số bạn là đúng, nên phép chia có dư tự đúng; Toán Chồi/Tán Phép chia sinh qua `subjects/math/share.ts`), size-order (xếp theo thứ tự lớn nhỏ: chạm lần lượt từ nhỏ nhất tới lớn nhất hay ngược lại — cùng một hình ở nhiều cỡ, hoặc tháp khối cao thấp; Toán Mầm Đo lường sinh qua `subjects/math/sizeorder.ts`), spot-difference (tìm điểm khác nhau: hai tranh lưới, bé chạm chỗ khác ở tranh phải — chỗ đã tìm được khoanh đỏ ở cả hai; Toán Mầm/Chồi Nhận biết hình sinh qua `subjects/math/spot.ts`), code-path (lập trình đường đi: xếp mũi tên ↑→↓← rồi bấm Chạy để thỏ tới cà rốt, tránh đá; đâm đá/thiếu bước thì sửa chương trình — Toán Chồi/Tán Tìm quy luật sinh qua `subjects/math/codepath.ts`, logic ở `content/codepath.ts`), word-search (tìm chữ: bảng chữ, chạm chữ đầu rồi chữ cuối của từ nằm ngang/dọc — Tán ở đảo Ngôn Từ và Chữ Việt; giấu từ bằng `buildWordSearch` trong `content/wordsearch.ts`, chữ có dấu giữ một ô), ten-frame (khung mười: 1–2 khung 2×5, có sẵn vài chấm khóa, bé chạm ô trống thêm chấm cho đủ số rồi Xong — Toán Mầm/Chồi Cộng sinh qua `subjects/math/tenframe.ts`: Mầm đặt n chấm / thêm b, Chồi "thêm cho đủ 10" và cộng qua 10 trên hai khung; `take` cho phép trừ: gạch bớt chấm), grid-copy (vẽ theo mẫu: tô lưới cho giống hình mẫu, hoặc `mirror` — tô nửa phải đối xứng qua trục đỏ; Toán Mầm/Chồi Nhận biết hình và Tán Hình học sinh qua `subjects/math/gridcopy.ts`), punctuate (đặt dấu câu: chọn dấu . , ? ! : rồi chạm chỗ trống sau chữ — `vi.sentences` Tán ở Phố Từ Ngữ, tiếng Anh Tán; `marks[i]` là dấu sau `words[i]`), absorb-lab (thí nghiệm thấm nước: đoán vật thấm nước hay không rồi xem giọt nước ngấm vào hay đọng lại — Hồ Chìm Nổi `phys.materials` Chồi/Tán), clap-syllables (vỗ tay theo tiếng: nghe từ, bấm trống mỗi tiếng một cái rồi Xong — `vi.words` Mầm/Chồi ở Phố Từ Ngữ, `en.animals` theo âm tiết; `parts` là các tiếng).

## Bí mật / cấu hình
`.env.local` (không commit) chứa `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Không ghi mật khẩu database vào repo, tài liệu hay bộ nhớ. Schema: `supabase/migrations/`.

## Luật chơi (giá trị chuẩn — đừng đổi tùy tiện, có test khóa)
Mastery `round(0.8m + 0.2·(đúng?100:0))` chỉ lần thử đầu · độ khó 1–5: +1 sau 3 đúng liên tiếp, −1 sau 2 sai · gợi ý 3 bậc (bậc 2 bỏ 1 phương án sai, bậc 3 làm nổi bật đáp án `data-hint="true"`) · luyện tập 6 câu (≥90% 3★, ≥70% 2★) · Hộ Vệ 6 máu, tối đa 14 câu (≤7 câu 3★, ≤10 2★) · tuần tra 5 câu, interval ×2 nếu ≥80% (tối đa 30 ngày), về 1 ngày nếu <50% · vỏ sò +1/câu đúng lần đầu, +5/nút, rương giữa đường +5 một lần mỗi vùng (`core/chest.ts`, không ngẫu nhiên) · thú tiến hóa ở 9★ và 24★ · tuổi→dải: ≤5 mam, 6–7 choi, ≥8 tan.

**Vỏ sò:** mọi thay đổi đi qua sổ cái `core/wallet.ts` (`Profile.ledger` là nguồn sự thật, `Profile.shells` = số dư); việc chỉ xảy ra một lần dùng id khoản cố định để gộp nhiều máy không nhân đôi. Chi tiết khu nhà: `docs/HANDOFF.md` mục "Ngôi Nhà Trên Đảo".

**Ngân hàng câu tải sau:** `subject.items` của môn có `loadItems` chỉ có sau `loadItemBanks()` (`content/bank.ts`); màn đọc câu hỏi phải nằm trong `ItemBankGate`. Test đã nạp sẵn trong `src/test/setup.ts`.

**Danh sách đảo lúc chạy:** giao diện dùng `getSubjects()` (môn cố định `SUBJECTS` + "Đảo Của Em" tự soạn), không dùng thẳng `SUBJECTS`. `registry.test.ts` chỉ kiểm `SUBJECTS`.

## Cách mở rộng
- **Môn mới:** `src/subjects/<mon>/index.ts` (+ JSON) → thêm vào `SUBJECTS` trong `content/registry.ts`. Thêm id đảo vào `PORTRAIT_ORDER` (`shell/screens/mapLayout.ts`, bản đồ điện thoại dọc), Hộ Vệ cho từng vùng (`components/character/guardians.tsx` + khóa `guardian-<vùng>`), huy hiệu đảo (`core/badges.ts`), `facts.ts`, GLYPHS trong `PlayBackdrop.tsx`, câu riêng của Hộ Vệ `story.region.<vùng>` trong `vi.json` (test kiểm đủ mọi vùng). `registry.test.ts` tự kiểm: schema, mỗi vùng×dải có 1 bài Khám phá, ≥14 câu/vùng/dải nếu dùng ngân hàng.
- **Truyện đọc kèm câu:** `Item.passage`/`passageLang` hiện phía trên mọi kiểu chơi (registry bọc plugin bằng `withPassage` ở `minigames/shared/Passage.tsx`; trắc nghiệm vẫn có thể đặt truyện trong payload). Xưởng gắn truyện cho trắc nghiệm, đúng/sai, sắp xếp, ghép cặp, xếp nhóm, chọn hết (`KIND_HAS_PASSAGE`).
- **Dạng câu Xưởng mới:** làm theo mục "Xưởng dạng …" trong HANDOFF; nhớ thêm vào một nhóm của `KIND_GROUPS` và tăng số "N dạng câu" trong `guide.studio`/`guide.teacher_studio`.
- **Kiểu chơi mới:** schema payload ở `content/payloads.ts` + `MiniGameTypeSchema` trong `schema.ts`, plugin ở `minigames/<type>/index.tsx`, đăng ký `minigames/registry.ts`, test trong `minigames/minigames.test.tsx`.
- **Đổi cấu trúc IndexedDB:** thêm `this.version(N+1).stores({...})` trong `dexieRepo.ts` (đang ở version 2), không sửa version cũ; trường mới của Profile/Progress thì bổ sung mặc định trong `normalizeProfile`/`emptyProgress`.
- **Tài nguyên mới:** thêm khóa vào `assets/theme.ts`.
- Nội dung JSON từng được sinh bằng script Python tạm; giờ JSON là bản gốc — sửa trực tiếp.

## Quy ước
- TDD: viết test trước. Test UI dùng Testing Library + `MemoryRepo`; `src/test/setup.ts` có cleanup + fake-indexeddb + i18n.
- Commit nhỏ theo task, message tiếng Anh dạng `feat(scope): ...`, kết thúc bằng dòng `Co-Authored-By` theo hướng dẫn hệ thống.
- Đảo Ngôn Từ: câu cho Mầm/Chồi ra lệnh bằng tiếng Việt kèm từ khóa tiếng Anh (`promptLang: "vi-VN"`, gợi ý song ngữ); Tán có thể toàn tiếng Anh. Kiểu chơi có chữ trên màn thì đặt `lang: "en-US"` trong payload để chữ đó thành tiếng Anh (size-order, spot-difference, share-equal, calendar-read, clock-set, picture-graph, place-it, body-map…; khóa i18n đuôi `En`).
- Không màn hình lỗi cho trẻ: plugin lỗi → `skip`. Không cơ chế gây nghiện (hộp quà ngẫu nhiên, chuỗi ngày).
- Thư viện là bản rất mới (React 19, react-router 8, motion 15, i18next 27, zod 4, fast-check 5 — `import * as fc`, Vite 8, TS 7). Kiểm tra API thật trong `node_modules` khi nghi ngờ.
