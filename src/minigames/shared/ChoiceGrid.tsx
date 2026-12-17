import { motion } from "motion/react";
import { useState } from "react";
import { Asset } from "../../shell/components/Asset";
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
            <motion.button
              type="button"
              key={c.id}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${wrong ? "choice-wrong" : ""} ${hint ? "hint-glow" : ""} ${solved && c.id === answerId ? "choice-correct" : ""}`}
              disabled={wrong || solved}
              animate={wrong ? { x: [0, -10, 10, -6, 6, 0] } : solved && c.id === answerId ? { scale: [1, 1.12, 1] } : {}}
              transition={{ duration: 0.4 }}
              onClick={() => choose(c)}
            >
              <CardContent card={c} count={c.count} />
              {solved && c.id === answerId && (
                <motion.span className="choice-badge" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring" }}>
                  <Asset k="ui-check" size="md" decorative />
                </motion.span>
              )}
            </motion.button>
          );
        })}
    </div>
  );
}
