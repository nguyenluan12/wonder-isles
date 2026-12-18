# Khu người lớn — phụ huynh & giáo viên (spec 2026-12-18)

> Trạng thái: mục 1, 2, 3 ĐÃ xong (commit 03e6d03, 98f58fb). Chi tiết kỹ thuật ở HANDOFF.

Phản hồi chủ dự án: vai trò phụ huynh/giáo viên chưa rõ; tạo tài khoản khó; soạn đề/bài tập hạn chế, "chưa sử dụng được".

## Chẩn đoán
- Một hàng tab trộn lẫn tên các bé + "Lớp học" + "Xưởng câu hỏi" + "Đồng bộ"; báo cáo một bé là một trang rất dài.
- Tài khoản nằm trong tab "Đồng bộ", một form chung cho đăng nhập/đăng ký, lỗi Supabase tiếng Anh thô, không có quên mật khẩu, không nói rõ tài khoản để làm gì.
- Giáo viên muốn tạo 30 hồ sơ học sinh phải cho từng em ấp trứng.
- Xưởng câu hỏi: chỉ một bộ, chỉ trắc nghiệm, không sửa/xem trước, không dán hàng loạt; đảo chỉ hiện khi đủ 6 câu mà không nói rõ.

## Thiết kế
### 1. Bộ đề v2 (Xưởng câu hỏi → "Soạn bài")
- `CustomQuestion` thêm trường tùy chọn (dữ liệu cũ vẫn hợp lệ, không đổi lưu trữ/đồng bộ):
  `kind` = choice | truefalse | number | order | pairs (mặc định choice), `setId`/`setName` (bộ đề), `pairs`.
  - choice: `answers[0]` đúng (2–4). truefalse: `answers = ["Đúng"|"Sai"]`. number: `answers = ["12"]`.
    order: `answers` = các bước theo thứ tự đúng (2–6). pairs: `pairs` 2–6 cặp chữ.
  - Ánh xạ sang mini-game có sẵn: multiple-choice, number-input, order-sequence, drag-match.
- Mỗi bộ đề đủ 6 câu = một vùng trên "Đảo Của Em" (`bo-cau-hoi` cho bộ mặc định — giữ tiến trình cũ; `bo-de-<setId>` cho bộ khác). Vùng tự soạn `open: true` → không khóa theo thứ tự.
- Giao bài: vùng tự soạn xuất hiện sẵn trong "Giao bài" và "Giao cho cả lớp".
- Giao diện: chọn/tạo/đổi tên bộ đề; chọn dạng câu; sửa câu; "Chơi thử" bằng đúng mini-game; dán nhiều câu một lần (mỗi dòng một câu, `|` ngăn cách); bộ mẫu; in phiếu bài tập từ bộ đề (kèm đáp án trang sau); file chia sẻ v2 (đọc được v1).

### 2. Vai trò & điều hướng
- Sau cổng phép nhân: "Bạn là…" Phụ huynh / Giáo viên (nhớ trên máy, đổi được).
- Thanh mục rõ ràng thay hàng tab:
  - Phụ huynh: **Các con** (thẻ từng bé: sao, vùng, phút tuần, bài được giao → mở báo cáo) · **Soạn bài** · **Tài khoản**.
  - Giáo viên: **Lớp học** (bảng lớp, thêm học sinh hàng loạt, giao cả lớp) · **Soạn bài** · **Tài khoản**.
- Báo cáo một bé chia mục con: Tổng quan · Bài tập · Cài đặt.

### 3. Tài khoản dễ tạo
- Hai chế độ rõ: "Tạo tài khoản" (email, mật khẩu, nhập lại, hiện/ẩn mật khẩu) / "Đăng nhập" + "Quên mật khẩu?" (`resetPasswordForEmail`).
- Lỗi tiếng Việt (sai mật khẩu, email đã có, chưa xác nhận email, quá nhiều lần, mất mạng).
- Nói rõ lợi ích (học trên nhiều máy, không mất dữ liệu) và rằng không bắt buộc.
- Thêm con/học sinh ngay trong khu người lớn: một bé (tên + tuổi) hoặc dán danh sách tên (giáo viên); thú đồng hành chọn ngẫu nhiên, bé tự đổi trong game sau.

## Ngoài phạm vi lần này
Lớp học trên mạng (cần tài khoản Supabase thật để thử), AI soạn đề.
