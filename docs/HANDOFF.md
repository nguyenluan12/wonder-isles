# HANDOFF — trạng thái & việc tiếp theo

> Cập nhật file này **sau mỗi tính năng hoàn thành** (ngắn gọn). Phiên Claude mới: đọc `CLAUDE.md` rồi file này là đủ để làm tiếp.

## Nhánh git
Chủ dự án cho Claude tự quyết git. Quy ước: `master` là nhánh chính (đã gộp mốc A+B); mỗi đợt việc làm trên nhánh `feat/...` rồi fast-forward/merge vào `master` khi `npm run verify` xanh.

Remote `origin` = GitHub `nguyenluan12/wonder-isles` (2026-12-23). Sau mỗi commit đã gộp: `git push origin master feat/ngoi-nha`. CI (`.github/workflows/ci.yml`) chạy typecheck + unit + build + E2E mỗi lần đẩy. Bản chơi lên GitHub Pages bằng workflow bấm tay `pages.yml` (chủ dự án cần bật Settings → Pages → Source = GitHub Actions; biến Supabase đặt ở Actions Variables, chỉ khóa publishable).

## Đồ họa (đợt nâng cấp 2026-12-17, nhánh `feat/do-hoa`)
- Mọi hình là SVG: `npm run art` sinh `src/assets/art.generated.ts` từ Fluent Emoji Flat (MIT) theo emoji của từng khóa trong `assets/theme.ts`; hình vẽ tay ưu tiên hơn ở `assets/custom-art.ts` (hải đăng, hình khối). Component `Asset` chèn SVG; giao diện **không dùng emoji trực tiếp** — thêm khóa `ui-*` vào theme rồi chạy `npm run art`.
- Thú đồng hành: `shell/components/CompanionArt.tsx` (SVG 3 loài × 3 giai đoạn, `mood`: idle/cheer/sad/think/talk/sleep, chớp mắt, thở) + `Companion.tsx` (phụ kiện theo vị trí head/eyes/neck, zzz, lấp lánh, bóng thoại động).
- Bản đồ: `IslandArt.tsx` (đảo minh họa, hải đăng quét sáng khi chinh phục, sương mù trôi), `SeaBackground.tsx` (sóng, mây, thuyền, cá heo — CSS animation).
- Hiệu ứng: `Burst.tsx` (pháo giấy bung/mưa), `CountUp.tsx`, `play/Guardian.tsx` (lơ lửng, trúng đòn chớp sáng + "−1", gục), chuyển cảnh vào màn (`AnimatedRoutes` trong `App.tsx`), hover nổi nút.
- Nở trứng: `EggArt.tsx` (lắc → nứt theo đường zíc zắc → bật nắp), chuỗi pha trong `CreateProfileScreen` (`HATCH_MS`).
- Màn vùng: lối đi uốn lượn SVG (`RegionScreen`, `nodePoint`), nút tròn "hòn đá", nút hiện tại phát vầng sáng + thú đứng cạnh.
- Đáp án: đúng → xanh + dấu tick bật ra; sai → rung + chớp đỏ (`minigames/shared/ChoiceGrid.tsx`).
- Nền màn chơi theo đảo: `PlayBackdrop.tsx` (ký hiệu môn học trôi, màu theo `--island`). Màn chào: tiêu đề nảy từng chữ + `SeaBackground`.
- Màn chờ khi tải (CSS trong `index.html`), huy hiệu có vệt sáng, thú vui mừng khi đeo phụ kiện, khu nhà là sân cỏ có hàng rào (CSS `.yard`).
- Tiệm: thú đứng dưới đèn sân khấu (`.shop-stage`), món đồ đặt trên bệ (`.pedestal`); chạm bệ = **thử đồ** (chưa cần mua, `aria-pressed`, phụ kiện rơi xuống đầu + pháo giấy + "… trông thế nào nhỉ?").
- Màn kết quả: mỗi sao bật ra kèm tiếng `ting` (nhịp `STAR_STEP`), rồi khúc mừng; vỏ sò kiếm được bay về bộ đếm góc trên (`components/ShellFlight.tsx`, tối đa 8 chiếc, mỗi chiếc tiếng `coin` + bộ đếm nảy).
- Nhạc nền tự sinh (`platform/music.ts`): vòng giai điệu ngũ cung ~16 giây + nốt trầm, **mặc định tắt**, nút 🎵 trên bản đồ (localStorage `qdtt-music`). Im khi bấm tắt tiếng (`onMuteChange` trong `sfx.ts`) hoặc khi trang bị ẩn; nếu đã bật từ trước thì phát sau lần chạm đầu (`startMusicOnGesture` trong `main.tsx`). Hiệu ứng và nhạc dùng chung `audio()` của `sfx.ts`.
- **Lưu ý test E2E:** đừng dùng animation `transform` lặp vô hạn trên phần tử cần bấm — Playwright chờ phần tử "đứng yên" mãi. Dùng `box-shadow`/màu cho hiệu ứng lặp. Tương tự, nếu tâm phần tử bị phần tử khác che (SVG chồng nhau, vd. cửa nằm giữa thân nhà trong Ghép hình) Playwright cũng chờ mãi mà không báo "intercepts": bấm lệch bằng `{ position }` hoặc cho lớp trên `pointer-events: none`.
- Xem nhanh: `npm run dev` → `#/dev/gallery` (chỉ có ở dev).
- Mọi hoạt ảnh tôn trọng `prefers-reduced-motion` (`useReducedMotion` / media query).

## Ngôi Nhà Trên Đảo (2026-12-18, nhánh `feat/ngoi-nha`, ĐÃ gộp `master`)
Spec + mục 10 "Trạng thái triển khai": `docs/superpowers/specs/2026-12-18-ngoi-nha-tren-dao.md`. Bạn bè (chưa làm phía máy chủ): `docs/next/ban-be.md`.
**Bất biến quan trọng:** mọi thay đổi vỏ sò/sở hữu đi qua sổ cái (`earn`/`spend`), id khoản phải **cố định** khi việc đó chỉ được xảy ra một lần (quà, thành tích, nâng cấp nhà, xe, sơn, phụ kiện, quả, câu đố Hộ Vệ theo ngày) để gộp nhiều máy không nhân đôi; món mua nhiều lần (đồ nhà) dùng `buy:<uuid>`. Gộp khoản thu trùng id khác số → lấy số lớn hơn.
- [x] **Sổ cái vỏ sò** `core/wallet.ts` (`Ledger` earned/spent theo id, `balance`, `earn`, `spend`, `countOwned`, `mergeLedger`). `Profile.ledger` là nguồn sự thật, `Profile.shells` = số dư (luôn cập nhật qua `withLedger` trong `model.ts`). Hồ sơ cũ: `normalizeProfile` chuyển số vỏ cũ thành khoản thu id `legacy`. Đồng bộ: `mergeProfile` (`state/merge.ts`) hợp sổ cái + phụ kiện; `syncedRepo.pull` luôn gộp hồ sơ (không còn ghi đè).
- [x] **Hết cày vỏ**: `rewards.ts` `lessonReward` (chỉ lần đầu), `sessionReward` (thưởng chặng chỉ lần đầu/thêm sao; tuần tra +`PATROL_BONUS`=3). `completeLesson`/`finishSession` trả về số vỏ thật sự nhận → màn kết quả hiện đúng số đó. (`SessionSummary.shells` giờ chỉ là số tối đa, không dùng để cộng.)
- [x] **Mô hình nhà v2** `core/home.ts` (thuần, test `home.test.ts`): `ROOMS` (living, garden cấp 1; bedroom 2; kitchen, bath 3; study, pet 4; attic 5) với `spots` (wall/floor/yard, tọa độ %), `HOUSE_LEVELS` 1–5 (giá 150/300/500/800 + sao 12/30/50/75 + vùng 0/2/4/6), `HOME_ITEMS` 58 món bán (`asset: hi-<id>`, `kind`, `rooms`, `action` cho thú, `big`). Sở hữu = khoản chi `home:<id>` trong sổ cái; cấp nhà = khoản chi `house:<n>`; kho = mua − đặt (`inventory`). `placeItem/moveItem/storeItem`, `visibleLayout` (ẩn món đặt vượt số đã mua), `mergeHome` (từng phòng: `at` mới hơn thắng), `migrateHome` (12 ô cũ → Vườn + khoản chi giá 0 `legacy:home:<slot>`; chạy trong `normalizeProfile`).
- [x] **Store**: `buyHomeItem`, `placeHomeItem(room, spot, id, buy?)`, `moveHomeItem(room, from, to)`, `storeHomeItem`, `upgradeHouse`, `setHomeGoal`, `finishHomeIntro` (quà `den-long`, id cố định `gift:welcome`).
- [x] **Giao diện**: `HomeScreen` (nhà búp bê theo cấp `.dollhouse.lv-N`, phòng khóa hiện điều kiện, Vườn, Sổ Kế Hoạch, `GoalCard`, cảnh mở đầu 3 bước có giọng đọc, hoạt cảnh xây nhà), `RoomScreen` `/home/:roomId` (khung cảnh `RoomScene` co giãn bằng container query; nút Trang trí → khay Kho/Cửa hàng, chạm món → chỗ hợp lệ sáng → đặt; món Cửa hàng thì đặt thử mờ + "Mua · 🐚 n" / "Để dành món này"; chạm món đã đặt → dời/cất kho; thú tự đi tới dùng đồ mỗi 7 giây, chạm món thì thú tới ngay + câu thoại `home.act.*`). Bản đồ: "Đảo Nhà Của Em" (biểu tượng theo cấp nhà) + heo đất `GoalCard compact`.
- [x] **Đồ thành tích**: mỗi huy hiệu đạt được → món treo tường `huy-hieu-<badgeId>` (`HomeItem.award`, không bán: `isForSale`). `claimAwards` (khoản chi giá 0 id `award:<badgeId>`) chạy khi vào `HomeScreen` (sau cảnh mở đầu) → hộp "Quà thành tích đến nhà!".
- [x] **Hộ Vệ ghé thăm** `core/visits.ts` + `components/home/GuardianVisit.tsx`: Hộ Vệ của một vùng đã chinh phục (`progress.regions`, chọn cố định theo ngày) đứng trong Vườn ở màn Đảo Nhà; chạm → câu đố 1 câu (plugin mini-game thật, `createItemSource` của vùng, độ khó 2, không đụng mastery). Đúng: +1 vỏ, tối đa 3/ngày (id `visit:<ngày>:<n>`).
- [x] **Cây Tri Thức** `core/tree.ts` + `components/home/KnowledgeTree.tsx` (thẻ cạnh Sổ Kế Hoạch): giai đoạn theo sao (0/3/15/40/75), hoa = số kỹ năng mastery ≥80, quả = 3 lượt học mới nhất (khoản thu reason session/lesson/patrol) chưa hái; hái = khoản thu `fruit:<id>` +2.
- [x] **Tính giúp thú** `core/checkout.ts`: khi bấm Mua (đồ nhà) trẻ choi (≤100 vỏ) / tan (≤1000) được hỏi "mua xong còn bao nhiêu" 3 lựa chọn; đúng +1 vỏ (`rewardCheckout`), sai/bỏ qua vẫn mua. Chưa có công tắc ở góc phụ huynh (có nút "Bỏ qua, mua luôn").
- [x] **Sơn tường/sàn** `PAINTS` trong `core/home.ts` (12 mẫu, 2 mẫu mặc định miễn phí), mua một lần (`paint:<id>`), áp cho từng phòng trong nhà (`RoomLayout.wall/floor`, gộp cùng bố trí phòng); tab "Sơn" trong khay trang trí, xem thử trước khi mua.
- [x] **Xe cộ** `core/vehicles.ts` (7 xe 60→800 vỏ; xe lớn cần cấp nhà / số vùng), `GarageCard` trên màn Đảo Nhà, `HomeState.vehicle` = xe đang chọn; bản đồ hiện xe, chạm đảo → xe chạy tới (0,75 s, bỏ qua khi giảm chuyển động) rồi mới vào.
- [x] **Bộ sưu tập** `THEMES` + `roomTheme` (≥3 món cùng chủ đề trong một phòng → biểu ngữ + lấp lánh, thú nhảy; không thưởng vỏ). 9 chủ đề gồm "Phòng Truyền Thống" (huy hiệu).
- [x] **Thẻ "Bộ sưu tập"** dưới khung phòng (`themeProgress(room, layout)` trong `core/home.ts`): 3 chủ đề hợp phòng, đã có x/3, hình món mờ/rõ. Biểu ngữ chủ đề nằm góc trái trên (nút Trang trí ở góc phải). Xe đỗ trên bản đồ ở (90%, 88%).
- [x] **Góc phụ huynh**: "Phần thưởng & khu nhà" (cấp nhà, số món, vỏ theo nguồn: học/quả/Hộ Vệ/tính toán), công tắc `ProfileSettings.shopMath` (mặc định bật), "Bạn bè sẽ thấy gì (xem trước)" dùng `core/snapshot.ts` (`homeSnapshot`, `nicknameFor` — không tên thật/tiến trình/sổ cái).
- [x] **Tủ quần áo** (`tu-quan-ao`, phòng ngủ, 40 vỏ, hành động `dress`, hình SVG vẽ tay trong `custom-art.ts`): chạm (ngoài chế độ trang trí) → thú nói "Mình thay đồ nhé!" → sau `DRESS_MS` sang `/shop` với `state.back`; nút quay lại của tiệm về đúng phòng.
- [x] **Sân chơi** (`playground`, cấp 2, điểm đặt YARD, thẻ riêng dưới Vườn trên màn nhà):
  - `isOutdoor(room)` thay mọi chỗ so cứng `"garden"`: khu ngoài trời không có tab Sơn và `paintRoom` trả null.
  - 8 món mới. Xích đu và bập bênh là SVG vẽ tay trong `custom-art.ts`. Thêm chủ đề "Sân Chơi Sôi Động".
- [x] **Ao cá** (`pond`, cấp 1, mở khi chinh phục Hồ Chìm Nổi):
  - `RoomDef.region` cùng `roomOpen(room, level, conquered)` và `unlockedRooms(level, conquered = [])`. `conquered` lấy từ `Object.keys(progress.regions)`.
  - Chặn ở `RoomScreen`, `buyHomeItem` và thẻ trên màn nhà ("Mở khi chinh phục …"). `homeSnapshot` nhận thêm `conquered`.
  - 6 món mới. Hải đăng mini dùng lại hình hải đăng vẽ tay. Thêm chủ đề "Ao Sen Yên Bình".
- [x] **Giới hạn khu nhà** (`ProfileSettings.homeLimitMinutes`, góc phụ huynh: không giới hạn/10/15/20/30 phút):
  - Store có `homeToday`, nạp ở `selectProfile` từ dòng `homeTimeKey`. `isHomeResting(state)` cho biết đã hết giờ ở nhà.
  - `HomeScreen`/`RoomScreen` chụp trạng thái lúc vào màn: hết giờ ngày thì hiện `SleepScreen`, hết giờ nhà thì hiện `HomeRest` (mời ra đảo học). Các đảo học vẫn mở.
- [x] **Kính thiên văn** (phòng học/gác mái): chạm (ngoài chế độ trang trí) → `components/home/Stargaze.tsx` liệt kê từng đảo và hải đăng đã sáng / còn sương (thay "Đài quan sát" của spec 3.3).
- [x] **Thú phản ứng với đồ:**
  - Đặt món mới từ kho: thú chạy tới, ngạc nhiên (`wow`), rồi sau khoảng 2 giây dùng thử theo `action` của món.
  - Hành động mới `water` (tưới cây) cho chậu cây, cây dừa, cây cổ thụ.
- [x] **Giảm chuyển động:** `App.tsx` bọc `MotionConfig reducedMotion="user"`. CSS đã có `@media (prefers-reduced-motion)` tắt mọi animation.
- [x] **Ngủ trên giường:** `SleepScreen` có giường (`ownedCount(ledger, "giuong") > 0`) thì vẽ thú nằm trên giường + câu `sleep.inBed` (spec 3.8).
- [x] **Thời gian ở khu nhà:**
  - `PlaytimeTracker` (`App.tsx`) gọi `addPlaytime(s, "home")` khi hash bắt đầu bằng `#/home`. Thời gian này cộng vào tổng ngày và cộng thêm vào dòng riêng `"<ngày>:home"` (`homeTimeKey`, cùng bảng playtime, không đổi schema).
  - `getReport().homeWeek` trả tổng 7 ngày. Góc phụ huynh hiện "x phút học, y phút trang trí".
  - `syncedRepo.push` tách khóa bằng `rest.join(":")` vì ngày có thể chứa dấu ":".
- [x] **Màn kết quả**: `HomeNews` — heo đất còn thiếu bao nhiêu + "Cây Tri Thức có quả chín".
- [x] Bé Mầm: tự đọc to gợi ý trang trí và lời chào ở Đảo Nhà. Món đồ "nảy" khi xuất hiện.
- [x] E2E `e2e/smoke.spec.ts` test thứ 2: cảnh mở đầu → đặt đèn lồng vào Vườn → tải lại vẫn còn (chạy cả phone/tablet/desktop).
- Ghi chú: hình đồ là Fluent Emoji (`npm run art` sau khi thêm khóa `hi-*`); muốn đẹp hơn thì vẽ SVG riêng vào `custom-art.ts` cùng khóa. Ảnh chụp kiểm tra: `node scripts/shot-home.mjs <thư-mục> [url]` (cần dev server; bơm sẵn vỏ/sao/đồ vào IndexedDB).

## Hoạt hình + học theo Duolingo (2026-12-18, nhánh `feat/hoat-hinh`)
Spec: `docs/superpowers/specs/2026-12-18-hoat-hinh-duolingo.md` (bảng lấy/không lấy gì từ Duolingo — **không** streak/giải đấu/tim/rương ngẫu nhiên).
- **Nhân vật v2** `shell/components/character/`: `parts.tsx` (gradient, mắt bóng, lông mày, miệng, nước mắt, phụ kiện vẽ trong SVG), `species.tsx` (Rồng/Cú/Rùa × 3 giai đoạn, `PALETTES`, `ANCHORS` chỗ đeo phụ kiện), `character.css` (chuyển động theo `data-mood`), `useCharacterLife.ts` (con ngươi theo ngón tay, tự ngó quanh, cử động vặt `data-fidget`). 9 biểu cảm: idle, cheer, dance, sad, think, talk, sleep, wow, wave. Chạm thú → wow rồi cheer + tiếng `giggle`. Xem tất cả ở `#/dev/gallery`.
  - Lưu ý CSS: chỉ phần có class `char-*` dùng `transform-box: fill-box`; **đừng** gắn class `char-*` lên phần tử có thuộc tính `transform` (sẽ lệch). Tay vẽ sau đầu để giơ lên không bị che.
- **Truyện mở đầu vùng**: `components/RegionStory.tsx`. Truyện có 3 cảnh, mỗi cảnh có giọng đọc:
  - Thú tới vùng đang chìm trong sương mù.
  - Hộ Vệ tự giới thiệu, tên lấy từ nhãn `guardian-<vùng>` trong theme.
  - Thú rủ bé lên đường, hải đăng sáng lên.

  Truyện chỉ hiện khi vùng chưa có chặng nào xong và chưa xem trên máy này (`localStorage` khóa `qdtt-story-<profileId>-<regionId>`). E2E smoke đã thêm bước bấm qua truyện.
- **Hộ Vệ biết nói**: `play/Guardian.tsx` có bong bóng thoại thân thiện (`play.guardianSay.*`: mở đầu, trúng đòn ×3, dựng khiên, chịu thua). Hình vẫn là Fluent Emoji.
- **Ôn lại câu sai** (2026-12-18): `SessionState.missed` giữ tối đa `REVIEW_MAX`=3 câu sai ở lần đầu (chỉ bài luyện tập). Sau khi kết quả đã lưu, `play/ReviewRound.tsx` cho làm lại các câu đó: gợi ý tăng dần đến khi đúng, có nút "Bỏ qua". Vòng này **không** tính sao, mastery hay vỏ, rồi mới hiện màn kết quả.
- **Màn chơi**: `play/PromptBubble.tsx` (thú nói câu hỏi; miệng mấp máy khi giọng đọc phát — `audio.ts` `isSpeaking/onSpeakingChange`), `play/ProgressBar.tsx` (thanh dày, rực cam khi combo ≥3), `play/FeedbackSheet.tsx` (khung đáy: đúng/gợi ý/combo). `SessionState.combo` = số câu đúng lần đầu liên tiếp (chỉ để cổ vũ).
- **Kết quả**: thẻ chỉ số Chính xác / Thời gian / Vỏ sò (`ResultScreen` nhận `accuracy`, `seconds`); 3 sao hoặc tiến hóa → thú nhảy múa.
- **Lộ trình vùng**: băng tiêu đề (đảo, tên vùng, x/y chặng, Hộ Vệ), nút tròn 3D (vàng khi xong), nhãn "Bắt đầu", thú vẫy tay, cảnh vật `deco-*`; lắc trái phải theo `SWING`.

## Đã xong
- **Mốc A (demo chơi được):** 3 đảo (Toán sinh câu hỏi; Anh 58 câu; Lý 50 câu), 9 bài Khám phá, 6 mini-game, Hộ Vệ, sương mù/tuần tra, tiệm phụ kiện, góc phụ huynh (cổng phép nhân, thành thạo, lỗi hay gặp, giới hạn phút/ngày), IndexedDB, E2E Playwright.

