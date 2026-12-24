/** Đọc thước: phần dùng chung giữa bộ sinh Toán (Xưởng Thước Đo) và câu tự soạn trong Xưởng câu hỏi. */

/** Vật đặt được lên thước (khóa hình + tên gọi). */
export const RULER_THINGS: readonly { asset: string; label: string }[] = [
  { asset: "pencil", label: "bút chì" },
  { asset: "crayon", label: "bút sáp" },
  { asset: "spoon", label: "cái thìa" },
  { asset: "leaf", label: "chiếc lá" },
  { asset: "fish", label: "con cá" },
  { asset: "carrot", label: "củ cà rốt" },
  { asset: "key", label: "chiếc chìa khóa" },
  { asset: "toothbrush", label: "bàn chải đánh răng" },
];

export const rulerThing = (asset: string) => RULER_THINGS.find((t) => t.asset === asset);

/** "Chiếc chìa khóa dài bao nhiêu xăng-ti-mét?" */
export const rulerPrompt = (label: string) => `${label[0]!.toUpperCase()}${label.slice(1)} dài bao nhiêu xăng-ti-mét?`;

/** Ba đáp án sai: số ở đầu kia của vật (quên trừ vạch bắt đầu) trước, rồi các số lệch 1–3 cm. */
export function rulerWrongValues(start: number, length: number): number[] {
  const out: number[] = [];
  for (const v of [...(start > 0 ? [start + length] : []), length + 1, length - 1, length + 2, length + 3])
    if (v >= 1 && v !== length && !out.includes(v)) out.push(v);
  return out.slice(0, 3);
}

/** Ba bậc gợi ý: nhìn vạch đầu → cuối trừ đầu → đáp số. */
export function rulerHints(start: number, length: number): [string, string, string] {
  const end = start + length;
  return start === 0
    ? ["Đầu vật nằm ở vạch 0: đọc số ở đầu kia của vật.", `Đầu kia của vật ở vạch ${end}.`, `Vật dài ${length} cm.`]
    : ["Vật không bắt đầu ở vạch 0! Xem vật bắt đầu ở vạch nào, kết thúc ở vạch nào.", `Lấy vạch cuối trừ vạch đầu: ${end} − ${start}.`, `${end} − ${start} = ${length} (cm).`];
}
