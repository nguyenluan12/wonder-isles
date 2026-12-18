import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { CompanionSpecies } from "../../core/companion";
import type { SessionEvent } from "../../core/session";
import { Asset } from "../components/Asset";
import { GuardianFace } from "../components/GuardianFace";
import type { GuardianMood } from "../components/character/guardians";
import { playSfx } from "../../platform/sfx";
import { ATTACK_MS, AttackShot } from "./attacks";

type Props = {
  regionId: string;
  hp: number;
  maxHp: number;
  lastEvent: SessionEvent | null;
  tick: number;
  /** Loài thú đồng hành: có thì thú bắn chiêu riêng, Hộ Vệ chỉ phản ứng khi đạn tới. */
  attacker?: CompanionSpecies;
};

const isAttack = (e: SessionEvent | null) => e === "boss-hit" || e === "boss-shield";

/** Chữ tượng thanh kiểu truyện tranh khi trúng đòn. */
const COMIC = ["BÙM!", "BỐP!", "CHÍU!", "ẦM!"];

/** Rung màn chơi nhẹ khi trúng đòn (bỏ qua nếu máy bật giảm chuyển động hoặc không hỗ trợ). */
function shake(el: Element | null) {
  if (!el || typeof el.animate !== "function") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  el.animate([{ transform: "translate(0,0)" }, { transform: "translate(-6px,3px)" }, { transform: "translate(5px,-3px)" }, { transform: "translate(-3px,2px)" }, { transform: "translate(0,0)" }], { duration: 320, easing: "ease-out" });
}

/** Hộ Vệ: lơ lửng khi chờ, giật lùi + chớp sáng + "−1" khi trúng đòn, dựng khiên khi trẻ trả lời sai, gục khi hết máu. */
export function Guardian({ regionId, hp: liveHp, maxHp, lastEvent: liveEvent, tick: liveTick, attacker }: Props) {
  const { t } = useTranslation();
  const bodyRef = useRef<HTMLDivElement>(null);
  // Trạng thái "đã trúng": khi có thú tấn công, chỉ cập nhật sau khi đạn bay tới.
  const [landed, setLanded] = useState({ hp: liveHp, event: liveEvent, tick: liveTick });
  const flying = attacker && isAttack(liveEvent) && landed.tick !== liveTick;
  useEffect(() => {
    const next = { hp: liveHp, event: liveEvent, tick: liveTick };
    if (!attacker || !isAttack(liveEvent)) {
      setLanded(next);
      return;
    }
    const timer = setTimeout(() => setLanded(next), ATTACK_MS);
    return () => clearTimeout(timer);
  }, [attacker, liveHp, liveEvent, liveTick]);
  const { hp, event: lastEvent, tick } = landed;
  const hit = lastEvent === "boss-hit";
  const defeated = hp === 0;
  // Biểu cảm theo thời gian sau mỗi lần trúng: nhăn mặt → choáng → bình thường; thua: choáng → cười vẫy tay.
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    setBeat(0);
    const a = setTimeout(() => setBeat(1), 700);
    const b = setTimeout(() => setBeat(2), 1700);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [tick]);
  const face: GuardianMood = defeated
    ? beat < 2 ? "dizzy" : "happy"
    : hit
      ? beat === 0 ? "hurt" : beat === 1 ? "dizzy" : "idle"
      : lastEvent === "boss-shield"
        ? "proud"
        : "idle";
  // Lúc đạn tới: tiếng + rung màn hình (chỉ khi có thú tấn công — tránh kêu hai lần ở chế độ cũ).
  const rootRef = useRef<HTMLDivElement>(null);
  const firstLanding = useRef(true);
  useEffect(() => {
    if (firstLanding.current) {
      firstLanding.current = false;
      return;
    }
    if (!attacker || !isAttack(lastEvent)) return;
    if (lastEvent === "boss-hit") {
      playSfx(hp === 0 ? "poof" : "boing");
      shake(rootRef.current?.closest(".play-body") ?? null);
    } else playSfx("pop");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);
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
    <div className="guardian" ref={rootRef}>
      {attacker && isAttack(liveEvent) && (flying || landed.tick === liveTick) && (
        <AttackShot key={liveTick} species={attacker} blocked={liveEvent === "boss-shield"} target={bodyRef} />
      )}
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
        animate={defeated ? { y: 16, rotate: [0, -14, 10, -6, 0], scale: 0.88 } : { y: [0, -8, 0] }}
        transition={defeated ? { duration: 1 } : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.div
          key={tick}
          ref={bodyRef}
          className="guardian-body"
          // Trúng đòn: bẹp ra (nén) → bật cao (giãn) → chao vài nhịp (chuyển động theo sau).
          animate={
            hit
              ? { x: [0, -10, 8, -4, 0], rotate: [0, -10, 7, -3, 0], scaleX: [1, 1.28, 0.88, 1.06, 1], scaleY: [1, 0.72, 1.14, 0.96, 1] }
              : lastEvent === "boss-shield"
                ? { scale: [1, 1.15, 1] }
                : {}
          }
          transition={{ duration: 0.6 }}
          style={{ transformOrigin: "50% 100%" }}
        >
          <GuardianFace regionId={regionId} size="xxl" mood={face} />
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
        {(hit || defeated) && (
          <span key={`dizzy-${tick}`} className={`dizzy ${defeated ? "dizzy-stay" : ""}`} aria-hidden>
            <span>★</span>
            <span>★</span>
            <span>★</span>
          </span>
        )}
        {hit && (
          <motion.span
            key={`comic-${tick}`}
            className="comic-word"
            aria-hidden
            initial={{ opacity: 0, scale: 0.2, rotate: -20 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.2, 1.35, 1, 1.05], rotate: [-20, -8, -10, -10] }}
            transition={{ duration: 0.9, times: [0, 0.25, 0.7, 1] }}
          >
            {COMIC[tick % COMIC.length]}
          </motion.span>
        )}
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
