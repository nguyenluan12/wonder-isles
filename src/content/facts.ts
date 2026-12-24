/**
 * "Bạn có biết?" — điều thú vị gắn với từng vùng, thú kể ở màn kết quả.
 * Xoay vòng tất định theo tiến độ (không ngẫu nhiên). Vùng mới: thêm ít nhất 5 câu (facts.test.ts kiểm).
 */
export const FUN_FACTS: Record<string, readonly string[]> = {
  "cho-dong-ho": [
    "Kim ngắn chỉ giờ, kim dài chỉ phút — kim dài đi hết một vòng là một giờ.",
    "Một ngày có 24 giờ, một giờ có 60 phút.",
    "Một tuần có 7 ngày, bắt đầu từ thứ Hai và kết thúc vào Chủ nhật.",
    "Tiền giấy Việt Nam in hình Bác Hồ ở mặt trước, mỗi tờ một màu riêng.",
    "Dấu “<” và “>” giống miệng cá sấu: luôn há về phía số lớn hơn!",
  ],
  "xuong-thuoc-do": [
    "Ngày xưa người ta đo bằng gang tay, sải tay và bước chân — nhưng tay mỗi người một khác, nên mới cần cái thước!",
    "Một mét dài bằng 100 xăng-ti-mét — gần bằng chiều cao của một bạn nhỏ 4 tuổi.",
    "Một lít nước nặng khoảng một ki-lô-gam.",
    "Chữ “phân số” nghĩa là số được chia phần: 1/2 cái bánh là chia đôi rồi lấy một phần.",
    "Hình vuông là hình chữ nhật đặc biệt: bốn cạnh dài bằng nhau.",
  ],
  "rung-cong-tru": [
    "Số 0 rất đặc biệt: cộng một số với 0 thì số đó vẫn giữ nguyên!",
    "Cộng theo thứ tự nào cũng được: 3 + 5 cũng bằng 5 + 3.",
    "Hai bàn tay em có 10 ngón, vì thế chúng ta hay đếm theo từng chục.",
    "Ngày xưa người ta đếm bằng hòn sỏi. Chữ “calculus” (tính toán) trong tiếng La-tinh nghĩa là hòn sỏi nhỏ!",
    "Phép trừ là phép ngược của phép cộng: 7 − 3 = 4 vì 4 + 3 = 7.",
  ],
  "bai-hinh-khoi": [
    "Tổ ong gồm những ô hình lục giác (6 cạnh): vừa chắc chắn vừa tốn ít sáp.",
    "Bánh xe hình tròn nên lăn êm. Bánh xe hình vuông thì sẽ lăn xóc lắm!",
    "Hình tam giác rất vững, nên cầu và mái nhà thường có nhiều hình tam giác.",
    "Bông tuyết thường có 6 cánh giống nhau.",
    "Quả bóng có dạng hình cầu: nhìn từ phía nào cũng thấy hình tròn.",
  ],
  "nui-nhan-chia": [
    "Phép nhân là cộng một số nhiều lần: 3 × 4 nghĩa là 4 + 4 + 4.",
    "Nhện có 8 chân, nên 3 con nhện có 3 × 8 = 24 cái chân!",
    "Một tuần có 7 ngày, nên 2 tuần có 2 × 7 = 14 ngày.",
    "Số nào nhân với 1 cũng giữ nguyên, còn nhân với 0 thì bằng 0.",
    "Chia đều giúp ai cũng có phần bằng nhau, như khi chia bánh cho cả nhà.",
  ],
  "cho-cang": [
    "Trong tiếng Anh, “orange” vừa là quả cam vừa là màu cam.",
    "Các số từ 13 đến 19 trong tiếng Anh đều kết thúc bằng “-teen”: thirteen, fourteen…",
    "Dâu tây (strawberry) là loại quả có hạt nằm ngay bên ngoài vỏ.",
    "Trên thế giới có hơn một tỉ người nói hoặc học tiếng Anh.",
    "Muốn cảm ơn bằng tiếng Anh, em nói “Thank you!”.",
  ],
  "vuon-thu": [
    "Bạch tuộc (octopus) có tới 3 quả tim!",
    "Cá voi xanh (blue whale) là con vật lớn nhất từng sống trên Trái Đất.",
    "Chim cánh cụt (penguin) không bay được nhưng bơi rất giỏi.",
    "Hươu cao cổ (giraffe) có cái lưỡi rất dài, màu tím sẫm.",
    "Voi (elephant) dùng vòi để uống nước, ngửi, và cả để chào nhau.",
  ],
  "nha-cua-em": [
    "“Bedroom” ghép từ “bed” (giường) và “room” (phòng): phòng ngủ!",
    "“Toothbrush” ghép từ “tooth” (răng) và “brush” (bàn chải).",
    "“Bathroom” là phòng tắm, vì “bath” nghĩa là tắm.",
    "“Sunflower” ghép từ “sun” (mặt trời) và “flower” (hoa): hoa hướng dương!",
    "Trong tiếng Anh, “house” là tòa nhà, còn “home” là tổ ấm của gia đình.",
  ],
  "ho-chim-noi": [
    "Biển Chết mặn đến mức người ta nằm nổi trên mặt nước mà không cần bơi.",
    "Tảng băng trôi nổi trên biển, nhưng phần lớn của nó lại nằm chìm dưới nước!",
    "Tàu thủy bằng sắt rất nặng nhưng vẫn nổi, nhờ thân tàu rỗng chứa nhiều không khí.",
    "Quả cam còn vỏ thì nổi, bóc vỏ rồi lại chìm, vì vỏ cam có rất nhiều bọt khí nhỏ.",
    "Nhiều loài cá có một cái bong bóng khí trong bụng để nổi lên hay lặn xuống.",
  ],
  "thung-lung-nam-cham": [
    "Trái Đất giống một cục nam châm khổng lồ, nhờ vậy kim la bàn luôn chỉ hướng Bắc.",
    "Nam châm hút sắt, nhưng không hút nhôm, đồng hay vàng.",
    "Hai cực giống nhau của nam châm thì đẩy nhau, hai cực khác nhau thì hút nhau.",
    "Bẻ đôi một thanh nam châm, em sẽ có hai nam châm nhỏ, mỗi cái vẫn có đủ hai cực!",
    "Các nhà khoa học cho rằng chim bồ câu cảm nhận được từ trường Trái Đất để tìm đường về nhà.",
  ],
  "lang-chu-cai": [
    "Bảng chữ cái tiếng Việt có 29 chữ cái, từ a đến y.",
    "Tiếng Việt có 6 thanh: ngang, huyền, sắc, hỏi, ngã, nặng — cùng là “ma” mà đổi dấu là đổi nghĩa!",
    "Các chữ ă, â, ê, ô, ơ, ư là chữ a, e, o, u đội thêm mũ, móc hoặc trăng để thành âm mới.",
    "Chữ Quốc ngữ em đang học dùng chữ cái La-tinh, đã có từ khoảng 400 năm trước.",
    "Thần chú nhớ dấu: “Chị Huyền mang Nặng Ngã đau, anh Ngang Sắc thuốc Hỏi đâu mà làm.”",
  ],
  "pho-tu-ngu": [
    "“k” luôn đứng trước i, e, ê — như kim, kéo, kê. Còn “c” đứng trước các vần khác: cá, cò, cú.",
    "“gh” và “ngh” cũng chỉ thích i, e, ê: ghế, ghi, nghé, nghe.",
    "Từ trái nghĩa là cặp từ có nghĩa ngược nhau: cao — thấp, nóng — lạnh, vui — buồn.",
    "Câu hỏi kết thúc bằng dấu chấm hỏi (?), câu bày tỏ cảm xúc thường kết thúc bằng dấu chấm than (!).",
    "Tiếng Việt có rất nhiều từ láy nghe vui tai: líu lo, róc rách, lấp lánh, rì rào.",
  ],
  "vuon-van": [
    "Mỗi tiếng tiếng Việt có vần: “mèo” gồm âm đầu m và vần eo.",
    "Thơ và đồng dao nghe vui tai vì có những tiếng cùng vần: “Con mèo, con mèo / Leo cây cau”.",
    "Có tiếng chỉ có vần, không có âm đầu — như “ăn”, “ông”, “ếch”.",
    "Âm cuối n và ng dễ nhầm: “con lươn” bơi dưới bùn, còn “lương” là tiền công.",
    "Tiếng Việt có khoảng 150 vần khác nhau, từ dễ như “a” tới khó như “uyên”, “ươu”.",
  ],
  "san-dinh-cau-do": [
    "Ngày xưa, trẻ em làng quê hay ra sân đình chơi ô ăn quan, kéo co và đố nhau những câu đố vui.",
    "Câu đố dân gian thường có vần, như “Con gì ăn no, bụng to mắt híp” — để dễ nhớ, dễ đọc.",
    "Truyền thuyết kể rằng Rùa Vàng đã cho vua An Dương Vương chiếc móng làm nỏ thần.",
    "“Tục ngữ” là câu nói ngắn của ông cha, chứa một bài học hay kinh nghiệm sống.",
    "Con trâu được gọi là “đầu cơ nghiệp” vì ngày xưa nhà nông cần trâu để cày ruộng.",
  ],
  "thu-vien-truyen": [
    "Đọc to mỗi ngày 10 phút giúp em đọc nhanh hơn và hiểu bài tốt hơn.",
    "Truyện cổ tích Việt Nam như Tấm Cám, Thánh Gióng đã được ông bà kể cho con cháu qua hàng trăm năm.",
    "Câu trả lời cho câu hỏi đọc hiểu thường nằm ngay trong bài — em chỉ cần tìm đúng câu.",
    "Đọc xong một truyện, thử kể lại bằng lời của em: đó là cách nhớ truyện lâu nhất.",
    "Thư viện là nơi ai cũng được đọc sách miễn phí — hỏi bố mẹ đưa em tới thư viện gần nhà nhé!",
  ],
  "lop-hoc-vui": [
    "Trong tiếng Anh, “teacher” dùng cho cả thầy giáo lẫn cô giáo.",
    "Người Anh gọi cục tẩy là “rubber”, còn người Mỹ gọi là “eraser”.",
    "“Mum” và “Dad” là cách gọi thân mật của “mother” và “father”.",
    "Số nhiều của “foot” là “feet”, của “tooth” là “teeth” — không thêm “s”!",
    "Ở Anh, học sinh thường gọi cô giáo là “Miss” kèm tên, ví dụ “Miss Lily”.",
  ],
  "goc-truyen": [
    "Truyện tranh tiếng Anh gọi là “comic”, còn sách có tranh cho bé là “picture book”.",
    "Gặp từ mới, em đoán nghĩa nhờ tranh và các câu xung quanh — người đọc giỏi cũng làm vậy!",
    "Trong tiếng Anh, “Then” nghĩa là “sau đó” — dấu hiệu chuyện đang chuyển sang việc tiếp theo.",
    "Tên người và tên nơi chốn trong tiếng Anh luôn viết hoa chữ cái đầu: Tom, Lan, Ha Noi.",
    "Đọc một truyện ngắn ba lần: lần một hiểu ý chính, lần hai tìm chi tiết, lần ba đọc to thật hay.",
  ],
  "nha-cay-ban-be": [
    "Hít vào bằng mũi đếm 1-2-3-4, thở ra bằng miệng thật chậm — cơn giận sẽ nhỏ dần đi.",
    "Một nụ cười có thể “lây” sang người khác: thấy bạn cười, mình cũng muốn cười theo.",
    "Ai cũng có lúc buồn hay tức giận, kể cả người lớn. Cảm xúc nào cũng bình thường.",
    "Chó con vẫy đuôi khi vui và cụp đuôi khi sợ — con vật cũng có cảm xúc đấy!",
    "Nói “cảm ơn” mỗi ngày giúp cả người nói lẫn người nghe thấy vui hơn.",
  ],
  "lang-cua-em": [
    "Ở Việt Nam, nhiều nhà có ông bà, bố mẹ và con cháu sống chung — gọi là gia đình nhiều thế hệ.",
    "Bánh chưng hình vuông tượng trưng cho đất, bánh giầy hình tròn tượng trưng cho trời — theo truyện Lang Liêu.",
    "Tết Trung thu là rằm tháng Tám âm lịch, khi trăng tròn và sáng nhất năm.",
    "Một chai nhựa tái chế có thể trở thành sợi vải để may áo!",
    "Ngày 20 tháng 11 là Ngày Nhà giáo Việt Nam — dịp để cảm ơn thầy cô.",
  ],
  "vuon-co-the": [
    "Trái tim của em to cỡ nắm tay em và đập khoảng 100 lần mỗi phút.",
    "Cơ thể em có hơn 200 cái xương — nhỏ nhất nằm trong tai!",
    "Mỗi ngày em chớp mắt hơn 10 nghìn lần để giữ mắt sạch và ướt.",
    "Rửa tay với xà phòng khoảng 20 giây là đủ để trôi đi phần lớn vi khuẩn.",
    "Trẻ em lớn nhanh nhất khi đang ngủ — vì vậy ngủ đủ giấc rất quan trọng.",
  ],
  "pho-an-toan": [
    "Đèn giao thông đầu tiên ở Việt Nam có từ hơn 100 năm trước, ở Hà Nội.",
    "Ba số khẩn cấp miễn phí: 113 công an, 114 cứu hỏa, 115 cấp cứu.",
    "Đội mũ bảo hiểm đúng cách giảm rất nhiều nguy cơ chấn thương đầu khi ngã xe.",
    "Vạch kẻ trắng cho người đi bộ qua đường còn được gọi là “vạch ngựa vằn”.",
    "Khi có khói, lớp không khí sát sàn nhà sạch hơn — vì vậy hãy cúi thấp mà thoát ra.",
  ],
  "rung-thien-nhien": [
    "Một con sóc có thể chôn hàng nghìn hạt mỗi mùa — hạt nó quên lấy sẽ mọc thành cây mới.",
    "Con bướm nếm vị bằng chân!",
    "Cây xanh hút khí thải và nhả ra khí ô-xi để chúng ta thở.",
    "Miền Bắc Việt Nam có bốn mùa, còn miền Nam có mùa mưa và mùa khô.",
    "Nòng nọc thở bằng mang như cá, lớn lên thành ếch lại thở bằng phổi.",
  ],
  "vuon-nhiet-do": [
    "Thân nhiệt của người khỏe mạnh khoảng 37 độ C — kẹp nhiệt kế vào nách khoảng 5 phút để đo.",
    "Nước sôi ở 100 độ C và đông thành đá ở 0 độ C: hai mốc này giúp người ta chia vạch trên nhiệt kế.",
    "Chim cánh cụt hoàng đế đứng sát vào nhau thành đàn hàng nghìn con, thay phiên vào giữa để sưởi ấm.",
    "Mặt Trời là nguồn nhiệt lớn nhất của Trái Đất: không có nó, nước biển sẽ đóng băng hết.",
    "Cán xoong nồi làm bằng nhựa hay gỗ vì chúng dẫn nhiệt kém — cầm vào không bị bỏng.",
  ],
  "doi-am-thanh": [
    "Dơi kêu những tiếng rất cao mà tai người không nghe được, rồi nghe tiếng vang để “nhìn” đường trong đêm.",
    "Âm thanh đi trong nước nhanh gấp khoảng 4 lần trong không khí — cá voi gọi nhau được từ rất xa.",
    "Ngoài vũ trụ hoàn toàn im lặng, vì không có không khí để truyền âm thanh.",
    "Đếm số giây từ lúc thấy chớp tới lúc nghe sấm, chia cho 3 là biết cơn giông cách em bao nhiêu ki-lô-mét.",
    "Tai em có xương bàn đạp — chiếc xương nhỏ nhất trong cơ thể người, chỉ bằng hạt gạo.",
  ],
  "xuong-anh-sang": [
    "Ánh sáng đi nhanh nhất vũ trụ: chỉ mất khoảng 8 phút để đi từ Mặt Trời tới Trái Đất.",
    "Mặt Trăng không tự phát sáng, nó sáng nhờ ánh sáng Mặt Trời chiếu vào.",
    "Cầu vồng có 7 màu: đỏ, cam, vàng, lục, lam, chàm, tím.",
    "Bóng của em dài nhất vào sáng sớm và chiều muộn, ngắn nhất vào buổi trưa.",
    "Đom đóm tự phát sáng được nhờ một chất đặc biệt trong bụng.",
  ],
};

/** Câu thứ `n` (xoay vòng) của vùng; không có thì null. */
export function factFor(regionId: string, n: number): string | null {
  const list = FUN_FACTS[regionId];
  if (!list || list.length === 0) return null;
  const fact = list[((Math.floor(n) % list.length) + list.length) % list.length]!;
  // Không ngắt dòng giữa phép tính ("3 + 5", "2 × 7 = 14").
  return fact.replace(/(\d) ([+−×=]) (?=\d)/g, "$1\u00a0$2\u00a0");
}
