import { useTranslation } from "react-i18next";
import type { SpeechLang } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { Asset } from "./Asset";

export function SpeakButton({ text, lang = "vi-VN" }: { text: string; lang?: SpeechLang }) {
  const { t } = useTranslation();
  if (!canSpeak(lang)) return null;
  return (
    <button type="button" className="speak-btn" aria-label={t("common.readAloud")} onClick={() => speak(text, lang)}>
      <Asset k="speaker" size="md" decorative />
    </button>
  );
}