## Mốc B — đang làm (tick khi xong)
- [x] Phụ huynh đổi dải tuổi của trẻ trong góc phụ huynh (`setTier` trong store)
- [x] Kiểm tra hành trang sau khi nở trứng (`core/placement.ts`, `shell/play/PlacementQuiz.tsx`; 5 câu Toán ở độ khó 3; có nút Bỏ qua)
- [x] Khu nhà `/home`: 9 món trang trí, lưới 12 ô, chạm để dời chỗ (`core/home.ts`, `Profile.home`, `normalizeProfile` cho dữ liệu cũ)
- [x] Nhiều vùng mỗi đảo (`/island/:id`, `isRegionUnlocked`: vùng sau mở khi hạ Hộ Vệ vùng trước; vùng không có kỹ năng cho dải tuổi thì ẩn) + "Núi Nhân Chia" (`subjects/math/muldiv.ts`, Chồi/Tán)
- [x] PWA: `public/manifest.webmanifest`, `public/icon.svg`, service worker sinh lúc build (`src/pwa/swSource.ts` + plugin trong `vite.config.ts`, precache toàn bộ bundle, `ignoreVary`), đăng ký trong `main.tsx` (chỉ bản build). Đã kiểm tra thủ công: offline vẫn tạo hồ sơ + chơi. Các màn (trừ hồ sơ) lazy-load. `base: "./"`.
- [x] Hiệu ứng âm thanh tổng hợp (`platform/sfx.ts`, nút 🔊/🔇 trên bản đồ, lưu localStorage)
- [x] Plugin `sort-bins` (chạm đồ vật → chạm nhóm) + vùng "Thung Lũng Nam Châm" (`phys.magnets`, id câu `ph2.*`) và "Vườn Thú" (`en.animals`, id `en2.*`).
- [x] Báo cáo 7 ngày cho phụ huynh (`WeekChart`, `repo.listPlaytime`, `lastNDays`; chạm cột để xem số phút) + số vùng đã chinh phục
- [x] Gợi ý việc tiếp theo trên bản đồ (`shell/suggest.ts`: tuần tra vùng có sương → nút chưa xong đầu tiên) + nút "Đi thôi!"
- [x] Xưởng câu hỏi (góc phụ huynh → tab "📝 Xưởng câu hỏi"): câu trắc nghiệm tự soạn, đủ 6 câu thì hiện "Đảo Của Em" (`content/custom.ts` → `buildCustomSubject`; `registry.setCustomSubject/getSubjects`; lưu ở bảng Dexie `custom` (schema version 2); store `loadCustomQuestions/saveCustomQuestions`)
- [x] Bãi Hình Khối (`subjects/math/shapes.ts`), Nhà Của Em, Xưởng Ánh Sáng → mỗi đảo 3 vùng
- [x] Xưởng câu hỏi: xuất/nhập JSON (`{format:"qdtt-questions",version:1,questions}`), hình minh họa (`CustomQuestion.image`)
- [x] Kiểm thử điện thoại (Playwright project `phone`), hoạt cảnh bước `show` (`VisualRow animated`), README
- [x] Bộ sưu tập huy hiệu `/badges` (11 huy hiệu, gồm 3 "Bậc Thầy" theo đảo; chỉ tính vùng dành cho dải tuổi của trẻ tính lại từ tiến trình — `core/badges.ts`, không lưu riêng; màn kết quả báo "Huy hiệu mới")
- [x] Màn ăn mừng khi thú tiến hóa (`ResultScreen evolved`), viền focus cho bàn phím
- [x] Tài khoản phụ huynh + đồng bộ Supabase (email + mật khẩu, offline trước, gộp không mất thành tích). Chi tiết, cấu hình và cách chạy test tích hợp: `docs/next/supabase-sync.md`. **Còn: chạy test tích hợp với một tài khoản thử** (cần chủ dự án tạo).

## Mốc C (sau)
- Đóng gói Capacitor: các bước ở `docs/next/capacitor.md`.
- Giáo viên/lớp học: phác thảo ở cuối `docs/next/supabase-sync.md`.
- Còn lại: CMS biên soạn có AI hỗ trợ (dựa trên Xưởng câu hỏi), AI trong game có rào chắn, đa ngôn ngữ UI.

## Nội dung hiện có
Toán: Rừng Cộng Trừ, Bãi Hình Khối (Mầm/Chồi), Núi Nhân Chia (Chồi/Tán), tất cả do bộ sinh câu hỏi tạo. Anh: Chợ Cảng (`en.*`), Vườn Thú (`en2.*`), Nhà Của Em (`en3.*`). Lý: Hồ Chìm Nổi (`ph.*`), Thung Lũng Nam Châm (`ph2.*`), Xưởng Ánh Sáng (`ph3.*`), Đồi Âm Thanh (`snd.*`). Cộng thêm Đảo Của Em tự soạn. Mỗi vùng Anh/Lý có khoảng 14–20 câu mỗi dải.

## Việc tiếp theo (theo thứ tự)
- **Ngôi Nhà — việc còn lại** (xem mục "Ngôi Nhà Trên Đảo" ở trên + spec mục 10):
  - Vẽ SVG riêng cho đồ nội thất và nhà. Hiện đang dùng Fluent Emoji; muốn đổi thì vẽ vào `custom-art.ts` cùng khóa `hi-*`.
  - Nội dung: ĐÃ đủ ≥ 18 món mỗi phòng (2026-12-29: ao cá 18, phòng của thú 18, gác mái 18; phòng khách/ngủ ~38). Thêm món: `item(...)` trong `core/home.ts` + khóa `hi-<id>` có emoji trong `assets/theme.ts`, rồi `npm run art` để sinh SVG Fluent.
  - ~~Sân chơi và ao cá riêng~~ ĐÃ có (phòng `playground` cấp 2, `pond` mở khi chinh phục Hồ Chìm Nổi — `core/home.ts`).
  - Giai đoạn 4 bạn bè: làm theo `docs/next/ban-be.md`, cần tài khoản Supabase thử.
0. **Tiếp đợt hoạt hình/Duolingo:** ~~vẽ Hộ Vệ SVG~~ ĐÃ làm (xem mục Lộ trình "nhà sáng tạo"). Màn đảo đã có thú nói theo tình hình: sương mù → vùng đang dở → cả đảo sáng (`island.say*`).
1. **Chạy test tích hợp Supabase** khi chủ dự án đã tạo tài khoản phụ huynh thử (hướng dẫn ở `docs/next/supabase-sync.md`). Nếu đăng ký báo lỗi email/redirect thì nhắc chủ dự án chỉnh Site URL.
2. **Nội dung:** ĐÃ đưa Vườn Thú, Nhà Của Em, Thung Lũng Nam Châm, Xưởng Ánh Sáng lên ~30 câu mỗi dải (2026-12-18, id `en2/en3/ph2/ph3.<dải>.1NN`; thêm 18 con vật, 11 đồ vật, la bàn/kính lúp/kính râm… vào theme).
   - Đã bù: `en.numbers` mam lên 15 câu (số 1–10), `phys.materials` tan lên 10, `phys.density` tan lên 14. `en.vocab` tan lên 22 (đã sửa lỗi "a grapes"/"a orange"). Cách làm nhanh: viết script Python tạm ở scratchpad nối thêm vào `items.json` (đừng định dạng lại câu cũ), id mới không trùng, rồi chạy `npm run validate:content`.
3. **Mốc C:** đóng gói Capacitor (`docs/next/capacitor.md`). Lớp học trên một máy ĐÃ có (tab "Lớp học"); lớp học qua mạng ĐÃ viết (chờ chạy `0002_classes.sql`).

## Hoạt hình "như phim" (2026-12-18)
Kịch bản và danh sách việc: `docs/superpowers/specs/2026-12-18-hoat-hinh-dien-anh.md`. Đã làm:
- **Âm thanh hoạt hình** (`platform/sfx.ts`): `whoosh`, `boing`, `pop`, `poof`. Nốt thứ 4 trong mảng là tần số trượt tới.
- **Nhân vật:**
  - Biểu cảm `cast` (lấy đà rồi tung chiêu, lông mày quyết tâm).
  - Chân có class `char-foot-l/r`, bước luân phiên khi khung chứa có `data-walking`.
- **Trận Hộ Vệ:**
  - Thú `cast` trong `ATTACK_MS` (SessionPlayer).
  - Lúc đạn tới: chữ tượng thanh (`COMIC`), Hộ Vệ bẹp rồi giãn, sao choáng (`.dizzy`), rung `.play-body`, tiếng `boing`/`pop`/`poof`.
  - Thua thì ngồi choáng, không ngã.
- **Chuyển cảnh iris** (`components/Iris.tsx`, `IrisLayer` trong App): `irisTo(go, origin)` dùng khi đi qua cửa trong nhà và khi bắt đầu bài ở RegionScreen.
- **Cảnh có sự sống** (`components/home/Ambient.tsx`): nắng và bụi trong nhà; mây và bướm ở vườn, sân chơi; cá nhảy ở ao.
- **Đồ đạc:**
  - Nhún thạch khi chạm, kèm tiếng `boing`.
  - Món đang dùng tỏa sáng (tivi chớp xanh).
  - Thú nằm hẳn trên giường khi ngủ.
- **Hướng dẫn lần đầu vào phòng:** bàn tay và dòng chữ, nhớ bằng localStorage `qdtt-walk-tip`.
- **Cảnh phim tiến hóa** trên màn kết quả (`EvolutionCinematic`).

## Linh vật, đòn đánh Hộ Vệ, nhà kiểu Avatar (2026-12-18)
- **7 loài thú** (`core/companion.ts`): rong-lua, cu-meo, rua-bien, cùng 4 loài mới tho-ngoc, gau-truc, cao-nho, chim-canh-cut.
  - Hình vẽ của 4 loài mới nằm ở `shell/components/character/species2.tsx`.
  - Thêm loài: kiểu và `COMPANION_SPECIES`, `PALETTES`, `ANCHORS`, `SPECIES_ART` (species.tsx), `SPECIES_NAMES` (Companion.tsx), `SPECIES` (snapshot.ts), `EGG_COLORS` (CreateProfileScreen), chiêu trong `play/attacks.tsx` (`SHOT`, `GLOW`), và khóa i18n `play.attack.<loài>`.
  - Xem mọi loài tại `#/dev/gallery`.
- **Đòn đánh Hộ Vệ** (`play/attacks.tsx`, `Guardian` nhận `attacker`):
  - Đạn bay vòng cung từ `.prompt-row .companion-body` tới thân Hộ Vệ trong `ATTACK_MS` = 520 ms. Lúc đó Hộ Vệ mới giật lùi, hiện −1 và mất tim (state `landed`).
  - Khi Hộ Vệ dựng khiên, đạn bật ra. Bật giảm chuyển động thì không vẽ đạn.
- **Nhà kiểu Avatar** (`RoomScreen` → `usePet`, hình học thuần ở `components/home/walk.ts`):
  - `.room-walk` phủ phần sàn: chạm sàn → `walkTarget` → thú đi, thời gian `walkMs` tỉ lệ quãng đường.
  - `standAt`: món `sit`/`sleep` đặt trên sàn thì thú ngồi/nằm lên món, các món khác thì đứng cạnh.
  - z-index của thú = round(y) để có chiều sâu với đồ đạc.
  - Cửa hai bên theo `WALK_ORDER` (ao → sân chơi → vườn → phòng khách → ngủ → bếp → tắm → học → phòng thú → gác mái; phòng chưa mở bị bỏ qua). Đi qua cửa: `navigate(..., { replace: true, state: { enter } })`; `<Room key={room.id}>` remount.
  - Chạm thú → `poke` (nói `home.petSay0-3`). Sau một lệnh của bé, thú không tự đi dạo trong 12 giây.
  - Điện thoại dọc (`useTallRoom`, cùng media query với CSS): khung 4:5. Phòng trong nhà đổi tọa độ dọc bằng `viewY`/`logicalY` (tường 59% → 40%), CSS dùng biến `--wh`/`--fh`.
- Tiếng của đồ: `components/home/itemTunes.ts` (`ITEM_TUNES`: đàn piano, guitar, đồng hồ báo thức, vịt cao su, ếch, chuông gió) phát khi bé chạm/đặt món và thú tới dùng; thú tự đi dạo thì im (`goTo(..., quiet)`); dừng khi thú đi chỗ khác.
- Ý tưởng tiếp (thú nằm khi ngủ đã có: `data-lying`): nhiều thú cùng phòng khi có bạn bè (giai đoạn 4); hoạt ảnh dùng đồ riêng (mở tủ lạnh…; tivi đã chớp sáng).

## Nội dung bổ sung gần nhất (2026-12-18)
- `phys.materials` dải choi: thêm `ph.choi.101-108` (đồng xu, đinh, gương, ô kính, núi, nĩa, cùng 2 câu ghép).
- `en.numbers` dải choi: thêm `en.choi.101-106` (nghe số, phân biệt số "teen" như 13/3, 17/7, 18/8).
- Kỹ năng còn mỏng (theo kỹ năng × dải): `phys.materials` tan (10), `en.numbers` mam (15), `phys.density` tan (14), `en.sentences` tan (18). Đếm bằng cách gom `items.json` theo `(skillId, tier)`.

## Lộ trình "nhà sáng tạo" (2026-12-18) — spec `docs/superpowers/specs/2026-12-18-lo-trinh-nha-sang-tao.md`
- **A. Tab "Lớp học"** (giáo viên), ĐÃ xong:
  - Có trong góc phụ huynh khi máy có ít nhất 1 hồ sơ. Logic thuần ở `shell/screens/classReport.ts` (`classRow`, `classCsv`); giao diện ở `ClassOverview.tsx`.
  - Bảng gồm: sao, vùng chinh phục/tổng (theo dải tuổi), phút tuần này, kỹ năng yếu nhất (chỉ tính kỹ năng đã chơi), lỗi hay gặp nhất.
  - Chạm tên bé thì mở báo cáo riêng. Có nút tải CSV (có BOM cho Excel) và nút In (`@media print` ẩn thanh trên/tab/nút).
- **B. "Cùng con thử ở nhà"**, ĐÃ xong:
  - Mỗi errorTag có 1 hoạt động 5 phút: khóa `homeTips.<tag với . → _>` trong `vi.json`. Thêm errorTag mới thì nhớ thêm tip, nếu không mục đó chỉ hiện tên lỗi.
  - Báo cáo từng bé có nút "In báo cáo".
- **C. Hộ Vệ vẽ tay**, ĐÃ xong:
  - Code ở `components/character/guardians.tsx` (`GUARDIANS` theo id vùng, `GuardianArt`), bọc qua `components/GuardianFace.tsx` (không có bản vẽ thì quay về Asset emoji).
  - 5 biểu cảm: idle, proud (đỡ đòn), hurt (mắt >< khi trúng), dizzy (mắt xoắn), happy (thua thì cười vẫy tay).
  - Trong trận (`play/Guardian.tsx`): sau mỗi lần trúng là hurt → dizzy (0,7 s) → idle (1,7 s). Khi thua: dizzy → happy.
  - Còn dùng ở RegionStory, đường vùng và GuardianVisit (happy). Vùng mới thì thêm mục vào `GUARDIANS`; test `guardians.test.tsx` kiểm mọi khóa `guardian-*` trong theme đều có bản vẽ.
  - Xem đủ ở `#/dev/gallery`.
- **D. Kiểu chơi thứ 8 "Lật thẻ" (`memory-flip`)**, ĐÃ xong:
  - Payload giống drag-match (`pairs`, 2–6). Lúc đầu xem trước mọi thẻ trong `previewMs(n) = 1400 + 500n` ms rồi úp lại; cặp sai úp lại sau `FLIP_BACK_MS`.
  - Chỉ tính sai (`match.wrong`) khi bạn của thẻ vừa lật đã từng lộ ra; lượt dò đầu không bị phạt.
  - Gợi ý bậc 2 cho xem lại toàn bộ, bậc 3 phát sáng một cặp.
  - Nội dung: `en.choi.107-108`, `en.tan.111`, `en2.choi.131-132`, `en2.tan.160`, `en3.choi.131-132`, `en3.tan.160`, `en4.choi.22`, `ph.choi.109`.
- **E. Đánh bóng**, ĐÃ làm:
  - Tia nắng xoay sau 3★ và khi tiến hóa (`.result-rays`). Thú nhảy bật vào màn kết quả (squash/stretch).
  - Bóng mây trôi trên biển.
  - Toán dải Chồi độ khó 1–2: khoảng 20% số câu là lật thẻ "phép tính ↔ kết quả" (`memoryItem` trong `math/generator.ts`). Quyết định dùng một bộ sinh riêng nên các phép tính cũ theo seed giữ nguyên.
- **F. Giao bài** (giáo viên/phụ huynh), ĐÃ xong:
  - Lưu ở `ProfileSettings.assignedRegion` / `assignedNote` (settings đồng bộ dạng JSON nên không cần migration).
  - `suggestNext(..., assigned)` ưu tiên vùng được giao, kể cả trước tuần tra. Nếu vùng còn khóa thì dẫn theo đường đảo tới nó. Khi vùng đã chinh phục thì quay về gợi ý thường.
  - `assignmentStatus` tính tiến độ.
  - Giao diện:
    - `AssignPanel.tsx` trong báo cáo từng bé.
    - Tab Lớp học: cột "Bài được giao" (có cả trong CSV) và nút "Giao cho cả lớp" (bỏ qua bé có dải tuổi không có vùng đó).
    - Bản đồ: lời thú nói `map.suggestAssigned` + lời nhắn; ghim 📌 `.island-pin` trên đảo.
- **G. Hiệu ứng dùng đồ trong nhà**, ĐÃ xong. Trong `RoomScreen`, `Pet.act` + `ACT_FX` cho các ký hiệu bay quanh thú:
  - ăn: vụn bánh + tim;
  - chơi: nốt nhạc;
  - đọc: chữ;
  - ngửi: tim/hoa;
  - xem: sao.

  Ngủ trên giường thì có `.pet-blanket`.
- **H. Lật thẻ có giọng đọc cho Mầm**, ĐÃ xong:
  - Payload `memory-flip` thêm `pairs[].say` + `lang` (mặc định en-US). Lật thẻ thì đọc to từ đó.
  - Câu mới `en.mam.111-112`, `en2.mam.117-118`, `en3.mam.117`, `en4.mam.12`: hai hình giống nhau, thẻ phải có chữ.
- **I. Giấy khen**, ĐÃ xong:
  - Component `components/Certificate.tsx` (`canCertify`), màn `#/certificate/:regionId` (chỉ khi vùng đã chinh phục, nếu không thì về bản đồ).
  - Mở từ nút "Giấy khen của em" ở màn vùng, và từ danh sách "Giấy khen" trong báo cáo phụ huynh (mở dạng hộp thoại).
  - Khi in: `body:has(.cert-sheet)` chỉ in tờ giấy khen, khổ A4 ngang.
- **J. Lật thẻ đếm cho Toán Mầm**, ĐÃ xong:
  - `countingMemoryItem` trong `math/generator.ts`: khoảng 20% câu `math.add` dải Mầm độ khó 1–3 thành trò ghép số ↔ nhóm hình. Thẻ hình dùng `Card.count`, có trong `CardSchema`, tối đa 10. Lật thẻ thì đọc số bằng tiếng Việt.
  - Bộ giải E2E (`answerUntil`) đã biết chơi lật thẻ. Thời gian E2E vì thế tăng lên khoảng 50–60 giây.
- **K. "Bạn có biết?"**, ĐÃ xong:
  - Nội dung ở `content/facts.ts`: `FUN_FACTS` theo vùng, mỗi vùng ít nhất 5 câu, có test.
  - `factFor(region, n)` xoay vòng tất định; giữ phép tính trên một dòng bằng NBSP.
  - Màn kết quả hiện thẻ `role="note"` có nút đọc to. Vùng mới thì nhớ thêm câu.
- **L. Phiếu luyện tập in được**, ĐÃ xong:
  - Logic ở `shell/screens/worksheet.ts`: `worksheetProblems` lấy 12 phép tính viết từ bộ sinh Toán theo kỹ năng và độ khó hiện tại. Mầm dùng mức Chồi dễ nhất.
  - Giao diện `WorksheetPanel.tsx` nằm trong báo cáo từng bé: chọn kỹ năng, "Đổi đề khác", In.
  - Khi in: lớp chung `.print-sheet` (giấy khen cũng dùng). Named page `@page worksheet` khổ A4 dọc, `@page cert` khổ A4 ngang. Đáp án in sang trang 2 (`break-before`). Đã kiểm bằng `page.pdf`.
  - E2E nhà: chờ món đặt được ghi xuống IndexedDB rồi mới reload (trước đây thỉnh thoảng lỗi do chạy đua).
- **M. Thẻ "Góc phụ huynh có gì?"**, ĐÃ xong: `ParentGuide` trong `ParentScreen.tsx`, khóa i18n `guide.*`. Bấm ẩn thì nhớ bằng localStorage `qdtt-parent-guide`. Có tính năng mới cho phụ huynh thì thêm một dòng vào `GUIDE_ITEMS`.
- **N. Bầu trời theo giờ thật**, ĐÃ xong:
  - Hàm `shell/daypart.ts`: sáng 5–10 giờ, ngày 10–17 giờ, chiều 17–19 giờ, đêm 19–5 giờ.
  - MapScreen có `data-daypart` và lớp `.sky-tint` (trăng, sao, mặt trời).
  - Ban đêm thú thêm câu `map.lateNudge` nhắc đi ngủ sớm.
  - Test cố định giờ bằng `vi.useFakeTimers({ toFake: ["Date"] })`. Khi chụp màn hình thì dùng `page.clock.setFixedTime` và chờ khoảng 7 giây sau mỗi lần đổi trang: hiệu ứng chuyển trang chạy chậm khi đồng hồ bị cố định, chụp sớm sẽ ra trang trống.
- **O. Nhà ban đêm**, ĐÃ xong:
  - `RoomScene` tính `night` (trừ ảnh thu nhỏ `mini`) và truyền vào `Ambient`.
  - Ban đêm: lớp tối `.amb-dark`. Trong nhà có ánh trăng thay tia nắng. Vườn và sân chơi có sao `.amb-star` và đom đóm `.amb-firefly` thay cho bướm.
  - Đồ phát sáng (`LIGHTS` trong RoomScene: đèn ngủ, đèn ngôi sao, đèn lồng, tivi) có `data-light` và tỏa sáng ban đêm. Test ở `RoomScene.test.tsx`.
- **P. Thú tự đi ngủ ban đêm**, ĐÃ xong:
  - Hàm thuần `wanderPlan` trong `walk.ts` quyết định thú làm gì khi bé để yên. Ban đêm, nếu phòng có giường thì thú lên giường ngủ và nằm yên.
  - Chạm vào thú thì `act` bị xóa: thú dậy chơi, sau 12 giây tự về giường ngủ tiếp.
