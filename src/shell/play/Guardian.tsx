import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import type { SessionEvent } from "../../core/session";
import { Asset } from "../components/Asset";

export function Guardian({ regionId, hp, maxHp, lastEvent, tick }: { regionId: string; hp: number; maxHp: number; lastEvent: SessionEvent | null; tick: number }) {
  const { t } = useTranslation();
  return (
    <div className="guardian">
      <motion.div
        key={tick}
        className="guardian-body"
        animate={lastEvent === "boss-hit" ? { x: [0, -14, 14, -8, 0] } : lastEvent === "boss-shield" ? { scale: [1, 1.15, 1] } : {}}
        transition={{ duration: 0.45 }}
      >
        <Asset k={`guardian-${regionId}`} size="xl" />
        {lastEvent === "boss-shield" && <span className="guardian-shield"><Asset k="ui-shield" size="lg" decorative /></span>}
      </motion.div>
      <div className="hp" aria-label={t("play.guardianHp", { hp })}>
        {Array.from({ length: maxHp }, (_, i) => (
          <Asset key={i} k={i < hp ? "shape-heart" : "ui-heart-empty"} size="sm" decorative />
        ))}
      </div>
    </div>
  );
}
