import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";
import { playSfx } from "../../platform/sfx";
import { Asset } from "./Asset";
import { accessoryOf, SPECIES_NAMES } from "./Companion";
import { CompanionArt } from "./CompanionArt";

/**
 * Cảnh tiến hóa kiểu phim hoạt hình: màn tối, tia sáng xoay; bóng trắng của thú nhấp nháy giữa dáng cũ
 * và dáng mới, nhanh dần; chớp trắng; thú mới hiện ra đủ màu, nhảy múa. Giảm chuyển động → hiện ngay.
 */
const FLASHES = [420, 360, 300, 250, 200, 160, 130, 110, 90, 80];
export const EVOLVE_FLASH_MS = FLASHES.reduce((a, b) => a + b, 0);

type Props = {
  species: CompanionSpecies;
  /** Giai đoạn mới (giai đoạn cũ = mới − 1). */
  stage: CompanionStage;
  accessoryAsset?: string | null;
  onDone(): void;
};

export function EvolutionCinematic({ species, stage, accessoryAsset, onDone }: Props) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const from = Math.max(1, stage - 1) as CompanionStage;
  const [phase, setPhase] = useState<"flash" | "reveal">(still ? "reveal" : "flash");
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    if (still) {
      playSfx("hatch");
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    FLASHES.forEach((ms, i) => {
      at += ms;
      timers.push(
        setTimeout(() => {
          setShowNew(i % 2 === 0);
          playSfx("pop");
        }, at),
      );
    });
    timers.push(
      setTimeout(() => {
        setPhase("reveal");
        playSfx("hatch");
      }, at + 250),
    );
    return () => timers.forEach(clearTimeout);
  }, [still]);

  const accessory = accessoryOf(accessoryAsset);
  const name = SPECIES_NAMES[species];
  return createPortal(
    <div className="evolve-film" role="dialog" aria-modal="true" aria-label={t("evolve.title")} data-phase={phase}>
      <div className="evolve-rays" aria-hidden />
      {phase === "flash" ? (
        <div className="evolve-stage evolve-silhouette" aria-hidden>
          <span className={showNew ? "evolve-hidden" : ""}>
            <CompanionArt species={species} stage={from} mood="idle" />
          </span>
          <span className={showNew ? "" : "evolve-hidden"}>
            <CompanionArt species={species} stage={stage} mood="idle" />
          </span>
        </div>
      ) : (
        <>
          <span className="evolve-whiteout" aria-hidden />
          <motion.div
            className="evolve-stage"
            initial={{ scale: 0.4, y: 30 }}
            animate={{ scale: [0.4, 1.25, 0.95, 1], y: 0 }}
            transition={{ duration: 0.9, times: [0, 0.45, 0.75, 1] }}
          >
            <CompanionArt species={species} stage={stage} mood="dance" accessory={accessory} />
            <span className="evolve-sparkles" aria-hidden>
              <Asset k="ui-sparkles" size="lg" decorative />
              <Asset k="sky-star" size="md" decorative />
              <Asset k="ui-sparkles" size="lg" decorative />
            </span>
          </motion.div>
          <motion.p className="evolve-text" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            {t("evolve.grown", { name })}
          </motion.p>
          <motion.button
            type="button"
            className="btn btn-primary"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9 }}
            onClick={onDone}
          >
            {t("home.great")}
          </motion.button>
        </>
      )}
    </div>,
    document.body,
  );
}
