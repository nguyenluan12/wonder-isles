# Nâng cấp hoạt hình "như phim hoạt hình" + trải nghiệm người chơi

Ngày 2026-12-18. Yêu cầu chủ dự án: hiệu ứng và hoạt ảnh phải giống một bộ phim hoạt hình thật để thu hút trẻ; tiếp tục cải tiến trải nghiệm chơi.

## Nguyên tắc (12 nguyên tắc hoạt hình, chọn phần hợp với web)
| Nguyên tắc | Áp dụng |
|---|---|
| Nén – giãn (squash & stretch) | Nhân vật nhún khi bước/nhảy; đồ đạc "nhún thạch" khi được dùng; Hộ Vệ bẹp ra khi trúng đòn |
| Lấy đà (anticipation) | Thú thu người lại rồi mới tung chiêu (biểu cảm `cast`: mắt quyết tâm) |
| Chuyển động theo sau | Đuôi/tai vẫy theo bước chân; Hộ Vệ chao đảo vài nhịp sau khi trúng |
| Hành động phụ | Chân bước luân phiên khi đi; sao xoay quanh đầu Hộ Vệ khi choáng |
| Phóng đại | Chữ tượng thanh kiểu truyện tranh "BÙM!", "BỐP!" khi trúng đòn; rung màn hình nhẹ |
| Dàn cảnh (staging) | Chuyển cảnh "vòng tròn khép" (iris) như cuối phim hoạt hình khi qua cửa/vào trận |
| Cảnh có sự sống | Phòng có nắng chiếu và bụi lấp lánh; vườn có bướm, mây trôi; ao có cá nhảy gợn sóng |
| Âm thanh hoạt hình | Vút (tung chiêu), boing (nhún), bụp (xuất hiện), phụt (biến mất) — tổng hợp bằng WebAudio |

Luôn tôn trọng "giảm chuyển động" (CSS media + `MotionConfig reducedMotion="user"`), không nhấp nháy mạnh, không gây sợ: Hộ Vệ thua thì ngồi choáng, có sao xoay, rồi vẫy tay chứ không "chết".

## Đợt 1 — ĐÃ LÀM (2026-12-18)
1. Bộ âm thanh hoạt hình: thêm `whoosh`, `boing`, `pop`, `poof` (nốt có trượt tần số).
2. Nhân vật: chân bước luân phiên khi đi trong nhà (`char-foot-l/r`); biểu cảm mới `cast` (lấy đà → tung chiêu).
3. Trận Hộ Vệ: thú lấy đà trước khi bắn; trúng đòn → chữ tượng thanh, Hộ Vệ bẹp-giãn, sao choáng, rung màn hình nhẹ; thua → ngồi choáng + sao xoay.
4. Chuyển cảnh iris khi đi qua cửa trong nhà và khi bắt đầu trận Hộ Vệ.
5. Cảnh có sự sống: nắng + bụi (trong nhà), bướm + mây (vườn, sân chơi), cá nhảy + gợn sóng (ao).
6. Đồ đạc nhún thạch + "boing" khi thú dùng.
7. Bàn tay hướng dẫn lần đầu vào phòng: "Chạm sàn để dắt bạn đi!".

## Đợt 2 — ĐÃ LÀM
- Thú nằm hẳn xuống khi ngủ trên giường (`.room-pet[data-lying]`).
- Món đang dùng "sống" lên: tivi chớp sáng xanh, món khác tỏa sáng ấm (`RoomScene activeSpot`, `data-act`).
- Hải âu vỗ cánh bay ngang bản đồ (`SeaBackground`).
- Cảnh phim tiến hóa (`components/EvolutionCinematic.tsx`): bóng trắng nhấp nháy cũ/mới nhanh dần → chớp trắng → thú mới nhảy múa. Xem thử ở `#/dev/gallery` (nút "Xem cảnh tiến hóa").

## Đợt sau (đề xuất)
- Bản đồ: mây đổ bóng trôi qua đảo; đảo "thở" nhẹ.
- Màn kết quả kiểu phim: máy quay phóng vào thú nhảy múa, sao bay vào từng ô.
- Chăn đắp khi ngủ; hoạt ảnh dùng đồ riêng hơn nữa (tủ lạnh mở cửa, bếp bốc khói).
- Hộ Vệ vẽ tay (SVG có khớp) thay emoji để có biểu cảm mặt khi trúng đòn.
- Nhép miệng theo giọng đọc (đã có `talk`) + chớp mắt ngẫu nhiên theo nhịp nói.
- Rung nhẹ thiết bị (`navigator.vibrate`) khi trúng đòn — chỉ khi phụ huynh bật.