- **Q. Phim hải đăng sáng**, ĐÃ xong:
  - Component `components/LighthouseCinematic.tsx`, 3 pha `dark` → `light` (1,1 s) → `friend` (2,7 s).
  - Chạy khi chinh phục vùng lần đầu: `SessionPlayer` truyền `lighthouse={region.id}` cho ResultScreen. Phim này chạy trước phim tiến hóa (`film` = "lighthouse" | "evolve").
  - Xem ở `#/dev/gallery` (nút "Xem cảnh hải đăng").
- **R. Kiểu chơi thứ 9 "Phòng thí nghiệm nam châm" (`magnet-lab`)**, ĐÃ xong:
  - Payload `{ object: {asset, name}, magnetic, misconceptionTag? }`, giống float-sink-lab. Nam châm trượt tới trong `PULL_MS`; vật sắt bật dính vào.
  - Nội dung `ph2.mam.117-121`, `ph2.choi.133-137`, `ph2.tan.159-163`. Nhẫn vàng gắn tag `physics.all-metals-magnetic`.
  - Xem ở `#/dev/gallery`.
- **S. Kiểu chơi thứ 10 "Thí nghiệm đèn pin" (`light-lab`)**, ĐÃ xong:
  - Payload `{ object: {asset, name}, transparent, misconceptionTag? }`.
  - Bật đèn pin trong `SHINE_MS`. Vật trong suốt làm tường sáng lên (`.llab-spot`); vật chắn sáng in bóng đen lên tường (`.llab-shadow`).
  - Nội dung `ph3.mam.117-121`, `ph3.choi.133-137`, `ph3.tan.159-163`.
- **Gợi ý tiếp theo:**
  - Lớp học trên mạng (Supabase, cần tài khoản thử).
  - ~~Quà giữa đường cố định~~ ĐÃ làm: rương giữa đường (`core/chest.ts`, `components/TrailChest.tsx`) sau chặng giữa (`chestAfter`), +`CHEST_SHELLS`=5 một lần, khoản sổ cái `chest:<vùng>` lý do "chest" (báo cáo phụ huynh tính vào "học"). Store `openRegionChest`.
  - ~~Kiểu chơi "nối số" cho Toán Mầm~~ ĐÃ làm (`connect-dots`).
  - ~~Thí nghiệm âm thanh cho vùng mới~~ ĐÃ làm: **Đồi Âm Thanh** (`doi-am-thanh`, kỹ năng `phys.sound` cả 3 dải, Hộ Vệ Dơi `guardian-doi-am-thanh`, 5 chuyện vui). Kiểu chơi thứ 12 `sound-lab`: payload `{ask: loud|soft|high|low, options[2–3]{id,asset,name,freq,volume}, answerId, misconceptionTag?}`; schema tự kiểm đáp án là vật to/nhỏ/cao/trầm nhất duy nhất. Chạm vật → `playTone(freq, volume)` trong `platform/sfx.ts` + vẽ sóng (cao = dày, to = cao sóng) nên tắt loa vẫn chơi được. Nội dung `snd.<dải>.001–016` (10 thí nghiệm + 6 trắc nghiệm mầm/chồi, 8 + 8 tán) và 3 bài Khám phá; 9 thẻ lỗi `physics.*` (nhỏ-trầm, dây to-cao, to≠cao, khoảng cách, thước dài, dây chùng, cốc nước) có mẹo ở nhà.

## Khu người lớn: phụ huynh & giáo viên (2026-12-18) — spec `docs/superpowers/specs/2026-12-18-khu-nguoi-lon.md`
Phản hồi chủ dự án: vai trò chưa rõ, tạo tài khoản khó, soạn đề "chưa dùng được". Đã làm:
- **Bộ đề v2** (`content/custom.ts`, giao diện `screens/QuestionStudio.tsx` + `screens/studio/*`):
  - 5 dạng câu, chạy trên mini-game có sẵn: trắc nghiệm, đúng/sai, điền số (number-input), sắp xếp (order-sequence, đọc tiếng Việt), nối cặp (drag-match).
  - Thêm trường tùy chọn vào `CustomQuestion` (`kind`, `pairs`, `setId`, `setName`), nên không phải đổi lưu trữ hay đồng bộ.
  - Mỗi bộ đủ `CUSTOM_MIN` = 6 câu thành một vùng `open: true` trên Đảo Của Em (`Region.open` bỏ khóa theo thứ tự). Bộ mặc định giữ id `bo-cau-hoi`; bộ khác là `bo-de-<setId>` và dùng chung Hộ Vệ Kỳ Lân (`guardianKey()` trong `assets/theme.ts`).
  - Giao diện: sửa câu, "Chơi thử" (`QuestionPreview`), dán nhiều dòng (`parsePastedQuestions`, ngăn bằng `|` hoặc Tab), bộ mẫu `SAMPLE_SETS`, in phiếu có đáp án (`SetSheet`), file chia sẻ v2 (vẫn đọc được v1).
  - Vùng tự soạn tự xuất hiện trong "Giao bài" và "Giao cho cả lớp".
- **Vai trò** (`screens/adult/role.ts`, localStorage `qdtt-adult-role`):
  - Sau cổng phép nhân, `RolePicker` hỏi "Bạn là…". Phụ huynh thấy: Các con · Soạn bài · Tài khoản. Giáo viên thấy: Lớp học · Soạn bài · Tài khoản.
  - Hướng dẫn riêng theo vai trò (`qdtt-parent-guide` / `qdtt-teacher-guide`).
  - Báo cáo một bé chia 3 mục con: Tổng quan, Bài tập (giao bài, phiếu), Cài đặt (dải học, giới hạn giờ, xem trước bạn bè, xóa).
- **Thêm hồ sơ không qua ấp trứng** (`adult/AddChildren.tsx`): phụ huynh nhập tên + tuổi; giáo viên dán danh sách tên (bỏ số thứ tự, bỏ trùng, bỏ tên đã có), chọn lớp → tuổi. `createProfile({ select: false })`, thú chọn loài ít dùng nhất (`leastUsedSpecies`).
- **Tài khoản** (`adult/AccountPanel.tsx`, thay cho SyncPanel):
  - Nói rõ tài khoản để làm gì và rằng không bắt buộc.
  - Tab "Tạo tài khoản mới" / "Tôi đã có tài khoản"; nhập lại mật khẩu, hiện/ẩn mật khẩu; bước "Gần xong rồi!" chờ xác nhận email.
  - Quên mật khẩu → đặt mật khẩu mới. Lỗi Supabase được dịch sang tiếng Việt ở `adult/authErrors.ts`.
  - `syncService` chuyển sang `flowType: "pkce"`. Liên kết trong email quay về `?auth=confirm|reset#/parent`; khi khởi động, app đổi `code` lấy phiên đăng nhập và đặt `status.recovery` / `status.notice`.
  - **Việc chủ dự án cần làm trên Supabase:** vào Authentication → URL Configuration → Redirect URLs, thêm `http://localhost:5173/**` và địa chỉ bản chạy thật. Nếu không, liên kết xác nhận/đặt lại mật khẩu sẽ về Site URL mặc định. Phần này chưa thử được với máy chủ thật.
- **Sao lưu bằng file** (`state/backup.ts`, `adult/BackupPanel.tsx`, mục Tài khoản): tải toàn bộ dữ liệu thành file `qdtt-backup` v1; khôi phục bằng cách gộp (`mergeProfile`/`mergeProgress`). Hồ sơ đã có thì giữ cài đặt trên máy; thời gian chơi lấy số lớn hơn mỗi ngày; bộ đề thêm câu chưa có.
- **"Tuần này của bé"** (`screens/weekSummary.ts`, i18n `summary.*`): vài câu nhận xét ở đầu mục Tổng quan (thời gian, sao/vùng, kỹ năng vững nhất, kỹ năng cần luyện, bài được giao hoặc gợi ý giao bài).
- **In phiếu cho cả lớp** (`screens/ClassSheets.tsx`): mỗi bạn một phiếu Toán theo kỹ năng yếu nhất (`worksheetSkills` trong `worksheet.ts`); trang cuối là đáp án cả lớp. Đã sửa lỗi tờ in dài bị cắt còn 1 trang (`body:has(.print-sheet) .screen { overflow: visible; position: static }`).
- **Kết quả theo vùng / bộ đề** (`classReport.ts` `regionResults`, `RegionResultsTable.tsx`): trong mục Lớp học, chọn một vùng → bảng sao từng chặng + thành thạo của từng bạn; tự chuyển sang vùng vừa giao cho cả lớp. Nút "Tải bảng này (Excel)" (`regionResultsCsv`; tải file qua `shell/download.ts` dùng chung).
- **Nối số** (`minigames/connect-dots`, `subjects/math/dots.ts`): 8 hình (lều, quà, nhà, núi, thuyền, cá, tim, sao). Mầm (cộng/trừ) đếm 1→N, số điểm theo độ khó (`DOTS_MAX`); Chồi (phép nhân) đếm thêm 2/5/10. Chỉ xuất hiện khi xin 1 câu (~15%, bộ sinh riêng `seed ^ 0x51ed2701` nên phép tính theo seed cũ không đổi), không vào phiếu in. Lỗi: `count.sequence` / `count.skip` (có mẹo ở nhà).
- **Đáp án bằng hình** (trắc nghiệm tự soạn): `CustomQuestion.answerImages` (cùng thứ tự `answers`, null = không hình) + `pictureOnly` (đáp án có hình thì ẩn chữ — cho bé chưa đọc được hoặc học từ tiếng Anh). Form có ô chọn hình cho từng đáp án (`AnswerPicture`, danh sách `ANSWER_PICTURES`); file chia sẻ mang theo hai trường này. Phiếu in vẫn dùng chữ.
- **Lấy câu từ ngân hàng** (`studio/BankPanel.tsx`, `studio/bankSet.ts`): chọn dải + vùng (mọi vùng có câu trắc nghiệm soạn sẵn: Anh, Lý) + số câu → chép sang bộ đề đang mở. Đáp án đúng lên đầu; phương án chỉ có hình → chữ = tên hình trong theme + `pictureOnly`; hình câu hỏi (1 visual) → `image`. Câu không hợp lệ với luật câu tự soạn bị bỏ.
- **Tạo nhanh đề Toán** (`studio/MathPanel.tsx`, `studio/mathSet.ts`): trong Soạn bài chọn phép tính (cộng/trừ/nhân/chia), 5 mức (lớp 1 → lớp 4–5, ánh xạ dải + độ khó của bộ sinh), số câu, kiểu trả lời (tự gõ số / chọn đáp án với 3 phương án sai gần đúng) → xem trước, "Đổi câu khác", thêm vào bộ đề đang mở.
- **Thẻ tên cả lớp** (`ClassCards.tsx`, nút "In thẻ tên"): mỗi bạn một thẻ có thú đồng hành + tên để bé chưa đọc thạo tìm hồ sơ. Thêm học sinh/thêm con giờ chọn loài ít dùng nhất (`leastUsedSpecies` trong `core/companion.ts`).
- **"Cả lớp tuần này"** (`classInsights` trong `classReport.ts`, ô trên bảng lớp): số bạn đã học tuần này, kỹ năng yếu chung (<70%) và lỗi chung, kèm gợi ý dùng "Tạo nhanh đề Toán" rồi giao cả lớp.
- **Câu nhiều bạn sai** (bộ đề tự soạn): `SessionState.firstTries` / `SessionSummary.firstTries` ghi kết quả lần thử đầu từng câu; `applySessionSummary` cộng vào `ProfileProgress.questions` (khóa = id câu tự soạn, qua `customQuestionId`; câu khác không lưu); `mergeProgress` lấy max từng số đếm. Trong "Kết quả theo vùng", chọn một bộ đề tự soạn → danh sách câu theo tỉ lệ sai lần đầu, kèm tên các bạn sai (`questionResults` trong `classReport.ts`). Phụ huynh: mục Tổng quan của bé có "Câu tự soạn … còn sai" (`CustomMissed` trong `ParentScreen.tsx`). Nút "Tạo bộ ôn từ các câu sai" (`reviewQuestions`): chép câu bị sai (khó nhất trước, bù cho đủ 6) sang bộ mới "Ôn lại: …" với id mới, rồi giáo viên giao bộ đó cho cả lớp. Trường mới tùy chọn nên không cần đổi Dexie/Supabase (progress là jsonb).
- **Xếp tên kiểu lớp học Việt Nam** (`lib/names.ts`: theo chữ cuối rồi tới cả họ tên) cho bảng lớp, phiếu cả lớp, và màn chọn hồ sơ khi có hơn 6 hồ sơ (thẻ nhỏ hơn, `data-many`).

## Đảo Chữ Việt (2026-12-18)
- Môn thứ 4 `src/subjects/vietnamese/` (đứng thứ hai trong `SUBJECTS`, sau Toán): đảo `chu-viet` ở bản đồ (44%, 40%), 2 vùng.
  - **Làng Chữ Cái** (`vi.letters` mầm/chồi, `vi.tones` chồi/tấn): nghe tiếng chọn hình, chữ cái đầu, âm ghép ch/tr/kh/ng/th/nh/gi, 6 dấu thanh, hỏi/ngã (câu thần chú “Chị Huyền mang Nặng Ngã đau…”). Hộ Vệ: Cú đeo kính.
  - **Phố Từ Ngữ** (`vi.words` mọi dải, `vi.spelling` chồi/tấn, `vi.sentences` tấn): tên sự vật, loại từ, trái/cùng nghĩa, c/k, g/gh, ng/ngh, s/x, ch/tr, xếp câu, dấu câu. Hộ Vệ: Cáo đội mũ tốt nghiệp.
- 120 câu (`vi.<dải>.NNN`) + 6 bài Khám phá, sinh một lần bằng script Python tạm; giờ JSON là bản gốc. 15 nhãn lỗi `viet.*` kèm gợi ý 5 phút cho phụ huynh. Huy hiệu "Bậc Thầy Chữ Việt".
- Hộ Vệ có thêm phụ kiện `glasses` / `cap` trong `guardians.tsx`.
- Khu nhà: 6 món phòng học (sổ tay, bút máy, truyện cổ tích, đèn dầu, bảng chữ cái, cuộn thư cổ) + bộ sưu tập **Góc Đọc Sách** (cùng chồng sách cũ).
- Thêm 2 vùng: **Vườn Vần** (`vi.rhymes` chồi/tấn: vần, âm cuối n/ng, t/c — Hộ Vệ Ong) và **Thư Viện Truyện** (`vi.reading` chồi: 5 mẩu truyện 2–3 câu, đáp án bằng hình khi được; tấn: 6 đoạn truyện tự viết, câu hỏi chi tiết/ý nghĩa, xếp câu thành truyện — Hộ Vệ Gấu đeo kính). Tổng 287 câu (16–34 câu mỗi vùng × dải), 10 bài Khám phá.
- `multiple-choice` có trường tùy chọn `passage` (≤500 ký tự): thẻ đoạn văn + nút "Đọc cho em nghe" — dùng được cho mọi môn.
- Đảo Ngôn Từ có vùng thứ 4 **Góc Truyện Tranh** (`goc-truyen`, `en.reading` dải tấn, Hộ Vệ Ếch đội mũ): 7 truyện tiếng Anh A1 tự viết (27 câu), câu hỏi tiếng Việt, đáp án là từ tiếng Anh. Payload dùng `passageLang: "en-US"` (đoạn văn đọc bằng giọng Anh, câu hỏi giọng Việt).
- Xưởng câu hỏi: câu trắc nghiệm/đúng-sai có ô **Đoạn văn đọc hiểu** (`CustomQuestion.passage`, `KIND_HAS_PASSAGE`); dán hàng loạt dùng dòng `> đoạn văn` cho các câu bên dưới; phiếu in hiện đoạn văn một lần cho nhóm câu liền nhau; bộ mẫu "Đọc hiểu: Chú mèo Mướp". Đi qua file chia sẻ và bộ đề của lớp trên mạng. Câu có thể đánh dấu **tiếng Anh** (`CustomQuestion.lang = "en-US"`, dán bằng dòng `@en`/`@vi`): đề, đoạn văn, các bước sắp xếp đọc bằng giọng Anh.
- Nên mở rộng: thêm đoạn truyện (mỗi đoạn 2–4 câu hỏi). `vi.words` dải chồi đã có 20 câu; `vi.reading` chồi thêm 2 truyện (tổng 301 câu).

## Báo cáo phụ huynh gọn theo đảo (2026-12-18)
- Mục “Mức thành thạo” là `shell/screens/adult/SkillMastery.tsx`: mỗi đảo là một khối `<details>` (mở sẵn nếu bé đã luyện), dòng tóm tắt “x/y kỹ năng đã luyện · trung bình z%”. Kỹ năng chưa luyện chỉ hiện tên dạng thẻ nhỏ, không có thanh trống. Trước khi in (`beforeprint`) mở hết các đảo.

## Chợ Đồng Hồ — vùng Toán thứ 4 (2026-12-18)
- Vùng `cho-dong-ho` trên Đảo Số Học (Hộ Vệ: Mèo Bán Hàng đội mũ), bộ sinh `src/subjects/math/measure.ts` (gọi từ `generateMath`):
  - `math.compare` (mọi dải): mầm so nhóm hình nhiều hơn/ít hơn (2–3 nhóm, đếm được); chồi/tấn chọn dấu < > =, số lớn nhất/bé nhất, xếp từ bé đến lớn (order-sequence).
  - `math.time` (chồi/tấn): đọc đồng hồ giờ đúng / giờ rưỡi (hình `clock-H`, `clock-H-30` = emoji 🕐–🕧), chọn đồng hồ theo giờ, thứ trong tuần; tấn thêm “sau n giờ” và đổi giờ → phút (number-input).
  - `math.money` (chồi/tấn): cộng tờ tiền, mua hai món, tiền trả lại (phương án sai “cộng thay vì trừ”), tấn thêm mua nhiều món cùng giá (nhân) và đổi tiền (chia).
- Cách ghi số: số dùng khoảng trắng không ngắt ngăn lớp như SGK (`formatNumber`: 45 213), tiền dùng dấu chấm như giá ở chợ (`formatMoney`: 5.000 đồng).
- 8 nhãn lỗi mới `compare.*`, `time.*`, `money.*`; test `measure.test.ts` kiểm cả nhãn + gợi ý phụ huynh. `Asset` có `data-asset={k}` để CSS phóng to riêng mặt đồng hồ.
- Khu nhà: bộ sưu tập **Góc Chợ Phiên** (quầy hàng nhỏ, cân đĩa, xe đẩy hàng, túi mua sắm, đồng hồ quả lắc, đồng hồ báo thức).
- Dải mầm giờ đi Rừng Cộng Trừ → Bãi Hình Khối → Chợ Đồng Hồ rồi mới sang Đảo Chữ Việt.

## Đảo Cuộc Sống (2026-12-18)
- Môn thứ 5 `src/subjects/life/` (đứng cuối `SUBJECTS`): Tự nhiên & Xã hội và kỹ năng an toàn, đảo `cuoc-song` 🌱, mọi dải tuổi, 2 vùng:
  - **Vườn Cơ Thể** (`life.body`, `life.health`): giác quan, cơ quan (tim/phổi/não/dạ dày), rửa tay 5 bước, đánh răng, ăn uống đủ chất / tháp dinh dưỡng, ngủ đủ, sơ cứu đứt tay. Hộ Vệ: Gấu Trúc (`panda: true` — tai sẫm + quầng mắt).
  - **Phố An Toàn** (`life.traffic`, `life.safety`): đèn giao thông, qua đường, mũ bảo hiểm/dây an toàn, 4 loại biển báo, số khẩn cấp 113/114/115, cháy (bò thấp, khăn ướt, không đi thang máy), bỏng (xả nước mát ~20 phút), đuối nước (không nhảy xuống cứu), người lạ, bí mật làm em sợ, mạng. Hộ Vệ: Rô-bốt vàng.
  - **Rừng Thiên Nhiên** (`life.nature`, `life.weather`): tên/tiếng con vật, đẻ trứng/đẻ con, ăn cỏ/ăn thịt, thú–chim–cá, bộ phận và nhu cầu của cây, vòng đời bướm/ếch/cây đậu, chuỗi thức ăn, thích nghi (lạc đà, gấu Bắc Cực), 4 mùa miền Bắc / 2 mùa miền Nam, sấm sét, cầu vồng, vòng tuần hoàn nước, ngày và đêm. Hộ Vệ: Sóc.
- 201 câu (`life.<dải>.NNN`, 21–24 câu mỗi vùng × dải) + 9 bài Khám phá. Sinh bằng script tạm, giờ JSON là bản gốc. 16 nhãn lỗi `life.*` kèm gợi ý cho phụ huynh, huy hiệu "Bậc Thầy Cuộc Sống" (13 huy hiệu).
- Kiểu chơi mới **spot-hazard** (“Tìm chỗ nguy hiểm”, `minigames/spot-hazard/`): cảnh `home|kitchen|street|water|park` (nền CSS), 3–8 vật đặt theo % (`x` 8–92, `y` 10–90), mỗi vật có nhãn chữ bên dưới. Chạm vật nguy hiểm thì khoanh đỏ và hiện `why`; chạm nhầm vật an toàn thì báo sai (`errorTag` của vật, mặc định `hazard.safe`) và khóa vật đó. Schema bắt buộc có cả vật nguy hiểm lẫn vật an toàn, và hai vật cách nhau ≥24% ngang hoặc ≥30% dọc (nên đặt theo lưới x 18/50/82 × y 30/72). Phố An Toàn có 8 câu loại này.
- Khu nhà: 6 món vườn (luống cà rốt, cải xanh, cà chua, ngô, bọ rùa, sóc nhỏ) + bộ sưu tập **Vườn Rau Nhỏ**.
- **Bản đồ trên điện thoại dọc** (`shell/screens/mapLayout.ts`, `useMediaQuery` trong `hooks.ts`): khung ≤520px dọc thì xếp đảo zíc-zắc hai cột theo thứ tự cố định `PORTRAIT_ORDER`, cách đều — thêm đảo không còn chồng nhau. Màn rộng vẫn dùng `mapPosition`. Đảo mới nên thêm id vào `PORTRAIT_ORDER`.

