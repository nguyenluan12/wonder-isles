# Kịch bản "Ngôi Nhà Trên Đảo" — phần thưởng, mua sắm, khu nhà (2026-12-18)

Yêu cầu chủ dự án: mô hình phần thưởng / tiệm / khu nhà hiện tại chưa đủ hấp dẫn. Muốn một trò chơi **xây nhà**: mua nhà, vườn, xe…; quản lý từng khu vực; trong nhà có các phòng (vd. phòng khách mua bàn ghế, tivi, hoa…). Về sau: **bản đồ nhiều người chơi** để tham quan, tương tác.

Tài liệu gồm: (1) đánh giá hiện trạng, (2) nguyên tắc, (3) kịch bản trò chơi, (4) kinh tế, (5) màn hình & luồng chơi, (6) mô hình dữ liệu, (7) nhiều người chơi, (8) lộ trình, (9) rủi ro.

---

## 1. Đánh giá hiện trạng

| Thành phần | Hiện có | Vấn đề |
|---|---|---|
| Thu nhập | +1 vỏ/câu đúng lần đầu, +5 vỏ/chặng (Khám phá, Luyện tập, Hộ Vệ). Một lượt luyện tập ≈ 6–11 vỏ; 15 phút/ngày ≈ 25–40 vỏ. | **Chơi lại để "cày" vỏ**: bài Khám phá chơi lại vẫn +5 vỏ (~1 phút, 1 câu hỏi); Luyện tập chơi lại vẫn +5. Trẻ lớn sẽ nhanh chóng phát hiện ra và cày Khám phá thay vì học. |
| Chỗ tiêu vỏ | 6 phụ kiện (tổng 140 vỏ) + 9 đồ khu nhà (tổng 193 vỏ) = **333 vỏ** | Mua hết toàn bộ sau ~30 lượt (≈ 10 ngày). Sau đó vỏ sò vô nghĩa, mất động lực. |
| Khu nhà | Lưới 12 ô, chạm để dời đồ | Không có không gian (không phải "nhà"), không có phòng, không có mục tiêu lớn. Thú không tương tác với đồ đạc, nên đặt đồ xong là hết chuyện. |
| Liên hệ với việc học | Chỉ qua vỏ sò | Thành tích học (chinh phục đảo, Hộ Vệ, huy hiệu) không thay đổi gì trong nhà. |
| Mục tiêu trung hạn | Không có | Trẻ không biết "mình đang để dành cho cái gì". |
| Đồng bộ nhiều máy | Hồ sơ (gồm số vỏ và đồ đã mua) theo kiểu "máy đồng bộ sau thắng" | Chơi offline trên 2 máy có thể **mất đồ đã mua** hoặc mất vỏ. Kinh tế lớn hơn thì lỗi này càng nghiêm trọng. |
| Điểm tốt nên giữ | Vỏ gắn với câu đúng **lần đầu**; không hộp quà ngẫu nhiên; không chuỗi ngày; giới hạn phút/ngày | — |

**Kết luận:** ý tưởng xây nhà nhiều phòng là hướng đúng. Đây là thể loại trẻ 4–11 tuổi rất thích (nhà búp bê, Toca Boca, Animal Crossing). Muốn nó vừa hấp dẫn vừa **phục vụ việc học** thì cần ba thứ hiện chưa có:
1. Một **chuỗi mục tiêu dài** (nâng cấp nhà, mở phòng, bộ sưu tập), đủ cho vài tháng.
2. Một **ngôi nhà "sống"** (thú đi lại, dùng đồ, khách đến chơi).
3. **Thành tích học mở khóa những thứ trong nhà**, không chỉ vỏ sò.

---

## 2. Nguyên tắc thiết kế

1. **Phần thưởng là "dấu vết tiến bộ" và chỗ để sáng tạo, không phải tiền công.** Với trẻ nhỏ, phần thưởng vật chất hóa quá mức làm giảm hứng thú tự thân với việc học (hiệu ứng "quá biện minh"). Vì vậy:
   - Món lớn nhất được **mở bằng thành tích học** (sao, vùng chinh phục).
   - Phần vui nhất là **tự trang trí**: sáng tạo không tốn thêm vỏ.
