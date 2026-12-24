import type { Lesson, SubjectModule } from "../../content/types";
import { generateMath } from "./generator";
import lessons from "./lessons.json";

export const mathSubject: SubjectModule = {
  id: "math",
  island: {
    id: "so-hoc",
    name: "Đảo Số Học",
    icon: "island-math",
    color: "#f59e0b",
    mapPosition: { x: 22, y: 60 },
  },
  skills: [
    { id: "math.add", name: "Phép cộng", gdptRef: "GDPT 2018 – Toán tiểu học: phép cộng", tiers: ["mam", "choi", "tan"] },
    { id: "math.sub", name: "Phép trừ", gdptRef: "GDPT 2018 – Toán tiểu học: phép trừ", tiers: ["mam", "choi", "tan"] },
    { id: "math.shapes", name: "Nhận biết hình", gdptRef: "GDPT 2018 – Toán 1: hình vuông, hình tròn, hình tam giác", tiers: ["mam", "choi"] },
    { id: "math.patterns", name: "Tìm quy luật", gdptRef: "Mầm non: nhận ra quy tắc sắp xếp, sắp xếp theo quy tắc · GDPT 2018 – Toán 1–3: dãy số, tìm số còn thiếu theo quy luật", tiers: ["mam", "choi", "tan"] },
    { id: "math.mul", name: "Phép nhân", gdptRef: "GDPT 2018 – Toán 2–4: bảng nhân, nhân với số có một chữ số", tiers: ["choi", "tan"] },
    { id: "math.div", name: "Phép chia", gdptRef: "GDPT 2018 – Toán 2–4: bảng chia, chia cho số có một chữ số", tiers: ["choi", "tan"] },
    { id: "math.compare", name: "So sánh số", gdptRef: "GDPT 2018 – Toán 1–4: nhiều hơn/ít hơn, so sánh và sắp xếp các số", tiers: ["mam", "choi", "tan"] },
    { id: "math.time", name: "Xem giờ, ngày trong tuần", gdptRef: "GDPT 2018 – Toán 1–3: xem đồng hồ, ngày–giờ–phút", tiers: ["choi", "tan"] },
    { id: "math.money", name: "Tiền Việt Nam", gdptRef: "GDPT 2018 – Toán 2–3: tiền Việt Nam, mua bán, trả lại tiền", tiers: ["choi", "tan"] },
    { id: "math.length", name: "Đo lường: độ dài, cân nặng, dung tích", gdptRef: "Mầm non: so sánh to – nhỏ, nặng – nhẹ, cao – thấp · GDPT 2018 – Toán 2–3: cm, m, km, kg, g, l, ml; đổi đơn vị", tiers: ["mam", "choi", "tan"] },
    { id: "math.fraction", name: "Phân số", gdptRef: "GDPT 2018 – Toán 3–4: một phần mấy, phân số, so sánh phân số", tiers: ["tan"] },
    { id: "math.geometry", name: "Hình học: khối, hình tròn, góc", gdptRef: "GDPT 2018 – Toán 3–4: khối lập phương, khối hộp chữ nhật, khối trụ, khối cầu; tâm, bán kính, đường kính; trung điểm; góc vuông, nhọn, tù, bẹt", tiers: ["tan"] },
    { id: "math.area", name: "Chu vi và diện tích", gdptRef: "GDPT 2018 – Toán 3: chu vi, diện tích hình vuông, hình chữ nhật", tiers: ["tan"] },
  ],
  regions: [
    {
      id: "rung-cong-tru",
      islandId: "so-hoc",
      name: "Rừng Cộng Trừ",
      skills: ["math.add", "math.sub"],
      nodes: [
        { id: "rung-cong-tru.lesson", kind: "lesson", title: "Khám phá" },
        { id: "rung-cong-tru.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "rung-cong-tru.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "rung-cong-tru.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "rung-cong-tru.challenge", kind: "challenge", title: "Hộ Vệ Rừng" },
      ],
    },
    {
      id: "bai-hinh-khoi",
      islandId: "so-hoc",
      name: "Bãi Hình Khối",
      skills: ["math.shapes", "math.geometry", "math.patterns"],
      nodes: [
        { id: "bai-hinh-khoi.lesson", kind: "lesson", title: "Khám phá" },
        { id: "bai-hinh-khoi.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "bai-hinh-khoi.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "bai-hinh-khoi.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "bai-hinh-khoi.challenge", kind: "challenge", title: "Hộ Vệ Bãi Biển" },
      ],
    },
    {
      id: "nui-nhan-chia",
      islandId: "so-hoc",
      name: "Núi Nhân Chia",
      skills: ["math.mul", "math.div"],
      nodes: [
        { id: "nui-nhan-chia.lesson", kind: "lesson", title: "Khám phá" },
        { id: "nui-nhan-chia.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "nui-nhan-chia.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "nui-nhan-chia.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "nui-nhan-chia.challenge", kind: "challenge", title: "Hộ Vệ Núi" },
      ],
    },
    {
      id: "cho-dong-ho",
      islandId: "so-hoc",
      name: "Chợ Đồng Hồ",
      skills: ["math.compare", "math.time", "math.money"],
      nodes: [
        { id: "cho-dong-ho.lesson", kind: "lesson", title: "Khám phá" },
        { id: "cho-dong-ho.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "cho-dong-ho.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "cho-dong-ho.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "cho-dong-ho.challenge", kind: "challenge", title: "Hộ Vệ Chợ" },
      ],
    },
    {
      id: "xuong-thuoc-do",
      islandId: "so-hoc",
      name: "Xưởng Thước Đo",
      skills: ["math.length", "math.fraction", "math.area"],
      nodes: [
        { id: "xuong-thuoc-do.lesson", kind: "lesson", title: "Khám phá" },
        { id: "xuong-thuoc-do.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "xuong-thuoc-do.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "xuong-thuoc-do.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "xuong-thuoc-do.challenge", kind: "challenge", title: "Hộ Vệ Xưởng" },
      ],
    },
  ],
  lessons: lessons as unknown as Lesson[],
  generate: generateMath,
};