## Việc kế tiếp đề xuất (cập nhật 2026-12-24)
**Chủ dự án cần làm (Claude không tự làm được):**
1. Supabase → SQL Editor: chạy `supabase/migrations/0002_classes.sql` một lần (bật lớp học trên mạng). Sau đó `npm run test:supabase`.
2. Đổi mật khẩu tài khoản thử (đang rất yếu) và cập nhật `.env.local`.
3. Muốn có bản chơi trên mạng: GitHub → Settings → Pages → Source = GitHub Actions, (tùy chọn) Actions Variables `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY`, rồi chạy workflow "Deploy to GitHub Pages"; thêm địa chỉ Pages vào Redirect URLs của Supabase.

**Ý tưởng tiếp cho Claude:**
- ~~Thẻ "Xếp vào nhóm" / "Nối cặp" có hình~~ ĐÃ làm (tự gắn theo tên; Nối cặp lưu `leftImage`/`rightImage`).
- ~~Phiếu in đổi đơn vị~~ ĐÃ làm: `WORKSHEET_SKILLS` có `math.length` (câu có `expression` — cộng trừ số đo, đổi đơn vị); `WorksheetProblem.unit` in sau ô trống (phiếu bé, phiếu cả lớp, đề tự động trong Xưởng). Chu vi/diện tích (`math.area`) cũng in được: câu lời văn được `areaLine` chuyển thành "Chu vi hình vuông cạnh 5 cm = ___ cm"; dòng dài chiếm cả hàng (`wideLine` → `.ws-wide`). Mầm không có phiếu đo lường.
- ~~E2E vùng mới~~ ĐÃ làm: `restoreChild` trong `e2e/smoke.spec.ts` dựng bé đã chinh phục các vùng trước bằng file sao lưu (Tài khoản → Khôi phục từ file), rồi đi Làng Của Em và Xưởng Thước Đo (có câu đọc thước). Bài Khám phá Phố An Toàn (cả 3 dải) giờ có một câu thử Tìm chỗ nguy hiểm, kèm E2E bé 4 tuổi.
- **Huy hiệu giữ mãi** (2026-12-24): `ProfileProgress.badges` lưu huy hiệu đã đạt; `BadgeKeeper` (App.tsx) ghi lại ngay khi đạt (`keepBadges`, chỉ lưu khi có cái mới); `earnedBadges` coi `kept` là đã có; gộp nhiều máy = hợp tập hợp. Nhờ vậy khi đảo có thêm vùng cho một dải tuổi, "Bậc Thầy …" không mất. (Bé đã mất huy hiệu trước bản này thì phải thắp sáng vùng mới để có lại.)
- **Ngân hàng câu tải sau** (2026-12-24): `items.json` của 4 môn không còn trong gói mở app — mỗi môn khai `loadItems` (import động, mỗi môn một chunk `items-*.js` 28–44 KB gzip), `content/bank.ts` (`loadItemBanks`, `itemBanksReady`) nạp một lần, lỗi thì lần sau thử lại; `App` gọi `prefetchItemBanks` 1,5 s sau khi mở để thường không phải chờ. Màn cần câu hỏi bọc `ItemBankGate` (`shell/components/ItemBankGate.tsx`: chờ bằng màn hòn đảo, tự thử lại sau 2 s): route chơi/tuần tra, Hộ Vệ đến thăm ở nhà, "Chép từ ngân hàng" trong Xưởng, thư viện dev. `src/test/setup.ts` nạp sẵn nên test đọc `subject.items` như cũ. **Code mới đọc `subject.items` ở màn khác thì phải bọc `ItemBankGate`.** Service worker vẫn lưu sẵn các chunk này để chơi offline.
- **Tách chuỗi người lớn** (2026-12-29): `vi.adult.json` (homeTips, errorTags, studio, guide, account, online, adult, parent, class, worksheet, spelling, tracing) nạp bằng `i18n/adult.ts` (import ở đầu `ParentScreen.tsx` và trong `src/test/setup.ts`). Gói `index` giảm 78,7 → 55,9 KB gzip. Lưu ý: i18next gộp thẳng vào đối tượng JSON đã import, nên test muốn so hai gói phải đọc file từ đĩa. Thêm chuỗi người lớn mới vào `vi.adult.json`; test nào đọc `errorTags`/`homeTips`/`studio` thì import `vi.adult.json`.
- Gói tải lúc mở app (đo lại cuối ngày 2026-12-24, sau trò Chỉnh đồng hồ): `index` 69, `vendor` 217, `art` 190, `content` (chỉ bài Khám phá) 21 KB gzip; ngân hàng câu tải sau 30–45 KB mỗi môn. Bước giảm tiếp theo nếu cần: tách `art` (hình theo khóa) thành phần lõi + phần tải sau — `Asset` sẽ phải hiện emoji tạm rồi đổi sang SVG, nên cân nhắc kỹ.
- Mỗi đảo giờ có 5 vùng (25 vùng): Lớp Học Vui (Anh), Sân Đình Câu Đố (Việt), Nhà Cây Bạn Bè (Cuộc Sống) — đã bổ sung lên 26–30 câu mỗi dải (mã tiếp nối `vi5.*.019+`, `life.*.321+`, `en5.*.023+`).
- "Tạo nhanh đề Toán" có thêm "Lập trình đường đi" (`CODE_SKILL`, từ `codePathItem`), "Xếp lớn nhỏ (Mầm)" (`SIZE_SKILL`, từ bộ sinh `sizeOrderItem`) và "Tìm điểm khác" (`SPOT_SKILL`: lưới 2×2 một chỗ → 4×3 bốn chỗ theo mức, chủ đề xoay vòng, mỗi câu một `seed`).
- "Chép từ ngân hàng" (`studio/bankSet.ts`) chép cả sắp xếp → `order`, nối cặp/lật thẻ → `pairs` (giữ `leftImage`/`rightImage`), xếp nhóm → `groups` (giữ `images`); thẻ lặp hình nhiều lần (3 quả táo) thì bỏ câu đó. Câu tiếng Anh giữ `lang: "en-US"`.
- Dạng thứ 13 "Tô chữ" (`kind: "trace"`, `trace {letter}` — một trong 29 chữ thường của `LETTER_STROKES`; `traceOk`; dán `Câu hỏi | tô: b` (chữ hoa tự đổi thành chữ thường); ô soạn có ô chọn chữ + chữ mẫu `LetterGlyph`; phiếu in: chữ mẫu + 5 chữ nét chấm). Bộ mẫu "Tiếng Việt lớp 1" có một câu tô chữ b.
- Dạng thứ 12 "Chạm để đếm" (`kind: "count"`, `count {counts: 1–3 số ≥ 1, tổng ≤ `COUNT_MAX`=10}`; hình câu hỏi là đồ vật được đếm, mặc định táo; `countOk`; dán `Câu hỏi | đếm: 3 + 2`; ô soạn 3 ô chọn "Nhóm 1–3" (nhóm 2, 3 để "—"); phiếu in vẽ các nhóm hình + "Có tất cả: ___"). Bản nháp giữ hình minh họa cho cả "Trả tiền" và "Chạm để đếm" (trước đây "Trả tiền" làm mất hình).
- Dạng thứ 11 "Trả tiền" (`kind: "money"`, `money {price, notes}`; hình câu hỏi = món hàng → `asset` của money-pay; kiểm bằng `moneyOk`/`payWith`; dán `Câu hỏi | trả tiền: 7000` — ví tự chọn theo giá bằng `walletFor`; ô soạn có nút "Chọn ví hợp giá" và dòng "Một cách trả: …"; phiếu in "Khoanh các tờ tiền để trả đúng …" với mỗi tờ trong ví in ít nhất 2 lần, đủ cho cách trả ít tờ nhất (`sheetNotes`), tờ vẽ bằng `Note` export từ plugin). "Tạo nhanh đề Toán" có lựa chọn "Trả tiền" (`MONEY_SKILL`: giá tới 10/20/50/100/200 nghìn theo mức, từ mức 4 có lẻ 500, kèm hình món hàng).
- Xưởng câu hỏi có 10 dạng: thêm "Đọc nhiệt kế", "Tìm quy luật" và "Chỉnh đồng hồ" (`kind: "clock"`, `clock {hour, minute, both?}`; phút lẻ thì bé luôn đặt cả hai kim — `clockBoth`; dán `Câu hỏi | đồng hồ: 7:30`; phiếu in vẽ mặt đồng hồ trống "Vẽ kim cho đồng hồ chỉ …" bằng `ClockFace` export từ plugin; chữ/gợi ý dùng chung `content/clock.ts`). Bộ mẫu "Thế giới quanh em" có đủ mọi dạng (15 câu, test khóa). "Tạo nhanh đề Toán" có thêm lựa chọn "Chỉnh đồng hồ" (`CLOCK_SKILL` trong `mathSet.ts`: giờ đúng → giờ rưỡi → hai kim → 15 phút → 5 phút).
- ~~Dạng câu "Đọc thước" trong Xưởng~~ ĐÃ làm: `kind: "ruler"`, `ruler {asset, start, length}`; vật chọn trong `RULER_THINGS` (`content/ruler.ts`, dùng chung với bộ sinh Toán: đáp án sai, gợi ý, câu hỏi mặc định). Form có thước xem trực tiếp; phiếu in vẽ thước (`RulerSvg` export từ plugin). Chưa có cú pháp dán nhiều câu cho dạng này.
- ~~Mỗi dải gặp đủ 6 cảnh Tìm chỗ nguy hiểm~~ ĐÃ làm (`life.<dải>.233–234`).
- Đọc thước trong Xưởng còn có: cú pháp dán `Câu hỏi | thước: chìa khóa 3-8` (tên vật khớp đuôi tên trong `RULER_THINGS`), và lựa chọn "Đọc thước" trong Tạo nhanh đề Toán (`RULER_SKILL` trong `mathSet.ts`; mức 1 vật ở vạch 0, mức 2 lẫn lộn, từ mức 3 dời vạch). Test `studio wording` bắt dạng câu thiếu chữ hiển thị.
- Phiếu in của Mầm (Cộng/Trừ): 8 câu bằng hình (`pictureProblems` trong `worksheet.ts`, `pictures {asset, groups, crossed?}`) — cộng: hai nhóm hình "+" rồi "= ___"; trừ: một nhóm, `crossed` hình cuối bị gạch đỏ. Tổng trong 5/7/10 theo mức. Không còn in "2 + 3 =" bằng chữ số cho bé 4–5 tuổi.
- Phiếu in Tiền Việt Nam (`math.money` trong `WORKSHEET_SKILLS`, Chồi/Tán): đọc loại câu từ id của bộ sinh (`moneyLine` trong `worksheet.ts`) — mua hai món → "5.000 + 3.000 = ___ đồng", trả lại → phép trừ, mua nhiều → phép nhân; đếm tờ tiền → vẽ các tờ + "Có tất cả ___ đồng"; trả tiền → vẽ ví (`sheetNotes`) + "Khoanh tiền để trả …" (đáp án "5.000 + 2.000"). Tối đa `MAX_MONEY_LINES`=4 câu có hình, để cuối phiếu. Dòng có "đồng" thường chiếm cả hàng (`wideLine` tính cả đơn vị).
- Phiếu in Xem giờ (`math.time` trong `WORKSHEET_SKILLS`, từ Chồi): tối đa `MAX_CLOCK_LINES`=6 đồng hồ — câu chỉnh đồng hồ → "Vẽ kim: 3 giờ 30 phút" trên mặt trống, câu đọc giờ (hình `clock-*`) → đồng hồ có kim + "Đồng hồ chỉ ___"; Tán có thêm đổi giờ ra phút. Đáp án dạng chữ `answerText` (`answerLabel` trong `WorksheetLine.tsx`). "Tạo nhanh đề Toán" ẩn `math.time` (đã có lựa chọn "Chỉnh đồng hồ").
- Phiếu in Đo độ dài (bé và cả lớp) có tối đa 3 câu thước vẽ sẵn ở cuối phiếu (`WorksheetProblem.ruler`, `MAX_RULER_LINES`, dòng vẽ bằng `WorksheetLine.tsx`); đề Toán tự động `math.length` biến các câu này thành câu `ruler` thật.
- Lưu ý khi chạy `npm run verify` lâu: nếu máy ngủ giữa chừng, E2E báo thời gian hàng chục phút và trượt hàng loạt — chạy lại là được.

### Ghi chú cũ (đo ngày 2026-12-18)
0. **Ưu tiên phiên sau** (sau đợt phụ huynh/giáo viên + Đồi Âm Thanh):
   - ĐÃ thử thật với Supabase (2026-12-18): `npm run test:supabase` (cần `QDTT_IT_EMAIL`/`QDTT_IT_PASSWORD` của tài khoản thử trong `.env.local`, không commit) chạy test tích hợp (đồng bộ hồ sơ/tiến độ/cài đặt/giờ chơi/bộ đề/`progress.questions` giữa 2 máy + RLS) và E2E `e2e/supabase.spec.ts` (đăng nhập 2 trình duyệt, lớp đi theo). Cả hai tự bỏ qua nếu thiếu `QDTT_IT=1`, nên `npm run verify` không cần mạng. Dữ liệu thử tự dọn. Redirect URLs localhost đã thêm; còn thiếu địa chỉ bản chạy thật khi triển khai.
   - Chưa thử tự động: luồng email xác nhận / đặt lại mật khẩu (cần mở hộp thư).
   - **Lớp học trên mạng** (2026-12-18): code + test xong, **chờ chủ dự án chạy `supabase/migrations/0002_classes.sql` trong Supabase → SQL Editor** (một lần; chưa chạy thì app báo "chưa bật", không vỡ). Sau khi chạy: `npm run test:supabase` thử thật cả lớp học (test tích hợp + E2E hai máy đang tự bỏ qua).
     - Giáo viên (Lớp học → "Lớp học trên mạng", `adult/OnlineClasses.tsx`): tạo lớp có mã 6 ký tự, "Sao chép lời mời" (gửi Zalo), bảng lớp dùng chung `ClassResults`, bấm tên → báo cáo chỉ đọc, giao bài cho cả lớp, chia sẻ bộ đề tự soạn (lớp giữ bản chụp, nhắc khi đã sửa), xóa bé / xóa lớp.
     - Phụ huynh (Bài tập → "Lớp học của bé", `adult/ClassJoinBox.tsx`): nhập mã, không cần tài khoản; rời lớp.
     - Máy bé tự gửi tóm tắt (`reportClass`) khi chọn hồ sơ và 3 giây sau mỗi thay đổi (gom lại, `scheduleClassReport` trong `commit`); nhận bài giao (chỉ áp bài mới; cô bỏ bài thì gỡ nếu bé còn đúng bài đó) và bộ đề (hiện trong Đảo Của Em của riêng bé).
     - **Nhà các bạn cùng lớp:** cô bật "tham quan nhà nhau", phụ huynh tích đồng ý → bản chụp nhà (biệt danh, không tên thật) đi kèm báo cáo; bé xem ở khu nhà (`components/home/ClassHomesCard.tsx`, thú của bạn vẫy chào trong phòng). Chỉ xem.
     - **Khóa lớp:** cô bỏ chọn "Lớp đang nhận bạn mới" → mã lộ cũng không ai vào thêm; phụ huynh được báo "lớp đang khóa".
     - Migration đã thử trên Postgres 14 cục bộ (cách làm: `initdb` vào scratchpad, cổng 54329, giả lập `auth.uid()` bằng `current_setting('test.uid')`, vai trò `anon`/`authenticated`). Chi tiết thiết kế: `docs/next/supabase-sync.md` mục "Lớp học trên mạng".
   - Gói chính 2026-12-18 tối: 1,50 MB / 412 KB gzip (tăng từ 367 KB do hình + nội dung). Nếu cần giảm: xem mục 1 dưới.
1. ĐÃ tách gói (2026-12-18, `vite.config.ts` → `rolldownOptions.output.codeSplitting.groups`): `index` 53 KB gzip + `vendor` 217 + `art` 147 + `content` 92, tải song song bằng modulepreload; cập nhật code không làm tải lại hình/thư viện. Supabase vẫn là chunk động. Nhóm `vendor` liệt kê đích danh thư viện — thêm thư viện lớn mới thì cân nhắc thêm vào. Ghi chú lịch sử bên dưới.
   **Giảm gói chính (cũ).** Ban đầu `dist/assets/index-*.js` nặng 1,4 MB (394 KB gzip), sau khi bỏ trùng SVG còn 367 KB. Các phần lớn:
   - `art.generated.ts`: 373 KB thô / 121 KB gzip.
   - `english/items.json`: 226 KB thô / 18 KB gzip.
   - `physics/items.json`: 274 KB thô / 20 KB gzip.

   ĐÃ làm: `build-art.ts` ghi mỗi SVG một lần (bảng `SVG` + `KEY`), phần art gzip 121 → 96 KB. zod cần ở runtime (plugin kiểm payload) nên giữ.
   Nhận định: tách riêng hình đồ nhà ít lợi vì bản đồ (màn đầu) cần hình nhà và xe; ngân hàng câu chỉ khoảng 38 KB gzip. Nếu vẫn muốn: tách art thành chunk riêng (nạp bằng `await import` trước khi render trong `main.tsx`, hoặc tách theo nhóm khóa `hi-*` cho màn nhà); nạp ngân hàng câu theo môn khi vào đảo (`registry` cần API bất đồng bộ).
2. ~~Ao cá~~ ĐÃ làm.
3. **Ảnh SVG riêng** cho đồ nội thất (Hộ Vệ ĐÃ vẽ). Mẫu vẽ tay nằm trong `custom-art.ts` (tủ quần áo, xích đu, bập bênh).
4. **Giai đoạn 4 bạn bè:** theo `docs/next/ban-be.md`, cần tài khoản Supabase thử.

## Góc Truyện Tranh cho Chồi (2026-12-23)
`en.reading` giờ có dải `choi`: 7 truyện tiếng Anh 2–3 câu (`en.choi.109–126`, 18 câu), đáp án là hình + từ tiếng Anh, câu hỏi tiếng Việt; bài Khám phá `lesson.goc-truyen.choi`. Nhóm thẻ lỗi dùng lại `en.reading-detail` / `en.reading-meaning`.

## Xưởng câu hỏi: dạng "Xếp vào nhóm" (2026-12-23)
Dạng tự soạn thứ 6 `groups` (`content/custom.ts`): `groups: {name, items[]}[]`, 2–3 nhóm, 2–8 thẻ, không trùng tên nhóm/thẻ (`questionProblem`). Chơi bằng `sort-bins` (thẻ chữ, nhóm `g0..g2`). Dán: `Câu hỏi | Dưới nước: cá, tôm | Trên cạn: mèo, chó` (tên nhóm phải có chữ cái để `7:30` vẫn là đáp án). Form: ô "Tên nhóm n" + "Các thẻ của nhóm n" (ngăn bằng dấu phẩy, `splitCards` trong `studio/draft.ts`). Phiếu in: thẻ trộn + ô trống mỗi nhóm. Có trong file chia sẻ và bộ đề lớp học. Bộ mẫu "Thế giới quanh em" có 1 câu mẫu (giờ 9 câu). **Hình tự thêm** (2026-12-24): `groups[].images[i]` là hình của thẻ `items[i]`; form tự gắn theo tên thẻ bằng `pictureFor` (`studio/pictures.ts`: khớp nhãn trong theme, bỏ từ chỉ loại "con/quả/cái…", bỏ khóa giao diện) và hiện hàng hình dưới mỗi nhóm.

## Xưởng Thước Đo — vùng Toán thứ 5 (2026-12-23)
`xuong-thuoc-do`, bộ sinh `subjects/math/workshop.ts` (`WORKSHOP_SKILLS`, gọi từ `generateMath`; dùng chung `base`/`choice` của `measure.ts`):
- `math.length` [choi, tan]: chọn đơn vị (Chồi chỉ cm/m/kg/l, Tán thêm km/g/ml), cộng trừ số đo, đổi đơn vị (Tán: `2 m 5 cm`, ngược `4000 g = ? kg`), so sánh khác đơn vị.
- `math.fraction` [tan]: băng giấy tô màu (visuals `red`×k + `white`×(n−k) → `VisualRow` vẽ thành **băng giấy liền** `.fraction-strip`), `k/n` của một số, so sánh cùng mẫu / cùng tử 1.
- `math.area` [tan]: chu vi, diện tích hình vuông/chữ nhật, tìm cạnh từ chu vi (độ khó 5).
- Thẻ lỗi `length.unit|calc|convert`, `fraction.part|of|compare`, `area.perimeter|area|mixup` (có mẹo ở nhà). Hộ Vệ Hải Ly Thợ Mộc (`guardian-xuong-thuoc-do`, tai tròn + ria + kính). Bài Khám phá Chồi/Tán; 5 chuyện vui. Khóa hình mới `scale` ⚖️, `set-square` 📐.

## Làng Của Em — vùng thứ 4 của Đảo Cuộc Sống (2026-12-23)
`lang-cua-em`: kỹ năng `life.family` (xưng hô nội/ngoại, thế hệ, việc nhà an toàn), `life.school` (nề nếp, nơi chốn ở trường, tiết kiệm), `life.community` (nghề nghiệp, nơi công cộng, rác tái chế, lễ hội: Tết, Trung thu, 1/6, 20/11, 2/9) — cả 3 dải, 18 câu mỗi dải (`life.<dải>.201–218`), 3 bài Khám phá. Thẻ lỗi mới `life.family|chores|manners|school|jobs|places|festivals`. Hộ Vệ Gà Trống (`guardian-lang-cua-em`, mào + mỏ). Thêm ~32 khóa hình (người thân, nghề, trường, lễ hội, `trash`, `recycle`…). Xưng hô theo chuẩn SGK miền Bắc (chú = em trai bố, cậu = em trai mẹ).
- Lưu ý khóa `bag` cũng là 🎒 — đừng để `bag` và `backpack` cùng một câu.
- CI chỉ chạy khi đẩy `master` (và pull request).
- Khu nhà có thêm 2 bộ sưu tập đi cùng vùng: **Đêm Trung Thu** `trung-thu` (Vườn: đèn lồng, diều + `mam-co`, `den-ong-sao`, `mat-na`, `trong-lan`) và **Tết Sum Vầy** `tet` (trong nhà: `canh-dao`, `cay-quat`, `li-xi`, `hop-mut`, `mam-ngu-qua`, `tranh-phao-hoa`).