2. **Không cơ chế gây nghiện** (giữ luật dự án):
   - Không hộp quà ngẫu nhiên, không chuỗi ngày, không đồ bán giới hạn thời gian (FOMO).
   - Không mua bằng tiền thật, không bảng xếp hạng ai giàu hơn.
   - Cây không héo, nhà không bẩn khi trẻ nghỉ chơi: **không phạt vắng mặt**.
3. **Minh bạch và dạy tiết kiệm.** Giá biết trước. Trẻ chọn một món "muốn có", rồi thấy thanh để dành trên bản đồ. Đây cũng là bài học về tiền.
4. **Học vẫn là chính.** Khu nhà là nơi ghé 2–5 phút sau giờ học. Thú luôn có một câu dẫn quay lại học, ví dụ: "Còn 12 vỏ nữa là mua được ghế sofa, mình đi luyện tập nhé!". Giới hạn phút/ngày của phụ huynh tính cả thời gian ở khu nhà.
5. **Hợp dải tuổi.**
   - Mầm (≤5): đặt đồ vào các "điểm đặt" có sẵn, ít chữ, chạm là xong.
   - Chồi/Tán: thêm chế độ đặt tự do, sơn tường, bộ sưu tập, phép tính khi mua.

---

## 3. Kịch bản trò chơi

### 3.1 Bối cảnh
Ngoài các đảo học tập, bé và thú đồng hành có **một hòn đảo nhỏ của riêng mình: "Đảo Nhà Của Em"**, xuất hiện trên bản đồ biển. Ngày đầu, đảo chỉ có một chiếc lều, một khoảnh đất trống và một bến thuyền gỗ. Mỗi điều bé học được giúp hòn đảo lớn dần: từ lều thành nhà gỗ, nhà gạch, nhà hai tầng, rồi một lâu đài bên biển.

Các **Hộ Vệ** bé đã chinh phục không biến mất. Họ trở thành **bạn**, thỉnh thoảng ghé chơi đảo nhà (Gấu Hộ Vệ ngồi trong vườn, Vẹt Hộ Vệ đậu trên cành cây).

### 3.2 Cảnh mở đầu (lần đầu vào đảo nhà, khoảng 40 giây, bỏ qua được)
1. Thuyền cập bến. Thú nhảy xuống, ngó quanh (hoạt ảnh `wow`).
2. Thú: "Đây là đảo của tụi mình! Mới có một cái lều thôi…"
3. Hiện **Sổ Kế Hoạch** với hình mờ của ngôi nhà gỗ. Thú: "Mỗi khi mình học giỏi, mình sẽ có vỏ sò để xây nhà, mua đồ!"
4. Bé được tặng món đầu tiên miễn phí: một chiếc **đèn lồng**. Bé tự đặt vào trước lều (dạy thao tác đặt đồ).
5. Thú: "Giờ mình đi học để có thêm vỏ sò nhé!" Nút **Đi thôi** đưa bé về bản đồ.

### 3.3 Các khu vực của đảo nhà

| Khu vực | Mở khi | Nội dung |
|---|---|---|
| **Nhà chính** | Có sẵn (lều) | Các phòng, mở dần theo cấp nhà (bảng 3.4) |
| **Vườn** | Có sẵn | Cây, hoa, đường đá, xích đu, hàng rào. Có "Cây Tri Thức" (3.6) |
| **Sân chơi** | Nhà cấp 2 | Cầu trượt, bập bênh, hồ bơi phao, lều cắm trại |
| **Ga-ra** | Nhà cấp 3 | Xe đạp, xe máy điện, ô tô, xe buýt đồ chơi (3.7) |
| **Bến thuyền & ao cá** | Chinh phục vùng đầu tiên của Đảo Năng Lượng | Thuyền, cá cảnh, hải đăng mini |
| **Đài quan sát** | Nhà cấp 5 | Kính thiên văn, xem các đảo đã chinh phục (phần thưởng cuối) |

