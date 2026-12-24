import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";
import { speak } from "../../platform/audio";
import { Companion } from "./Companion";

/** Mỗi lần hít vào / thở ra dài chừng này (4 giây — nhịp thở chậm hợp với trẻ). */
export const BREATH_PHASE_MS = 4000;
/** Số nhịp hít–thở mỗi lượt. */
export const BREATH_CYCLES = 3;

type Props = {
  species: CompanionSpecies;
  stage: CompanionStage;
  accessoryAsset: string | null;
  petName: string;
  onClose(): void;
};

/**
 * "Thở cùng thú": thú phồng lên khi hít vào, xẹp xuống khi thở ra, có giọng đọc từng nhịp.
 * Xong 3 nhịp thì hỏi bé đã dễ chịu chưa (thở thêm hoặc kết thúc). Dừng được bất cứ lúc nào; không điểm, không thưởng.
 */
export function BreathingBreak({ species, stage, accessoryAsset, petName, onClose }: Props) {
  const { t } = useTranslation();
  const [round, setRound] = useState(0);
  const [step, setStep] = useState(0);
  const done = step >= BREATH_CYCLES * 2;
  const phase = step % 2 === 0 ? "in" : "out";

  useEffect(() => {
    if (done) {
      speak(t("breath.ask"), "vi-VN");
      return;
    }
    speak(t(phase === "in" ? "breath.in" : "breath.out"), "vi-VN");
    const timer = setTimeout(() => setStep((s) => s + 1), BREATH_PHASE_MS);
    return () => clearTimeout(timer);
  }, [step, round, done, phase, t]);

  return (
    <div className="overlay" role="presentation">
      <div className="breath-card" role="dialog" aria-modal="true" aria-label={t("breath.title", { name: petName })}>
        <h2>{t("breath.title", { name: petName })}</h2>
        <div className="breath-stage" data-phase={done ? "rest" : phase}>
          <motion.span
            className="breath-ring"
            aria-hidden="true"
            animate={{ scale: done ? 1 : phase === "in" ? 1.35 : 0.85 }}
            transition={{ duration: done ? 0.4 : BREATH_PHASE_MS / 1000, ease: "easeInOut" }}
          />
          <motion.span
            className="breath-pet"
            animate={{ scale: done ? 1 : phase === "in" ? 1.18 : 0.92 }}
            transition={{ duration: done ? 0.4 : BREATH_PHASE_MS / 1000, ease: "easeInOut" }}
          >
            <Companion species={species} stage={stage} accessoryAsset={accessoryAsset} size="lg" mood={done ? "cheer" : "idle"} />
          </motion.span>
        </div>
        {done ? (
          <>
            <p className="breath-say">{t("breath.ask")}</p>
            <div className="breath-actions">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                {t("breath.better")}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setRound((r) => r + 1);
                  setStep(0);
                }}
              >
                {t("breath.again")}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="breath-say" aria-live="polite">
              {t(phase === "in" ? "breath.in" : "breath.out")}
            </p>
            <p className="breath-count">{t("breath.count", { n: Math.floor(step / 2) + 1, total: BREATH_CYCLES })}</p>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t("breath.stop")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

type OfferProps = Omit<Props, "onClose"> & { onBreathe(): void; onSkip(): void };

/** Thú hỏi han khi bé gặp khó: thở cùng nhau một chút hoặc chơi tiếp. Không ép, không nhắc lại trong cùng lượt. */
export function CalmOffer({ species, stage, accessoryAsset, petName, onBreathe, onSkip }: OfferProps) {
  const { t } = useTranslation();
  useEffect(() => speak(t("breath.offer", { name: petName }), "vi-VN"), [t, petName]);
  return (
    <div className="overlay" role="presentation">
      <div className="breath-card calm-offer" role="dialog" aria-modal="true" aria-label={t("breath.offer", { name: petName })}>
        <Companion species={species} stage={stage} accessoryAsset={accessoryAsset} size="lg" mood="wave" />
        <p className="breath-ask">{t("breath.offer", { name: petName })}</p>
        <div className="breath-actions">
          <button type="button" className="btn btn-primary" onClick={onBreathe}>
            {t("breath.open", { name: petName })}
          </button>
          <button type="button" className="btn" onClick={onSkip}>
            {t("breath.carryOn")}
          </button>
        </div>
      </div>
    </div>
  );
}
