import { MultipleChoicePayloadSchema } from "../../content/payloads";
import type { MultipleChoicePayload } from "../../content/types";
import { VisualRow } from "../../shell/components/VisualRow";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";

function MultipleChoice({ item, hintLevel, onAnswer }: MiniGameProps<MultipleChoicePayload>) {
  const { visuals, choices, answerId } = item.payload;
  return (
    <div className="minigame">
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
