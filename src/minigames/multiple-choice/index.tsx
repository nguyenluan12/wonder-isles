import { useTranslation } from "react-i18next";
import { MultipleChoicePayloadSchema } from "../../content/payloads";
import type { MultipleChoicePayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { Asset } from "../../shell/components/Asset";
import { VisualRow } from "../../shell/components/VisualRow";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";

function MultipleChoice({ item, hintLevel, onAnswer }: MiniGameProps<MultipleChoicePayload>) {
  const { t } = useTranslation();
  const { visuals, passage, passageLang, choices, answerId } = item.payload;
  const lang = passageLang ?? item.promptLang ?? "vi-VN";
  return (
    <div className="minigame">
      {passage && (
        <figure className="mc-passage" data-testid="mc-passage">
          <p lang={lang === "en-US" ? "en" : "vi"}>{passage}</p>
          {canSpeak(lang) && (
            <button type="button" className="listen-btn passage-listen" onClick={() => speak(passage, lang)}>
              <Asset k="speaker" size="sm" decorative /> {t("minigame.readPassage")}
            </button>
          )}
        </figure>
      )}
      {visuals && <VisualRow visuals={visuals} />}
      <ChoiceGrid choices={choices} answerId={answerId} hintLevel={hintLevel} onAnswer={onAnswer} />
    </div>
  );
}

export const multipleChoicePlugin: MiniGamePlugin<MultipleChoicePayload> = {
  type: "multiple-choice",
  payloadSchema: MultipleChoicePayloadSchema,
  Component: MultipleChoice,
};
