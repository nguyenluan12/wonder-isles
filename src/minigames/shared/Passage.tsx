import { useTranslation } from "react-i18next";
import type { SpeechLang } from "../../content/types";
import type { MiniGamePlugin, MiniGameProps } from "../types";
import { canSpeak, speak } from "../../platform/audio";
import { Asset } from "../../shell/components/Asset";

/** Đoạn truyện đọc kèm câu hỏi, có nút đọc to. */
export function Passage({ text, lang, testId = "passage" }: { text: string; lang: SpeechLang; testId?: string }) {
  const { t } = useTranslation();
  return (
    <figure className="mc-passage" data-testid={testId}>
      <p lang={lang === "en-US" ? "en" : "vi"}>{text}</p>
      {canSpeak(lang) && (
        <button type="button" className="listen-btn passage-listen" onClick={() => speak(text, lang)}>
          <Asset k="speaker" size="sm" decorative /> {t("minigame.readPassage")}
        </button>
      )}
    </figure>
  );
}

/** Bọc plugin: câu có `passage` thì hiện đoạn truyện phía trên trò chơi (trắc nghiệm tự hiện truyện của nó). */
export function withPassage(plugin: MiniGamePlugin<unknown>): MiniGamePlugin<unknown> {
  if (plugin.type === "multiple-choice") return plugin;
  const Inner = plugin.Component;
  function WithPassage(props: MiniGameProps<unknown>) {
    const { passage, passageLang, promptLang } = props.item;
    if (!passage) return <Inner {...props} />;
    return (
      <>
        <Passage text={passage} lang={passageLang ?? promptLang ?? "vi-VN"} />
        <Inner {...props} />
      </>
    );
  }
  return { ...plugin, Component: WithPassage };
}
