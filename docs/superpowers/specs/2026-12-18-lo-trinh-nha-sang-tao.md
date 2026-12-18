# Lộ trình "nhà sáng tạo game" — cho học sinh, phụ huynh, giáo viên

Ngày 2026-12-18. Chủ dự án giao toàn quyền: tự lên kế hoạch và triển khai liên tục.

## Đánh giá nhanh theo từng người dùng
| Người dùng | Đã tốt | Còn thiếu (ưu tiên giảm dần) |
|---|---|---|
| Học sinh | Thú 7 loài tiến hóa, trận Hộ Vệ có chiêu, nhà kiểu Avatar, hoạt hình kiểu phim, 7 kiểu chơi | Hộ Vệ vẫn là emoji (không biểu cảm); thêm kiểu chơi "lật thẻ tìm cặp" (trí nhớ); lời chào gọi tên bé |
| Phụ huynh | Khóa phụ huynh, biểu đồ tuần, thành thạo kỹ năng, lỗi hay gặp, giới hạn giờ, soạn câu hỏi, đồng bộ | Biết con sai nhưng **chưa biết làm gì**: cần gợi ý hoạt động ở nhà theo từng lỗi; báo cáo in/gửi được |
| Giáo viên | Nhiều hồ sơ trên một máy, soạn câu hỏi "Đảo Của Em" | **Không xem được cả lớp**: cần bảng tổng quan lớp, xuất CSV (Excel), in |

## Các đợt
- **A. Lớp học (giáo viên)** ✅ — tab "Lớp học" trong góc phụ huynh: bảng mọi hồ sơ (sao, vùng chinh phục, phút tuần, kỹ năng yếu nhất, lỗi hay gặp), xuất CSV có BOM (Excel đọc đúng tiếng Việt), nút In.
- **B. Cùng con luyện (phụ huynh)** ✅ — mỗi lỗi hay gặp kèm 1 hoạt động 5 phút làm ở nhà, không cần thiết bị; báo cáo tuần in được (CSS print).
- **C. Hộ Vệ vẽ tay** ✅ — rig SVG dùng chung bộ phận mắt/miệng của thú: biểu cảm khi trúng đòn (nhăn mặt), choáng (mắt xoắn), thua (cười vẫy tay).
- **D. Kiểu chơi "Lật thẻ"** ✅ — trí nhớ + kiến thức (số ↔ chấm, từ ↔ hình, vật ↔ vật liệu), dùng lại payload cặp của drag-match.
- **E. Đánh bóng** ✅ (tia nắng 3★, thú nhảy vào, bóng mây; thêm lật thẻ cho Toán Chồi) — bóng mây trên bản đồ, màn kết quả có máy quay phóng vào thú.
- **F. Giao bài** ✅ — người lớn chọn vùng + lời nhắn cho từng bé hoặc cả lớp; thú gợi ý trước, đảo có ghim, báo cáo/CSV có tiến độ.
- **G. Hiệu ứng dùng đồ** ✅ (chăn khi ngủ, ký hiệu bay theo hành động).
- **H. Lật thẻ có giọng đọc cho Mầm** ✅.
- **I. Giấy khen in được** ✅.
- **J. Lật thẻ đếm cho Toán Mầm** ✅ · **K. "Bạn có biết?"** ✅ (điều thú vị theo vùng ở màn kết quả) · **L. Phiếu luyện tập in được** ✅ · **M. Hướng dẫn góc phụ huynh** ✅ · **N. Bầu trời theo giờ + nhắc ngủ sớm** ✅ · **O. Nhà ban đêm (đom đóm, đèn sáng)** ✅ · **P. Thú tự đi ngủ ban đêm** ✅ · **Q. Phim hải đăng sáng** ✅ · **R. Thí nghiệm nam châm** ✅ · **S. Thí nghiệm đèn pin** ✅.
- **Đề xuất tiếp:**
  - "Lớp học trên mạng" (Supabase, xem `docs/next/supabase-sync.md`), để giáo viên xem lớp trên máy của mình.
  - Phần thưởng giữa chừng trên đường vùng (rương chỉ mở bằng sao, không ngẫu nhiên).
  - Thú nói câu riêng theo tên vùng; kiểu chơi "nối số" cho Toán Mầm.

Mỗi đợt: test trước → `npm run verify` → commit → cập nhật HANDOFF.
