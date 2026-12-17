import { useSyncExternalStore } from "react";
import type { SpeechLang } from "../../content/types";
import { isSpeaking, onSpeakingChange } from "../../platform/audio";
import { Companion, type Mood } from "../components/Companion";
import { SpeakButton } from "../components/SpeakButton";
import type { companionOf } from "../hooks";

/** Giọng đọc có đang phát không (để thú mấp máy miệng). */
export function useSpeaking(): boolean {
  return useSyncExternalStore(onSpeakingChange, isSpeaking, () => false);
}

type Props = {
  companion: ReturnType<typeof companionOf>;
  mood: Mood;
  text: string;
  lang?: SpeechLang;
  big?: boolean;
};

/** Thú đồng hành "nói" câu hỏi trong bong bóng thoại (kiểu Duolingo); miệng mấp máy khi giọng đọc phát. */
export function PromptBubble({ companion, mood, text, lang = "vi-VN", big = false }: Props) {
  const speaking = useSpeaking();
  return (
    <div className="prompt-row">
      <Companion {...companion} size="md" mood={mood === "idle" && speaking ? "talk" : mood} />
      <div className={`prompt-bubble ${big ? "prompt-big" : ""}`}>
        <p>{text}</p>
        <SpeakButton text={text} lang={lang} />
      </div>
    </div>
  );
}
