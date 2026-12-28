/** Tia số dùng chung cho bộ sinh Toán và Xưởng soạn đề. */
export type LineScale = { min: number; max: number; step: number; labelEvery: number };

/** Thang dựng sẵn cho Xưởng: chỉ ghi số ở hai đầu và bội của `labelEvery`. */
export const LINE_SCALES: LineScale[] = [
  { min: 0, max: 10, step: 1, labelEvery: 5 },
  { min: 0, max: 20, step: 1, labelEvery: 5 },
  { min: 0, max: 20, step: 2, labelEvery: 10 },
  { min: 0, max: 50, step: 5, labelEvery: 10 },
  { min: 0, max: 100, step: 10, labelEvery: 50 },
  { min: 0, max: 1000, step: 100, labelEvery: 500 },
  { min: 0, max: 10000, step: 1000, labelEvery: 5000 },
];

export const lineScaleKey = (s: Pick<LineScale, "min" | "max" | "step">) => `${s.min},${s.max},${s.step}`;
export const lineScaleOf = (s: Pick<LineScale, "min" | "max" | "step">) => LINE_SCALES.find((x) => lineScaleKey(x) === lineScaleKey(s));

/** Các vạch ở giữa không ghi số — chỗ có thể hỏi. */
export function lineTargets(s: LineScale): number[] {
  const out: number[] = [];
  for (let v = s.min + s.step; v < s.max; v += s.step) if (v % s.labelEvery !== 0) out.push(v);
  return out;
}

/** Thang đầu tiên (nhỏ nhất) mà số này là một vạch không ghi số. */
export const lineScaleFor = (target: number) => LINE_SCALES.find((s) => lineTargets(s).includes(target));

export const linePrompt = (target: number) => `Số ${target} nằm ở vạch nào trên tia số? Chạm vào vạch đó nhé!`;

export function lineHints(s: LineScale, target: number): [string, string, string] {
  const near = Math.round(target / s.labelEvery) * s.labelEvery;
  const k = Math.abs(target - near) / s.step;
  return [
    "Tìm một số đã ghi sẵn ở gần, rồi đếm từng vạch.",
    `Mỗi vạch hơn vạch bên trái ${s.step}.`,
    `Từ ${near} đếm ${target > near ? "sang phải" : "sang trái"} ${k} vạch là tới ${target}.`,
  ];
}
