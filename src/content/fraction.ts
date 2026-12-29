/** Tô phân số — dùng chung cho bộ sinh Toán và Xưởng soạn đề. */
export type FractionShape = "circle" | "bar";
export type FractionTask = { parts: number; num: number; den: number; shape: FractionShape };

export const FRACTION_MAX_PARTS = 12;

export const fractionOk = (f: FractionTask | undefined): f is FractionTask =>
  !!f &&
  [f.parts, f.num, f.den].every(Number.isInteger) &&
  f.den >= 2 &&
  f.num >= 1 &&
  f.num < f.den &&
  f.parts <= FRACTION_MAX_PARTS &&
  f.parts % f.den === 0 &&
  (f.shape === "circle" || f.shape === "bar");

export const fractionPrompt = (f: Pick<FractionTask, "num" | "den" | "shape">) =>
  `Tô màu ${f.num}/${f.den} ${f.shape === "circle" ? "cái bánh" : "băng giấy"} nhé! Chạm vào từng phần để tô, rồi bấm Xong.`;

export function fractionHints(f: FractionTask): [string, string, string] {
  const need = (f.num * f.parts) / f.den;
  return [
    "Mẫu số (số dưới) cho biết cả hình chia thành mấy phần bằng nhau; tử số (số trên) là số phần lấy ra.",
    f.parts === f.den ? `Hình có ${f.den} phần bằng nhau — tô ${f.num} phần.` : `Hình có ${f.parts} phần nhỏ: mỗi phần 1/${f.den} gồm ${f.parts / f.den} phần nhỏ.`,
    `Tô đúng ${need} phần rồi bấm Xong.`,
  ];
}