## Thư Viện Truyện cho Mầm — nghe kể chuyện (2026-12-23)
`vi.reading` có thêm dải `mam`: 8 truyện 2 câu, 15 câu (`vi.mam.061–075`) + `lesson.thu-vien-truyen.mam`. Truyện nằm **trong prompt** ("Nghe kể chuyện: … Câu hỏi?") vì phần chơi tự đọc to prompt cho Mầm (`SessionPlayer` → `useAutoSpeak`) và bong bóng có nút loa; đáp án là hình. Máy không có giọng Việt thì người lớn đọc giúp (chữ vẫn hiện).

**Vườn Vần cho Mầm** (cùng ngày): `vi.rhymes` thêm dải `mam`, 15 câu `vi.mam.076–090` "Tiếng nào cùng vần với “mèo”: chó, kẹo hay cá?" — prompt đọc to cả ba tiếng theo đúng thứ tự hình trên màn; hình của tiếng gốc ở `visuals`. Thẻ lỗi `viet.rhyme`. Bài `lesson.vuon-van.mam`. Giờ Mầm chơi được cả 4 vùng Đảo Chữ Việt.

## Ngân hàng mỏng được bổ sung (2026-12-29)
Mọi vùng × dải giờ có ≥ 30 câu (đo bằng đoạn Python đếm `skillId` của vùng trong `subjects/*/index.ts`). Đợt này: Đồi Âm Thanh Chồi/Tán (`snd.<dải>.027+`), Phố An Toàn Chồi, Rừng Thiên Nhiên Mầm/Chồi, Vườn Cơ Thể cả 3 dải, Nhà Cây Bạn Bè Chồi/Tán (`life.*.338+`), Vườn Nhiệt Độ Mầm (`heat.mam.029+`), Vườn Vần Chồi/Tán, Thư Viện Truyện Mầm/Tán, Phố Từ Ngữ Mầm, Sân Đình Câu Đố Chồi/Tán (`vi5.*.029+`), Làng Chữ Cái Tán (hỏi/ngã), Góc Truyện Tán (`en.tan.188+`), đếm số tiếng Anh bằng Chạm để đếm. Test `screens.test` "copies ready-made questions…" ghim `Date.now` vì bộ chép trộn câu theo giờ.

## Ngân hàng mỏng được bổ sung (2026-12-24)
Vườn Vần Mầm +7 (`vi.mam.091–097`), Thư Viện Truyện Mầm +9 (`vi.mam.098–106`, 5 truyện), Góc Truyện Tranh Mầm +8 (`en.mam.216–223`), Chồi +6 (`en.choi.127–132`, 3 truyện). Cách đo nhanh vùng mỏng: đếm câu theo `skillId` của vùng × dải (Làng Của Em +5 mỗi dải `life.<dải>.220–224`; Vườn Cơ Thể `life.<dải>.225–228`, Rừng Thiên Nhiên `.229–232`). `registry.test.ts` → "pictures": mọi `asset` trong ngân hàng, bài học và câu Toán sinh tự động phải có trong `THEME`).

## Phố Từ Ngữ dải Tán dày hơn (2026-12-24)
16 câu `vi.tan.119–134`: loại từ, từ cùng nghĩa/trái nghĩa, kiểu câu Ai là gì/làm gì/thế nào, so sánh (“như”), dấu câu. Thẻ lỗi mới `viet.synonym`, `viet.sentence-type`, `viet.comparison`. `registry.test.ts` → "payload fields": payload trong ngân hàng/bài học phải đọc lại y nguyên qua schema (bắt trường gõ sai bị Zod lặng lẽ bỏ).

## Kiểu chơi "Đọc thước" (`ruler-read`, 2026-12-24)
Payload `{ asset, label, start, length, choices, answerId }` (vật vừa thước 15 cm). Plugin vẽ thước SVG (vạch cm + nửa cm, số 0…max(10, cuối)), vật là thanh màu (bút chì/bút sáp có đầu nhọn); trả lời bằng `ChoiceGrid`. Gợi ý bậc 2 vẽ vạch đỏ ở đầu và cuối vật (`data-edge`). Bộ sinh `rulerRead` trong `workshop.ts`: Chồi 35% câu `math.length` (d1–2 từ vạch 0, d3+ nửa số câu từ vạch 1–5), Tán 25% (d1 từ vạch 0, d2+ từ vạch khác). Lỗi đọc số ở đầu vật → `length.ruler`. Bài Khám phá Chồi có thêm 1 câu thử.

## Xưởng Thước Đo cho Mầm (2026-12-24)
`math.length` có cả `mam`: `preschoolCompare` trong `workshop.ts` — so to/nhỏ, nặng/nhẹ, cao/thấp bằng hình (d1–3: 2 hình "hơn", d4–5: 3 hình "nhất"). `COMPARE_THINGS` có thứ bậc ước lượng; chỉ so hai thứ chênh ≥2 bậc. Thẻ lỗi `length.compare`. Bài `lesson.xuong-thuoc-do.mam`. Đường Toán của Mầm: Rừng Cộng Trừ → Bãi Hình Khối → Chợ Đồng Hồ → Xưởng Thước Đo.

## Góc Truyện Tranh tiếng Anh cho Mầm (2026-12-24)
`en.reading` có cả `mam`: 15 câu `en.mam.201–215` dạng listen-choose — bé nghe 1–2 câu tiếng Anh (`say`, en-US) rồi chạm hình đúng (con vật, đồ vật, màu, buổi sáng/tối, sinh nhật). Bài `lesson.goc-truyen.mam`.

## Hình học cho dải Tán ở Bãi Hình Khối (2026-12-24)
Kỹ năng `math.geometry` [tan], bộ sinh `subjects/math/geometry.ts`: d1–2 dạng khối của đồ vật (lập phương/hộp chữ nhật/trụ/cầu) và đặc điểm hình phẳng; d3 mặt–đỉnh–cạnh; d4 bán kính ↔ đường kính, trung điểm; d5 góc giữa hai kim đồng hồ (dùng hình `clock-N`) và tên góc. Thẻ lỗi `geometry.solid|parts|radius|midpoint|angle|polygon`. Bài `lesson.bai-hinh-khoi.tan`. Hình mới `brick` 🧱.
**Luật mở vùng mới:** `isRegionUnlocked` coi vùng đã có nút hoàn thành là luôn mở — vì Bãi Hình Khối chen vào giữa đường của bé Tán (trước Núi Nhân Chia), bé đang chơi dở không bị khóa lại.

## Cảnh "sân trường" cho Tìm chỗ nguy hiểm (2026-12-24)
`spot-hazard` có thêm `scene: "school"` (tường gạch có cửa sổ + sân cát, CSS `.hazard-school`). Làng Của Em có 3 câu `life.<tier>.219` (skill `life.school`): trèo cây, ném đá, ổ điện, cầm kéo chạy, sàn ướt, đốt lá, ghế có đinh.

## Câu riêng của Hộ Vệ trong truyện mở đầu vùng (2026-12-24)
`RegionStory`: cảnh 2 = `story.guardianIntro` + `story.region.<vùng>` + `story.guardianDare` (vùng tự soạn không có câu riêng → dùng `story.guardian` cũ). `registry.test.ts` bắt buộc mọi vùng trong `SUBJECTS` có câu riêng.

## Vườn Nhiệt Độ — vùng Vật Lý thứ 5 (2026-12-24)
`vuon-nhiet-do`, kỹ năng `phys.heat` cả 3 dải (`heat.<dải>.NNN`: Mầm 20 câu bằng hình — nóng/lạnh, mặc gì, tan chảy, an toàn khi gặp đồ nóng; Chồi 23 và Tán 23 — nhiệt kế, chuyển thể, dẫn nhiệt/cách nhiệt, mốc 0/37/100 °C, vòng tuần hoàn của nước). Script sinh ban đầu đã bỏ; JSON là bản gốc.
- Kiểu chơi thứ 15 **`thermometer-read`**: payload `{min, max, step: 1|2|5, value, context?: {asset, label}, choices, answerId}`; thang là bội số của 10 (có số mỗi 10 độ), dài ≤ 110 độ, ≤ 60 vạch; `value` phải nằm trên một vạch. Gợi ý bậc 2 tô vạch có số ngay dưới đỉnh cột (`data-near`). Đáp án sai có lỗi "coi mỗi vạch là 1 độ".
- Thẻ lỗi `heat.hotcold|safety|clothes|state|conduct|thermometer|temps` (có mẹo ở nhà). Hộ Vệ Chim Cánh Cụt quàng khăn (`scarf` trong `guardians.tsx`). Khóa hình mới: `soup`, `kettle`, `steam`, `hot-face`, `cold-face`, `chocolate`, `butter`, `shirt`.
- Khu nhà: bộ sưu tập **Mùa Đông Ấm Áp** `mua-dong` (cốc ca cao, khăn len, găng tay len, nến thơm, nhiệt kế treo tường, người tuyết ở Vườn/Sân chơi) — xong được ở phòng khách hoặc phòng ngủ. E2E bé 8 tuổi đọc nhiệt kế ở Vườn Nhiệt Độ.

## Kiểu chơi thứ 20 "Tô chữ" (`trace-letter`, 2026-12-29)
Payload `{letter, say?}`; nét của 29 chữ thường ở `content/letters.ts` (`LETTER_STROKES`: đường SVG chỉ M/L/C tuyệt đối trong khung 100×140, dòng kẻ 20/60/110/138; `samplePath` lấy điểm mốc cách 6, `HIT_RADIUS` 11, xong khi ≥ `TRACE_DONE` 85% và mỗi nét ≥ 75%). Mỗi lần đặt ngón tay chỉ tính cho nét gần điểm đặt nhất (nét chạm nhau như thân chữ "a" không tô hộ). Không có đáp án sai — chưa đủ thì tô tiếp hoặc "Tô lại". Gợi ý bậc 2: đường chỉ hướng chạy; bậc 3: chấm tím chạy làm mẫu (`data-hint`). Ngân hàng: `vi.letters` Mầm 10 chữ (o a c i l b d đ e u), Chồi 10 chữ (ă â ê ô ơ ư g k m y); bài Khám phá Làng Chữ Cái Mầm kết thúc bằng tô chữ o. E2E: `traceLetter` trong `smoke.spec.ts` kéo chuột qua các `[data-cp]` theo `data-stroke`. Thêm chữ: thêm nét vào `LETTER_STROKES` (test kiểm nét nằm trong khung).

**Chọn hết ở Chữ Việt và Ngôn Từ:** 13 câu Tiếng Việt (`vi.mam.153–155`, `vi.choi.180–184`, `vi.tan.168–172`: âm đầu b, từ chỉ con vật/hoạt động/đặc điểm, vần a/an, c/k, g/gh, ng/ngh, dấu sắc, dấu ngã–hỏi, câu hỏi, tục ngữ kiên trì) và 15 câu Tiếng Anh (`en.mam.246–247`, `en.choi.161–166`, `en.tan.213–219`: fruit/animal bằng hình cho Mầm; nhóm từ, số "three/tree", câu đúng ngữ pháp, verbs/adjectives, môn học, phòng trong nhà).

**Bài Khám phá Rừng Thiên Nhiên Chồi** kết thúc bằng "Con nào đẻ trứng? Chọn TẤT CẢ" (gà, rùa, vịt; E2E kiểm quên vịt thì chưa xong).

**Chọn hết ở Đảo Năng Lượng:** 13 câu (ánh sáng: vật tự phát sáng, vật trong suốt, nguồn sáng vs Mặt Trăng/gương; âm thanh: đồ tạo tiếng, làm tiếng to hơn, môi trường truyền âm; nam châm; nhiệt: thứ nóng, thứ tan chảy, dẫn nhiệt; điện: việc an toàn, vật dẫn điện).

**Toán — Chọn hết phép tính** (`subjects/math/pickall.ts`, `PICK_SHARE` 0.2, rng `seed ^ 0x6c078965`, chỉ khi xin 1 câu): Cộng Chồi/Tán và Nhân Tán — "Chọn TẤT CẢ phép cộng có kết quả bằng N": 2–3 thẻ đúng, 3 thẻ sai sát nút (lệch 1–3; Cộng mức 4–5 lệch 10 mang nhãn `add.forgot-carry`).

**Xưởng dạng 18 — Cân đĩa** (`kind: "balance"`, `balance: {mass 1–5000, unit kg|g, weights 2–8}`, `balanceOk` kiểm cân được): `image` là vật trên đĩa (mặc định `BALANCE_THING` = cặp sách); `object.name` của payload giờ tùy chọn — plugin lấy nhãn hình (content không import assets). Dán `Câu hỏi | cân: 7 kg / 1, 2, 2, 5`. Form: khối lượng + đơn vị + ô quả cân, chơi thử ngay; phiếu in: vật + khối lượng và ô vuông đánh dấu quả cân. Câu mẫu "Con mèo nặng 4 kg" trong bộ "Thế giới quanh em" (giờ 18 câu). Tạo nhanh đề Toán có lựa chọn "Cân đĩa" (`BALANCE_SKILL` trong `mathSet.ts`, dùng `balanceItem` của bộ sinh; mức 1–3 kg, 4–5 g; không trùng vật + khối lượng).

**Xưởng dạng 32 — Xếp lớn nhỏ** (`kind: "size"`, `size: {count 3–5, order, tower?, name?}` + `image`, nhóm "Toán"; cỡ lấy theo `SIZE_SHUFFLES` cố định nên không bao giờ đã xếp sẵn). Form: số vật, chiều xếp, "Dùng tháp khối", tên vật (tự gắn hình; trống = gấu bông), chơi thử ngay. Dán `| xếp cỡ: 4 gấu bông / nhỏ trước` hoặc `| xếp cỡ: 5 tháp / cao trước`. Phiếu in: "Em đánh số 1, 2, 3… theo thứ tự". Bộ mẫu "Thế giới quanh em" giờ 32 câu.

**Xưởng dạng 33 — Tìm điểm khác** (`kind: "spot"`, `spot: {cols 2–5, rows 2–4, diffs 1–5, theme: shapes|animals|fruits|toys, seed}`, nhóm "Toán"). Tranh dựng cố định từ `seed` bằng `spotPictures` (`content/spot.ts`, dùng chung với bộ sinh Toán) nên câu đã lưu luôn ra đúng tranh đó; bản nháp mới lấy `seed` ngẫu nhiên, nút "🔀 Đổi tranh khác" đổi `seed`. Dán `| điểm khác: 3x3, 2 chỗ, con vật` (seed = băm dòng dán). Chủ đề "chữ cái" (`letters`: b d p q) bật `glyphs` — ô là chữ, phiếu in in chữ. Phiếu in: hai tranh cạnh nhau, "Em khoanh N chỗ khác". Bộ mẫu "Thế giới quanh em" giờ 33 câu. Ngân hàng câu không chép sang Xưởng được (tranh tự do, không theo seed).

**Xưởng dạng 34 — Lập trình đường đi** (`kind: "code"`, `code: {cols 3–6, rows 3–6, start, goal, walls}` — ô `[hàng, cột]` tính từ 0; nhóm "Toán"). `maxSteps` = đường ngắn nhất + `CODE_SPARE` (2), tối đa 10; `codeOk` kiểm bằng `CodePathPayloadSchema`. Form: chọn số cột/hàng, chọn công cụ 🐰/🥕/🪨 rồi chạm ô (đá chạm lại để bỏ), báo "Đường ngắn nhất: N bước" hoặc "Thỏ chưa tới được cà rốt", chơi thử ngay. Dán `| lập trình: 4x3; thỏ 3,1; cà rốt 1,4; đá 2,2 3,3` (hàng, cột từ 1). Phiếu in: bản đồ + một hàng ô trống để vẽ mũi tên. Bộ mẫu "Thế giới quanh em" giờ 34 câu. Cảnh `scene: "school"` (radio "🏫 Bạn nhỏ tới trường", dán thêm "; trường"): bạn nhỏ, trường học, hàng cây (`CODE_SCHOOL`, `codeArt`), câu hỏi mặc định `CODE_SCHOOL_PROMPT`.

**Tô các hình (Toán Mầm):** đồ vật của `paint-it` có thể là `shape` (`PAINT_SHAPES`: tròn, vuông, tam giác, chữ nhật, sao, tim) thay cho `asset` — vẽ bằng SVG, tô thẳng vào hình, tên hình không hiện. Bộ sinh `subjects/math/paintshapes.ts` (seed `0x7feb352d`, `PAINT_SHAPES_SHARE` 0.15, chỉ `math.shapes` Mầm): mọi hình cùng loại cùng màu ("Tô các hình tròn màu đỏ…"), từ d2 có một loại để trống; d1–2 chỉ tròn/vuông/tam giác.

**Xưởng dạng 40 — Tô màu theo lời** (`paint` {things[2–6]{name, color|null, image?}}; hình gắn theo tên ở `withPictures`, thiếu thì hình khối `PAINT_FALLBACK`; bảng màu = màu dùng + một màu khác; `paintPrompt` "Tô quả bóng màu đỏ, …" / "Colour the ball red and …"). Dán `| tô màu: quả bóng = đỏ; con mèo = vàng; ngôi sao` — tên màu tiếng Anh (red, blue) thì câu thành tiếng Anh. Đồ vật tên là tên hình ("hình tròn", "triangle"…) và chưa có hình thì thành hình vẽ để tô thẳng vào. Form: từng dòng đồ vật + chọn màu, "+ Thêm"/"− Bớt". Ngân hàng chép được.

**Kiểu chơi 49 — Tô màu theo lời** (`paint-it`, payload `{objects[2–6]{asset,name}, palette[2–6] trong PAINT_COLORS, targets: (màu|null)[], lang?}`). Chọn màu (chấm tròn, `aria-pressed`), chạm thẻ đồ vật để tô nền, chạm lại bằng cùng màu để bỏ; "Xong" sai → `paint.color`. Gợi ý bậc 3 viền thẻ cần sửa; `data-next="i:màu"` cho E2E. 7 câu `en.vocab` (Mầm/Chồi song ngữ, Tán toàn tiếng Anh "Colour the bus orange, …"); bài Khám phá Chợ Cảng Mầm kết thúc bằng tô bóng đỏ, mèo xanh (E2E bé 4 tuổi).

**Xưởng dạng 39 — Vỗ tay theo tiếng** (`clap` {text} + `image` tự gắn theo tên; `clapParts` tách theo dấu cách, "-" hoặc "·"). Dán `| vỗ tay: quả bóng bay` (tiếng Anh `el-e-phant`). Ngân hàng chép được cả câu vỗ tay.

**Kiểu chơi 48 — Vỗ tay theo tiếng** (`clap-syllables`, payload `{parts[1–6], asset?, lang?}`; tiếng Việt hiện cách nhau, tiếng Anh viết liền). Đọc to khi mở + "Nghe lại"; nút trống "Vỗ tay" (`ui-clap`, tối đa 9), mỗi lần một hạt + `playTone`; "Bớt một tiếng vỗ"; "Xong" sai → `clap.count`. Gợi ý bậc 3 tách từ thành từng ô tiếng; `data-need` cho E2E. 12 câu `vi.words` Mầm/Chồi, 5 câu `en.animals` (rab·bit, el·e·phant…); bài Khám phá Phố Từ Ngữ Mầm kết thúc bằng "quả bóng bay" (E2E bé 5 tuổi).

**Kiểu chơi 47 — Thí nghiệm thấm nước** (`absorb-lab`, payload `{object{asset,name}, absorbs, misconceptionTag?}`). Giống melt-lab: đoán "Thấm nước"/"Không thấm", giọt 💧 (`droplet`) rơi xuống — thấm thì ngấm vào, hiện vệt ướt; không thấm thì đọng thành hạt rồi lăn đi. Sai → `misconceptionTag` hoặc `absorb.guess`, nút đã chọn khóa. Xưởng: thí nghiệm `absorb` trong dạng `lab` (dán `| thí nghiệm: thấm nước / tờ giấy`, `không thấm`). 12 câu `phys.materials` Chồi/Tán (bọt biển, giấy, tất, bánh mì, gạch… / thìa, ô, chai nhựa, lá sen, bóng bay, đồng xu); bài Khám phá Hồ Chìm Nổi Chồi kết thúc bằng bọt biển (E2E bé 6 tuổi).

**Xưởng dạng 38 — Đặt dấu câu** (`punct` {text}: câu gõ đủ dấu; `splitPunct` tách chữ + dấu sau mỗi chữ, null nếu dấu đứng đầu hay hai dấu liền; bảng dấu = các dấu có trong câu, thêm "." hoặc "?" cho đủ 2). Dán `| dấu câu: Mẹ ơi, con đi học nhé.`; câu tiếng Anh (ô "Câu bằng tiếng Anh") ra lời gợi ý tiếng Anh. Phiếu in: các chữ với ô ▢ sau mỗi chữ.

**Kiểu chơi 46 — Đặt dấu câu** (`punctuate`, payload `{words[2–14], marks: (". , ? ! :" | null)[] cùng độ dài — dấu đứng sau chữ i, palette 2–4 dấu gồm mọi dấu cần đặt, lang?}`; `PUNCT_MARKS` trong payloads.ts). Bảng dấu (chọn một), câu có chỗ trống sau mỗi chữ: chạm đặt dấu đang chọn, chạm lại (cùng dấu) để bỏ; "Xong" sai → `punct.miss`. Gợi ý bậc 3 sáng chỗ cần sửa; `data-next="i:dấu"` cho E2E. 8 câu `vi.sentences` Tán, 4 câu tiếng Anh Tán; bài Khám phá Phố Từ Ngữ Tán kết thúc bằng "Em thích ăn cam, xoài và chuối." (E2E bé 8 tuổi).

**Xưởng dạng 37 — Vẽ theo mẫu** (`copy` {cols, rows, cells [r,c] từ 0, mirror?}; `copyOk` dùng chính `GridCopyPayloadSchema`). Dán `| vẽ theo mẫu: 3x3; 1,2 2,1 2,2` (hàng,cột từ 1) và thêm `; đối xứng`. Form: số cột/hàng, ô "Đối xứng" (cột lẻ tự +1), lưới chạm để tô mẫu (khi đối xứng chỉ nửa trái; đổi cỡ thì bỏ ô ra ngoài), chơi thử ngay; phiếu in vẽ lưới mẫu + lưới trống (đối xứng: một lưới).

