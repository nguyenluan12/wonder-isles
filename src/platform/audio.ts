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

export function speak(text: string, lang: SpeechLang): void {
  const s = synth();
  if (!s) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  const voice = findVoice(s, lang);
  if (voice) u.voice = voice;
  s.speak(u);
}

export function stopSpeaking(): void {
  synth()?.cancel();
}
