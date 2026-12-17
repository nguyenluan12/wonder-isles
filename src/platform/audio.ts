import type { SpeechLang } from "../content/types";

function synth(): SpeechSynthesis | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (typeof SpeechSynthesisUtterance === "undefined") return null;
  return window.speechSynthesis;
}

const norm = (lang: string) => lang.replace("_", "-").toLowerCase();

function findVoice(s: SpeechSynthesis, lang: SpeechLang): SpeechSynthesisVoice | undefined {
  const voices = s.getVoices();
  return (
    voices.find((v) => norm(v.lang) === norm(lang)) ??
    voices.find((v) => norm(v.lang).startsWith(norm(lang).slice(0, 2)))
  );
}

/** Có đọc được ngôn ngữ này không. Danh sách giọng nạp trễ → khi chưa có danh sách thì giả định là có. */
export function canSpeak(lang: SpeechLang): boolean {
  const s = synth();
  if (!s) return false;
  if (s.getVoices().length === 0) return true;
  return findVoice(s, lang) !== undefined;
}

let speaking = false;
let current: SpeechSynthesisUtterance | null = null;
const speakingListeners = new Set<() => void>();
function setSpeaking(value: boolean) {
  if (speaking === value) return;
  speaking = value;
  for (const l of speakingListeners) l();
}

/** Đang có giọng đọc phát ra không (thú đồng hành mấp máy miệng theo). */
export function isSpeaking(): boolean {
  return speaking;
}

/** Nghe khi giọng đọc bắt đầu/dừng. Trả về hàm hủy (dùng được với useSyncExternalStore). */
export function onSpeakingChange(listener: () => void): () => void {
  speakingListeners.add(listener);
  return () => speakingListeners.delete(listener);
}

export function speak(text: string, lang: SpeechLang): void {
  const s = synth();
  if (!s) return;
  s.cancel();
  setSpeaking(false);
  const u = new SpeechSynthesisUtterance(text);
  current = u;
  // cancel() có thể bắn onend của câu cũ muộn — chỉ nghe câu đang đọc.
  u.onstart = () => current === u && setSpeaking(true);
  u.onend = () => current === u && setSpeaking(false);
  u.onerror = () => current === u && setSpeaking(false);
  u.lang = lang;
  u.rate = 0.9;
  const voice = findVoice(s, lang);
  if (voice) u.voice = voice;
  s.speak(u);
}

export function stopSpeaking(): void {
  synth()?.cancel();
  setSpeaking(false);
}