### 3.4 Cấp nhà: mục tiêu lớn

Nâng cấp cần **đủ điều kiện học tập** (không tiêu đi) **và** một khoản vỏ sò (tiêu đi). Điều kiện học đảm bảo không thể "cày" lên lâu đài.

| Cấp | Nhà | Điều kiện học | Giá | Mở thêm |
|---|---|---|---|---|
| 1 | Lều | — | — | Phòng khách (nhỏ), Vườn |
| 2 | Nhà gỗ | 12★ | 150 vỏ | Phòng ngủ, Sân chơi |
| 3 | Nhà gạch | 30★ + 2 vùng chinh phục | 300 vỏ | Bếp, Ga-ra |
| 4 | Nhà hai tầng | 50★ + 4 vùng | 500 vỏ | Phòng học/Thư viện, Phòng tắm, Phòng của thú |
| 5 | Lâu đài bên biển | 80★ + 6 vùng | 800 vỏ | Phòng đồ chơi, Gác mái, Đài quan sát |

Nâng cấp có **hoạt cảnh xây dựng** (giàn giáo, búa gõ, bụi bay, rồi nhà mới hiện ra). Thú nhảy múa, các Hộ Vệ bạn bè đến chúc mừng.

Ngưỡng sao được tính lại theo **số chặng có cho dải tuổi** của trẻ, để trẻ Mầm (ít vùng hơn) vẫn lên được lâu đài.

### 3.5 Phòng và đồ đạc

Mỗi phòng có **tường + sàn + các điểm đặt**:
- `sàn` (bàn, ghế, sofa, giường, thảm)
- `tường` (tranh, đồng hồ, kệ, cửa sổ)
- `mặt bàn` (đèn, bình hoa, tivi, bánh)
- `trần` (đèn chùm, dây cờ)

Ví dụ danh mục (mỗi phòng 12–20 món khi đủ nội dung):

| Phòng | Đồ tiêu biểu |
|---|---|
| Phòng khách | Sofa, bàn trà, tivi, kệ sách, thảm, bình hoa, đèn cây, tranh treo tường, đồng hồ, chậu cây, bể cá |
| Phòng ngủ | Giường, tủ quần áo (= **tủ phụ kiện của thú**, gộp tiệm phụ kiện cũ vào đây), đèn ngủ, gấu bông, rèm, chuông gió |
| Bếp | Tủ lạnh, bếp, bàn ăn, giỏ trái cây, nồi bánh, lò nướng |
| Phòng học | Bàn học, quả địa cầu, kệ sách, bảng đen, **cúp và huy hiệu thật của bé** (tự hiện khi đạt) |
| Phòng tắm | Bồn tắm, vịt cao su, gương, thảm chân |
| Phòng của thú | Ổ ngủ, đồ chơi riêng theo loài (rồng: đống vàng nhỏ; cú: cành đậu; rùa: hồ cát) |
| Gác mái | Rương báu, kính thiên văn, đèn dây |

**Sơn tường và lát sàn:** 6–10 mẫu mỗi loại, giá rẻ (5–10 vỏ), mua một lần dùng cho mọi phòng. Phần này cho trẻ sáng tạo nhiều mà không làm lạm phát.

**Bộ sưu tập theo chủ đề:** mỗi món thuộc một chủ đề (Biển xanh, Rừng xanh, Vũ trụ, Kẹo ngọt, Cổ tích). Đặt đủ 5 món cùng chủ đề trong một phòng thì phòng "bừng sáng": có hoạt cảnh lấp lánh, thú có một hành động đặc biệt (vd. phòng Vũ trụ thì thú đội mũ phi hành gia bay lơ lửng), và bé nhận một **huy hiệu**. Không thưởng thêm vỏ để tránh lạm phát.

**Đồ mở bằng thành tích (không bán):**
- Cúp vàng khi hạ Hộ Vệ đầu tiên.
- Kính thiên văn khi chinh phục Đảo Năng Lượng.
- Tranh bản đồ khi chinh phục mọi vùng của một đảo.
- Tượng Hộ Vệ của từng vùng đã chinh phục.

