import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ListenChoosePayloadSchema } from "../../content/payloads";
import type { ListenChoosePayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";
import { Asset } from "../../shell/components/Asset";

function ListenChoose({ item, hintLevel, onAnswer }: MiniGameProps<ListenChoosePayload>) {
  const { t } = useTranslation();
  const { say, lang, choices, answerId } = item.payload;
  const speakable = canSpeak(lang);

  useEffect(() => {
    if (speakable) speak(say, lang);
  }, [item.id, say, lang, speakable]);

  return (
    <div className="minigame">
      {speakable ? (
        <button type="button" className="listen-btn" onClick={() => speak(say, lang)}>
          <Asset k="speaker" size="md" decorative /> {t("minigame.listenAgain")}
        </button>
      ) : (
        <div className="listen-fallback" data-testid="listen-fallback">
          {say}
        </div>
      )}
      <ChoiceGrid choices={choices} answerId={answerId} hintLevel={hintLevel} onAnswer={onAnswer} />
    </div>
  );
}

export const listenChoosePlugin: MiniGamePlugin<ListenChoosePayload> = {
  type: "listen-choose",
  payloadSchema: ListenChoosePayloadSchema,
  Component: ListenChoose,
};
