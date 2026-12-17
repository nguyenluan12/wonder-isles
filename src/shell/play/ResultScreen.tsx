import { motion } from "motion/react";
import { useEffect } from "react";
import { playSfx } from "../../platform/sfx";
import { useTranslation } from "react-i18next";
import type { Stars } from "../../core/rewards";
import { Companion } from "../components/Companion";
import { companionOf, useActive } from "../hooks";

type Props = { title: string; stars: Stars | null; lines: string[]; onContinue(): void };

export function ResultScreen({ title, stars, lines, onContinue }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    playSfx(stars ? "star" : "correct");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { profile, progress } = useActive();
  return (
    <main className="screen screen-center result-screen">
      <h1>{title}</h1>
      {stars !== null && (
        <div className="result-stars" aria-label={`${stars} ${t("common.stars")}`}>
          {[1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className={i <= stars ? "star-on" : "star-off"}
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.25 * i, type: "spring" }}
            >
              ★
            </motion.span>
          ))}
        </div>
      )}
      <ul className="result-lines">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <Companion {...companionOf(profile, progress)} size="lg" />
      <button type="button" className="btn btn-primary" onClick={onContinue}>
        {t("common.continue")} ▶
      </button>
    </main>
  );
}
