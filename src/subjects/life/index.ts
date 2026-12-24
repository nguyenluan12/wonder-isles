import type { Item, Lesson, SubjectModule } from "../../content/types";
import lessons from "./lessons.json";

const nodes = (id: string, guardian: string) => [
  { id: `${id}.lesson`, kind: "lesson" as const, title: "Khám phá" },
  { id: `${id}.practice-1`, kind: "practice" as const, title: "Luyện tập 1" },
  { id: `${id}.practice-2`, kind: "practice" as const, title: "Luyện tập 2" },
  { id: `${id}.practice-3`, kind: "practice" as const, title: "Luyện tập 3" },
  { id: `${id}.challenge`, kind: "challenge" as const, title: guardian },
];

/** Đảo Cuộc Sống — Tự nhiên & Xã hội lớp 1–3 (GDPT 2018): cơ thể, vệ sinh, dinh dưỡng, an toàn giao thông, an toàn ở nhà, cây cối, con vật, thời tiết, gia đình, trường học, cộng đồng. */
export const lifeSubject: SubjectModule = {
  id: "life",
  island: {
    id: "cuoc-song",
    name: "Đảo Cuộc Sống",
    icon: "island-life",
    color: "#16a34a",
    mapPosition: { x: 88, y: 13 },
  },
  skills: [
    { id: "life.body", name: "Cơ thể & giác quan", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: con người và sức khỏe", tiers: ["mam", "choi", "tan"] },
    { id: "life.health", name: "Vệ sinh & ăn uống", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: giữ vệ sinh, dinh dưỡng", tiers: ["mam", "choi", "tan"] },
    { id: "life.traffic", name: "An toàn giao thông", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: an toàn khi đi trên đường", tiers: ["mam", "choi", "tan"] },
    { id: "life.nature", name: "Cây cối & con vật", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: thực vật và động vật", tiers: ["mam", "choi", "tan"] },
    { id: "life.weather", name: "Thời tiết & bầu trời", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: Trái Đất và bầu trời", tiers: ["mam", "choi", "tan"] },
    { id: "life.safety", name: "An toàn ở nhà & khi vui chơi", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: phòng tránh tai nạn, đuối nước", tiers: ["mam", "choi", "tan"] },
    { id: "life.family", name: "Gia đình & việc nhà", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: gia đình, họ hàng, việc nhà an toàn", tiers: ["mam", "choi", "tan"] },
    { id: "life.school", name: "Trường học", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: trường học, hoạt động ở trường", tiers: ["mam", "choi", "tan"] },
    { id: "life.feelings", name: "Cảm xúc & tự bình tĩnh", gdptRef: "GDPT 2018 – Đạo đức lớp 1–3: nhận biết, bày tỏ và kiềm chế cảm xúc", tiers: ["mam", "choi", "tan"] },
    { id: "life.kindness", name: "Tình bạn & ứng xử", gdptRef: "GDPT 2018 – Đạo đức lớp 1–3: lễ phép, quan tâm, chia sẻ, nhận lỗi; phòng tránh bắt nạt", tiers: ["mam", "choi", "tan"] },
    { id: "life.community", name: "Cộng đồng: nghề nghiệp, nơi công cộng, lễ hội", gdptRef: "GDPT 2018 – Tự nhiên và Xã hội lớp 1–3: cộng đồng địa phương", tiers: ["mam", "choi", "tan"] },
  ],
  regions: [
    { id: "vuon-co-the", islandId: "cuoc-song", name: "Vườn Cơ Thể", skills: ["life.body", "life.health"], nodes: nodes("vuon-co-the", "Hộ Vệ Vườn Cơ Thể") },
    { id: "pho-an-toan", islandId: "cuoc-song", name: "Phố An Toàn", skills: ["life.traffic", "life.safety"], nodes: nodes("pho-an-toan", "Hộ Vệ Phố An Toàn") },
    { id: "rung-thien-nhien", islandId: "cuoc-song", name: "Rừng Thiên Nhiên", skills: ["life.nature", "life.weather"], nodes: nodes("rung-thien-nhien", "Hộ Vệ Rừng Thiên Nhiên") },
    { id: "lang-cua-em", islandId: "cuoc-song", name: "Làng Của Em", skills: ["life.family", "life.school", "life.community"], nodes: nodes("lang-cua-em", "Hộ Vệ Làng Của Em") },
    { id: "nha-cay-ban-be", islandId: "cuoc-song", name: "Nhà Cây Bạn Bè", skills: ["life.feelings", "life.kindness"], nodes: nodes("nha-cay-ban-be", "Hộ Vệ Nhà Cây") },
  ],
  lessons: lessons as Lesson[],
  loadItems: () => import("./items.json").then((m) => m.default as unknown as Item[]),
};
