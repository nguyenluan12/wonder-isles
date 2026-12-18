import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { CompanionSpecies } from "../../core/companion";

/** Thời gian đạn bay từ thú tới Hộ Vệ (ms). Hộ Vệ chỉ phản ứng khi đạn tới. */
export const ATTACK_MS = 520;

/** Màu tia nổ khi trúng, theo loài. */
const GLOW: Record<CompanionSpecies, string> = {
  "rong-lua": "#f97316",
  "cu-meo": "#facc15",
  "rua-bien": "#38bdf8",
  "tho-ngoc": "#fde047",
  "gau-truc": "#4ade80",
  "cao-nho": "#60a5fa",
  "chim-canh-cut": "#e0f2fe",
};

/** Chiêu riêng của mỗi loài: hình viên đạn vẽ trong khung 40×40. */
const SHOT: Record<CompanionSpecies, ReactNode> = {
  "rong-lua": (
    <>
      <defs>
        <radialGradient id="atk-fire" cx="40%" cy="40%" r="60%">
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset="0.45" stopColor="#fb923c" />
          <stop offset="1" stopColor="#dc2626" />
        </radialGradient>
      </defs>
      <path d="M8 26 C2 22 2 14 8 10 C6 16 10 18 12 16 C12 10 18 6 24 6 C34 6 38 16 34 24 C30 32 18 34 8 26 Z" fill="url(#atk-fire)" stroke="#9a3412" strokeWidth={1.5} />
      <circle cx={24} cy={18} r={5} fill="#fef3c7" opacity={0.85} />
    </>
  ),
  "cu-meo": (
    <>
      <path d="M20 3 L24.5 14.5 L37 15 L27 22.5 L30.5 35 L20 28 L9.5 35 L13 22.5 L3 15 L15.5 14.5 Z" fill="#facc15" stroke="#a16207" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M20 10 L20 26" stroke="#fef9c3" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  "rua-bien": (
    <>
      <circle cx={20} cy={20} r={15} fill="#7dd3fc" fillOpacity={0.55} stroke="#0284c7" strokeWidth={2} />
      <ellipse cx={14} cy={13} rx={5} ry={3} fill="#ffffff" transform="rotate(-30 14 13)" />
      <circle cx={27} cy={27} r={2} fill="#ffffff" />
    </>
  ),
  "tho-ngoc": (
    <>
      <path d="M26 4 A16 16 0 1 0 26 36 A12 12 0 1 1 26 4 Z" fill="#fde047" stroke="#ca8a04" strokeWidth={1.6} />
      <circle cx={30} cy={10} r={2} fill="#fef9c3" />
    </>
  ),
  "gau-truc": (
    <>
      <path d="M6 30 C10 16 22 6 36 4 C32 18 22 30 6 30 Z" fill="#4ade80" stroke="#15803d" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M8 29 C16 22 24 14 33 7" stroke="#15803d" strokeWidth={1.4} fill="none" strokeLinecap="round" />
    </>
  ),
  "cao-nho": (
    <>
      <defs>
        <radialGradient id="atk-foxfire" cx="45%" cy="55%" r="60%">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="0.5" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#4f46e5" />
        </radialGradient>
      </defs>
      <path d="M20 36 C10 36 5 28 8 20 C10 14 14 12 14 6 C18 10 19 14 19 17 C22 12 26 9 26 3 C32 10 35 18 33 26 C31 32 26 36 20 36 Z" fill="url(#atk-foxfire)" stroke="#3730a3" strokeWidth={1.5} strokeLinejoin="round" />
    </>
  ),
  "chim-canh-cut": (
    <>
      <circle cx={20} cy={20} r={14} fill="#ffffff" stroke="#7dd3fc" strokeWidth={2.4} />
      <path d="M12 16 Q16 12 20 15 M22 26 Q26 24 28 27 M14 25 L16 24" stroke="#bae6fd" strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </>
  ),
};

type Shot = { dx: number; dy: number; left: number; top: number };

function center(el: Element | null): { x: number; y: number } | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Một lần bắn: viên đạn bay vòng cung từ thú đồng hành (`.prompt-row .companion-body`) tới Hộ Vệ.
 * `blocked`: Hộ Vệ dựng khiên → đạn chạm khiên rồi bật ra. Khi trúng: vòng sáng + tia nổ tại Hộ Vệ.
 */
export function AttackShot({ species, blocked, target }: { species: CompanionSpecies; blocked: boolean; target: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const [shot, setShot] = useState<Shot | null>(null);
  useLayoutEffect(() => {
    const from = center(document.querySelector(".prompt-row .companion-body"));
    const to = center(target.current);
    const a = from ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.7 };
    const b = to ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.2 };
    setShot({ left: a.x, top: a.y, dx: b.x - a.x, dy: b.y - a.y });
  }, [target]);
  const sec = ATTACK_MS / 1000;
  const lift = -Math.max(60, Math.abs(shot?.dy ?? 0) * 0.35);
  return createPortal(
    <div className="attack-layer" data-attack={species} aria-hidden>
      {shot && (
        <>
          <motion.span
            className="attack-shout"
            // giữ nhãn trong màn hình (thú thường đứng sát mép trái)
            style={{ left: Math.min(Math.max(shot.left, 90), window.innerWidth - 90), top: shot.top }}
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: -46, scale: 1 }}
            transition={{ duration: 1 }}
          >
            <span className="attack-shout-text">{t(`play.attack.${species}`)}</span>
          </motion.span>
          {!still && (
            <motion.span
              className="attack-shot"
              style={{ left: shot.left, top: shot.top }}
              initial={{ x: 0, y: 0, scale: 0.4, rotate: 0, opacity: 1 }}
              animate={
                blocked
                  ? { x: [0, shot.dx * 0.5, shot.dx * 0.82, shot.dx * 0.82 - 50], y: [0, lift, shot.dy * 0.82, shot.dy * 0.82 + 70], scale: [0.4, 1.2, 1, 0.6], rotate: [0, 200, 360, 520], opacity: [1, 1, 1, 0] }
                  : { x: [0, shot.dx * 0.5, shot.dx], y: [0, lift, shot.dy], scale: [0.4, 1.25, 1.1], rotate: [0, 220, 400], opacity: [1, 1, 0] }
              }
              transition={{ duration: blocked ? sec * 1.6 : sec, ease: "easeIn", times: blocked ? [0, 0.35, 0.62, 1] : [0, 0.5, 1] }}
            >
              <svg viewBox="0 0 40 40" width="100%" height="100%">
                {SHOT[species]}
              </svg>
            </motion.span>
          )}
          {!blocked && (
            <motion.span
              className="attack-impact"
              style={{ left: shot.left + shot.dx, top: shot.top + shot.dy, ["--glow" as string]: GLOW[species] }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 0, 1.6], opacity: [0, 1, 0] }}
              transition={{ duration: sec + 0.4, times: [0, sec / (sec + 0.4), 1] }}
            />
          )}
        </>
      )}
    </div>,
    document.body,
  );
}
