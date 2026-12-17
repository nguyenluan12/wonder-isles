import { motion } from "motion/react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Asset } from "../Asset";
import { getSubjects, regionStatus, regionsForTier, useActive } from "../../hooks";

/** Nhìn qua kính thiên văn: mỗi đảo và các hải đăng bé đã thắp sáng (đài quan sát — spec 3.3). */
export function Stargaze({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const islands = getSubjects()
    .map((s) => ({ subject: s, regions: regionsForTier(s, profile.tier) }))
    .filter((x) => x.regions.length > 0);
  const lit = islands.reduce((n, x) => n + x.regions.filter((r) => regionStatus(r, progress).conquered).length, 0);
  return createPortal(
    <motion.div className="overlay stargaze" role="dialog" aria-modal="true" aria-label={t("home.stargazeTitle")} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="stargaze-card">
        <h2>
          <Asset k="hi-kinh-thien-van" size="md" decorative /> {t("home.stargazeTitle")}
        </h2>
        <p>{lit > 0 ? t("home.stargazeLit", { count: lit }) : t("home.stargazeNone")}</p>
        <ul className="stargaze-islands">
          {islands.map(({ subject, regions }) => (
            <li key={subject.id} style={{ ["--island" as string]: subject.island.color }}>
              <span className="sg-name">{subject.island.name}</span>
              <span className="sg-lights">
                {regions.map((r) => {
                  const on = regionStatus(r, progress).conquered;
                  return (
                    <span key={r.id} className={on ? "sg-light on" : "sg-light"} aria-label={`${r.name}: ${on ? t("home.stargazeOn") : t("home.stargazeOff")}`}>
                      <Asset k={on ? "lighthouse" : "fog"} size="md" decorative />
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}
