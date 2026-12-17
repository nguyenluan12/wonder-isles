import { useState } from "react";
import type { Choice } from "../../content/types";
import type { AnswerResult, HintLevel } from "../types";
import { CardContent } from "./Card";

type Props = {
  choices: Choice[];
  answerId: string;
  hintLevel: HintLevel;
  onAnswer(r: AnswerResult): void;
};

export function ChoiceGrid({ choices, answerId, hintLevel, onAnswer }: Props) {
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);

  // Gợi ý bậc 2: bỏ bớt một phương án sai chưa bị chọn.
  const removedId =
    hintLevel >= 2 ? choices.find((c) => c.id !== answerId && !wrongIds.includes(c.id))?.id : undefined;

  const choose = (c: Choice) => {
    if (c.id === answerId) {
      setSolved(true);
      onAnswer({ correct: true });
    } else {
      setWrongIds((ids) => [...ids, c.id]);
      onAnswer(c.errorTag ? { correct: false, errorTag: c.errorTag } : { correct: false });
    }
  };

  return (
    <div className="choice-grid">
      {choices
        .filter((c) => c.id !== removedId)
        .map((c) => {
          const wrong = wrongIds.includes(c.id);
          const hint = hintLevel >= 3 && c.id === answerId;
          return (
            <button
              type="button"
              key={c.id}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${wrong ? "choice-wrong" : ""} ${hint ? "hint-glow" : ""}`}
              disabled={wrong || solved}
              onClick={() => choose(c)}
            >
              <CardContent card={c} count={c.count} />
            </button>
          );
        })}
    </div>
  );
}
