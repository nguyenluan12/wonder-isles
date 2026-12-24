import { motion } from "motion/react";
import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { PatternNextPayloadSchema } from "../../content/payloads";
import type { PatternNextPayload } from "../../content/types";
import { CardContent } from "../shared/Card";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { AnswerResult, MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Tìm quy luật: hàng ô hình/số lặp theo quy luật, bé chọn thứ còn thiếu ở ô "?".
 * Gợi ý bậc 2 khoanh nhóm lặp đầu tiên (`unit` ô); trả lời đúng thì ô trống hiện đáp án.
 */
function PatternNext({ item, hintLevel, onAnswer }: MiniGameProps<PatternNextPayload>) {
  const { t } = useTranslation();
  const { cells, unit, choices, answerId } = item.payload;
  const [solved, setSolved] = useState(false);
  const answer = choices.find((c) => c.id === answerId)!;
  // Dãy chữ dài (vd. tên các ngày) không nhét vừa ô vuông: cho xuống dòng, ô rộng theo chữ.
  const wordy = [...cells, answer].some((c) => (c?.text?.length ?? 0) > 4);
  const answered = (r: AnswerResult) => {
    if (r.correct) setSolved(true);
    onAnswer(r);
  };
  return (
    <div className="minigame pattern-next">
      <ol className="pattern-row" data-words={wordy ? "true" : undefined} aria-label={t("minigame.patternRow")} style={{ "--cells": cells.length } as CSSProperties}>
        {cells.map((cell, i) => {
          const inUnit = hintLevel >= 2 && unit !== undefined && i < unit;
          return cell ? (
            <li key={i} className="pattern-cell" data-unit={inUnit ? "true" : undefined}>
              <CardContent card={cell} />
            </li>
          ) : (
            <li key={i} className="pattern-cell pattern-gap" data-gap data-filled={solved ? "true" : undefined} aria-label={solved ? undefined : t("minigame.patternGap")}>
              {solved ? (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
                  <CardContent card={answer} />
                </motion.span>
              ) : (
                <span aria-hidden="true">?</span>
              )}
            </li>
          );
        })}
      </ol>
      <ChoiceGrid choices={choices} answerId={answerId} hintLevel={hintLevel} onAnswer={answered} />
    </div>
  );
}

export const patternNextPlugin: MiniGamePlugin<PatternNextPayload> = {
  type: "pattern-next",
  payloadSchema: PatternNextPayloadSchema,
  Component: PatternNext,
};
