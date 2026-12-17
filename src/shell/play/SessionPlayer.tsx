import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { createItemSource } from "../../content/itemSource";
import type { Region, SubjectModule } from "../../content/types";
import { companionStage } from "../../core/companion";
import { totalStars } from "../../core/progression";
import {
  answer,
  createSession,
  SESSION_RULES,
  skip,
  summarize,
  type AnswerResult,
  type SessionEvent,
  type SessionKind,
  type SessionSummary,
} from "../../core/session";
import { getPlugin } from "../../minigames/registry";
import { playSfx, type Sfx } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { Companion, SPECIES_NAMES } from "../components/Companion";
import { SpeakButton } from "../components/SpeakButton";
import { earnedBadges } from "../../core/badges";
import { badgeInputOf, companionOf, skillsForTier, useActive, useAutoSpeak } from "../hooks";
import { badgeLines } from "./badgeLines";
import { Burst } from "../components/Burst";
import { PlayBackdrop } from "../components/PlayBackdrop";
import { Guardian } from "./Guardian";
import { PluginBoundary } from "./PluginBoundary";
import { ResultScreen } from "./ResultScreen";
import { Asset } from "../components/Asset";

type Props = { subject: SubjectModule; region: Region; kind: SessionKind; nodeId: string | null; onExit(): void };

const FEEDBACK_MS = 900;
const SAD_MS = 900;
const CHEERS = ["play.correct1", "play.correct2", "play.correct3"];
const SFX_FOR: Record<SessionEvent, Sfx> = { correct: "correct", "boss-hit": "hit", wrong: "wrong", "boss-shield": "wrong" };

export function SessionPlayer({ subject, region, kind, nodeId, onExit }: Props) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const finishSession = useGame((s) => s.finishSession);
  const tier = profile.tier;

  const source = useMemo(() => createItemSource(subject, tier, Date.now() % 2 ** 31), [subject, tier]);
  const [session, setSession] = useState(() =>
    createSession({ kind, skillIds: skillsForTier(subject, region, tier), skills: progress.skills }, source),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sadUntil, setSadUntil] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const before = useRef({
    stage: companionStage(totalStars(progress.nodes)),
    conquered: progress.regions[region.id] !== undefined,
    badges: earnedBadges(badgeInputOf(profile, progress)),
  });
  const finishing = useRef(false);

  const onAnswer = useCallback((r: AnswerResult) => setSession((s) => answer(s, r, source)), [source]);
  const onPluginError = useCallback(() => {
    setFeedback(t("play.skipped"));
    setSession((s) => skip(s, source));
  }, [source, t]);

  useEffect(() => {
    if (session.lastEvent) playSfx(SFX_FOR[session.lastEvent]);
    if (session.lastEvent === "wrong" || session.lastEvent === "boss-shield") {
      setSadUntil(Date.now() + SAD_MS);
      const id = setTimeout(() => setSadUntil(0), SAD_MS);
      return () => clearTimeout(id);
    }
  }, [session]);

  useEffect(() => {
    if (session.lastEvent === "correct" || session.lastEvent === "boss-hit") {
      setFeedback(t(CHEERS[session.itemsUsed % CHEERS.length]));
      const id = setTimeout(() => setFeedback(null), FEEDBACK_MS);
      return () => clearTimeout(id);
    }
  }, [session, t]);

  useEffect(() => {
    if (!session.done || finishing.current) return;
    finishing.current = true;
    const s = summarize(session);
    if (s.itemsUsed === 0) setSummary(s);
    else void finishSession(region.id, nodeId, s).then(() => setSummary(s));
  }, [session, finishSession, region.id, nodeId]);

  const item = session.current;
  const hintText = item && session.hintLevel > 0 ? item.hints[session.hintLevel - 1] : null;
  useAutoSpeak(hintText, "vi-VN", `${item?.id}-${session.hintLevel}`);
  useAutoSpeak(
    tier === "mam" && item && item.minigame !== "listen-choose" ? item.prompt : null,
    item?.promptLang ?? "vi-VN",
    item?.id,
  );

  if (summary) {
    if (summary.itemsUsed === 0) {
      return <ResultScreen title={t("play.noItems")} stars={null} lines={[]} onContinue={onExit} />;
    }
    const stageAfter = companionStage(totalStars(progress.nodes));
    const title =
      kind === "patrol"
        ? t("result.patrol")
        : kind === "challenge"
          ? session.bossHp === 0
            ? t("result.challenge")
            : t("result.challengeGaveWay")
          : t("result.practice");
    const lines = [
      t("result.firstTry", { correct: summary.firstTryCorrect, total: summary.firstTryTotal }),
      ...(kind === "challenge" && !before.current.conquered ? [t("result.lighthouse")] : []),
      ...(stageAfter > before.current.stage ? [t("result.evolved", { species: SPECIES_NAMES[profile.companionSpecies] })] : []),
      ...badgeLines(before.current.badges, earnedBadges(badgeInputOf(profile, progress)), t),
    ];
    return (
      <ResultScreen
        title={title}
        stars={kind === "patrol" ? null : summary.stars}
        lines={lines}
        shells={summary.shells}
        evolved={stageAfter > before.current.stage}
        onContinue={onExit}
      />
    );
  }

  if (!item) return null;
  const plugin = getPlugin(item.minigame);
  const length = kind === "practice" ? SESSION_RULES.practiceLength : SESSION_RULES.patrolLength;

  return (
    <main className="screen play-screen" style={{ ["--island" as string]: subject.island.color }}>
      <PlayBackdrop subjectId={subject.id} />
      <header className="play-header">
        <button type="button" className="icon-btn" aria-label={t("common.exit")} onClick={onExit}>
          <Asset k="ui-close" size="md" decorative />
        </button>
        {kind !== "challenge" && (
          <div className="progress" aria-label={t("play.progress", { current: session.itemsUsed, total: length })}>
            {Array.from({ length }, (_, i) => (
              <span
                key={i}
                className={`progress-dot ${i < session.itemsUsed - 1 ? "done" : i === session.itemsUsed - 1 ? "current" : ""}`}
              />
            ))}
          </div>
        )}
      </header>

      <div className="play-body">
        {feedback && <Burst trigger={session.itemsUsed * 10 + session.firstTryCorrect} count={session.lastEvent === "boss-hit" ? 26 : 16} />}
        {kind === "challenge" && (
          <Guardian
            regionId={region.id}
            hp={session.bossHp ?? 0}
            maxHp={SESSION_RULES.bossHp}
            lastEvent={session.lastEvent}
            tick={session.firstTryTotal + session.itemsUsed}
          />
        )}

        <div className="prompt">
          <p className={tier === "mam" ? "prompt-big" : ""}>{item.prompt}</p>
          <SpeakButton text={item.prompt} lang={item.promptLang} />
        </div>

        <PluginBoundary key={`${item.id}-${session.itemsUsed}`} onError={onPluginError}>
          <plugin.Component item={item} tier={tier} hintLevel={session.hintLevel} onAnswer={onAnswer} />
        </PluginBoundary>
      </div>

      <div className="play-companion">
        <Companion
          {...companionOf(profile, progress)}
          message={hintText ?? feedback}
          mood={feedback ? "cheer" : sadUntil ? "sad" : hintText ? "think" : "idle"}
        />
      </div>
    </main>
  );
}
