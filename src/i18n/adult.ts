import i18n from "./index";
import adult from "./vi.adult.json";

/**
 * Chuỗi của khu người lớn (báo cáo, lời khuyên ở nhà, Xưởng câu hỏi, lớp học, phiếu in) — tách khỏi `vi.json` để gói mở app nhẹ hơn.
 * Màn người lớn (ParentScreen, tải sau) import file này một lần; thêm chuỗi người lớn mới vào `vi.adult.json`.
 */
i18n.addResourceBundle("vi", "translation", adult, true, false);

export default adult;
