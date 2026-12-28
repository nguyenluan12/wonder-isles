import { playTone } from "../../../platform/sfx";

type Tune = { notes: number[]; gapMs: number; volume: number; seconds: number };

/** Tiếng nhỏ khi thú dùng vài món trong nhà (tổng hợp bằng `playTone`, tắt tiếng thì im). */
export const ITEM_TUNES: Record<string, Tune> = {
  // Đô–mi–son–đô: thú dạo một hợp âm.
  "dan-piano": { notes: [523, 659, 784, 1047], gapMs: 260, volume: 0.5, seconds: 0.7 },
  "dan-guitar": { notes: [392, 494, 587, 494], gapMs: 230, volume: 0.45, seconds: 0.6 },
  // Reng reng nhanh.
  "dong-ho-bao-thuc": { notes: [1320, 1320, 1320, 1320], gapMs: 130, volume: 0.25, seconds: 0.12 },
  // Bóp vịt: chíp chíp.
  "vit-cao-su": { notes: [950, 760], gapMs: 170, volume: 0.3, seconds: 0.15 },
  "ech-xanh": { notes: [180, 150], gapMs: 260, volume: 0.35, seconds: 0.22 },
  "chuong-gio": { notes: [1568, 1319, 1760], gapMs: 300, volume: 0.25, seconds: 1.2 },
  // Tên lửa vút lên: các nốt cao dần thật nhanh.
  "ten-lua": { notes: [300, 420, 590, 830, 1170], gapMs: 70, volume: 0.25, seconds: 0.1 },
  // Chuột đồ chơi: chít chít.
  "chuot-do-choi": { notes: [2100, 2400], gapMs: 140, volume: 0.2, seconds: 0.08 },
  // Bóng tennis nảy: bộp… bộp.
  "bong-tennis": { notes: [260, 240, 220], gapMs: 240, volume: 0.3, seconds: 0.08 },
};

/** Chơi giai điệu của món (nếu có). Trả về hàm dừng (thú bỏ đi giữa chừng). */
export function playItemTune(itemId: string, play: (freq: number, volume: number, seconds: number) => void = playTone): () => void {
  const tune = ITEM_TUNES[itemId];
  if (!tune) return () => {};
  const [first, ...rest] = tune.notes;
  play(first!, tune.volume, tune.seconds);
  const timers = rest.map((f, i) => setTimeout(() => play(f, tune.volume, tune.seconds), (i + 1) * tune.gapMs));
  return () => timers.forEach(clearTimeout);
}
