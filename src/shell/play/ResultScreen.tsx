import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { playSfx } from "../../platform/sfx";
import { Burst } from "../components/Burst";
import { CountUp } from "../components/CountUp";
import { useTranslation } from "react-i18next";
import type { Stars } from "../../core/rewards";
import { Companion } from "../components/Companion";
import { companionOf, useActive } from "../hooks";
import { Asset } from "../components/Asset";
import { ShellFlight } from "../components/ShellFlight";
import { homeItem } from "../../core/home";
import { ripeFruits } from "../../core/tree";
import { EvolutionCinematic } from "../components/EvolutionCinematic";
import { SpeakButton } from "../components/SpeakButton";
import { LighthouseCinematic } from "../components/LighthouseCinematic";

const STAR_STEP = 0.25; // giây giữa hai sao bật ra
const MAX_FLYERS = 8;

type Props = {
  title: string;
  stars: Stars | null;
  lines: string[];
  shells?: number;
  evolved?: boolean;
  /** Tỉ lệ đúng ngay lần đầu (0–1), nếu có. */
  accuracy?: number;
  /** Thời gian chơi (giây), nếu có. */
  seconds?: number;
  /** "Bạn có biết?" — điều thú vị về vùng vừa học. */
  fact?: string | null;
  /** Vùng vừa được chinh phục lần đầu → cảnh phim hải đăng sáng (trước cảnh tiến hóa nếu có). */
  lighthouse?: string;
  onContinue(): void;
};

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

/** Thẻ chỉ số kiểu Duolingo: dải màu tiêu đề + giá trị lớn, bật vào lần lượt. */
function StatCard({ tone, label, value, icon, index, children }: { tone: string; label: string; value: string; icon: string; index: number; children?: ReactNode }) {
  return (
    <motion.div
      role="group"
      aria-label={`${label}: ${value}`}
      className={`stat-card stat-${tone}`}
      initial={{ opacity: 0, y: 24, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.5 + index * 0.18 }}
    >
      <span className="stat-label" aria-hidden>{label}</span>
      <span className="stat-value" aria-hidden>
        <Asset k={icon} size="sm" decorative /> {children ?? value}
      </span>
    </motion.div>
  );
}

export function ResultScreen({ title, stars, lines, shells = 0, evolved = false, accuracy, seconds, fact, lighthouse, onContinue }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    // Mỗi sao bật ra kèm một tiếng "ting" (khớp nhịp hoạt ảnh), rồi mới đến khúc mừng.
    const n = stars ?? 0;
    const ids = Array.from({ length: n }, (_, k) => setTimeout(() => playSfx("ting"), STAR_STEP * (k + 1) * 1000 + 120));
    // Tiến hóa: tiếng "nở" đã có trong cảnh phim, ở đây chỉ khúc mừng sao.
    ids.push(setTimeout(() => playSfx(stars ? "star" : "correct"), n > 0 ? STAR_STEP * (n + 1) * 1000 + 200 : 0));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { profile, progress } = useActive();
  const still = useReducedMotion();
  const flyers = still ? 0 : Math.min(shells, MAX_FLYERS);
  const fromRef = useRef<HTMLDivElement>(null);
  const walletRef = useRef<HTMLSpanElement>(null);
  const [landed, setLanded] = useState(0);
  const [film, setFilm] = useState<"lighthouse" | "evolve" | null>(lighthouse ? "lighthouse" : evolved ? "evolve" : null);
  const me = companionOf(profile, progress);
  const startShells = Math.max(0, profile.shells - shells);
  const shownShells = flyers > 0 ? startShells + Math.round((shells * landed) / flyers) : profile.shells;
  return (
    <main className="screen screen-center result-screen">
      {film === "lighthouse" && lighthouse && (
        <LighthouseCinematic regionId={lighthouse} name={profile.name} onDone={() => setFilm(evolved ? "evolve" : null)} />
      )}
      {film === "evolve" && <EvolutionCinematic species={me.species} stage={me.stage} accessoryAsset={me.accessoryAsset} onDone={() => setFilm(null)} />}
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
      {(stars === 3 || evolved) && <span className="result-rays" aria-hidden />}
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
      <div className="stat-cards">
        {accuracy !== undefined && (
          <StatCard tone="green" index={0} icon="ui-check" label={t("result.accuracy")} value={`${Math.round(accuracy * 100)}%`}>
            <CountUp to={Math.round(accuracy * 100)} delay={0.7} />%
          </StatCard>
        )}
        {seconds !== undefined && <StatCard tone="sky" index={1} icon="ui-clock" label={t("result.time")} value={clock(seconds)} />}
        {shells > 0 && (
          <div ref={fromRef} className="stat-anchor">
            <StatCard tone="gold" index={2} icon="shell" label={t("common.shells")} value={`+${shells}`}>
              +<CountUp to={shells} delay={0.9} />
            </StatCard>
            <span className="sr-only">{t("result.shellsEarned", { count: shells })}</span>
          </div>
        )}
      </div>
      <ul className="result-lines">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {fact && (
        <motion.aside
          role="note"
          aria-label={t("result.factTitle")}
          className="fact-card"
          initial={{ opacity: 0, y: 16, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 16, delay: 1.2 }}
        >
          <span className="fact-head">
            <Asset k="ui-sparkles" size="sm" decorative /> {t("result.factTitle")}
          </span>
          <span className="fact-text">{fact}</span>
          <SpeakButton text={fact} />
        </motion.aside>
      )}
      <HomeNews />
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
        <motion.div
          className="result-hero"
          initial={still ? false : { y: 120, scaleX: 0.8, scaleY: 1.2, opacity: 0 }}
          animate={still ? undefined : { y: [120, -18, 0, 0], scaleX: [0.8, 0.9, 1.18, 1], scaleY: [1.2, 1.1, 0.84, 1], opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.35, times: [0, 0.55, 0.78, 1], ease: "easeOut" }}
        >
          <Companion {...companionOf(profile, progress)} size="lg" mood={stars === 3 ? "dance" : stars === 1 ? "idle" : "cheer"} />
        </motion.div>
      )}
      <button type="button" className="btn btn-primary" onClick={onContinue}>
        {t("common.continue")} ▶
      </button>
    </main>
  );
}

/** Tin từ khu nhà: heo đất còn thiếu bao nhiêu, cây vừa ra quả — nối việc học với ngôi nhà. */
function HomeNews() {
  const { t } = useTranslation();
  const { profile } = useActive();
  const goal = profile.home.goal ? homeItem(profile.home.goal) : undefined;
  const fruits = ripeFruits(profile.ledger).length;
  if (!goal && fruits === 0) return null;
  const missing = goal ? Math.max(0, goal.price - profile.shells) : 0;
  return (
    <div className="home-news">
      {goal && (
        <p className="news-line">
          <Asset k="ui-piggy" size="md" decorative />
          <span>{missing > 0 ? t("home.goalNeed", { count: missing, name: goal.name }) : t("home.goalReady", { name: goal.name })}</span>
        </p>
      )}
      {fruits > 0 && (
        <p className="news-line">
          <Asset k="kt-apple" size="md" decorative />
          <span>{t("result.fruit", { count: fruits })}</span>
        </p>
      )}
    </div>
  );
}
