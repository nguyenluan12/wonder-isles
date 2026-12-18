/** Hiệu ứng âm thanh tổng hợp bằng Web Audio — không cần file âm thanh, chạy offline. */
export type Sfx = "correct" | "wrong" | "hit" | "star" | "hatch" | "tap" | "ting" | "coin" | "giggle" | "whoosh" | "boing" | "pop" | "poof";

// [tần số Hz, bắt đầu (giây), độ dài (giây), tần số trượt tới?]
const NOTES: Record<Sfx, [number, number, number, number?][]> = {
  correct: [[660, 0, 0.12], [880, 0.1, 0.18]],
  wrong: [[300, 0, 0.18], [240, 0.14, 0.22]],
  hit: [[520, 0, 0.08], [780, 0.06, 0.12]],
  star: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.3]],
  hatch: [[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [784, 0.3, 0.35]],
  tap: [[700, 0, 0.05]],
  ting: [[1568, 0, 0.35]],
  coin: [[988, 0, 0.06], [1319, 0.05, 0.14]],
  giggle: [[880, 0, 0.06], [1175, 0.07, 0.06], [988, 0.14, 0.06], [1319, 0.21, 0.1]],
  // Âm thanh hoạt hình: phần tử thứ 4 = tần số trượt tới (glide).
  whoosh: [[260, 0, 0.32, 1400]],
  boing: [[180, 0, 0.12, 520], [520, 0.1, 0.28, 240]],
  pop: [[420, 0, 0.08, 1300]],
  poof: [[1100, 0, 0.3, 160]],
};

const MUTE_KEY = "qdtt-muted";
let ctx: AudioContext | null = null;
let muted = readMuted();
const muteListeners = new Set<(muted: boolean) => void>();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

/** Nghe thay đổi tắt/bật tiếng (nhạc nền dùng để im theo). Trả về hàm hủy. */
export function onMuteChange(listener: (muted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => muteListeners.delete(listener);
}

export function setMuted(value: boolean): void {
  muted = value;
  for (const l of muteListeners) l(value);
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // Không lưu được thì chỉ tắt trong phiên này.
  }
}

/** AudioContext dùng chung cho hiệu ứng và nhạc nền (tạo khi cần lần đầu). */
export function audio(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

export function playSfx(name: Sfx): void {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  if (ac.state === "suspended") void ac.resume();
  for (const [freq, at, dur, glide] of NOTES[name]) {
    const t = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = name === "wrong" || name === "whoosh" || name === "poof" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t + dur);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

/**
 * Một tiếng cho thí nghiệm âm thanh: `freq` là độ cao (Hz), `volume` 0–1 là độ to. Tiếng gõ (tắt dần) như trống/chuông,
 * hai sóng hài cho đỡ "điện tử".
 */
export function playTone(freq: number, volume: number, seconds = 0.9): void {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  if (ac.state === "suspended") void ac.resume();
  const t = ac.currentTime;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, 0.45 * volume), t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  gain.connect(ac.destination);
  for (const [mult, type, level] of [[1, "triangle", 1], [2, "sine", 0.3]] as const) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * mult, t);
    g.gain.value = level;
    osc.connect(g);
    g.connect(gain);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  }
}
