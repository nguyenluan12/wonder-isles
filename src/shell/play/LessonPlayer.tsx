import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Region, SubjectModule } from "../../content/types";
import { getPlugin } from "../../minigames/registry";
import { playSfx } from "../../platform/sfx";
import type { AnswerResult, HintLevel } from "../../minigames/types";
import { useGame } from "../../state/GameProvider";
import { Companion } from "../components/Companion";
import { SpeakButton } from "../components/SpeakButton";
import { FeedbackSheet } from "./FeedbackSheet";
import { ProgressBar } from "./ProgressBar";
import { PromptBubble } from "./PromptBubble";
import { VisualRow } from "../components/VisualRow";
import { earnedBadges } from "../../core/badges";
import { badgeInputOf, companionOf, useActive, useAutoSpeak } from "../hooks";
import { badgeLines } from "./badgeLines";
import { Burst } from "../components/Burst";
import { PlayBackdrop } from "../components/PlayBackdrop";
import { PluginBoundary } from "./PluginBoundary";
import { ResultScreen } from "./ResultScreen";
import { Asset } from "../components/Asset";
import { factFor } from "../../content/facts";

type Props = { subject: SubjectModule; region: Region; nodeId: string; onExit(): void };

const CELEBRATE_MS = 800;

export function LessonPlayer({ subject, region, nodeId, onExit }: Props) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const completeLesson = useGame((s) => s.completeLesson);
  const lesson = subject.lessons.find((l) => l.regionId === region.id && l.tier === profile.tier);
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState<HintLevel>(0);
  const [celebrating, setCelebrating] = useState(false);
  const [done, setDone] = useState(false);
  const [startedAt] = useState(Date.now);
  const finishedAt = useRef(0);
  const earned = useRef(0);
  const badgesBefore = useRef(earnedBadges(badgeInputOf(profile, progress)));

  const step = lesson?.steps[index];
  const total = lesson?.steps.length ?? 0;

  const finish = async () => {
    finishedAt.current = Date.now();
    earned.current = await completeLesson(nodeId);
    setDone(true);
  };

  const next = () => {
    setHint(0);
    if (index + 1 < total) setIndex(index + 1);
    else void finish();
  };

  useEffect(() => {
    if (!celebrating) return;
    const id = setTimeout(() => {
      setCelebrating(false);
      next();
    }, CELEBRATE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrating]);

  const spoken =
    step?.type === "say"
      ? step.text
      : step?.type === "show"
        ? step.caption
        : step?.type === "try" && profile.tier === "mam" && step.item.minigame !== "listen-choose"
          ? step.item.prompt
          : null;
  const spokenLang = step?.type === "say" && step.lang ? step.lang : "vi-VN";
  useAutoSpeak(spoken, spokenLang, index);
  const hintText = step?.type === "try" && hint > 0 ? step.item.hints[hint - 1] : null;
  useAutoSpeak(hintText, "vi-VN", `${index}-${hint}`);

  if (done) {
    return (
      <ResultScreen
        title={t("result.lesson")}
        stars={null}
        lines={badgeLines(badgesBefore.current, earnedBadges(badgeInputOf(profile, progress)), t)}
        shells={earned.current}
        seconds={(finishedAt.current - startedAt) / 1000}
        fact={factFor(region.id, Object.values(progress.nodes).filter((n) => n.completed).length)}
        onContinue={onExit}
      />
    );
  }

  const companion = companionOf(profile, progress);
  if (!lesson || !step) {
    return (
      <main className="screen screen-center">
        <Companion {...companion} size="lg" message={t("play.lessonMissing")} />
        <button type="button" className="btn btn-primary" onClick={() => void finish()}>
          {t("common.continue")} ▶
        </button>
      </main>
    );
  }

  const onAnswer = (r: AnswerResult) => {
    playSfx(r.correct ? "correct" : "wrong");
    if (r.correct) setCelebrating(true);
    else setHint((h) => Math.min(3, h + 1) as HintLevel);
  };

  const plugin = step.type === "try" ? getPlugin(step.item.minigame) : null;

  return (
    <main className="screen play-screen lesson" style={{ ["--island" as string]: subject.island.color }}>
      <PlayBackdrop subjectId={subject.id} />
      <header className="play-header">
        <button type="button" className="icon-btn" aria-label={t("common.exit")} onClick={onExit}>
          <Asset k="ui-close" size="md" decorative />
        </button>
        <ProgressBar value={index} total={total} combo={0} label={t("play.progress", { current: index + 1, total })} />
      </header>

      <div className="play-body">
        {celebrating && <Burst trigger={`lesson-${index}`} />}
        {step.type === "say" && <Companion {...companion} size="lg" mood="talk" message={step.lang === "en-US" ? null : step.text} />}

        {step.type === "say" && step.lang === "en-US" && (
          <div className="lesson-word">
            {step.text} <SpeakButton text={step.text} lang="en-US" />
          </div>
        )}

        {step.type === "show" && (
          <div className="lesson-show">
            {step.caption && <PromptBubble companion={companion} mood="idle" text={step.caption} big={profile.tier === "mam"} />}
            <VisualRow key={index} visuals={step.visuals} animated />
          </div>
        )}

        {step.type === "try" && plugin && (
          <>
            <PromptBubble
              companion={companion}
              mood={celebrating ? "cheer" : hintText ? "think" : "idle"}
              text={step.item.prompt}
              lang={step.item.promptLang}
              big={profile.tier === "mam"}
            />
            <PluginBoundary key={step.item.id} onError={next}>
              <plugin.Component item={step.item} tier={profile.tier} hintLevel={hint} onAnswer={onAnswer} />
            </PluginBoundary>
          </>
        )}
      </div>

      <FeedbackSheet
        kind={celebrating ? "correct" : hintText ? "hint" : null}
        title={celebrating ? t("play.correct2") : t("play.tryAgain")}
        text={celebrating ? null : hintText}
      />

      {step.type !== "try" && (
        <button type="button" className="btn btn-primary btn-next" onClick={next}>
          {t("common.next")} ▶
        </button>
      )}
    </main>
  );
}
