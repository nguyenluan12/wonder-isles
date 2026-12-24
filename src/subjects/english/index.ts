import type { Item, Lesson, SubjectModule } from "../../content/types";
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
    {
      id: "en.vocab",
      name: "Từ vựng: trái cây & màu sắc",
      gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: từ vựng chủ đề đồ ăn, màu sắc",
      tiers: ["mam", "choi", "tan"],
    },
    { id: "en.numbers", name: "Số đếm tiếng Anh", gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: số đếm", tiers: ["mam", "choi"] },
    {
      id: "en.animals",
      name: "Con vật quanh em",
      gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: chủ đề con vật",
      tiers: ["mam", "choi", "tan"],
    },
    {
      id: "en.house",
      name: "Đồ vật trong nhà",
      gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: chủ đề ngôi nhà",
      tiers: ["mam", "choi", "tan"],
    },
    {
      id: "en.sentences",
      name: "Câu giao tiếp khi mua bán",
      gdptRef: "GDPT 2018 – Tiếng Anh tiểu học: hỏi đáp mua bán",
      tiers: ["tan"],
    },
    {
      id: "en.school",
      name: "Trường lớp & lời cô dặn",
      gdptRef: "GDPT 2018 – Tiếng Anh lớp 3: đồ dùng học tập, lời hướng dẫn trong lớp học",
      tiers: ["mam", "choi", "tan"],
    },
    {
      id: "en.body",
      name: "Cơ thể & gia đình",
      gdptRef: "GDPT 2018 – Tiếng Anh lớp 3: bộ phận cơ thể, thành viên gia đình",
      tiers: ["mam", "choi", "tan"],
    },
    { id: "en.reading", name: "Nghe – đọc truyện tiếng Anh", gdptRef: "GDPT 2018 – Tiếng Anh lớp 3: đọc hiểu đoạn văn ngắn (Mầm: nghe câu chuyện ngắn)", tiers: ["mam", "choi", "tan"] },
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
    {
      id: "vuon-thu",
      islandId: "ngon-tu",
      name: "Vườn Thú",
      skills: ["en.animals"],
      nodes: [
        { id: "vuon-thu.lesson", kind: "lesson", title: "Khám phá" },
        { id: "vuon-thu.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "vuon-thu.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "vuon-thu.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "vuon-thu.challenge", kind: "challenge", title: "Hộ Vệ Vườn Thú" },
      ],
    },
    {
      id: "nha-cua-em",
      islandId: "ngon-tu",
      name: "Nhà Của Em",
      skills: ["en.house"],
      nodes: [
        { id: "nha-cua-em.lesson", kind: "lesson", title: "Khám phá" },
        { id: "nha-cua-em.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "nha-cua-em.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "nha-cua-em.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "nha-cua-em.challenge", kind: "challenge", title: "Hộ Vệ Ngôi Nhà" },
      ],
    },
    {
      id: "goc-truyen",
      islandId: "ngon-tu",
      name: "Góc Truyện Tranh",
      skills: ["en.reading"],
      nodes: [
        { id: "goc-truyen.lesson", kind: "lesson", title: "Khám phá" },
        { id: "goc-truyen.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "goc-truyen.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "goc-truyen.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "goc-truyen.challenge", kind: "challenge", title: "Hộ Vệ Góc Truyện" },
      ],
    },
    {
      id: "lop-hoc-vui",
      islandId: "ngon-tu",
      name: "Lớp Học Vui",
      skills: ["en.school", "en.body"],
      nodes: [
        { id: "lop-hoc-vui.lesson", kind: "lesson", title: "Khám phá" },
        { id: "lop-hoc-vui.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "lop-hoc-vui.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "lop-hoc-vui.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "lop-hoc-vui.challenge", kind: "challenge", title: "Hộ Vệ Lớp Học" },
      ],
    },
  ],
  // JSON được kiểm tra đầy đủ bằng schema trong registry.test.ts.
  loadItems: () => import("./items.json").then((m) => m.default as unknown as Item[]),
  lessons: lessons as unknown as Lesson[],
};
