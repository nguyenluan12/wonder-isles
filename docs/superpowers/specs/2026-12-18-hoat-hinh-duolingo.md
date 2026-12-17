# Nâng cấp hoạt hình + học theo Duolingo (2026-12-18)

Yêu cầu chủ dự án: tham khảo chức năng/phương pháp Duolingo; đồ họa đẹp, mang tính hoạt hình, nhân vật có animation chi tiết. Claude tự quyết.

## Lấy gì từ Duolingo (và không lấy gì)
| Duolingo | Ở đây | Lý do |
|---|---|---|
| Nhân vật "nói" câu hỏi trong bong bóng, phản ứng với từng câu trả lời | **Lấy**: thú đồng hành đứng cạnh câu hỏi, nói (miệng mấp máy khi đọc), vui/buồn/nghĩ theo câu trả lời | Tạo cảm xúc, trẻ nhỏ chưa đọc giỏi cần "người dẫn" |
| Thanh tiến độ dày, có vệt sáng; "x câu đúng liên tiếp" | **Lấy** trong phạm vi một lượt chơi (combo reset mỗi lượt) | Phản hồi tức thì, không tạo áp lực ngoài lượt |
| Khung phản hồi trượt lên từ đáy (xanh = đúng, cam = gợi ý) | **Lấy** | Phản hồi rõ ràng, lớn, dễ thấy |
| Màn "Hoàn thành bài" với thẻ chỉ số (độ chính xác, thời gian, điểm) | **Lấy** | Trẻ thấy được thành quả cụ thể |
| Lộ trình nút tròn 3D, nhãn "BẮT ĐẦU" nhảy nhót trên nút hiện tại, băng tiêu đề đơn vị | **Lấy** | Biết ngay đi đâu tiếp |
| Ôn tập ngắt quãng, độ khó thích ứng, bài ngắn | Đã có (sương mù/tuần tra, độ khó 1–5, 6 câu) | — |
| Ôn lại câu sai cuối bài | **Đã lấy** (2026-12-18): tối đa 3 câu sai lần đầu, làm lại sau khi kết quả đã lưu, không tính điểm (`SessionState.missed`, `play/ReviewRound.tsx`) | Sửa sai ngay khi còn nhớ, không đụng luật chấm điểm |
| Truyện ngắn mở đầu, nhân vật nói chuyện | **Lấy**: truyện 3 cảnh lần đầu vào vùng, Hộ Vệ có lời thoại | Tạo bối cảnh và động lực |
| Chuỗi ngày (streak), giải đấu, tim giới hạn lượt, rương quà ngẫu nhiên | **Không lấy** | CLAUDE.md cấm cơ chế gây nghiện; tim phạt trẻ khi sai |

## Nhân vật v2 (`shell/components/character/`)
- Vẽ lại 3 loài × 3 giai đoạn: viền đậm kiểu hoạt hình, đổ bóng gradient, mắt bóng (tròng màu, 2 điểm sáng), má hồng, chi tiết riêng (rồng: sừng, mào gai, cánh, lửa đuôi; cú: chỏm tai, đĩa mặt, cánh; rùa: mai lục giác, chân chèo).
- Bộ khung: thân / đầu / tay-cánh / tai / đuôi / mắt / con ngươi / miệng tách lớp, hoạt ảnh bằng CSS keyframes theo `data-mood` (nhẹ, tắt được bằng `prefers-reduced-motion`).
- Biểu cảm: idle (thở, chớp mắt, vẫy đuôi, thỉnh thoảng nhún/ngó/vươn vai), cheer (nhún bật có co-giãn), dance, sad (rủ xuống, giọt nước mắt), think (nghiêng đầu, tay lên cằm), talk (miệng mấp máy), sleep, wow, wave.
- Con ngươi nhìn theo ngón tay/chuột; không có tương tác thì tự ngó quanh. Chạm vào thú → thú giật mình rồi cười.
- Phụ kiện vẽ trong SVG, bám theo đầu/cổ khi chuyển động.
- Giữ nguyên API `Companion` (species, stage, mood, accessoryAsset, message, sleeping, size).

## Thứ tự làm
1. Nhân vật v2 + test → commit.
2. Màn chơi kiểu Duolingo (thú + bong bóng câu hỏi, thanh tiến độ, combo, khung phản hồi, nút 3D) → commit.
3. Màn kết quả: thẻ chỉ số + thú nhảy múa → commit.
4. Lộ trình vùng kiểu Duolingo → commit.
