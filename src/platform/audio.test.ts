import { afterEach, describe, expect, it, vi } from "vitest";
import { isSpeaking, onSpeakingChange, speak } from "./audio";

class FakeUtterance {
  lang = "";
  rate = 1;
  voice: unknown = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

describe("speaking state", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reports when the voice starts and stops so the companion can move its mouth", () => {
    let current: FakeUtterance | null = null;
    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel: vi.fn(), getVoices: () => [], speak: (u: FakeUtterance) => (current = u) },
    });
    const seen: boolean[] = [];
    const off = onSpeakingChange(() => seen.push(isSpeaking()));
    speak("Xin chào", "vi-VN");
    current!.onstart!();
    expect(isSpeaking()).toBe(true);
    current!.onend!();
    expect(isSpeaking()).toBe(false);
    off();
    expect(seen).toEqual([true, false]);
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
  });
});
