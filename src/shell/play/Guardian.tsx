import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "react-i18next";
import type { SessionEvent } from "../../core/session";
import { Asset } from "../components/Asset";

type Props = { regionId: string; hp: number; maxHp: number; lastEvent: SessionEvent | null; tick: number };

/** Hộ Vệ: lơ lửng khi chờ, giật lùi + chớp sáng + "−1" khi trúng đòn, dựng khiên khi trẻ trả lời sai, gục khi hết máu. */
export function Guardian({ regionId, hp, maxHp, lastEvent, tick }: Props) {
  const { t } = useTranslation();
  const hit = lastEvent === "boss-hit";
  const defeated = hp === 0;
  // Hộ Vệ là người gác cổng thân thiện: lời thoại theo tình huống, không chê bai.
  const say = defeated
    ? t("play.guardianSay.defeated")
    : hit
      ? t(`play.guardianSay.hit${tick % 3}`)
      : lastEvent === "boss-shield"
        ? t("play.guardianSay.shield")
        : hp === maxHp
          ? t("play.guardianSay.start")
          : null;
  return (
    <div className="guardian">
      <AnimatePresence mode="wait">
        {say && (
          <motion.p
            key={say}
            className="guardian-say"
            aria-live="polite"
            initial={{ opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 400, damping: 22 }}
          >
            {say}
          </motion.p>
        )}
      </AnimatePresence>
      <motion.div
        className="guardian-float"
        animate={defeated ? { y: 30, rotate: 90, opacity: 0.4, scale: 0.8 } : { y: [0, -8, 0] }}
        transition={defeated ? { duration: 0.8 } : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.div
          key={tick}
          className="guardian-body"
          animate={hit ? { x: [0, -18, 14, -6, 0], rotate: [0, -12, 8, 0], scale: [1, 0.88, 1.05, 1] } : lastEvent === "boss-shield" ? { scale: [1, 1.15, 1] } : {}}
          transition={{ duration: 0.5 }}
        >
          <Asset k={`guardian-${regionId}`} size="xxl" />
          <AnimatePresence>
            {hit && (
              <motion.span
                key={`flash-${tick}`}
                className="guardian-flash"
                initial={{ opacity: 0.9, scale: 0.6 }}
                animate={{ opacity: 0, scale: 1.4 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
              />
            )}
          </AnimatePresence>
          {lastEvent === "boss-shield" && (
            <motion.span className="guardian-shield" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring" }}>
              <Asset k="ui-shield" size="lg" decorative />
            </motion.span>
          )}
        </motion.div>
        {hit && (
          <motion.span
            key={`dmg-${tick}`}
            className="hit-number"
            aria-hidden
            initial={{ opacity: 1, y: 0, scale: 0.6 }}
            animate={{ opacity: 0, y: -50, scale: 1.3 }}
            transition={{ duration: 0.9 }}
          >
            −1
          </motion.span>
        )}
      </motion.div>
      <div className="hp" aria-label={t("play.guardianHp", { hp })}>
        {Array.from({ length: maxHp }, (_, i) => (
          <motion.span key={i} animate={i === hp && hit ? { scale: [1, 1.6, 1], rotate: [0, 20, 0] } : {}} transition={{ duration: 0.4 }}>
            <Asset k={i < hp ? "shape-heart" : "ui-heart-empty"} size="sm" decorative />
          </motion.span>
        ))}
      </div>
    </div>
  );
}
