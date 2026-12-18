import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { assetDef, guardianKey } from "../../assets/theme";
import { findRegion } from "../../content/registry";
import { playSfx } from "../../platform/sfx";
import { GuardianFace } from "./GuardianFace";

/** Nhịp cảnh: tối (sương mù) → đèn bật, chùm sáng quét, sương tan → Hộ Vệ tới làm bạn. */
export const LIGHT_ON_MS = 1100;
export const FRIEND_MS = 2700;

/**
 * Cảnh phim lần đầu chinh phục một vùng: ngọn hải đăng tối giữa sương mù bật sáng, chùm sáng quét,
 * sương bay đi; Hộ Vệ vui vẻ vẫy tay cảm ơn và thành bạn. Giảm chuyển động → hiện ngay đoạn cuối.
 */
export function LighthouseCinematic({ regionId, name, onDone }: { regionId: string; name: string; onDone(): void }) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const [phase, setPhase] = useState<"dark" | "light" | "friend">(still ? "friend" : "dark");

  useEffect(() => {
    if (still) {
      playSfx("star");
      return;
    }
    const a = setTimeout(() => {
      setPhase("light");
      playSfx("ting");
    }, LIGHT_ON_MS);
    const b = setTimeout(() => {
      setPhase("friend");
      playSfx("star");
    }, FRIEND_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [still]);

  const region = findRegion(regionId)?.region;
  const guardian = assetDef(guardianKey(regionId)).label;
  return createPortal(
    <div className="lh-film" role="dialog" aria-modal="true" aria-label={t("lighthouse.title")} data-phase={phase}>
      <div className="lh-sky" aria-hidden>
        <span className="lh-beam" />
        <svg className="lh-tower" viewBox="0 0 80 160">
          <path d="M24 150 L30 52 L50 52 L56 150 Z" fill="#f8fafc" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M28 120 L52 120 L54 140 L26 140 Z M29.5 84 L50.5 84 L51.6 102 L28.4 102 Z" fill="#ef4444" />
          <rect x="26" y="40" width="28" height="14" rx="3" fill="#334155" stroke="#1e293b" strokeWidth="3" />
          <circle className="lh-lamp" cx="40" cy="30" r="11" stroke="#1e293b" strokeWidth="3" />
          <path d="M26 22 Q40 4 54 22 Z" fill="#ef4444" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M8 152 Q40 140 72 152 L72 160 L8 160 Z" fill="#a16207" />
        </svg>
        {[12, 30, 62, 80, 46].map((x, i) => (
          <span key={x} className="lh-fog" style={{ left: `${x}%`, top: `${48 + (i % 3) * 12}%`, ["--dx" as string]: x < 50 ? "-60vw" : "60vw" }} />
        ))}
      </div>
      {phase === "friend" && (
        <>
          <motion.div className="lh-guardian" initial={{ y: 80, scale: 0.5, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
            <GuardianFace regionId={regionId} size="xxl" mood="happy" decorative />
          </motion.div>
          <motion.p className="lh-text" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            {t("lighthouse.thanks", { guardian, name, region: region?.name ?? "" })}
          </motion.p>
          <motion.button type="button" className="btn btn-primary" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 }} onClick={onDone}>
            {t("home.great")}
          </motion.button>
        </>
      )}
    </div>,
    document.body,
  );
}
