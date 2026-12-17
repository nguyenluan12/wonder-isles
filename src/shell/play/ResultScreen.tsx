import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../../platform/sfx";
import { Burst } from "../components/Burst";
import { CountUp } from "../components/CountUp";
import { useTranslation } from "react-i18next";
import type { Stars } from "../../core/rewards";
import { Companion } from "../components/Companion";
import { companionOf, useActive } from "../hooks";
import { Asset } from "../components/Asset";
import { ShellFlight } from "../components/ShellFlight";

const STAR_STEP = 0.25; // giây giữa hai sao bật ra
const MAX_FLYERS = 8;

type Props = { title: string; stars: Stars | null; lines: string[]; shells?: number; evolved?: boolean; onContinue(): void };

export function ResultScreen({ title, stars, lines, shells = 0, evolved = false, onContinue }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    // Mỗi sao bật ra kèm một tiếng "ting" (khớp nhịp hoạt ảnh), rồi mới đến khúc mừng.
    const n = stars ?? 0;
    const ids = Array.from({ length: n }, (_, k) => setTimeout(() => playSfx("ting"), STAR_STEP * (k + 1) * 1000 + 120));
    ids.push(setTimeout(() => playSfx(evolved ? "hatch" : stars ? "star" : "correct"), n > 0 ? STAR_STEP * (n + 1) * 1000 + 200 : 0));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { profile, progress } = useActive();
  const still = useReducedMotion();
  const flyers = still ? 0 : Math.min(shells, MAX_FLYERS);
  const fromRef = useRef<HTMLParagraphElement>(null);
  const walletRef = useRef<HTMLSpanElement>(null);
  const [landed, setLanded] = useState(0);
  const startShells = Math.max(0, profile.shells - shells);
  const shownShells = flyers > 0 ? startShells + Math.round((shells * landed) / flyers) : profile.shells;
  return (
    <main className="screen screen-center result-screen">
      {(evolved || (stars ?? 0) >= 2 || stars === null) && <Burst trigger="result" mode="rain" count={evolved ? 60 : 40} spread={260} />}
      <span ref={walletRef} className={`counter result-wallet ${landed > 0 ? "wallet-bump" : ""}`} key={landed} aria-label={`${t("common.shells")}: ${profile.shells}`}>
        <Asset k="shell" size="sm" decorative /> <span aria-hidden>{shownShells}</span>
      </span>
      <ShellFlight
        count={flyers}
        from={fromRef}
        to={walletRef}
        delay={STAR_STEP * ((stars ?? 0) + 1) + 0.5}
        onLand={() => {
          playSfx("coin");
          setLanded((n) => Math.min(flyers, n + 1));
        }}
      />
      <h1>{title}</h1>
      {stars !== null && (
        <div className="result-stars" aria-label={`${stars} ${t("common.stars")}`}>
          {[1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className={i <= stars ? "star-on" : "star-off"}
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: STAR_STEP * i, type: "spring" }}
            >
              <Asset k="star" size="xxl" decorative />
            </motion.span>
          ))}
        </div>
      )}
      {shells > 0 && (
        <motion.p ref={fromRef} className="result-shells" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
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
          <Companion {...companionOf(profile, progress)} size="lg" mood="dance" />
        </motion.div>
      ) : (
        <Companion {...companionOf(profile, progress)} size="lg" mood={stars === 3 ? "dance" : stars === 1 ? "idle" : "cheer"} />
      )}
      <button type="button" className="btn btn-primary" onClick={onContinue}>
        {t("common.continue")} ▶
      </button>
    </main>
  );
}
