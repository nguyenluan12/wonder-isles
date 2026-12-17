import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Item, Tier } from "../../content/types";
import { placementTier } from "../../core/placement";
import { getPlugin } from "../../minigames/registry";
import type { AnswerResult } from "../../minigames/types";
import { SpeakButton } from "../components/SpeakButton";

type Props = { items: Item[]; ageTier: Tier; onDone(tier: Tier): void };

/** "Kiểm tra hành trang": mỗi câu trả lời một lần, không gợi ý, rồi xếp dải. */
export function PlacementQuiz({ items, ageTier, onDone }: Props) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const item = items[index];
  if (!item) return null;
  const plugin = getPlugin(item.minigame);

  const onAnswer = (r: AnswerResult) => {
    const nextCorrect = correct + (r.correct ? 1 : 0);
    setCorrect(nextCorrect);
    if (index + 1 < items.length) setIndex(index + 1);
    else onDone(placementTier(ageTier, nextCorrect, items.length));
  };

  return (
    <div className="stack placement">
      <h2>{t("placement.title")}</h2>
      <p className="progress-text">{t("play.progress", { current: index + 1, total: items.length })}</p>
      <div className="prompt">
        <p>{item.prompt}</p>
        <SpeakButton text={item.prompt} lang={item.promptLang} />
      </div>
      <plugin.Component key={`${index}-${item.id}`} item={item} tier={item.tier} hintLevel={0} onAnswer={onAnswer} />
      <button type="button" className="link-btn" onClick={() => onDone(ageTier)}>
        {t("placement.skip")}
      </button>
    </div>
  );
}
