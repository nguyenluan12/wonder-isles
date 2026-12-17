import { motion } from "motion/react";
import { useEffect } from "react";
import { playSfx } from "../../platform/sfx";
import { Burst } from "../components/Burst";
import { CountUp } from "../components/CountUp";
import { useTranslation } from "react-i18next";
import type { Stars } from "../../core/rewards";
import { Companion } from "../components/Companion";
import { companionOf, useActive } from "../hooks";
import { Asset } from "../components/Asset";

type Props = { title: string; stars: Stars | null; lines: string[]; shells?: number; evolved?: boolean; onContinue(): void };

export function ResultScreen({ title, stars, lines, shells = 0, evolved = false, onContinue }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    playSfx(evolved ? "hatch" : stars ? "star" : "correct");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { profile, progress } = useActive();
  return (
    <main className="screen screen-center result-screen">
      {(evolved || (stars ?? 0) >= 2 || stars === null) && <Burst trigger="result" mode="rain" count={evolved ? 60 : 40} spread={260} />}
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
              <Asset k="star" size="xxl" decorative />
            </motion.span>
          ))}
        </div>
      )}
      {shells > 0 && (
        <motion.p className="result-shells" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Asset k="shell" size="lg" decorative /> +<CountUp to={shells} /> <span>{t("common.shells").toLowerCase()}</span>
          <span className="sr-only">{t("result.shellsEarned", { count: shells })}</span>
        </motion.p>
      )}
      <ul className="result-lines">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {evolved ? (
        <motion.div
          className="evolution"
          data-testid="evolution"
          initial={{ scale: 0.3, rotate: -30, opacity: 0 }}
          animate={{ scale: [0.3, 1.3, 1], rotate: [-30, 10, 0], opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.6 }}
        >
          <span className="evolution-sparkles" aria-hidden>
            <Asset k="ui-sparkles" size="lg" decorative /><Asset k="sky-star" size="lg" decorative /><Asset k="ui-sparkles" size="lg" decorative />
          </span>
          <Companion {...companionOf(profile, progress)} size="lg" mood="cheer" />
        </motion.div>
      ) : (
        <Companion {...companionOf(profile, progress)} size="lg" mood={stars === 1 ? "idle" : "cheer"} />
      )}
      <button type="button" className="btn btn-primary" onClick={onContinue}>
        {t("common.continue")} ▶
      </button>
    </main>
  );
}
