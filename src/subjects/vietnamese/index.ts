import type { Item, Lesson, SubjectModule } from "../../content/types";
import lessons from "./lessons.json";

const nodes = (id: string, guardian: string) => [
  { id: `${id}.lesson`, kind: "lesson" as const, title: "Khám phá" },
  { id: `${id}.practice-1`, kind: "practice" as const, title: "Luyện tập 1" },
  { id: `${id}.practice-2`, kind: "practice" as const, title: "Luyện tập 2" },
  { id: `${id}.practice-3`, kind: "practice" as const, title: "Luyện tập 3" },
  { id: `${id}.challenge`, kind: "challenge" as const, title: guardian },
];

/** Đảo Chữ Việt — Tiếng Việt lớp 1–3 (GDPT 2018): chữ cái, âm ghép, dấu thanh, chính tả, từ ngữ, câu. */
export const vietnameseSubject: SubjectModule = {
  id: "vietnamese",
  island: {
    id: "chu-viet",
    name: "Đảo Chữ Việt",
    icon: "island-vietnamese",
    color: "#e11d48",
    mapPosition: { x: 44, y: 40 },
  },
  skills: [
    { id: "vi.letters", name: "Chữ cái & âm đầu", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1: âm, chữ ghi âm", tiers: ["mam", "choi"] },
    { id: "vi.tones", name: "Dấu thanh", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–3: thanh điệu, chính tả dấu hỏi/ngã", tiers: ["choi", "tan"] },
    { id: "vi.words", name: "Từ ngữ: sự vật, hoạt động, đặc điểm", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–3: từ ngữ", tiers: ["mam", "choi", "tan"] },
    { id: "vi.spelling", name: "Chính tả: c/k, g/gh, ng/ngh", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–2: quy tắc chính tả", tiers: ["choi", "tan"] },
    { id: "vi.sentences", name: "Câu & dấu câu", gdptRef: "GDPT 2018 – Tiếng Việt lớp 2–3: câu, dấu câu", tiers: ["tan"] },
    { id: "vi.rhymes", name: "Vần & âm cuối", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–2: vần, chính tả âm cuối n/ng, t/c; Mầm: nghe tiếng cùng vần", tiers: ["mam", "choi", "tan"] },
    { id: "vi.folk", name: "Câu đố, thành ngữ & tục ngữ", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–3: câu đố, đồng dao; lớp 3: thành ngữ so sánh, tục ngữ quen thuộc", tiers: ["mam", "choi", "tan"] },
    { id: "vi.reading", name: "Đọc hiểu đoạn ngắn", gdptRef: "GDPT 2018 – Tiếng Việt lớp 1–3: đọc hiểu văn bản tự sự, miêu tả; Mầm: nghe kể chuyện", tiers: ["mam", "choi", "tan"] },
  ],
  regions: [
    { id: "lang-chu-cai", islandId: "chu-viet", name: "Làng Chữ Cái", skills: ["vi.letters", "vi.tones"], nodes: nodes("lang-chu-cai", "Hộ Vệ Làng Chữ Cái") },
    { id: "pho-tu-ngu", islandId: "chu-viet", name: "Phố Từ Ngữ", skills: ["vi.words", "vi.spelling", "vi.sentences"], nodes: nodes("pho-tu-ngu", "Hộ Vệ Phố Từ Ngữ") },
    { id: "vuon-van", islandId: "chu-viet", name: "Vườn Vần", skills: ["vi.rhymes"], nodes: nodes("vuon-van", "Hộ Vệ Vườn Vần") },
    { id: "thu-vien-truyen", islandId: "chu-viet", name: "Thư Viện Truyện", skills: ["vi.reading"], nodes: nodes("thu-vien-truyen", "Hộ Vệ Thư Viện Truyện") },
    { id: "san-dinh-cau-do", islandId: "chu-viet", name: "Sân Đình Câu Đố", skills: ["vi.folk"], nodes: nodes("san-dinh-cau-do", "Hộ Vệ Sân Đình") },
  ],
  lessons: lessons as Lesson[],
  loadItems: () => import("./items.json").then((m) => m.default as unknown as Item[]),
};