**Kiểu chơi 45 — Vẽ theo mẫu** (`grid-copy`, payload `{cols 2–6, rows 2–6, cells: [r,c][], mirror?, lang?}`). Thường: lưới mẫu (cam, role img) cạnh lưới trống, bé chạm ô để tô/bỏ tô; `mirror` (cột chẵn, mẫu ở nửa trái): một lưới, trục đỏ đứt ở giữa, bé tô nửa phải. "Xong" sai → `grid.copy`/`grid.mirror`, giữ nguyên để sửa. Gợi ý bậc 3 sáng một ô cần sửa; `data-next="r,c"` cho E2E. Bộ sinh `subjects/math/gridcopy.ts` (`GRID_COPY_SHARE` 0.2, seed `0x9b05688c`; hình liền khối `blob`): Mầm 3×3 2–5 ô, Chồi 4×4 4–8 ô (math.shapes), Tán đối xứng 4–6 cột (math.geometry). Bài Khám phá Bãi Hình Khối Mầm kết thúc bằng tô dấu cộng (E2E bé 5 tuổi).

**Xưởng dạng 36 — Khung mười** (`frame` {given, target} + `image` tùy chọn thay chấm; `frameOk`: 0 ≤ given < target ≤ 20; target > 10 → hai khung). `framePrompt` tự viết lời nhắc theo 3 trường hợp (đặt n chấm / thêm cho đủ 10 / a + b). Dán `| khung mười: 8 + 5`, `| khung mười: 7`, `| khung mười: 6 → 10`, `| khung mười: 13 − 5` (`take`, ô "Bớt (phép trừ)" trong form). Form: hai ô chọn "Có sẵn", "Tổng cần đạt", chơi thử ngay; phiếu in vẽ khung có sẵn chấm.

**Kiểu chơi 44 — Khung mười** (`ten-frame`, payload `{frames: 1|2, given, target, asset?, lang?}`, `given < target ≤ 10·frames`). `given` ô đầu có sẵn chấm (khóa, xám); chạm ô trống thêm chấm đỏ (hoặc hình `asset`), chạm lại để bỏ; "Xong" đúng khi tổng = target, sai → `frame.count` (giữ nguyên để sửa). Gợi ý bậc 3 sáng ô cần thêm/chấm cần bỏ; `data-target`/`data-total` cho E2E. `take: true` (phép trừ, `target < given`): chạm chấm có sẵn để gạch (✕), ô trống khóa; bộ sinh math.sub Mầm/Chồi — Chồi mức 3+ trừ qua 10 trên hai khung (gạch hết khung sau rồi tới khung đầu). Bộ sinh `subjects/math/tenframe.ts` (`TEN_SHARE` 0.2, seed `0x510e527f`, math.add Mầm/Chồi): Mầm mức 1–2 đặt n hình, mức 3+ có a thêm b; Chồi mức 1–2 thêm cho đủ 10, mức 3+ hai khung cộng qua 10. Bài Khám phá Rừng Cộng Trừ Chồi kết thúc bằng 8 + 5 trên hai khung (E2E bé 7 tuổi). `en.numbers` có 5 câu khung mười song ngữ (Mầm đặt three apples…, Chồi cho đủ ten, nine plus three).

**Xưởng dạng 35 — Tìm chữ** (`words` {list 2–5 từ chỉ chữ cái, 2–7 chữ mỗi từ, size 4–7, seed}): bảng vuông `wordsSize` (≥5, ≥6 khi ≥4 từ, vừa từ dài nhất), dựng bằng `buildWordSearch(mulberry32(seed))` nên cố định; câu tiếng Anh điền A–Z, tiếng Việt điền cả chữ có dấu. Dán `| tìm chữ: mèo, vịt, thỏ` (seed = băm dòng). Form: ô "Các từ cần tìm", nút "🔀 Đổi bảng khác", chơi thử ngay; phiếu in in bảng chữ + danh sách từ.

**Kiểu chơi 43 — Tìm chữ** (`word-search`, payload `{grid: chữ[4–7][4–7], words[2–5]{text, at, dir: r|d}, lang?}` — schema kiểm mỗi từ nằm đúng chỗ; `letters()` viết hoa, chữ có dấu tiếng Việt là một ô). Chạm chữ đầu rồi chữ cuối (chạm ngược cũng được): đúng từ chưa tìm → tô màu, gạch trong danh sách; thẳng hàng mà sai → `search.miss`; không thẳng hàng → chỉ đổi ô bắt đầu. Gợi ý bậc 3 sáng chữ đầu một từ còn giấu; `data-next="r,c;r,c"` cho E2E. `buildWordSearch(rng, words, cols, rows, alphabet)` (`content/wordsearch.ts`) giấu từ ngang/dọc rồi điền chữ — dùng cho Xưởng; ngân hàng có 5 câu tiếng Anh Tán (`en.animals`, `en.vocab`, `en.school`) và 3 câu `vi.spelling` Tán (chữ điền có cả dấu thanh để không lộ từ), 4 câu Cuộc Sống Tán (thời tiết, cảm xúc, gia đình, món ăn). Từ xuất hiện hai lần trong bảng: chọn chỗ nào cũng được, tô đúng các ô bé chọn. Bài Khám phá Vườn Thú Tán kết thúc bằng một bảng tìm tên con vật (E2E bé 9 tuổi).

**Kiểu chơi 42 — Lập trình đường đi** (`code-path`, payload `{cols 3–6, rows 3–6, start, goal, walls[≤14], maxSteps 2–10, hero?, goalAsset?}` — ô là `[hàng, cột]`; schema kiểm tới được đích trong `maxSteps` bằng `shortestPath`). Bé xếp mũi tên (tối đa `maxSteps`, có ⌫) rồi bấm Chạy: thỏ đi từng bước `CODE_STEP_MS`; đâm đá/mép → `code.wall` (ô đó nháy đỏ), hết lệnh chưa tới → `code.miss`; thỏ về chỗ cũ, chương trình giữ nguyên. Tới cà rốt giữa chừng cũng tính đúng. `nextMove` (`content/codepath.ts`) cho gợi ý bậc 3 và `data-next` (E2E). Toán `math.patterns` Chồi/Tán: `CODE_SHARE` 0.2, rng `seed ^ 0x6a09e667` (`subjects/math/codepath.ts`; mức 1 lưới 3×3 không đá → mức 5 lưới 5×5 4–6 đá, đường 6–8 bước, dư 2 bước). Bài Khám phá Bãi Hình Khối Tán kết thúc bằng một câu lập trình (E2E bé 9 tuổi: lần đầu đâm đá). `lang: "en-US"`: "Run", "Add a step: up", "3/9 steps" — 5 câu `en.house` dạy up/down/left/right. `hero`/`goalAsset`/`wallAsset` đổi hình (nhãn đọc màn hình lấy theo `assetDef(...).label`): Làng Của Em có 5 câu chỉ đường cho bạn nhỏ tới trường, chợ, công viên, chùa, vật cản là hàng cây.

**Chia đều tiếng Anh** (`share-equal` + `lang: "en-US"`, `thing.name` là số nhiều tiếng Anh): "Friend 1's plate", "Take one back", "Done"; 5 câu `en.numbers` Mầm/Chồi ("Share six apples with three friends").

**Lịch tiếng Anh** (`calendar-read` + `lang: "en-US"`): tên tháng/thứ tiếng Anh (`WEEKDAYS_EN`, `WEEKDAYS_SHORT_EN`, `MONTHS_EN` trong `content/calendar.ts`), tuần vẫn từ thứ Hai; 7 câu `en.school` Chồi/Tán ("What day is March 10?", "the first Friday in June", "one week from today", "three days ago").

**Kiểu chơi 41 — Tìm điểm khác nhau** (`spot-difference`, payload `{cols 2–5, rows 2–4, left[], right[]}` — mỗi ô là khóa hình hoặc `null`; hai tranh đủ `cols×rows` ô, khác nhau 1–5 ô). Bé chạm ô ở tranh phải: khác → khoanh đỏ ở cả hai tranh, "Còn N chỗ khác"; giống → `spot.miss`. Tìm hết thì chấm đúng sau `SPOT_MS`. Gợi ý bậc 3 làm sáng một chỗ chưa tìm. Trên điện thoại hai tranh xếp dọc, mỗi tranh rộng tối đa 36dvh để thấy cả hai. Toán `math.shapes` Mầm/Chồi: `SPOT_SHARE` 0.2, rng `seed ^ 0x5be0cd19` (`subjects/math/spot.ts`; mức 1 lưới 2×2 một chỗ → mức 5 lưới 4×3 3–4 chỗ, Chồi +1 mức). Bài Khám phá Bãi Hình Khối Chồi kết thúc bằng một câu tìm 2 chỗ khác (E2E bé 6 tuổi). `lang: "en-US"` cho chữ tiếng Anh ("2 differences to find", "Box 3"; số ít viết tay vì i18n chạy ngôn ngữ "vi") — 4 câu ở `en.animals`/`en.vocab`. `glyphs: true`: ô là chữ (≤3 kí tự) thay vì hình — 5 câu `vi.letters` Mầm/Chồi so b/d/p/q, o/ô/ơ, m/n/u/ư, a/ă/â, e/ê, i/l.

**Kiểu chơi 40 — Xếp theo thứ tự lớn nhỏ** (`size-order`, payload `{asset, name, sizes[3–5] (1–8, khác nhau), order: small-first|big-first, style?: scale|tower}`). Các vật nằm lộn xộn (theo thứ tự trong `sizes`); chạm đúng → huy hiệu số thứ tự, chạm sai → `size.order` (giữ phần đã xếp). `tower` vẽ tháp khối bằng CSS (`.so-block`). Gợi ý bậc 3 làm sáng vật kế tiếp. Toán `math.length` Mầm: `SIZE_ORDER_SHARE` 0.25, rng `seed ^ 0x1f83d9ab` (`subjects/math/sizeorder.ts`; mức 1 ba vật xuôi, mức 2 thêm chiều ngược, mức 3+ bốn–năm vật và tháp; dãy ban đầu không bao giờ đã xếp sẵn). Bài Khám phá Xưởng Thước Đo Mầm kết thúc bằng xếp ba gấu bông (E2E bé 5 tuổi). `lang: "en-US"` đổi chữ chỉ chiều và tên nút sang tiếng Anh ("Smallest → biggest", "cat, size 2") — đảo Ngôn Từ có 7 câu big/small/tall (`en.vocab`, `en.animals`).

**Xưởng dạng 31 — Chia đều** (`kind: "share"`, `share: {total, groups, name?}` + `image`, nhóm "Toán"; không chia hết thì tự bật `remainder`). Form: số đồ vật, số bạn, tên đồ vật (tự gắn hình; trống = cái kẹo), chơi thử ngay. Dán `| chia đều: 12 / 3` hoặc `| chia đều: 14 quả táo / 4 bạn`. Phiếu in: các đĩa tròn trống để bé vẽ. Đề Toán tự động có "Chia đều" (`SHARE_SKILL`, giữ hình). Bộ mẫu "Thế giới quanh em" giờ 31 câu. "Lấy câu từ đảo" chép được câu xem lịch và chia đều.

**Kiểu chơi 39 — Chia đều** (`share-equal`, payload `{thing{asset,name}, total 2–30, groups 2–6, remainder?}` — không chia hết thì phải có `remainder`; bạn là thú `SHARE_FRIENDS` trong `content/payloads.ts`). Chạm đĩa → một đồ vật từ bát sang đĩa; nút "−" trả lại. "Xong": đĩa chưa bằng nhau → `share.unequal`; bằng nhau mà bát còn ≥ số bạn → `share.leftover`; còn lại là đúng (phần dư nằm trong bát). Gợi ý bậc 3: chỗ trống mờ đủ số mỗi đĩa cần. Toán `math.div` Chồi/Tán: `SHARE_SHARE` 0.2, rng `seed ^ 0x2f8a3c71` (`subjects/math/share.ts`; Chồi 2–4 bạn chia hết, Tán 3–6 bạn, có dư từ mức 3). Bài Khám phá Núi Nhân Chia Chồi kết thúc bằng chia 6 cái kẹo cho 3 bạn (E2E).

**Xưởng dạng 30 — Xem lịch** (`kind: "calendar"`, `calendar` = đúng payload của plugin; nhóm "Toán" cạnh Đồng hồ). Form: tháng, năm, ba loại câu (ngày này thứ mấy / đếm tới–lùi: chọn "3 ngày nữa", "1 tuần trước"… / thứ … đầu tiên–cuối cùng), chơi thử ngay. Dán `| lịch: 1/2027, ngày 15` · `từ 12, 3 ngày nữa` · `từ 12, 1 tuần trước` · `chủ nhật cuối cùng`. Phiếu in: tờ lịch tháng. Đề Toán tự động có "Xem lịch" (`CALENDAR_SKILL`). Bộ mẫu "Thế giới quanh em" giờ 30 câu.

**Kiểu chơi 38 — Xem lịch** (`calendar-read`, payload `{year, month, ask}`; `ask` là `{kind:"weekday", day}` — chạm tên thứ ở hàng đầu; `{kind:"shift", from, by ±1..28}` — ngày `from` viền xanh, chạm ngày đến, không được ra ngoài tháng; `{kind:"find", weekday 0–6, last?}` — chạm thứ … đầu tiên/cuối cùng). Tuần từ thứ Hai, Chủ nhật chữ đỏ. Lỗi: lệch một ngày `calendar.off-by-one`, ngược chiều `calendar.direction`, đúng thứ sai tuần `calendar.nth`, còn lại `calendar.weekday`/`calendar.shift`. Logic `content/calendar.ts` (UTC, không lệch múi giờ). Toán `math.time` Chồi/Tán: `CALENDAR_SHARE` 0.2, rng `seed ^ 0x4f1bbcdc` (`subjects/math/calendar.ts`; Tán thêm "đầu tiên/cuối cùng" và đếm 1–2 tuần). Bài Khám phá Chợ Đồng Hồ Chồi kết thúc bằng "ngày 15 là thứ mấy" (E2E). `registry.test.ts` giờ kiểm id các bước "try" trong bài học không trùng (đã sửa một chỗ trùng ở Chợ Đồng Hồ Chồi).

**Xưởng dạng 29 — Bản đồ** (`kind: "map"`, `map: {cols, rows, places[{name, at, image?}], ask}` — cùng dạng `ask` với plugin; hình mỗi nơi đoán theo tên bằng `placeAsset` trong `content/compass.ts`, không đoán được thì cây). Form: cỡ lưới, 2–6 nơi (tên, hàng, cột), "Hỏi phương hướng" (từ nơi / hỏi nơi / thêm 4 hướng chéo) hay "Đi theo chỉ dẫn" (1–3 chặng: số ô + hướng), chơi thử ngay. Dán `| bản đồ: nhà em 3,1; chợ 3,4 / hướng: nhà em > chợ` (`hướng 8:` thêm hướng chéo) hoặc `/ đi: nhà em, 2 bắc, 1 đông` — ô đếm từ 1, lưới tự lấy theo ô lớn nhất (tối thiểu 3×3); phần dán này đọc tới 200 ký tự (đáp án thường bị cắt ở 60). Phiếu in: bảng lưới có tên các nơi. Bộ mẫu "Thế giới quanh em" giờ 29 câu. "Lấy câu từ đảo" chép được câu bản đồ (giữ hình từng nơi).

**Kiểu chơi 37 — Bản đồ phương hướng** (`compass-map`, payload `{cols 3–6, rows 3–6, places[2–6]{asset,name,at[r,c]}, ask}`; `ask` là `{kind:"dir", from, to, eight?}` — chạm hướng trên hoa gió 4 hướng, hay 8 nếu `eight`; hai nơi phải thẳng hàng khi chỉ 4 hướng — hoặc `{kind:"walk", from, steps[1–3]{dir n|e|s|w, n 1–5}}` — chạm ô đến, không được đi ra ngoài). Bắc trên, Đông phải (bản đồ nhìn từ trên xuống; khác cảnh Bóng nắng nhìn ngang). Lỗi: ngược hướng `map.opposite`, còn lại `map.direction` / `map.walk`. Logic `content/compass.ts` (`directionOf`, `walkTo`, `opposite`). Tài nguyên mới `place-home/market/park/pagoda/pond`. 20 câu `life.community` (Chồi 10: 4 hướng, đi 1–2 chặng; Tán 10: 8 hướng, đi 2–3 chặng); bài Khám phá Làng Của Em Tán kết thúc bằng "chợ ở phía nào của nhà em" (E2E).

**Xưởng dạng 28 — Bóng nắng** (`kind: "shadow"`, `shadow: {sun, ask?, name?}` + `image`; nhóm "Khoa học và cuộc sống"). Form: chọn buổi và "Bé tìm" (chỗ bóng / chỗ Mặt Trời), vật là hình đã chọn (tên lấy theo nhãn trong `THEME`, mặc định cái cây), chơi thử ngay. Dán `| bóng nắng: sáng|trưa|chiều [/ tìm Mặt Trời]`. Phiếu in: "Em vẽ cái bóng / Mặt Trời". Bộ mẫu "Thế giới quanh em" giờ 28 câu. "Lấy câu từ đảo" (`bankSet.ts`) chép được câu bóng nắng (giữ tên vật) và biểu đồ tranh (giữ hình từng hàng).

**Kiểu chơi 36 — Bóng nắng** (`shadow-lab`, payload `{sun: morning|noon|afternoon, object{asset,name}, ask?: shadow|sun}`): cảnh trời–cỏ, "Đông" bên trái, "Tây" bên phải. Hỏi bóng: Mặt Trời đã hiện, ba ô nét đứt (bóng dài phía Đông / ngắn dưới gốc / dài phía Tây); hỏi Mặt Trời: bóng đã đổ, ba vòng "?" trên trời. Chọn cùng phía Mặt Trời/bóng → `shadow.side`, nhầm dài/ngắn → `shadow.length`, nút sai bị khóa; đúng → bóng đổ/Mặt Trời hiện, chấm sau `SHADOW_MS`. 10 câu `phys.light` (Mầm 2, Chồi 4, Tán 4; id `ph3.*`), bài Khám phá Xưởng Ánh Sáng Tán kết thúc bằng bóng buổi chiều (E2E).

**Nhóm dạng câu:** bộ chọn dạng câu của Xưởng chia 4 nhóm có tiêu đề (`KIND_GROUPS` trong `content/custom.ts`: Cơ bản, Toán, Chữ và tiếng, Khoa học và cuộc sống; test kiểm mỗi dạng thuộc đúng một nhóm). **Dạng mới phải thêm vào một nhóm.**

**Xưởng dạng 27 — Lưới diện tích** (`kind: "area"`, `area: {cols, rows, area, perimeter?}`, đề `areaPrompt`; `areaOk` dùng schema của plugin nên diện tích/chu vi không có hình chữ nhật vừa lưới bị báo ngay). Form: diện tích, số cột/hàng, ô "Hỏi cả chu vi". Dán `| diện tích: 6 / chu vi 14 / lưới 6x4` (mặc định 8x5). Phiếu in: lưới ô trống. Đề Toán tự động có "Lưới diện tích" (`AREA_SKILL`). Bộ mẫu "Thế giới quanh em" giờ 27 câu.

**Kiểu chơi 35 — Lưới diện tích** (`area-grid`, payload `{cols 3–10, rows 3–8, area, perimeter?}`; schema đòi có hình chữ nhật vừa lưới — `areaRects` trong `content/area.ts`; `measureCells` đếm diện tích, chu vi = số cạnh ô ở rìa, và kiểm hình chữ nhật đặc). Chạm ô để tô/bỏ; dòng trạng thái "Diện tích: n ô vuông · Chu vi: p cạnh ô". Xong: sai số ô → `area.count`, không phải hình chữ nhật → `area.shape`, sai chu vi → `area.perimeter`. Gợi ý bậc 3 sáng một hình đúng ở góc trên trái; gốc có `data-answer="WxH"` cho E2E. Toán Tán Chu vi – diện tích: `AREA_GRID_SHARE` 0.3, seed `0x3243f6a8` (mức 1–2 chỉ diện tích; từ mức 3 thêm chu vi, chọn diện tích có ≥ 2 hình chữ nhật). Bài Khám phá Xưởng Thước Đo Tán kết thúc bằng tô 6 ô (E2E).

**Xưởng dạng 26 — Biểu đồ tranh** (`kind: "graph"`, `graph: {rows: 2–4 × {name, count 0–8, image?}}`, `GRAPH_PROMPT`): `withPictures` gắn hình theo tên từng hàng; hàng không có hình (hoặc trùng hình hàng trước) dùng hình khối riêng (`graphAssets`). Form: tên + số lượng mỗi hàng, "+ Thêm hàng"/"− Bớt hàng". Dán `| biểu đồ: táo 3, chuối 2, nho 5`. Phiếu in: dãy đồ vật xáo lẫn (cố định theo câu) + bảng 8 ô mỗi hàng để tô. Bộ mẫu "Thế giới quanh em" giờ 26 câu.

**Kiểu chơi 34 — Biểu đồ tranh** (`picture-graph`, payload `{rows: 2–4 × {asset, name, count 0–GRAPH_MAX=8}}`, hình các hàng khác nhau, tổng > 0): cảnh đồng cỏ 2 : 1 rải đồ vật theo lưới 8 × 4 xáo bằng `hashString(item.id)` (cố định mỗi câu); chạm đồ vật để đánh dấu đã đếm (`aria-pressed`). Biểu đồ: mỗi hàng 8 ô, chạm ô k → hàng có k ô, chạm lại ô cuối → bớt một (`data-filled`). Xong: sai hàng nào → `graph.count`. Gợi ý bậc 2 viền xanh hàng đã đúng, bậc 3 tô vàng đúng số ô cần. Toán Chồi So sánh số: `GRAPH_SHARE` 0.15, seed `0x68e31da4` (mức 1: 2 hàng ≤ 4; mức 2–3: 3 hàng ≤ 6; mức 4–5: 3–4 hàng ≤ 8, các hàng khác số nhau). `answerUntil` đếm đồ vật theo tên hàng rồi tô. Bài Khám phá Chợ Đồng Hồ Chồi kết thúc bằng biểu đồ 3 táo, 2 chuối (E2E).

