/** Đọc nhiệt kế: phần dùng chung cho câu tự soạn trong Xưởng câu hỏi (thang đo, đáp án sai, gợi ý). */

export type ThermoScale = { min: number; max: number; step: 1 | 2 | 5 };

/** Các thang dựng sẵn — đều qua được ràng buộc của `ThermometerReadPayloadSchema` (số mỗi 10 độ, ≤60 vạch). */
export const THERMO_SCALES: readonly ThermoScale[] = [
  { min: 30, max: 40, step: 1 }, // thân nhiệt
  { min: 0, max: 50, step: 1 },
  { min: 0, max: 50, step: 2 },
  { min: 0, max: 50, step: 5 },
  { min: -20, max: 40, step: 2 }, // trời lạnh, dưới 0 độ
  { min: 0, max: 100, step: 5 }, // nước nóng, nước sôi
];

/** Hình đặt cạnh nhiệt kế để bé biết đang đo cái gì (không bắt buộc). */
export const THERMO_CONTEXTS: readonly { asset: string; label: string }[] = [
  { asset: "sun", label: "trời nắng" },
  { asset: "rain", label: "trời mưa" },
  { asset: "coat", label: "sáng mùa đông" },
  { asset: "school", label: "phòng học" },
  { asset: "ice", label: "cốc nước đá" },
  { asset: "cup", label: "cốc nước ấm" },
  { asset: "kettle", label: "ấm nước sôi" },
  { asset: "boy", label: "thân nhiệt của bé" },
];

export const thermoContext = (asset: string) => THERMO_CONTEXTS.find((c) => c.asset === asset);

export const THERMO_PROMPT = "Nhiệt kế chỉ bao nhiêu độ C?";

export const sameScale = (a: { min: number; max: number; step: number }, b: { min: number; max: number; step: number }) => a.min === b.min && a.max === b.max && a.step === b.step;

/** Các số đọc được trên thang (mỗi vạch một số). */
export const thermoMarks = ({ min, max, step }: ThermoScale) => Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);

export const onScale = (scale: ThermoScale, value: number) =>
  Number.isInteger(value) && value >= scale.min && value <= scale.max && (value - scale.min) % scale.step === 0;

/** Thang hợp với một số đọc khi dán nhanh: dưới 0 → thang lạnh; 35–40 → thân nhiệt; ≤50 → 0–50; còn lại → 0–100. */
export function scaleFor(value: number): ThermoScale | null {
  const order = value < 0 ? [4] : value >= 35 && value <= 40 ? [0, 1] : value <= 50 ? [1] : [5];
  for (const i of order) if (onScale(THERMO_SCALES[i]!, value)) return THERMO_SCALES[i]!;
  return null;
}

/** Ba đáp án sai trên thang: lỗi "mỗi vạch là 1 độ" trước, rồi lệch một vạch, lệch 10 độ, lệch hai vạch. */
export function thermoWrongValues({ min, max, step }: ThermoScale, value: number): number[] {
  const near = Math.floor(value / 10) * 10;
  const ticks = (value - near) / step;
  const out: number[] = [];
  for (const v of [...(step !== 1 && ticks ? [near + ticks] : []), value + step, value - step, value + 10, value - 10, value + 2 * step, value - 2 * step])
    if (v !== value && v >= min && v <= max && !out.includes(v)) out.push(v);
  return out.slice(0, 3);
}

/** Ba bậc gợi ý: nhìn đỉnh cột đỏ → mỗi vạch mấy độ, bắt đầu từ số nào → đáp số. */
export function thermoHints(step: number, value: number): [string, string, string] {
  const near = Math.floor(value / 10) * 10;
  return [
    "Nhìn đỉnh cột đỏ: nó dừng ở vạch nào?",
    step === 1
      ? `Từ vạch số ${near}, đếm lên từng vạch nhỏ: mỗi vạch là 1 độ.`
      : `Giữa hai số cách nhau 10 độ có ${10 / step} khoảng, nên mỗi vạch nhỏ là ${step} độ. Bắt đầu từ ${near} rồi đếm lên.`,
    `Cột đỏ dừng ở ${value} °C.`,
  ];
}
