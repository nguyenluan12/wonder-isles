/** Ghép hình: các bức hình dựng từ hình cơ bản (khung 200 × 200) và mảnh thừa — dùng chung cho bộ sinh Toán và Xưởng câu hỏi. */
import { shapeKey } from "./payloads";

export type ShapeSlot = { id: string; shape: "circle" | "square" | "rect" | "triangle" | "semicircle"; x: number; y: number; w: number; h: number; rot?: number; color: string };

/** Bức hình ghép được (khung 200 × 200), từ ít mảnh tới nhiều mảnh. */
export const SHAPE_PICTURES: { name: string; slots: ShapeSlot[] }[] = [
  { name: "cái cây", slots: [
    { id: "leaves", shape: "triangle", x: 45, y: 20, w: 110, h: 110, color: "#22c55e" },
    { id: "trunk", shape: "rect", x: 88, y: 130, w: 24, h: 50, color: "#92400e" },
  ] },
  { name: "cây kem", slots: [
    { id: "scoop", shape: "circle", x: 60, y: 30, w: 80, h: 80, color: "#f9a8d4" },
    { id: "cone", shape: "triangle", x: 62, y: 95, w: 76, h: 90, rot: 180, color: "#f59e0b" },
  ] },
  { name: "ngôi nhà", slots: [
    { id: "body", shape: "square", x: 55, y: 90, w: 90, h: 90, color: "#fbbf24" },
    { id: "roof", shape: "triangle", x: 45, y: 30, w: 110, h: 60, color: "#ef4444" },
    { id: "door", shape: "rect", x: 88, y: 130, w: 24, h: 50, color: "#92400e" },
  ] },
  { name: "người tuyết", slots: [
    { id: "body", shape: "circle", x: 55, y: 100, w: 90, h: 90, color: "#e2e8f0" },
    { id: "head", shape: "circle", x: 70, y: 45, w: 60, h: 60, color: "#f8fafc" },
    { id: "hat", shape: "rect", x: 76, y: 15, w: 48, h: 34, color: "#1e293b" },
  ] },
  { name: "con thuyền", slots: [
    { id: "hull", shape: "semicircle", x: 35, y: 130, w: 130, h: 45, color: "#2563eb" },
    { id: "sail", shape: "triangle", x: 98, y: 30, w: 60, h: 95, color: "#f8fafc" },
    { id: "mast", shape: "rect", x: 90, y: 30, w: 8, h: 100, color: "#92400e" },
  ] },
  { name: "con cá", slots: [
    { id: "body", shape: "circle", x: 30, y: 60, w: 110, h: 80, color: "#fb923c" },
    { id: "tail", shape: "triangle", x: 125, y: 70, w: 60, h: 50, rot: -90, color: "#f97316" },
    { id: "eye", shape: "circle", x: 56, y: 82, w: 16, h: 16, color: "#0f172a" },
  ] },
  { name: "chiếc ô tô", slots: [
    { id: "body", shape: "rect", x: 25, y: 95, w: 150, h: 50, color: "#3b82f6" },
    { id: "top", shape: "rect", x: 60, y: 60, w: 80, h: 36, color: "#93c5fd" },
    { id: "wheel-l", shape: "circle", x: 42, y: 128, w: 38, h: 38, color: "#1e293b" },
    { id: "wheel-r", shape: "circle", x: 120, y: 128, w: 38, h: 38, color: "#1e293b" },
  ] },
  { name: "tên lửa", slots: [
    { id: "body", shape: "rect", x: 80, y: 60, w: 40, h: 100, color: "#cbd5e1" },
    { id: "nose", shape: "triangle", x: 80, y: 18, w: 40, h: 42, color: "#ef4444" },
    { id: "fin-l", shape: "triangle", x: 56, y: 125, w: 24, h: 40, color: "#f97316" },
    { id: "fin-r", shape: "triangle", x: 120, y: 125, w: 24, h: 40, color: "#f97316" },
    { id: "window", shape: "circle", x: 88, y: 78, w: 24, h: 24, color: "#38bdf8" },
  ] },
  { name: "chú rô-bốt", slots: [
    { id: "body", shape: "square", x: 62, y: 94, w: 76, h: 76, color: "#94a3b8" },
    { id: "head", shape: "square", x: 72, y: 35, w: 56, h: 56, color: "#cbd5e1" },
    { id: "eye-l", shape: "circle", x: 82, y: 52, w: 14, h: 14, color: "#0ea5e9" },
    { id: "eye-r", shape: "circle", x: 104, y: 52, w: 14, h: 14, color: "#0ea5e9" },
    { id: "antenna", shape: "triangle", x: 90, y: 12, w: 20, h: 22, color: "#ef4444" },
    { id: "legs", shape: "rect", x: 75, y: 170, w: 50, h: 20, color: "#64748b" },
  ] },
];

/** Mảnh thừa: hình không vừa chỗ nào của bức hình. */
export const SHAPE_SPARES = [
  { shape: "circle", w: 50, h: 50, color: "#a855f7" },
  { shape: "square", w: 44, h: 44, color: "#14b8a6" },
  { shape: "triangle", w: 50, h: 44, color: "#eab308" },
  { shape: "rect", w: 70, h: 26, color: "#ec4899" },
  { shape: "semicircle", w: 60, h: 30, color: "#84cc16" },
] as const;

/** Tên hình để đọc / in. */
export const SHAPE_NAMES: Record<string, string> = { circle: "hình tròn", square: "hình vuông", rect: "hình chữ nhật", triangle: "hình tam giác", semicircle: "nửa hình tròn" };

/** "1 hình vuông, 1 hình tam giác, 1 hình chữ nhật" — các hình của một bức. */
export function shapeList(slots: readonly { shape: string }[]): string {
  const counts = new Map<string, number>();
  for (const s of slots) counts.set(s.shape, (counts.get(s.shape) ?? 0) + 1);
  return [...counts].map(([shape, n]) => `${n} ${SHAPE_NAMES[shape]}`).join(", ");
}

/** Mảnh thừa không vừa chỗ nào của bức hình (theo thứ tự `SHAPE_SPARES`). */
export function sparesFor(slots: readonly { shape: string; w: number; h: number; rot?: number }[]) {
  const keys = new Set(slots.map(shapeKey));
  return SHAPE_SPARES.filter((s) => !keys.has(shapeKey(s))).map((s) => ({ ...s }));
}

export const shapePicture = (name: string) => SHAPE_PICTURES.find((p) => p.name === name);