Những món này khiến ngôi nhà **kể lại hành trình học** của bé.

### 3.6 Vườn và Cây Tri Thức
- Vườn có ô đất. Mua hạt giống (rẻ) rồi trồng.
- **Cây lớn theo việc học, không theo giờ thực:** mỗi lượt luyện tập hoặc tuần tra xong, cây lớn thêm một nấc (mầm → cây non → ra hoa → ra quả). Không bao giờ héo.
- Quả chín thì bé chạm để hái: +2 vỏ/quả, mỗi cây tối đa 3 quả, rồi cây nghỉ đến lượt học kế tiếp. Đây là một vòng phản hồi nhỏ "học xong thì về hái quả" mà không tạo áp lực phải quay lại mỗi ngày.
- **Cây Tri Thức** (một cây lớn, miễn phí): mỗi kỹ năng đạt thành thạo ≥80 thì nở một bông hoa mang biểu tượng môn (số, chữ, tia sét). Phụ huynh nhìn cây là biết con giỏi gì.

### 3.7 Xe cộ
- Ga-ra mở ở cấp 3. Xe đạp (120) → xe máy điện (250) → ô tô (450) → thuyền buồm (cần chinh phục Đảo Năng Lượng) → khinh khí cầu (cần cấp 5).
- **Xe có công dụng thật trên bản đồ:** khi chọn đảo, thú lái chiếc xe/thuyền đang chọn chạy tới đảo đó (hoạt cảnh 1–2 giây, bỏ qua được). Món đồ đắt tiền được nhìn thấy ở ngay nơi trẻ dùng nhiều nhất.
- Xe sơn được màu (biến thể rẻ).

### 3.8 Ngôi nhà "sống"
Đây là thứ biến "kho đồ" thành "nhà":
- Thú đi lại giữa các phòng và **dùng đồ**: ngồi sofa xem tivi, ăn bánh ở bàn bếp, ngủ trên giường khi trẻ hết giờ chơi (nối với màn "Hôm nay chơi đủ rồi"), tưới cây trong vườn.
- Mỗi món có thể khai báo một **hành động** (`sit`, `sleep`, `eat`, `play`, `water`, `read`). Thú chọn ngẫu nhiên nhẹ, đúng phong cách rig nhân vật v2.
- Đặt món mới: thú chạy tới, ngạc nhiên (`wow`), rồi dùng thử luôn.
- **Khách ghé thăm:** Hộ Vệ đã chinh phục thỉnh thoảng có mặt (1–2 người mỗi lần vào nhà), chào và nói một câu ôn bài ngắn. Ví dụ Vẹt Hộ Vệ: "Apple nghĩa là gì nhỉ?". Chạm trả lời đúng được +1 vỏ, tối đa 3 lần/ngày. **Đây là cách đưa học vào nhà một cách tự nhiên.**

### 3.9 Học ngay trong lúc mua sắm (Chồi/Tán, tùy chọn)
Khi mua, thú hỏi: "Mình có 45 vỏ, sofa giá 30. Mua xong còn bao nhiêu?"
- Trả lời đúng: +1 vỏ thưởng và thú vỗ tay.
- Trả lời sai hoặc bỏ qua: vẫn mua bình thường.

Phép tính dùng đúng kỹ năng của trẻ (cộng/trừ trong phạm vi phù hợp), nên được tính vào luyện kỹ năng `math.sub` như một câu thường.

### 3.10 Một ngày chơi mẫu (bé Na, 6 tuổi, 15 phút)
1. Mở game, thấy bản đồ. Thú nói: "Mình đi Luyện tập 2 ở Rừng Cộng Trừ nhé? Còn 18 vỏ nữa là đủ mua bàn học!" Thanh để dành hiện bên cạnh.
2. Hai lượt luyện tập (~8 phút): +19 vỏ, cây trong vườn lớn 2 nấc.
3. Thông báo: "Đủ vỏ mua bàn học rồi!" Bé vào đảo nhà, vào phòng học, chọn bàn, thử đặt, rồi mua. Thú ngồi vào bàn ngay. Bé hái 2 quả trong vườn.
4. Gấu Hộ Vệ đang ngồi ở vườn hỏi "7 − 3 = ?". Na trả lời đúng, +1 vỏ.
5. Thú: "Mình để dành cho chiếc xe đạp nhé?" Na chọn xe đạp làm mục tiêu mới.
6. Hết giờ: thú về giường ngủ.

