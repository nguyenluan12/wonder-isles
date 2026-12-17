/**
 * Nhạc nền nhẹ tự sinh bằng Web Audio: một vòng giai điệu ngũ cung chậm + nốt trầm.
 * Mặc định tắt; lựa chọn lưu ở localStorage. Im khi tắt tiếng hoặc khi trang bị ẩn.
 */
import { audio, isMuted, onMuteChange } from "./sfx";

const KEY = "qdtt-music";
const STEP = 0.5; // giây mỗi phách
const LOOKAHEAD = 1.2; // lên lịch trước bao nhiêu giây
const TICK_MS = 300;
const VOLUME = 0.05;

// Âm giai ngũ cung Đô trưởng; null = nghỉ. 32 phách ≈ 16 giây một vòng.
const MELODY: (number | null)[] = [
  523, null, 659, 784, 880, null, 784, null,
  659, null, 587, 523, 587, null, null, null,
  523, null, 659, 784, 880, null, 1047, null,
  880, 784, 659, null, 587, null, 523, null,
];
const BASS = [131, 131, 175, 196, 131, 131, 175, 196]; // mỗi 4 phách một nốt

let on = readOn();
let playing: { master: GainNode; timer: ReturnType<typeof setInterval>; step: number; next: number } | null = null;
let hidden = false;
let listening = false;

function readOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function isMusicOn(): boolean {
  return on;
}

export function isMusicPlaying(): boolean {
  return playing !== null;
}

export function setMusicOn(value: boolean): void {
  on = value;
  try {
    localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // Không lưu được thì chỉ áp dụng trong phiên này.
  }
  listen();
  sync();
}

function listen() {
  if (listening) return;
  listening = true;
  onMuteChange(() => sync());
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      hidden = document.visibilityState === "hidden";
      sync();
    });
  }
}

function sync() {
  if (on && !isMuted() && !hidden) start();
  else stop();
}

function note(ac: AudioContext, master: GainNode, freq: number, at: number, dur: number, type: OscillatorType, level: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function schedule() {
  if (!playing) return;
  const ac = audio();
  if (!ac) return;
  while (playing.next < ac.currentTime + LOOKAHEAD) {
    const i = playing.step % MELODY.length;
    const m = MELODY[i];
    if (m) note(ac, playing.master, m, playing.next, STEP * 1.6, "sine", 0.8);
    if (i % 4 === 0) note(ac, playing.master, BASS[(i / 4) % BASS.length], playing.next, STEP * 3.5, "triangle", 0.6);
    playing.step += 1;
    playing.next += STEP;
  }
}

function start() {
  if (playing) return;
  const ac = audio();
  if (!ac) return;
  if (ac.state === "suspended") void ac.resume();
  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, ac.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, ac.currentTime + 1);
  master.connect(ac.destination);
  playing = { master, timer: setInterval(schedule, TICK_MS), step: 0, next: ac.currentTime + 0.1 };
  schedule();
}

function stop() {
  if (!playing) return;
  const { master, timer } = playing;
  playing = null;
  clearInterval(timer);
  const ac = audio();
  if (ac) {
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(master.gain.value || VOLUME, ac.currentTime);
    master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.3);
  }
  setTimeout(() => master.disconnect(), 400);
}

/**
 * Trình duyệt chỉ cho phát âm thanh sau một lần chạm: nếu nhạc đang bật từ lần trước
 * thì chờ lần chạm đầu tiên rồi mới phát. Trả về hàm hủy.
 */
export function startMusicOnGesture(): () => void {
  listen();
  const handler = () => {
    window.removeEventListener("pointerdown", handler);
    window.removeEventListener("keydown", handler);
    sync();
  };
  window.addEventListener("pointerdown", handler);
  window.addEventListener("keydown", handler);
  on = readOn();
  return () => {
    window.removeEventListener("pointerdown", handler);
    window.removeEventListener("keydown", handler);
  };
}
