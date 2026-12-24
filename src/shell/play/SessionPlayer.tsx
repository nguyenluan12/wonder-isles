import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { createItemSource } from "../../content/itemSource";
import type { Region, SubjectModule } from "../../content/types";
import { companionStage } from "../../core/companion";
import { totalStars } from "../../core/progression";
import {
  answer,
  createSession,
  missStreak,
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
import { SPECIES_NAMES } from "../components/Companion";
import { earnedBadges } from "../../core/badges";
import { badgeInputOf, companionOf, skillsForTier, useActive, useAutoSpeak } from "../hooks";
import { badgeLines } from "./badgeLines";
import { Burst } from "../components/Burst";
import { PlayBackdrop } from "../components/PlayBackdrop";
import { Guardian } from "./Guardian";
import { ATTACK_MS } from "./attacks";
import { PluginBoundary } from "./PluginBoundary";
import { ResultScreen } from "./ResultScreen";
import { ReviewRound } from "./ReviewRound";
import { Asset } from "../components/Asset";
import { FeedbackSheet } from "./FeedbackSheet";
import { BreathingBreak, CalmOffer } from "../components/BreathingBreak";
import { ProgressBar } from "./ProgressBar";
import { PromptBubble } from "./PromptBubble";
import { playableHere } from "../playable";
import { factFor } from "../../content/facts";

/** Sai ngay lần đầu ở chừng này câu liên tiếp thì thú hỏi han, rủ thở cùng (mỗi lượt chơi tối đa một lần). */
export const CALM_AFTER = 3;

/** Từ mốc này, câu đúng được ăn mừng kiểu "chuỗi đúng liên tiếp". */
const COMBO_FROM = 3;

type Props = { subject: SubjectModule; region: Region; kind: SessionKind; nodeId: string | null; onExit(): void };

const FEEDBACK_MS = 900;
const SAD_MS = 900;
const CHEERS = ["play.correct1", "play.correct2", "play.correct3"];
// Trận Hộ Vệ: tiếng trúng đòn/đỡ khiên phát lúc đạn tới (trong Guardian); ở đây chỉ báo đúng/sai ngay.
const SFX_FOR: Record<SessionEvent, Sfx> = { correct: "correct", "boss-hit": "correct", wrong: "wrong", "boss-shield": "wrong" };

export function SessionPlayer({ subject, region, kind, nodeId, onExit }: Props) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const finishSession = useGame((s) => s.finishSession);
  const tier = profile.tier;

  const source = useMemo(() => createItemSource(subject, tier, Date.now() % 2 ** 31, playableHere), [subject, tier]);
  const [session, setSession] = useState(() =>
    createSession({ kind, skillIds: skillsForTier(subject, region, tier), skills: progress.skills }, source),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sadUntil, setSadUntil] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const earnedRef = useRef(0);
  const [reviewDone, setReviewDone] = useState(false);
  const endReview = useCallback(() => setReviewDone(true), []);
  const before = useRef({
    stage: companionStage(totalStars(progress.nodes)),
    conquered: progress.regions[region.id] !== undefined,
    badges: earnedBadges(badgeInputOf(profile, progress)),
  });
  const finishing = useRef(false);
  const [startedAt] = useState(Date.now);
  const finishedAt = useRef(0);

  // Trận Hộ Vệ: mỗi lần trả lời, thú lấy đà tung chiêu (biểu cảm "cast") trong lúc đạn bay.
  const attackTick = session.firstTryTotal + session.itemsUsed;
  const attackEvent = session.lastEvent;
  const [casting, setCasting] = useState(false);
  useEffect(() => {
    if (kind !== "challenge" || (attackEvent !== "boss-hit" && attackEvent !== "boss-shield")) return;
    setCasting(true);
    playSfx("whoosh");
    const id = setTimeout(() => setCasting(false), ATTACK_MS);
    return () => clearTimeout(id);
  }, [kind, attackTick, attackEvent]);

  // Hỏi han khi bé gặp khó: hidden → offer → (breathing) → done.
  const [calm, setCalm] = useState<"hidden" | "offer" | "breathing" | "done">("hidden");
  useEffect(() => {
    if (calm === "hidden" && !session.done && missStreak(session) >= CALM_AFTER) setCalm("offer");
  }, [session, calm]);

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
      if (session.combo >= COMBO_FROM) playSfx("ting");
      setFeedback(t(CHEERS[session.itemsUsed % CHEERS.length]));
      const id = setTimeout(() => setFeedback(null), FEEDBACK_MS);
      return () => clearTimeout(id);
    }
  }, [session, t]);

  useEffect(() => {
    if (!session.done || finishing.current) return;
    finishing.current = true;
    finishedAt.current = Date.now();
    const s = summarize(session);
    if (s.itemsUsed === 0) setSummary(s);
    else
      void finishSession(region.id, nodeId, s).then((earned) => {
        earnedRef.current = earned;
        setSummary(s);
      });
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
    if (session.missed.length > 0 && !reviewDone) {
      return <ReviewRound items={session.missed} tier={tier} subjectId={subject.id} color={subject.island.color} onDone={endReview} />;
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
      ...(kind === "challenge" && !before.current.conquered ? [t("result.lighthouse")] : []),
      ...(stageAfter > before.current.stage ? [t("result.evolved", { species: SPECIES_NAMES[profile.companionSpecies] })] : []),
      ...badgeLines(before.current.badges, earnedBadges(badgeInputOf(profile, progress)), t),
    ];
    return (
      <ResultScreen
        title={title}
        stars={kind === "patrol" ? null : summary.stars}
        lines={lines}
        shells={earnedRef.current}
        accuracy={summary.firstTryTotal > 0 ? summary.ratio : undefined}
        seconds={(finishedAt.current - startedAt) / 1000}
        evolved={stageAfter > before.current.stage}
        lighthouse={kind === "challenge" && !before.current.conquered ? region.id : undefined}
        fact={factFor(region.id, Object.values(progress.nodes).filter((n) => n.completed).length + Math.floor(finishedAt.current / 86_400_000))}
        onContinue={onExit}
      />
    );
  }

  if (!item) return null;
  const plugin = getPlugin(item.minigame);
  const combo = session.combo >= COMBO_FROM;
  const mood = casting ? "cast" : feedback ? (combo ? "dance" : "cheer") : sadUntil ? "sad" : hintText ? "think" : "idle";
  const length = kind === "practice" ? SESSION_RULES.practiceLength : SESSION_RULES.patrolLength;

  return (
    <main className="screen play-screen" style={{ ["--island" as string]: subject.island.color }}>
      <PlayBackdrop subjectId={subject.id} />
      <header className="play-header">
        <button type="button" className="icon-btn" aria-label={t("common.exit")} onClick={onExit}>
          <Asset k="ui-close" size="md" decorative />
        </button>
        {kind !== "challenge" && (
          <ProgressBar
            value={session.itemsUsed - 1}
            total={length}
            combo={session.combo}
            label={t("play.progress", { current: session.itemsUsed, total: length })}
          />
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
            attacker={profile.companionSpecies}
          />
        )}

        <PromptBubble companion={companionOf(profile, progress)} mood={mood} text={item.prompt} lang={item.promptLang} big={tier === "mam"} />

        <PluginBoundary key={`${item.id}-${session.itemsUsed}`} onError={onPluginError}>
          <plugin.Component item={item} tier={tier} hintLevel={session.hintLevel} onAnswer={onAnswer} />
        </PluginBoundary>
      </div>

      {calm === "offer" && (
        <CalmOffer
          {...companionOf(profile, progress)}
          petName={SPECIES_NAMES[profile.companionSpecies]}
          onBreathe={() => setCalm("breathing")}
          onSkip={() => setCalm("done")}
        />
      )}
      {calm === "breathing" && (
        <BreathingBreak {...companionOf(profile, progress)} petName={SPECIES_NAMES[profile.companionSpecies]} onClose={() => setCalm("done")} />
      )}

      <FeedbackSheet
        kind={feedback ? (combo ? "combo" : "correct") : hintText ? "hint" : null}
        title={feedback ? (combo ? t("play.combo", { count: session.combo }) : feedback) : t("play.tryAgain")}
        text={feedback ? null : hintText}
      />
    </main>
  );
}