---

## 4. Kinh tế

### 4.1 Hai loại "giá trị"
- **Vỏ sò**: tiêu được, kiếm từ học.
- **Sao và vùng chinh phục**: không tiêu, là **điều kiện mở khóa** (cấp nhà, xe đặc biệt, khu vực).

Chỉ một loại tiền nên trẻ 4 tuổi vẫn hiểu.

### 4.2 Sửa nguồn thu
| Nguồn | Hiện tại | Đề xuất |
|---|---|---|
| Câu đúng lần đầu | +1 | Giữ +1 |
| Hoàn thành chặng | +5 mỗi lần chơi | +5 **chỉ lần đầu hoàn thành** hoặc khi **đạt thêm sao**. Chơi lại chỉ được vỏ theo câu đúng. |
| Khám phá chơi lại | +5 | 0 (lần đầu vẫn +5) |
| Tuần tra (ôn tập) | +1/câu | +1/câu **+3 thưởng ôn tập**: khuyến khích ôn đúng lúc, đúng tinh thần ôn tập ngắt quãng |
| Hái quả trong vườn | — | +2/quả, ≤3 quả/cây/lượt học |
| Hộ Vệ hỏi bài trong nhà | — | +1, ≤3 lần/ngày |
| Huy hiệu mới | — | +10 (một lần) |

Ước tính thu: khoảng **30–45 vỏ cho 15 phút**.

### 4.3 Bậc giá và nhịp mục tiêu
| Bậc | Giá | Nhịp mong muốn |
|---|---|---|
| Nhỏ (hoa, đèn, tranh, hạt giống, sơn) | 5–20 | Mỗi lượt chơi mua được 1 món |
| Vừa (bàn, ghế, tivi, giường) | 30–80 | 1–2 ngày/món |
| Lớn (sofa xịn, bể cá lớn, xích đu, xe đạp) | 100–250 | 1 tuần |
| Nâng cấp nhà | 150 → 800 | 2–4 tuần/cấp |

Với khoảng 150–200 món ở giai đoạn đầy đủ, nội dung đủ cho **3–6 tháng** chơi đều đặn.

### 4.4 Kho đồ thay cho bán lại
Đồ không bán lại được (tránh trẻ mua bán qua lại để "lời"). Thay vào đó, có **Kho đồ**: cất miễn phí, lấy ra đặt ở phòng khác bất cứ lúc nào. Trẻ không bao giờ "mất" thứ đã mua.

---

## 5. Màn hình và luồng chơi

1. **Bản đồ biển:** thêm "Đảo Nhà Của Em" (luôn mở). Ở góc có **thanh để dành** (món đang muốn mua + số vỏ còn thiếu).
2. **Đảo nhà:** cảnh ngang có nhà, vườn, sân chơi, ga-ra, bến thuyền. Thú và khách đi lại. Chạm một khu vực để vào.
3. **Nhà (mặt cắt kiểu nhà búp bê):** thấy cùng lúc mọi phòng đã mở. Phòng chưa mở hiện mờ, kèm ổ khóa và điều kiện ("Cần nhà cấp 3"). Chạm phòng để phóng to.
4. **Phòng:** cảnh phòng + nút **Trang trí** (cây bút):
   - Khay dưới đáy có 2 tab: **Kho của em** / **Cửa hàng** (lọc theo phòng).
   - Chạm món → các điểm đặt hợp lệ nhấp nháy → chạm điểm để đặt. Món chưa mua đặt ở dạng "thử" (mờ, có giá), giống thử phụ kiện ở tiệm hiện nay. Bấm **Mua** để giữ lại.
   - Chạm một món đã đặt: **Dời / Lật / Cất vào kho**.
   - Tán (≥8 tuổi): bật "đặt tự do" theo lưới.
