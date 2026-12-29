import type { Item, Lesson, SubjectModule } from "../../content/types";
import lessons from "./lessons.json";

export const physicsSubject: SubjectModule = {
  id: "physics",
  island: {
    id: "nang-luong",
    name: "Đảo Năng Lượng",
    icon: "island-physics",
    color: "#8b5cf6",
    mapPosition: { x: 52, y: 74 },
  },
  skills: [
    {
      id: "phys.float-sink",
      name: "Dự đoán vật chìm hay nổi",
      gdptRef: "GDPT 2018 – Tự nhiên và Xã hội / Khoa học: tính chất của nước, vật chìm nổi",
      tiers: ["mam", "choi", "tan"],
    },
    {
      id: "phys.materials",
      name: "Vật liệu quanh em",
      gdptRef: "GDPT 2018 – Khoa học: một số vật liệu thông dụng",
      tiers: ["choi", "tan"],
    },
    {
      id: "phys.magnets",
      name: "Nam châm hút gì?",
      gdptRef: "GDPT 2018 – Khoa học: nam châm (mở rộng)",
      tiers: ["mam", "choi", "tan"],
    },
    { id: "phys.light", name: "Ánh sáng và bóng", gdptRef: "GDPT 2018 – Khoa học 4: ánh sáng", tiers: ["mam", "choi", "tan"] },
    { id: "phys.sound", name: "Âm thanh quanh em", gdptRef: "GDPT 2018 – Khoa học 4: âm thanh, sự lan truyền âm thanh", tiers: ["mam", "choi", "tan"] },
    { id: "phys.density", name: "Vì sao vật nổi hay chìm", gdptRef: "GDPT 2018 – Khoa học: nước và không khí", tiers: ["tan"] },
    { id: "phys.electricity", name: "Mạch điện và an toàn điện", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội 1–2: an toàn khi dùng đồ điện; Khoa học 5: mạch điện đơn giản, vật dẫn điện và vật cách điện", tiers: ["choi", "tan"] },
    {
      id: "phys.heat",
      name: "Nóng, lạnh và nhiệt độ",
      gdptRef: "GDPT 2018 – Khoa học 3–4: sự chuyển thể của nước, nhiệt độ và nhiệt kế, vật dẫn nhiệt và cách nhiệt",
      tiers: ["mam", "choi", "tan"],
    },
  ],
  regions: [
    {
      id: "ho-chim-noi",
      islandId: "nang-luong",
      name: "Hồ Chìm Nổi",
      skills: ["phys.float-sink", "phys.materials", "phys.density"],
      nodes: [
        { id: "ho-chim-noi.lesson", kind: "lesson", title: "Khám phá" },
        { id: "ho-chim-noi.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "ho-chim-noi.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "ho-chim-noi.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "ho-chim-noi.challenge", kind: "challenge", title: "Hộ Vệ Hồ" },
      ],
    },
    {
      id: "thung-lung-nam-cham",
      islandId: "nang-luong",
      name: "Thung Lũng Nam Châm",
      skills: ["phys.magnets"],
      nodes: [
        { id: "thung-lung-nam-cham.lesson", kind: "lesson", title: "Khám phá" },
        { id: "thung-lung-nam-cham.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "thung-lung-nam-cham.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "thung-lung-nam-cham.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "thung-lung-nam-cham.challenge", kind: "challenge", title: "Hộ Vệ Thung Lũng" },
      ],
    },
    {
      id: "xuong-anh-sang",
      islandId: "nang-luong",
      name: "Xưởng Ánh Sáng",
      skills: ["phys.light", "phys.electricity"],
      nodes: [
        { id: "xuong-anh-sang.lesson", kind: "lesson", title: "Khám phá" },
        { id: "xuong-anh-sang.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "xuong-anh-sang.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "xuong-anh-sang.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "xuong-anh-sang.challenge", kind: "challenge", title: "Hộ Vệ Xưởng" },
      ],
    },
    {
      id: "doi-am-thanh",
      islandId: "nang-luong",
      name: "Đồi Âm Thanh",
      skills: ["phys.sound"],
      nodes: [
        { id: "doi-am-thanh.lesson", kind: "lesson", title: "Khám phá" },
        { id: "doi-am-thanh.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "doi-am-thanh.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "doi-am-thanh.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "doi-am-thanh.challenge", kind: "challenge", title: "Hộ Vệ Đồi" },
      ],
    },
    {
      id: "vuon-nhiet-do",
      islandId: "nang-luong",
      name: "Vườn Nhiệt Độ",
      skills: ["phys.heat"],
      nodes: [
        { id: "vuon-nhiet-do.lesson", kind: "lesson", title: "Khám phá" },
        { id: "vuon-nhiet-do.practice-1", kind: "practice", title: "Luyện tập 1" },
        { id: "vuon-nhiet-do.practice-2", kind: "practice", title: "Luyện tập 2" },
        { id: "vuon-nhiet-do.practice-3", kind: "practice", title: "Luyện tập 3" },
        { id: "vuon-nhiet-do.challenge", kind: "challenge", title: "Hộ Vệ Vườn" },
      ],
    },
  ],
  // JSON được kiểm tra đầy đủ bằng schema trong registry.test.ts.
  loadItems: () => import("./items.json").then((m) => m.default as unknown as Item[]),
  lessons: lessons as unknown as Lesson[],
};
