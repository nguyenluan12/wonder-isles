import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { assetDef } from "../../../assets/theme";
import { createItemSource } from "../../../content/itemSource";
import { findRegion } from "../../../content/registry";
import type { Item, Tier } from "../../../content/types";
import { getPlugin } from "../../../minigames/registry";
import type { AnswerResult } from "../../../minigames/types";
import { playSfx } from "../../../platform/sfx";
import { useGame } from "../../../state/GameProvider";
import { PluginBoundary } from "../../play/PluginBoundary";
import { skillsForTier, useAutoSpeak } from "../../hooks";
import { Asset } from "../Asset";
import { SpeakButton } from "../SpeakButton";

type Outcome = "paid" | "correct" | "wrong" | null;

/** Một câu đố ôn bài từ vùng của Hộ Vệ (null nếu vùng không có câu cho dải tuổi). */
function quizFor(
  regionId: string,
  tier: Tier,
  seed: number,
  exclude: ReadonlySet<string>,
): Item | null {
  const found = findRegion(regionId);
  if (!found) return null;
  const skills = skillsForTier(found.subject, found.region, tier);
  if (skills.length === 0) return null;
  const source = createItemSource(found.subject, tier, seed);
  return source({
    skillId: skills[seed % skills.length],
    difficulty: 2,
    excludeIds: exclude,
  });
}

/** Hộ Vệ đã chinh phục ghé chơi: chạm để nghe câu đố, đúng được +1 vỏ (tối đa 3/ngày). */
export function GuardianVisit({
  regionId,
  tier,
}: {
  regionId: string;
  tier: Tier;
}) {
  const { t } = useTranslation();
  const reward = useGame((s) => s.rewardGuardianVisit);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [seen] = useState(() => new Set<string>());
  const asset = `guardian-${regionId}`;
  const name = assetDef(asset).label;
  const seed = useMemo(() => Math.floor(Math.random() * 2 ** 31), []);
  const item = useMemo(
    () => (open ? quizFor(regionId, tier, seed + round, seen) : null),
    [open, round, regionId, tier, seed, seen],
  );
  if (!findRegion(regionId)) return null;

  const plugin = item ? getPlugin(item.minigame) : undefined;
  const onAnswer = async (r: AnswerResult) => {
    if (item) seen.add(item.id);
    if (r.correct) {
      const paid = await reward();
      playSfx(paid ? "coin" : "correct");
      setOutcome(paid ? "paid" : "correct");
    } else {
      playSfx("wrong");
      setOutcome("wrong");
    }
  };
  const next = () => {
    setOutcome(null);
    setRound((n) => n + 1);
  };

  return (
    <>
      <motion.button
        type="button"
        className="visitor"
        aria-label={t("home.visitor", { name })}
        onClick={() => {
          playSfx("tap");
          setOpen(true);
        }}
      >
        <span className="visitor-say" aria-hidden>
          {t("home.visitorSay")}
        </span>
        <motion.span
          className="visitor-body"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          <Asset k={asset} size="xl" decorative />
        </motion.span>
      </motion.button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="overlay"
              role="dialog"
              aria-modal="true"
              aria-label={name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="build-card visit-card">
                <div className="visit-head">
                  <Asset k={asset} size="xl" decorative />
                  <div className="bubble">
                    {outcome === null && item && (
                      <>
                        {item.prompt}{" "}
                        <SpeakButton
                          text={item.prompt}
                          lang={item.promptLang}
                        />
                      </>
                    )}
                    {outcome === null && !item && t("home.visitNoQuiz")}
                    {outcome === "paid" && t("home.visitPaid")}
                    {outcome === "correct" && t("home.visitCorrect")}
                    {outcome === "wrong" && t("home.visitWrong")}
                  </div>
                </div>
                {outcome === null && item && plugin && (
                  <PluginBoundary key={`${round}-${item.id}`} onError={next}>
                    <plugin.Component
                      item={item}
                      tier={tier}
                      hintLevel={0}
                      onAnswer={(r) => void onAnswer(r)}
                    />
                  </PluginBoundary>
                )}
                <div className="visit-actions">
                  {outcome !== null && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={next}
                    >
                      {t("home.visitMore")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setOpen(false);
                      setOutcome(null);
                    }}
                  >
                    {t("home.visitBye")}
                  </button>
                </div>
                {outcome === null && item && (
                  <VisitSpeak
                    text={item.prompt}
                    lang={item.promptLang}
                    id={item.id}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function VisitSpeak({
  text,
  lang,
  id,
}: {
  text: string;
  lang: Item["promptLang"];
  id: string;
}) {
  useAutoSpeak(text, lang ?? "vi-VN", id);
  return null;
}