5. **Sổ Kế Hoạch:** cấp nhà hiện tại, điều kiện lên cấp kế (thanh sao, thanh vùng, thanh vỏ), bộ sưu tập đã có. Đây là nơi trẻ thấy mục tiêu dài hạn.
6. **Góc phụ huynh:** thêm mục "Phần thưởng". Phụ huynh xem bé đã mua gì, thời gian ở khu nhà so với thời gian học, và có thể tắt phép tính khi mua hoặc chỉnh "tối đa phút ở khu nhà mỗi ngày".

**Đồ họa:** tiếp nối rig nhân vật v2: SVG vẽ tay, viền đậm, gradient. Mỗi món là một SVG nhỏ có điểm neo. Fluent Emoji dùng tạm cho món chưa kịp vẽ (như hiện nay). Phòng dùng phối cảnh 2.5D đơn giản (tường sau + sàn nghiêng) để đồ đặt trông có chiều sâu.

---

## 6. Mô hình dữ liệu (phác thảo kỹ thuật)

Mục tiêu: **gộp được giữa nhiều máy mà không mất gì** (như `state/merge.ts` đang làm với tiến trình).

```ts
// Ví: sổ cái thay cho một con số. Số dư = tổng thu − tổng chi.
type Ledger = {
  earned: Record<string, { amount: number; at: number }>;  // id duy nhất, vd. "session:<uuid>", "fruit:<uuid>"
  spent: Record<string, { itemId: string; price: number; at: number }>; // mỗi lần mua một id
};
// Gộp: hợp hai bản ghi theo id → giao hoán, lũy đẳng, không mất thu/chi.

type HomeState = {
  level: 1 | 2 | 3 | 4 | 5;                    // gộp: max
  rooms: Record<RoomId, {
    wall: string; floor: string;
    placed: Record<string, { itemId: string; spot: string; flip?: boolean }>;
    updatedAt: number;                          // bố trí phòng: bản sửa sau thắng (sắp xếp không phải thành tích)
  }>;
  garden: Record<string, { seed: string; growth: number; fruits: number }>;
  vehicles: { selected: string | null; paint: Record<string, string> };
  goal: string | null;                          // món đang để dành
  seenIntro: boolean;
};
// Đồ sở hữu = các itemId trong `spent` (+ đồ mở bằng thành tích, tính lại từ tiến trình như huy hiệu).
// Kho = sở hữu − đang đặt. Không lưu riêng nên không lệch.
```

- `core/home/`: hàm thuần (giá, điều kiện cấp nhà, kiểm tra điểm đặt, tăng trưởng cây), viết test trước như các `core/` khác.
- `content/homeItems.json` + schema Zod: món, giá, phòng, loại điểm đặt, chủ đề, hành động của thú. Thêm món = sửa JSON.
- Dexie version 3: chuyển dữ liệu cũ.
  - `profile.shells` thành một dòng `earned["legacy"]`.
  - Phụ kiện đã mua thành các dòng `spent["legacy:acc:<id>"]` giá 0.
  - 12 ô sân cũ chuyển vào Vườn.

  Viết trong `normalizeProfile` / migration, có test.
- Supabase: thêm cột/bảng `homes` (JSON) theo RLS hiện có. Gộp bằng hàm thuần mới cạnh `mergeProgress`.

---

## 7. Thế giới nhiều người chơi (giai đoạn sau)

Ý tưởng tham quan nhà nhau rất hợp, nhưng với trẻ 4–11 tuổi thì **an toàn quan trọng hơn tính năng**. Phải tuân thủ luật bảo vệ dữ liệu trẻ em (vd. COPPA ở Mỹ; quy định về dữ liệu cá nhân của trẻ em ở Việt Nam) và có sự đồng ý của phụ huynh. Đề xuất đi từng bậc:

