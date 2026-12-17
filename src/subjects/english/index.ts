import type { Item, Lesson, SubjectModule } from "../../content/types";
import items from "./items.json";
import lessons from "./lessons.json";

export const englishSubject: SubjectModule = {
  id: "english",
  island: {
    id: "ngon-tu",
    name: "Đảo Ngôn Từ",
    icon: "island-english",
    color: "#0ea5e9",
    mapPosition: { x: 72, y: 30 },
  },
  skills: [
    { id: "en.vocab", name: "Từ vựng: trái cây & màu sắc", gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: từ vựng chủ đề đồ ăn, màu sắc", tiers: ["mam", "choi", "tan"] },
    { id: "en.numbers", name: "Số đếm tiếng Anh", gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: số đếm", tiers: ["mam", "choi"] },
    { id: "en.sentences", name: "Câu giao tiếp khi mua bán", gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: hỏi đáp mua bán", tiers: ["tan"] },
  ],
  regions: [
    {
      id: "cho-cang",
      islandId: "ngon-tu",
      name: "Chợ Cảng",
      skills: ["en.vocab", "en.numbers", "en.sentences"],
      nodes: [
        { id: "cho-cang.lesson", kind: "lesson", title: "Khám phá" },
        { id: "cho-cang.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "cho-cang.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "cho-cang.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "cho-cang.challenge", kind: "challenge", title: "Hộ Vệ Chợ Cảng" },
      ],
    },
  ],
  // JSON được kiểm tra đầy đủ bằng schema trong registry.test.ts.
  items: items as unknown as Item[],
  lessons: lessons as unknown as Lesson[],
};
