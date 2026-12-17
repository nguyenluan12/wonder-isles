import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Item, Tier } from "../../content/types";
import { getPlugin } from "../../minigames/registry";
import type { AnswerResult } from "../../minigames/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../components/Asset";
import { companionOf, useActive, useAutoSpeak } from "../hooks";
import { FeedbackSheet } from "./FeedbackSheet";
import { PlayBackdrop } from "../components/PlayBackdrop";
import { PluginBoundary } from "./PluginBoundary";
import { ProgressBar } from "./ProgressBar";
import { PromptBubble } from "./PromptBubble";

const NEXT_MS = 1100;

/**
 * "Ôn lại câu sai" cuối bài luyện tập: làm lại các câu vừa sai ở lần đầu.
 * Kết quả bài đã được lưu trước đó — vòng này không tính sao, mastery hay vỏ sò; gợi ý tăng dần đến khi đúng.
 */
export function ReviewRound({ items, tier, subjectId, color, onDone }: { items: Item[]; tier: Tier; subjectId: string; color: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const [index, setIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [solved, setSolved] = useState(false);
  const item = items[index];

  useEffect(() => {
    if (!solved) return;
    const id = setTimeout(() => {
      setSolved(false);
      setHintLevel(0);
      if (index + 1 < items.length) setIndex(index + 1);
      else onDone();
    }, NEXT_MS);
    return () => clearTimeout(id);
  }, [solved, index, items.length, onDone]);

  const hintText = item && hintLevel > 0 ? item.hints[hintLevel - 1] : null;
  useAutoSpeak(hintText, "vi-VN", `${item?.id}-${hintLevel}`);
  useAutoSpeak(tier === "mam" && item && item.minigame !== "listen-choose" ? item.prompt : null, item?.promptLang ?? "vi-VN", item?.id);
  if (!item) return null;
  const plugin = getPlugin(item.minigame);

  const onAnswer = (r: AnswerResult) => {
    if (solved) return;
    if (r.correct) {
      playSfx("correct");
      setSolved(true);
    } else {
      playSfx("wrong");
      setHintLevel((h) => Math.min(3, h + 1) as 0 | 1 | 2 | 3);
    }
  };

  return (
    <main className="screen play-screen review-round" style={{ ["--island" as string]: color }}>
      <PlayBackdrop subjectId={subjectId} />
      <header className="play-header">
        <button type="button" className="btn btn-ghost review-skip" onClick={onDone}>
          {t("play.reviewSkip")}
        </button>
        <ProgressBar value={index + (solved ? 1 : 0)} total={items.length} combo={0} label={t("play.reviewProgress", { current: index + 1, total: items.length })} />
      </header>
      <div className="play-body">
        <p className="review-tag">
          <Asset k="ui-bulb" size="sm" decorative /> {t("play.reviewTitle")}
        </p>
        <PromptBubble companion={companionOf(profile, progress)} mood={solved ? "cheer" : hintText ? "think" : "idle"} text={item.prompt} lang={item.promptLang} big={tier === "mam"} />
        <PluginBoundary key={`review-${index}`} onError={() => setSolved(true)}>
          <plugin.Component item={item} tier={tier} hintLevel={hintLevel} onAnswer={onAnswer} />
        </PluginBoundary>
      </div>
      <FeedbackSheet kind={solved ? "correct" : hintText ? "hint" : null} title={solved ? t("play.reviewRight") : t("play.tryAgain")} text={solved ? null : hintText} />
    </main>
  );
}