| Bậc | Tính năng | Ranh giới an toàn |
|---|---|---|
| **A. Tham quan bằng mã bạn bè** | Phụ huynh tạo mã mời, chia sẻ với phụ huynh khác, hai bên cùng duyệt. Bé vào xem nhà bạn (bản chụp trạng thái nhà, chỉ xem). | Không lộ tên thật: dùng **biệt danh ghép sẵn** (vd. "Rồng Xanh Dũng Cảm"), không gõ tự do. Phụ huynh có thể hủy kết bạn bất cứ lúc nào. |
| **B. Tương tác nhẹ** | Thả **sticker cảm xúc** định sẵn (tim, sao, vỗ tay), ký sổ khách bằng sticker, tặng **một bông hoa/ngày** (món trang trí miễn phí, xuất hiện trong vườn bạn). | **Không chat tự do. Không trao đổi/mua bán vật phẩm hay vỏ sò** (dễ dẫn tới bắt nạt, lừa, ép đổi). Không bảng xếp hạng "nhà đẹp nhất/giàu nhất". |
| **C. Làng lớp học** | Giáo viên tạo "Làng" cho lớp: bản đồ chung có nhà của cả lớp. Mục tiêu chung của lớp (vd. cả lớp đạt 300★ thì làng có pháo hoa và tượng đài). | Gắn với kế hoạch giáo viên/lớp học ở `docs/next/supabase-sync.md`. Giáo viên quản lý thành viên. Hợp tác thay vì so kè. |
| **D. Cùng có mặt (realtime)** | Thấy thú của bạn đi lại trong làng lúc cùng online, cùng làm "nhiệm vụ làng" (giải chung một câu đố). | Chỉ sau khi A–C ổn định và đã đánh giá an toàn. Chỉ trong nhóm đã được duyệt. |

**Kỹ thuật:**
- Supabase: bảng `home_snapshots` (chỉ đọc với bạn đã duyệt, qua RLS) và `friendships` (cần cả hai phụ huynh xác nhận).
- Sticker và quà là các dòng sự kiện có giới hạn tần suất phía máy chủ.
- Realtime presence chỉ làm ở bậc D.

**Vì sao thiết kế nhà ở giai đoạn 1 đã phải tính tới phần này:** nhà cần lưu được thành một **bản chụp JSON độc lập** (6), để sau này hiển thị cho người khác xem mà không lộ dữ liệu học tập hay thông tin cá nhân.

---

## 8. Lộ trình triển khai

| Giai đoạn | Nội dung | Ước lượng |
|---|---|---|
| **1. Ngôi nhà có phòng** (MVP) | Sổ cái vỏ sò + sửa chơi-lại-để-cày; chuyển dữ liệu cũ; Đảo Nhà trên bản đồ; nhà cấp 1–2; Phòng khách, Phòng ngủ (gộp tủ phụ kiện), Vườn; ~40 món SVG; chế độ trang trí theo điểm đặt + thử trước khi mua; kho đồ; thú đi lại, ngồi, ngủ; thanh để dành; cảnh mở đầu | Lớn nhất, 2–3 đợt làm việc |
| **2. Lớn dần** | Cấp nhà 3–5 + hoạt cảnh xây; Bếp, Phòng học (cúp/huy hiệu thật), Phòng tắm, Phòng của thú, Gác mái; sơn tường/sàn; bộ sưu tập chủ đề; Hộ Vệ ghé thăm và hỏi bài; Cây Tri Thức + cây ăn quả; phép tính khi mua | 2 đợt |
| **3. Xe cộ** | Ga-ra, 5 xe, sơn xe, thú lái xe/thuyền trên bản đồ | 1 đợt |
| **4. Bạn bè** | Bậc A + B ở mục 7 (cần làm cùng phần tài khoản phụ huynh) | 1–2 đợt |
| **5. Làng lớp học** | Bậc C (cùng tính năng giáo viên) | Theo mốc C |

Mỗi giai đoạn: viết test trước cho `core/`, `npm run verify` xanh, xem bằng ảnh chụp trên tablet và điện thoại, cập nhật `docs/HANDOFF.md`.

