import { MultipleChoicePayloadSchema } from "../../content/payloads";
import type { MultipleChoicePayload } from "../../content/types";
import { VisualRow } from "../../shell/components/VisualRow";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import { Passage } from "../shared/Passage";
import type { MiniGamePlugin, MiniGameProps } from "../types";

function MultipleChoice({ item, hintLevel, onAnswer }: MiniGameProps<MultipleChoicePayload>) {
  const { visuals, choices, answerId } = item.payload;
  // Truyện trong payload (cũ) hoặc truyện của câu.
  const passage = item.payload.passage ?? item.passage;
  const lang = item.payload.passageLang ?? (item.payload.passage ? undefined : item.passageLang) ?? item.promptLang ?? "vi-VN";
  return (
    <div className="minigame">
      {passage && <Passage text={passage} lang={lang} testId="mc-passage" />}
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
