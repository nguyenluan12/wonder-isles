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
  ],
  lessons: lessons as unknown as Lesson[],
  generate: generateMath,
};