---

## 9. Rủi ro và cách giảm

| Rủi ro | Giảm thiểu |
|---|---|
| Trẻ ở khu nhà quá lâu, bỏ học | Thú luôn dẫn quay lại học. Thanh để dành nằm trên bản đồ, không nằm trong nhà. Phụ huynh có thể giới hạn phút ở khu nhà. Báo cáo cho phụ huynh tỉ lệ học/chơi nhà. |
| Lạm phát vỏ sò | Bỏ thưởng chơi lại; giá theo bậc; điều kiện học cho món lớn; bộ sưu tập không thưởng vỏ |
| Khối lượng vẽ lớn | Một bộ khung SVG chung cho đồ (viền, bóng, gradient giống nhân vật); dùng Fluent Emoji tạm; vẽ dần theo giai đoạn |
| Mất đồ khi đồng bộ | Sổ cái + gộp theo id (mục 6), có test giao hoán/lũy đẳng như `merge.test.ts` |
| Trẻ Mầm thao tác khó | Điểm đặt có sẵn, chạm-chạm (không kéo), ít chữ, có giọng đọc |
| Nhiều người chơi gây hại | Đi theo bậc, phụ huynh duyệt, không chat/không trao đổi, biệt danh ghép sẵn (mục 7) |

---

## 10. Trạng thái triển khai (cập nhật 2026-12-18)

Đã làm (nhánh `feat/ngoi-nha`, đã gộp `master`). Chi tiết kỹ thuật và vị trí mã nằm ở `docs/HANDOFF.md`.
- **Nền:** sổ cái vỏ sò gộp nhiều máy không mất; bỏ cày vỏ khi chơi lại; tuần tra +3.
- **Giai đoạn 1:**
  - 5 cấp nhà (điều kiện sao/vùng + vỏ); 8 phòng: phòng khách, vườn, phòng ngủ, bếp, phòng tắm, phòng học, phòng của thú, gác mái.
  - 58 món bán + đồ thành tích; chế độ trang trí theo điểm đặt, thử trước khi mua; kho đồ.
  - Heo đất trên bản đồ và màn kết quả; thú đi lại, dùng đồ; cảnh mở đầu tặng đèn lồng; Đảo Nhà trên bản đồ.
- **Giai đoạn 2:**
  - Đồ thành tích (huy hiệu treo tường); Hộ Vệ ghé thăm đố bài (+1, ≤3/ngày).
  - Cây Tri Thức (quả theo lượt học +2, hoa theo kỹ năng); "Tính giúp thú".
  - Sơn tường/sàn; bộ sưu tập chủ đề (3 món).
- **Giai đoạn 3:** Ga-ra 7 xe; xe chở thú tới đảo trên bản đồ.
- **Góc phụ huynh:** báo cáo vỏ sò theo nguồn, công tắc "Tính giúp thú".

Khác với bản kịch bản ở trên (đã quyết khi làm):
- **Ga-ra là một thẻ trên màn Đảo Nhà, không phải khu riêng.** Xe đạp và thuyền mua được ngay để có mục tiêu sớm. Giá 60→800 (xem `core/vehicles.ts`).
- **Phòng tắm mở ở cấp 3, phòng của thú ở cấp 4, gác mái ngắm sao ở cấp 5.** Sân chơi mở ở cấp 2, là khu ngoài trời riêng cạnh Vườn. Ao cá mở khi chinh phục Hồ Chìm Nổi (vùng đầu Đảo Năng Lượng). "Đài quan sát": chạm kính thiên văn (phòng học/gác mái) để xem hải đăng đã thắp ở mọi đảo.
- **Món của bộ sưu tập là danh sách theo chủ đề (`THEMES`), không phải trường trên từng món.** Hoàn thành bộ không có huy hiệu riêng.
- **Hộ Vệ đố bài không cộng vào mastery** (giữ nguyên luật mastery đã khóa bằng test).
- **Chưa có bậc nhiều người chơi (mục 7).**