**Đề Toán tự động** (`studio/mathSet.ts`) giờ có thêm "Ghép hình" (`BUILD_SKILL`: bức hình từ `shapeBuildItem` Chồi, mức Tán dùng mức khó của Chồi, không trùng bức hình) , "Biểu đồ tranh" (`GRAPH_SKILL`: `pictureGraphItem` theo mức, giữ hình) và "Tô phân số" (`FRACTION_SKILL`: `fractionShadeItem` theo mức; mức 1 trộn câu mức 2 sau 3 câu vì chỉ có 6 câu "một phần mấy").

**Xưởng dạng 25 — Đặt dấu thanh** (`kind: "tone"`, `tone: {word}` + `image`, đề mặc định `TONE_PROMPT`; `toneOk` dùng chính schema của plugin nên tiếng nhiều âm tiết hay dấu sai chỗ như "hòa" bị báo ngay trong form). Form tự gắn hình theo tiếng ("cá" → con cá). Dán `| dấu thanh: cá`. Phiếu in: hình + tiếng đã bỏ dấu + "Em thêm dấu thanh cho đúng". Chép từ ngân hàng: tone-mark → tone. Bộ mẫu "Thế giới quanh em" giờ 25 câu.

**Kiểu chơi 33 — Đặt dấu thanh** (`tone-mark`, payload `{word: một tiếng có dấu, asset?}`; schema kiểm dấu nằm đúng chỗ theo `content/tones.ts` — `stripTone`, `toneOf`, `placeTone` theo quy tắc mới hoà/khoẻ/thuỷ, "qu"/"gi" là phụ âm đầu, "ươ" dấu trên ơ). Bé thấy hình + tiếng chưa dấu, chạm nút dấu (chữ mẫu a á à ả ã ạ — đừng dùng dấu ghép trên ◌, font game hiện sai dấu hỏi) → tiếng đổi và được đọc to; Xong để chấm. Nhầm hỏi/ngã → `tone.hoi-nga`, khác → `tone.mark`. Gợi ý bậc 2 bỏ một dấu sai (không bỏ hỏi/ngã), bậc 3 sáng dấu đúng. 10 câu Chồi + 5 câu Tán `vi.tones`; bài Khám phá Làng Chữ Cái Chồi kết thúc bằng "thỏ" (E2E).

**Truyện đọc cho mọi kiểu câu:** `Item.passage` (≤500 kí tự) + `passageLang` — `getPlugin` trả plugin đã bọc `withPassage` nên mọi trình chơi, màn xếp dải và bản xem thử của Xưởng đều hiện truyện (thẻ `.mc-passage`, `data-testid="passage"`); trắc nghiệm dùng truyện trong payload trước, không có thì dùng truyện của câu. Xưởng: `KIND_HAS_PASSAGE` thêm order/pairs/groups/pick (`toItem` bọc `toItemCore`). 16 câu đọc hiểu mới có truyện: `en.reading` Chồi 6 / Tán 2 (sắp xếp, chọn hết, ghép cặp), `vi.reading` Mầm 4 / Tán 4 (Quạ và cái bình, gieo hạt đậu, từ chỉ màu…).

**Xưởng dạng 24 — Đặt đồ vật** (`kind: "place"`, `place: {name, place, where}` + `image`, đề mặc định `PLACE_PROMPT`; không hình thì `PLACE_FALLBACK_ASSET` gấu bông): form tự gắn hình theo tên, đổi đồ đạc thì chỉ giữ chỗ đồ đạc đó có. Bộ tiếng Anh (`@en` / nút Tiếng Anh) nói "Put the … under the table." nhưng đề vẫn đọc giọng Việt. Dán `| đặt: con mèo / dưới / cái bàn`. Phiếu in: hình đồ đạc (`PlaceArt` export từ plugin) + "… — em vẽ vào hình nhé". Chép từ ngân hàng: place-it → place (giữ `lang`). Bộ mẫu "Thế giới quanh em" giờ 24 câu.

**Xưởng dạng 23 — Thí nghiệm** (`kind: "lab"`, `lab: {lab: float|magnet|melt|light|circuit, name, yes, heat?}` + `image`): một dạng cho năm phòng thí nghiệm "đoán rồi xem" (float-sink-lab, magnet-lab, melt-lab, light-lab, circuit-lab). Không có hình thì dùng `LAB_FALLBACK_ASSET` (kính lúp); form và "Dán" tự gắn hình theo tên (`pictureFor` / `withPictures`). Dán `| thí nghiệm: nổi / khúc gỗ` (chìm, hút, không hút, tan chảy, không tan — thêm `/ gần lửa`, trong suốt, chắn sáng, dẫn điện, không dẫn điện). Phiếu in: hình + tên + hai ô để đánh dấu (`labAnswerText`). Chép từ ngân hàng: ba phòng thí nghiệm → lab. Câu mẫu "con ốc sắt" trong "Thế giới quanh em" (giờ 23 câu).

**Kiểu chơi 32 — Đặt đồ vật** (`place-it`, payload `{thing{asset,name}, place: table|chair|bed|box, where: on|under|beside|in, lang?}`; chỗ phải có vị trí đó — hộp chỉ có trong/bên cạnh; danh sách ở `content/place.ts` với `spotLabel`/`placePhrase` hai thứ tiếng): câu "Đặt con mèo ở dưới cái bàn" (tiếng Anh "Put the cat under the table.") được đọc to, bé chạm ô nét đứt quanh đồ đạc (nút HTML chồng lên SVG), vật bay tới; sai → `place.wrong` và vật quay về, đúng → chấm sau `PLACE_MS`. Gợi ý bậc 3 chỉ nhấp nháy bóng (không `transform`, vì `.hint-glow` scale vô hạn làm Playwright chờ "stable" mãi). Toán Mầm Nhận biết hình: `PLACE_SHARE` 0.25, seed `0x7f4a7c15`, "bên cạnh" từ mức 3; 8 câu `en.house` (en5.*), 4 câu `life.family` dọn đồ chơi.

**Kiểu chơi 31 — Tan chảy** (`melt-lab`, payload `{object{asset,name}, melts, heat?: sun|fire, misconceptionTag?}` — cùng khuôn Nam châm): bé đoán "Tan chảy" / "Vẫn cứng", sau `MELT_MS` vật tan thành vũng (motion scaleY + vũng nước) hoặc chỉ rung; sai thì khóa nút đã chọn. 13 câu `phys.heat` (Mầm 9, Chồi 4; tag `heat.state`), bài Khám phá Vườn Nhiệt Độ Mầm kết thúc bằng que kem (E2E). `answerUntil` giờ cũng giải "Xếp nhóm" (chọn món, thả vào thùng có `data-hint`, không thì thử lần lượt).

**Xưởng dạng 22 — Cơ thể em** (`kind: "body"`, `body: {parts: 1–4 mã}`; `bodyOk` kiểm bằng schema payload). Câu có `lang: "en-US"` (ô "Câu bằng tiếng Anh") → payload `lang` ("Touch your …"), đề vẫn đọc giọng Việt. Form: chạm tên bộ phận để thêm theo thứ tự (số thứ tự hiện trên nút), tên đổi sang tiếng Anh khi đánh dấu tiếng Anh; chơi thử ngay. Dán `| cơ thể: mũi, tai, đầu gối` (`findBodyPart`: bỏ "cái/đôi/mái", nhận tên tiếng Anh; "tay" = bàn tay). Phiếu in: hình bạn nhỏ (`Kid` export từ plugin) + "Khoanh tròn trên hình: …". Chép từ ngân hàng: body-map → body (giữ tiếng Anh). Câu mẫu trong "Thế giới quanh em" (giờ 22 câu).

**Kiểu chơi 30 — Cơ thể em** (`body-map`, payload `{asks: 1–4 mã bộ phận không lặp, lang?}`; 14 bộ phận trong `content/body.ts` — `BODY_PARTS` có tên vi/en). Hình bạn nhỏ SVG (khung 200 × 330) + lớp vùng chạm `HITS` vẽ từ to tới nhỏ (mũi/mắt nằm trên đầu, đầu gối trên chân); bộ phận đôi có hai vùng. Gọi tên lần lượt (đọc to; tiếng Anh nói cả câu "Touch your …"), chạm sai → `body.part` chơi tiếp, đủ → đúng. Gợi ý 3 làm sáng bộ phận. `data-ask` = bộ phận đang hỏi. **E2E:** bộ phận đôi có tâm khung ở giữa mặt → bấm vào hình con đầu tiên (`:scope > *`); `answerUntil` dùng `dispatchEvent("click")`. Nội dung: `life.body` Mầm 5, Chồi 3; `en.body` Mầm 4, Chồi 3; bài Khám phá Vườn Cơ Thể Mầm kết thúc bằng trò này (E2E).

**Xưởng dạng 21 — Bảng số** (`kind: "chart"`, `chart: {from, rows, find?: số | skip?: {start, step}}`; `chartOk` kiểm bằng chính schema payload). Câu "tìm số": ô trống = số đó + ô trên/dưới/bên cạnh trong bảng (`chartBlanks`). Đếm thêm không ghi điểm đầu → bội đầu tiên trong bảng (`chartDefaultStart`: bảng 41–70, đếm thêm 5 → 45). Dán `| bảng số: 41-70 / tìm 57` hoặc `| bảng số: 1-30 / đếm thêm 5 (từ 3)`. Form: bắt đầu từ, số hàng, chế độ, số/bước; chơi thử ngay. Phiếu in: bảng có ô trống để viết số / để tô. Câu mẫu đếm thêm 5 trong "Thế giới quanh em" (giờ 21 câu). Tạo nhanh đề Toán có `CHART_SKILL` (xen kẽ tìm số / đếm thêm; câu đếm thêm dời bảng tới đoạn khác để không lặp, lời đề bằng `chartPrompt`).

**Kiểu chơi 29 — Bảng số** (`hundred-chart`, payload `{from 1|11|…|91, rows 2–10 (≤ 100), find?: {target, blanks 2–6}, skip?: {start, step 2–10}}` — đúng một trong hai; `chartSkipAnswers` trong `payloads.ts`). `find`: số hiện sẵn, ô trống là nút; chạm ô lệch hàng → `chart.tens`, lệch trong hàng → `chart.ones`, khác → `chart.place`; gợi ý 2 tô vàng hàng (`data-row-hint`), 3 làm sáng ô. `skip`: mọi ô là nút bật/tắt (`aria-pressed`, đáp án có `data-answer`), "Xong" sai → `chart.skip`; gợi ý 2 tô sẵn hai số đầu, 3 làm sáng số kế. Bộ sinh `subjects/math/chart.ts` (`CHART_SHARE` 0.2 khi xin 1 câu, rng `seed ^ 0x5bd1e995`): So sánh số Chồi/Tán → tìm số (luôn có ô bẫy trên/dưới hoặc bên cạnh), Nhân Chồi (đếm thêm 2, 5, 10; mức 3+ thêm 3, 4) / Tán (bảng nhân 3–9). Bài Khám phá Núi Nhân Chia Chồi kết thúc bằng đếm thêm 2 (E2E).

**Xưởng dạng 20 — Đường an toàn** (`kind: "path"`, `path: {rows, start, goal}` như payload; `pathOk` kiểm có lối an toàn). Form `PathFields`: chọn số hàng/cột (2–7; nới rộng thì hàng lòng đường kéo dài lòng đường), chọn "bút" (vỉa hè, lòng đường, vạch kẻ, nước, công trường, Nhà, Trường) rồi chạm ô; bút Nhà/Trường biến ô thành vỉa hè; không vẽ chỗ nguy hiểm đè lên nhà/trường. Dán `Câu hỏi | đường: ...., RZRR, .... / 1-1 / 3-4` (hàng-cột đếm từ 1; bỏ trống → nhà góc trên trái, trường góc dưới phải). Phiếu in: lưới đen trắng để bé tô đường. Câu mẫu trong "Thế giới quanh em" (giờ 20 câu).

**Kiểu chơi 28 — Đường an toàn** (`safe-path`, payload `{rows 2–7 chuỗi kí tự `.` vỉa hè / `Z` vạch kẻ / `R` lòng đường / `W` nước / `X` công trường, start, goal [hàng, cột], goalAsset? (mặc định school)}`; schema đòi có đường an toàn từ start tới goal — `nextSafeStep` trong `content/safepath.ts` (BFS ngược từ đích)). Bé chạm ô liền kề (4 hướng) để đi; ô nguy hiểm → `path.road` / `path.hazard`, đứng yên chơi tiếp; ô không liền kề bỏ qua. Gợi ý 2 viền đỏ ô nguy hiểm, 3 làm sáng bước kế. `data-next` trên gốc luôn ghi bước kế (E2E `answerUntil` dùng). Vạch kẻ vẽ chạy dọc chiều xe (đường nằm ngang). 12 câu `life.traffic` (Mầm 4, Chồi 4, Tán 4) + bài Khám phá Phố An Toàn Mầm kết thúc bằng đi tới trường (E2E).

**Xưởng dạng 19 — Ghép hình** (`kind: "build"`, `build: {picture, spares 0–3}`): các bức hình nằm ở `content/shapes.ts` (`SHAPE_PICTURES`, `SHAPE_SPARES`, `sparesFor`, `shapeList`) — dùng chung cho bộ sinh Toán và Xưởng. Mảnh thừa của câu Xưởng lấy theo thứ tự cố định. Dán `Câu hỏi | ghép hình: chiếc ô tô / 1`. Form: chọn bức hình + số mảnh thừa, chơi thử ngay; phiếu in vẽ khung hình để bé tô màu, gọi tên. Câu mẫu "chiếc ô tô" trong bộ "Thế giới quanh em" (giờ 19 câu).

**Kiểu chơi 27 — Ghép hình** (`shape-build`, payload `{name, slots 2–7 {id, shape circle|square|rect|triangle|semicircle, x, y, w, h, rot?, color}, extras ≤3}` trong khung 200 × 200; mảnh vừa chỗ khi `shapeKey` (hình + cỡ + góc xoay) trùng; schema cấm mảnh thừa vừa chỗ nào): chạm mảnh (khay, `aria-pressed`) rồi chạm chỗ (`<g role=button>` "Chỗ trống N"); sai → `shapes.build` (chơi tiếp), đủ → đúng sau `BUILD_FINISH_MS`. Mảnh cùng hình khác cỡ gọi "to/vừa/nhỏ". Gợi ý 2 bỏ mảnh thừa, 3 làm sáng một mảnh + chỗ của nó. Hình đã đặt `pointer-events: none` để chạm xuyên xuống chỗ bên dưới (cửa nằm đè thân nhà). E2E: chỗ vẽ sau cùng nằm trên cùng, nên `answerUntil` lấy `.sb-slot` cuối. Bộ sinh `subjects/math/shapebuild.ts` (9 bức: cây, kem, nhà, người tuyết, thuyền, cá, ô tô, tên lửa, rô-bốt; `SHAPE_BUILD_SHARE` 0.3 câu Nhận biết hình Mầm/Chồi khi xin 1 câu, rng `seed ^ 0x165667b1`). Bài Khám phá Bãi Hình Khối Mầm kết thúc bằng ghép ngôi nhà (E2E).

**Chữ hoa tiếng Anh F, J, W, Z** (`TRACE_ENGLISH_UPPER` trong `content/letters.ts`, 76 bộ nét): có trong Xưởng (dạng Tô chữ) và vở tập tô in (kèm f j w z); 6 câu Chồi Tiếng Anh tô chữ hoa A, B, F, J, W, Z (`en.choi.167–172`, theme thêm `jellyfish`).

**Kiểu chơi 26 — Cân đĩa** (`balance-scale`, payload `{object{asset,name,mass}, unit kg|g, weights 2–8, label?}`; schema kiểm cân được bằng `reachableMasses` trong `content/balance.ts`): chạm quả cân trong khay → đĩa phải, chạm trên đĩa → lấy lại. Đòn cân đứng yên tới khi bấm "Thả cân" (dự đoán rồi thử), nghiêng `TILT_DEG` về bên nặng (`data-tilt` 0/left/right/level), sau `BALANCE_MS` mới chấm: thiếu `balance.too-little`, thừa `balance.too-much` (có lời khuyên ở nhà). Gợi ý 2 hiện tổng đĩa phải, 3 làm sáng nhóm ít quả nhất (`balanceSet`); quả cân thuộc nhóm đó có `data-right` cho E2E. Bộ sinh `subjects/math/balance.ts` (`BALANCE_SHARE` 0.25 câu Đo lường Chồi/Tán khi xin 1 câu, rng `seed ^ 0x09e3779b`): Chồi kg (khay 1/2/5/10), Tán g (50–1000), từ mức 2 vật không trùng quả nào; Tán mức 4–5 ghi "1 kg 300 g" (`gramsLabel`). Bài Khám phá Xưởng Thước Đo Chồi kết thúc bằng cân quả dưa 7 kg (E2E: 5 kg chưa đủ). **Chế độ so sánh cho Mầm:** payload `{compare: {left, right {asset, name?}, heavier, ask heavier|lighter}}` (schema là union `BalanceWeighPayloadSchema | BalanceComparePayloadSchema`; kiểu riêng `BalanceWeighPayload`): hai vật trên hai đĩa, bé chạm thứ nặng/nhẹ hơn → cân nghiêng rồi chấm (`length.compare`), sai thì cân vẫn nghiêng để bé chạm lại. Sinh bằng `scaleCompareItem` (`SCALE_COMPARE_SHARE` 0.3 câu Đo lường Mầm khi xin 1 câu, rng `seed ^ 0x2c1b3c6d`, dùng `COMPARE_THINGS.weight` trừ voi; mức 1–2 chỉ "nặng hơn", chênh ≥ 3 bậc).

**Xưởng dạng 17 — Chọn hết** (`kind: "pick"`, `pick: {right ≥2, wrong ≥1}`, tổng ≤ `PICK_MAX` 8 thẻ chữ, không trùng — so không phân biệt hoa thường): thẻ trộn cố định theo id câu; `image` thành hình cảnh. Dán `Câu hỏi | chọn hết: đúng, đúng / sai` (bỏ trống câu hỏi → `PICK_PROMPT`). Form có 2 ô thẻ đúng/sai và chơi thử ngay; phiếu in là danh sách ô vuông để bé đánh dấu. Câu mẫu trong bộ "Tiếng Việt lớp 1".

**Kiểu chơi 25 — Chọn hết** (`pick-all`, payload `{scene?, cards 3–8 {id, asset?, text?, ok, errorTag?}}`, ≥2 thẻ đúng và ≥1 thẻ sai): chạm chọn/bỏ chọn, "Xong" đúng khi đủ mọi thẻ đúng và không thẻ sai. Sai: thẻ sai đầu tiên có `errorTag` thì dùng (vd. `weather.dress`), chỉ thiếu → `pick.missed` (cả hai có lời khuyên ở nhà). Gợi ý 2 bỏ một thẻ sai, 3 làm sáng thẻ đúng còn thiếu. Thẻ đúng có `data-right` cho E2E. Chọn thẻ có chữ thì đọc to (`payload.lang`, mặc định vi-VN; 13 câu Tiếng Anh thẻ chữ đặt `en-US`; câu Xưởng có `lang` cũng truyền vào, câu chép từ ngân hàng thì không vì đề tiếng Việt). Nội dung: 16 câu đảo Cuộc Sống (`life.mam.369–373`, `life.choi.*`, `life.tan.*`): mặc theo thời tiết, món ăn tốt, vệ sinh, con sống dưới nước/đẻ trứng/biết bay/có vú, ngồi xe máy, sang đường, việc không được làm khi ở nhà một mình. Theme thêm `boots`, `swimsuit`, `cap`. **Lưu ý:** `scripts/build-art.ts` từng bị lọt một kí tự lạ (đã sửa) — chạy `npm run art` sau khi thêm khóa theme để phát hiện sớm.

**Xưởng dạng 16 — Tô phân số** (`kind: "fraction"`, `fraction: FractionTask` trong `content/fraction.ts` — `fractionOk`, `fractionPrompt`, `fractionHints` dùng chung với bộ sinh): form chọn mẫu số 2–12, tử số, số phần (bội của mẫu số ≤ 12), bánh/băng giấy; xem trước bằng chính trò chơi. Dán `| tô phân số: 3/4` hoặc `| tô phân số: 1/2 trên 8`. Phiếu in vẽ `FractionSketch` (chỉ đường chia) để bé tô bằng bút màu; đáp án "4/8 phần".

**Kiểu chơi 24 — Tô phân số** (`fraction-shade`, payload `{parts 2–12, num, den, shape circle|bar}`, `parts` là bội của `den`): chạm để tô/bỏ tô từng phần (SVG `role="button"`, có phím Enter/Space), "Xong" kiểm tra số phần = num·parts/den. Sai: tô đúng bằng tử số khi parts ≠ den → `fraction.equivalent`, còn lại `fraction.shade` (có lời khuyên ở nhà). Gợi ý 3 viền tím các phần còn phải tô/bỏ. Bộ sinh `subjects/math/fractionshade.ts`: Tán `math.fraction`, `SHADE_SHARE` 30% khi xin 1 câu; mức 1 một phần mấy, mức 2–3 mẫu tới 6/8, mức 4–5 phân số bằng nhau (hình chia gấp 2–3 lần mẫu số). E2E `answerUntil` đọc `data-need`. Bài Khám phá Xưởng Thước Đo Tán kết thúc bằng tô 3/4 cái bánh (E2E bé 9 tuổi tô 2 miếng bấm Xong — chưa đủ — rồi tô miếng thứ 3).

**Kiểu chơi 23 — Mạch điện** (`circuit-lab`, payload `{object {asset,name}, conducts}`): mạch SVG pin + dây + bóng đèn có chỗ hở ở đáy; bé đoán "Đèn sáng"/"Đèn không sáng", vật trượt vào chỗ hở trong `CONNECT_MS`, vật dẫn điện thì dòng điện chạy (nét đứt vàng) và đèn sáng. Sai: `electric.insulator` / `electric.conductor` (có lời khuyên ở nhà, nhắc an toàn ổ điện). Kỹ năng mới `phys.electricity` (Chồi, Tán) thêm vào Xưởng Ánh Sáng: Tán 12 câu thí nghiệm + 6 trắc nghiệm an toàn điện (`elec.tan.201–218`); Chồi 4 thí nghiệm dễ + 6 câu an toàn với đồ điện (`elec.choi.201–210`: ổ cắm, tay ướt, ấm siêu tốc, dây hở, thả diều). Theme thêm `battery`, `balloon`, `lights-out`. Bài Khám phá Tán kết thúc bằng mạch điện với đồng xu (E2E bé 9 tuổi đoán sai rồi đúng).

**Phiếu ghép chữ** (`SpellingSheet.tsx` + hàm thuần `spellingWords.ts` — tên khác chữ hoa/thường để không đụng nhau trên macOS): Chồi/Tán, chọn Tiếng Việt/Tiếng Anh, 8 từ lấy từ câu `spell-word` trong ngân hàng (cần `ItemBankGate`), mỗi dòng hình + ô cho mỗi thẻ + các thẻ gợi ý (cả thẻ nhiễu) xếp theo bảng chữ; đáp án ở cuối; "Đổi đề khác" đổi seed.

**Ghép chữ tiếng Việt Tán**: 10 câu `vi.spelling` (`vi.tan.158–167`) luyện cặp dễ nhầm tr/ch, s/x, gi/d/r, l/n, t/th, k/kh kèm hỏi/ngã (trứng, trăng, chuối, chó, sữa, giỏ, dừa, lửa, thỏ, khỉ).

**Thêm câu ghép chữ tiếng Anh**: Chồi `en.body` 8 câu (ear, eye, leg, nose, hand, foot, mouth, tooth — `en5.choi.038–045`); Tán 17 câu, 2–3 thẻ nhiễu (`en.tan.196–212`: pencil… teacher, apple… carrot, rabbit… snake).

**Bài Khám phá có Ghép chữ**: Làng Chữ Cái Chồi kết thúc bằng ghép "gà" (thẻ nhiễu á, a; E2E "spells “gà”" chạm nhầm á rồi đúng); Vườn Thú Chồi kết thúc bằng "Con mèo là “cat”" + ghép c-a-t.

**Xưởng dạng 15 — Ghép chữ** (`kind: "spell"`, `CustomSpell {letters[], distractors[]}`, `spellOk`): form gõ thẻ "m - è - o" + thẻ nhiễu "é, e" (`splitSpell` tách theo gạch/dấu cách/dấu phẩy), chọn hình (ô chọn hình thêm 13 con vật/đồ vật: gà, vịt `duckling`, bò, lợn…), chơi thử ngay trong form. Dán `| ghép: m-è-o / é, e`. Phiếu in: hình + ô trống + các thẻ xếp theo bảng chữ. Chép từ ngân hàng: `spell-word` → `spell` (giữ hình, giọng Anh). Bộ mẫu "Tiếng Việt lớp 1" có câu ghép "mèo".

**Kiểu chơi 22 — Ghép chữ** (`spell-word`): payload `{letters[] (2–8 thẻ, mỗi thẻ 1–3 kí tự), distractors? (≤4, không trùng chữ của từ), asset?, say?, lang?}`; thẻ trộn theo hash id. Chạm đúng thẻ kế tiếp → bay vào ô + đọc to; sai → rung, `spell.letter` (có lời khuyên ở nhà). Gợi ý 2 bỏ thẻ nhiễu, 3 tô tím thẻ kế tiếp. Ghép xong đọc cả từ, báo đúng sau `SPELL_FINISH_MS`. E2E `answerUntil` đọc `data-next` của `.spell-word`. Nội dung: Anh Chồi 16 câu (`en.animals`, `en.vocab`: cat, dog… kite), Việt Chồi 8 câu `vi.tones` (thẻ nhiễu là dấu khác: mèo/é/e, ngựa/ừ/ư…) + 6 câu `vi.spelling` (c/k, g/gh: cua/k, kẹo/c, ghế/g, gấu/gh…). DevGallery có mục "Ghép chữ".

**Phiếu tia số**: kỹ năng `math.compare` (Chồi/Tán, không Mầm) có trong phiếu luyện tập — 6 tia số (`LINE_SHEET_LINES`) từ `numberLineItem`, mỗi tia có ô trống nét đứt dưới một vạch (`NumberLineSketch blank`), lời dặn `worksheet.lineAsk` phía trên. Key dòng phiếu giờ là `${i}:${question}` (hai tia cùng thang có cùng `question`).

**Bài Khám phá Chợ Đồng Hồ**: Mầm kết thúc bằng tô số 5 (kèm 5 quả táo); Chồi kết thúc bằng "số càng lớn càng nằm xa về bên phải" + tia số 0–10 tìm số 7 (E2E kiểm chạm nhầm vạch 8 rồi đúng). DevGallery có mục "Tia số".

**Xưởng dạng 14 — Tia số** (`kind: "line"`, `CustomLine {min,max,step,target}`): chỉ dùng thang dựng sẵn `LINE_SCALES` trong `content/numberline.ts` (0–10, 0–20, 0–20 bước 2, 0–50 bước 5, 0–100 bước 10, 0–1000, 0–10000); số cần tìm phải là vạch không ghi số. Dán `| tia số: 7` → thang nhỏ nhất mà 7 là vạch không ghi số. Form xem trước bằng chính trò chơi (gợi ý 3, vạch đúng tô tím); phiếu in vẽ `NumberLineSketch` + "Vẽ mũi tên chỉ vào vạch số 7.". Bộ mẫu "Thế giới quanh em" có 17 câu (thêm câu tô phân số). Lời nhắc/gợi ý dùng chung với bộ sinh (`linePrompt`, `lineHints`).

**Kiểu chơi 21 — Tia số** (`number-line`, 2026-12-29): vạch cách đều `step` từ `min` tới `max` (4–20 khoảng), chỉ ghi số ở bội `labelEvery` và hai đầu; bé chạm vạch của `target`. Vạch sai bị khóa và hiện số (lệch 1 vạch → `numberline.off-by-one`, xa hơn → `numberline.place`, có lời khuyên ở nhà). Gợi ý 2 làm mờ (`data-outside`) vạch ngoài đoạn giữa hai số ghi bao quanh đáp án; gợi ý 3 tô tím vạch đúng. Bộ sinh `subjects/math/numberline.ts`: Chồi/Tán `math.compare` (Chợ Đồng Hồ), 25% khi xin 1 câu; Chồi 0–10 → 0–20 → 0–100 bước 10, Tán tới 0–1000, 0–10000 và tia bắt đầu ở 300, 500…

**Tô chữ số** (2026-12-29): `LETTER_STROKES` có thêm "0"–"9" (`TRACE_DIGITS`; `TRACE_LETTERS` chỉ 29 chữ cái). Payload có thể kèm `visuals` (hình để đếm phía trên khung). Bộ sinh Toán: Mầm `math.compare` (Chợ Đồng Hồ), khi xin 1 câu, `TRACE_SHARE` 25% là "Có 3 quả táo. Đếm lại rồi tô số 3 nhé!" (`subjects/math/tracedigit.ts`; mức 1 số 1–5, từ mức 2 tới 9, từ mức 4 có số 0). Xưởng và vở tập tô cũng chọn được chữ số. Chấm xuất phát vẽ ngược thứ tự để chấm số nhỏ nằm trên.

**Tô chữ tiếng Anh**: thêm nét f, j, w, z (`TRACE_ENGLISH_EXTRA`, không nằm trong `TRACE_LETTERS`); payload `lang: "en-US"` đọc `say` giọng Anh. Đảo Ngôn Từ: 8 câu `en.vocab` Mầm "Trace the letter b — b is for ball!" kèm hình. Câu Xưởng bật "tiếng Anh" thì tô chữ đọc giọng Anh.

**Chữ hoa**: 29 chữ hoa (`TRACE_UPPER`, khóa "A"…"Y" trong `LETTER_STROKES`, cao 20→110, dấu mũ/trăng/móc trên dòng 20). Chồi có 10 câu "Tô chữ hoa A nhé — chữ A trong “An”!". Xưởng (dán `tô: A` giữ chữ hoa) và vở tập tô chọn được chữ hoa.

**Vở tập tô** (`shell/screens/TracingSheet.tsx`, nút "In vở tập tô" ở tab Bài tập cạnh phiếu luyện tập, chỉ bé Mầm/Chồi): chọn tối đa 8 chữ (mặc định Mầm o a c i l b, Chồi ă â ê ô ơ ư), mỗi chữ một dòng — chữ mẫu nét liền có số thứ tự nét (`LetterGlyph`) + 6 chữ nét chấm. CSS dùng `.trace-glyph` (`.glyph` đã là chữ bay trong nền đảo).

## Kiểu chơi thứ 19 "Chạm để đếm" (`tap-count`, 2026-12-29)
Payload `{groups: 1–3 nhóm {asset, count} (tổng ≤ 10), choices: 2–4 số khác nhau có tổng}`. Chạm một đồ vật chưa đếm → gắn số tiếp theo (huy hiệu xanh) và đọc to bằng tiếng Việt ("một", "hai"…); chạm lại không đếm hai lần; nút "Đếm lại". Chọn số: đúng tổng / bằng một nhóm → `count.only-one-group` / khác → `count.sequence`. Gợi ý bậc 3 làm nổi bật số đúng. `lang: "en-US"` → đếm "one, two…" (Đảo Ngôn Từ: 10 câu `en.numbers` Mầm/Chồi, lời nhắc tiếng Anh). Xưởng: câu `count` có `lang` cũng đếm tiếng Anh; "Chép từ ngân hàng" chép tap-count → `count`. Sinh trong `subjects/math/tapcount.ts` (`TAP_SHARE`=25% câu Cộng của Mầm khi xin 1 câu, rng riêng `seed ^ 0x7a9c3b15` nên câu cũ giữ nguyên; không vào phiếu in): mức 1 một nhóm 2–5, mức 2 hai nhóm tổng ≤ 7, từ mức 3 ≤ 10; lời nhắc không có số.

## Kiểu chơi thứ 18 "Trả tiền" (`money-pay`, 2026-12-24)
Payload `{price (bội 500, ≤ 500.000), notes (2–6 mệnh giá tiền Việt Nam), asset?, name?}`; schema kiểm ví trả đúng được giá (`payWith` trong `content/money.ts`: ít tờ nhất, quy hoạch động). Chạm tờ trong ví → khay "Em đưa", chạm tờ trong khay để lấy lại, "Trả tiền" chấm: đúng / `money.pay-more` / `money.pay-less`. Tổng đang đưa hiện ngay (Tán: từ gợi ý bậc 1); gợi ý bậc 3 tô sáng các mệnh giá của cách trả ít tờ nhất. Tờ tiền vẽ bằng CSS theo màu tiền polymer (`.note-art[data-value]`). Sinh trong `measure.ts` (`payExact`, ~25% câu `math.money`): Chồi ví 1–10 nghìn, giá ≤ 10 nghìn (từ mức 3 ≤ 20 nghìn); Tán thêm 20 nghìn (từ mức 4 thêm 50 nghìn), giá tới 99 nghìn.

## Kiểu chơi thứ 17 "Chỉnh đồng hồ" (`clock-set`, 2026-12-24)
Payload `{hour 1–12, minute 0–55 bội 5, move: "hour"|"both"}`. Bé chạm số trên mặt đồng hồ để đặt kim đang chọn (nút Kim ngắn/Kim dài khi `both`; chạm số n = n×5 phút), kim ngắn tự nhích theo phút như đồng hồ thật, bấm Xong để chấm (`gradeClock`: đúng / `time.minute` / `time.hands` hai kim đổi chỗ / `time.hour`). Gợi ý bậc 3 tô sáng hai số. Sinh trong `subjects/math/measure.ts` (`setClock`): Chồi chỉ đặt kim ngắn (mức 1–2 giờ đúng, từ mức 3 có giờ rưỡi), Tán đặt hai kim (mức ≤2 bội 30 phút, mức 3 bội 15, từ mức 4 bội 5). Vùng Chợ Đồng Hồ.

## Thở cùng thú (2026-12-24)
`components/BreathingBreak.tsx`: thú phồng lên khi hít vào, xẹp xuống khi thở ra (`BREATH_PHASE_MS` 4 s, `BREATH_CYCLES` 3), giọng đọc từng nhịp; xong hỏi "Em thấy dễ chịu hơn chưa?" (Dễ chịu rồi / Thở thêm lần nữa), dừng được bất cứ lúc nào; không điểm, không thưởng. Nút "Thở cùng {thú}" ở màn vùng có trong `CALM_REGIONS` (`RegionScreen.tsx`, hiện là Nhà Cây Bạn Bè) và ở mọi phòng trong nhà khi không trang trí (`RoomScreen.tsx`), và ở màn "Hôm nay chơi đủ rồi" (`SleepScreen.tsx`, thở trước khi ngủ). Trong lượt chơi: sai ngay lần đầu ở `CALM_AFTER`=3 câu liên tiếp (`missStreak` trong `core/session.ts`) thì thú hỏi "Câu này hơi khó nhỉ?…" (`CalmOffer`) — Thở cùng / Chơi tiếp, mỗi lượt tối đa một lần, không ảnh hưởng điểm.

## Xưởng câu hỏi: dạng "Tìm quy luật" (2026-12-24)
Kind `pattern`: `answers` = cả dãy 4–10 ô (kể cả ô ẩn), `patternGap` = ô ẩn (≥1), `patternImages` tự gắn theo tên (`withPictures`). Phương án sai: các thứ khác trong dãy (`pattern.repeat`); dãy toàn số thì ± bước (`pattern.number`). `repeatUnit` tìm nhóm lặp ngắn nhất để gợi ý bậc 2. Dán: `Câu hỏi | quy luật: táo, chuối, táo, [chuối]`. Schema `answers` nâng tối đa 10 phần tử. Phiếu in: hàng ô có hình, ô ẩn là chỗ trống. Phiếu Toán và "Tạo nhanh đề Toán" có thêm dãy số (`WorksheetProblem.sequence`, chỉ dãy có ô trống ở cuối; không cho Mầm).

## Tìm quy luật — mini-game thứ 16 (2026-12-24)
`pattern-next` (`PatternNextPayloadSchema`: `cells` (Card|null)[] có đúng một ô trống, `unit?` = độ dài nhóm lặp để gợi ý bậc 2 khoanh lại; đúng thì ô trống hiện đáp án). Kỹ năng `math.patterns` (cả 3 dải) trong Bãi Hình Khối, sinh bởi `subjects/math/patterns.ts`: Mầm dãy hình AB/AAB/ABB/ABC/AABB (quả, con vật, hình phẳng; ô trống luôn sau một nhóm trọn vẹn); Chồi hình rồi dãy số đếm cách 2/5/10, đếm lùi; Tán dãy số cộng/trừ, gấp 2–3 lần, hiệu tăng dần, chia đôi, “+a rồi −b”. Thẻ lỗi `pattern.repeat|number`. Hàng ô là grid `--cells` cột nên luôn nằm trên một hàng ở 360px.

## Bộ sưu tập "Góc Bạn Bè" (2026-12-24)
Đi cùng Nhà Cây Bạn Bè: thiệp cảm ơn, vòng tay tình bạn, bộ xếp hình, bàn cờ, gối trái tim, hộp thư bạn bè (theme `ban-be`). Test mới khóa luật: món chỉ liệt kê phòng có điểm đặt hợp kiểu (`floor`/`wall` không vào Vườn/Sân chơi/Ao) — đã sửa "Xô nước", "Cây quất" từng ghi phòng Vườn mà không đặt được.

## Xưởng câu hỏi: dạng "Đọc nhiệt kế" (2026-12-24)
Kind `thermo` trong `content/custom.ts` (`CustomThermo {min,max,step,value,context?}`); thang chỉ được chọn trong `THERMO_SCALES` (`content/thermo.ts`: thân nhiệt 30–40, 0–50 vạch 1/2/5, −20–40 vạch 2, 0–100 vạch 5), hình gợi ý trong `THERMO_CONTEXTS`. Đáp án sai tự sinh (lỗi "mỗi vạch 1 độ" trước), thẻ lỗi `heat.thermometer`. Dán nhanh `Câu hỏi | nhiệt kế: 38` (thang tự chọn theo `scaleFor`). Form `ThermoFields` + xem trước; phiếu in vẽ nhiệt kế + "___ °C". `ThermoSvg` tách ra từ plugin `thermometer-read` để dùng chung.

## Nhà Cây Bạn Bè — vùng Cuộc Sống thứ 5 (2026-12-24)
`nha-cay-ban-be`, kỹ năng `life.feelings` (nhận biết cảm xúc qua khuôn mặt và tình huống, cách tự bình tĩnh: dừng lại → hít thở → nói ra → giải quyết; câu “Mình thấy… vì…”) và `life.kindness` (cảm ơn / xin lỗi / xin phép, chia sẻ, rủ bạn mới, bắt nạt kể cả trên mạng → báo người lớn, “bí mật làm em sợ thì luôn kể với bố mẹ”). Mã `life.<dải>.301+` (20 câu mỗi dải). Thẻ lỗi mới `life.feelings|calm|friends` (dùng lại `life.manners`). Khóa hình `feel-happy|sad|angry|scared|surprised|shy|calm`, `hug`, `cookie`. Hộ Vệ Cún Bông — thêm tùy chọn tai `floppy` và `heart` trong `guardians.tsx`. Lưu ý: emoji ghép ZWJ (👨‍👩‍👧) và 👪 không sinh được SVG — `npm run art` báo "missing".

## Sân Đình Câu Đố — vùng Tiếng Việt thứ 5 (2026-12-24)
`san-dinh-cau-do`, kỹ năng `vi.folk`: câu đố dân gian (Mầm nghe đố, chạm hình), thành ngữ so sánh (chậm như rùa, nhanh như cắt, hiền như bụt, nói như vẹt…), tục ngữ (Uống nước nhớ nguồn, Có công mài sắt…, Lá lành đùm lá rách, Gần mực thì đen…) — ý nghĩa, điền tiếp, ghép vế, sắp xếp. Mã `vi5.<dải>.NNN` (Mầm 18, Chồi 21, Tán 22). Thẻ lỗi `vi.riddle|idiom|proverb`. Hộ Vệ Rùa Vàng — thêm tùy chọn `shell` (mai rùa sau thân) trong `guardians.tsx`. Khóa hình mới `rooster`, `buffalo`, `parrot`, `comb`. Nội dung sinh bằng script tạm; JSON là bản gốc.

## Lớp Học Vui — vùng tiếng Anh thứ 5 (2026-12-24)
`lop-hoc-vui`, kỹ năng `en.school` (đồ dùng học tập, lời cô dặn: Stand up / Sit down / Open your book / Raise your hand / Be quiet…) và `en.body` (bộ phận cơ thể, người trong gia đình), cả 3 dải (`en5.<dải>.NNN`: Mầm 24 câu nghe-chạm hình, lật thẻ có tiếng, phân loại; Chồi 22; Tán 22 — câu hỏi tiếng Anh "You hear with your…", sắp xếp câu, số nhiều feet/teeth). Thẻ lỗi `en.school-things|instructions|body|family`. Hộ Vệ Gấu Koala Cô Giáo đeo kính. Khóa hình mới `pen`, `hand`, `leg`, `raise-hand`, `shush`, `stand`.

## Ghi chú kỹ thuật dễ vấp
- Máy không có giọng đọc của ngôn ngữ (thường gặp: tiếng Việt trên Android/Windows) → `createItemSource(..., playableHere)` (`shell/playable.ts`) ưu tiên câu khác thay cho câu "nghe rồi chọn"; chỉ dùng câu nghe khi vùng hết câu khác. Trong jsdom không có `speechSynthesis` nên test phiên chơi cũng né câu nghe.
- Máy chủ dev thứ hai (khi người dùng đang chạy 5173): `npx vite --port 5188 --strictPort --bypass-lock`.
- Script chụp màn hình bằng Playwright: tải lại trang hoặc `goto` sang hash khác sẽ mất hồ sơ đang chọn (về `/`). Hãy chọn lại hồ sơ rồi đi bằng cách bấm giao diện. Script tạm đặt trong `scripts/.tmp-*.mjs` (để tìm được `playwright`), chạy xong thì xóa.
- **E2E dùng giọng đọc giả** (`test.beforeEach` + `addInitScript` trong `e2e/smoke.spec.ts`). Trên macOS, Chromium headless có thể treo khoảng 15 giây ở `speechSynthesis.cancel()` khi đang đọc bằng giọng hệ thống, làm test hết giờ. Nên thử trên iPad/Safari thật xem việc đổi câu nhanh có bị khựng không.
- Màn hình (trừ ProfilesScreen) được lazy-load → trong test dùng `findBy…` cho phần tử đầu tiên của màn mới.
- Sửa file bằng script thay chuỗi: kiểm tra `assert old in s` — prettier hay ngắt dòng làm chuỗi cũ không còn khớp (đã từng gây lỗi lặng lẽ).
- **Dùng `npm run verify > log 2>&1 && git commit …`**. Không dùng `;`, vì `;` vẫn commit khi verify đỏ (đã xảy ra ở aca2734; sửa ở commit sau).
- Test đi qua màn tải lười (vd. `/shop`): chờ tiêu đề màn mới rồi mới bấm nút trong `header` của nó. Màn cũ đang thoát vẫn còn nút "Quay lại".
- Luôn nối lệnh bằng `&&` (test → commit) để không commit khi test đỏ. **Đừng** chèn `| grep` trước `&&` — grep làm mất mã lỗi (đã từng commit khi E2E đỏ).
- Kiểm tra offline: `npm run build && npx vite preview --port 5299`, rồi script Playwright dùng `context.setOffline(true)` (không có test tự động cho phần này).
- Thêm vùng: khai báo trong `regions` của môn; registry test yêu cầu bài Khám phá cho mỗi dải mà vùng phục vụ (dải lấy từ `skill.tiers`).
- Tên truy cập của nút lựa chọn gồm cả nhãn emoji (vd. "chấm chấm 2") → trong test dùng regex `/2$/`.
- `useAutoSpeak` chỉ đọc khi `key` đổi. Thiết bị không có giọng → `canSpeak` false → nút loa ẩn.
- Playwright: cần `await expect(x).toBeVisible()` trước vòng lặp `isVisible()`.
- `ProfileProgress` có thể thiếu trường mới ở dữ liệu cũ → repo gộp với `emptyProgress()` khi đọc. Làm tương tự với `Profile` khi thêm trường.
