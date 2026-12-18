import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CHEST_SHELLS, chestState } from "../../core/chest";
import type { Region } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { useActive } from "../hooks";
import { Asset } from "./Asset";

/** Rương giữa đường trên lối đi của vùng: xong chặng giữa thì mở được một lần, luôn +CHEST_SHELLS vỏ sò. */
export function TrailChest({ region, left, top }: { region: Region; left: number; top: number }) {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const open = useGame((s) => s.openRegionChest);
  const [burst, setBurst] = useState(false);
  const state = chestState(region, progress.nodes, profile.ledger);
  const label =
    state === "ready" ? t("region.chestOpen") : state === "opened" ? t("region.chestOpened") : t("region.chestLocked");
  return (
    <div className="trail-chest" style={{ left: `${left}%`, top }}>
      <motion.button
        type="button"
        className={`chest chest-${state}`}
        disabled={state !== "ready"}
        aria-label={label}
        animate={state === "ready" ? { rotate: [0, -8, 8, -6, 0] } : { rotate: 0 }}
        transition={state === "ready" ? { duration: 0.9, repeat: Infinity, repeatDelay: 1.2 } : undefined}
        onClick={async () => {
          if (await open(region.id)) {
            playSfx("coin");
            setBurst(true);
            setTimeout(() => setBurst(false), 1800);
          }
        }}
      >
        <Asset k={state === "opened" ? "shell" : "ui-gift"} size={state === "locked" ? "md" : "lg"} decorative />
      </motion.button>
      <AnimatePresence>
        {burst && (
          <motion.span className="chest-burst" initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -46, opacity: 1, scale: 1.2 }} exit={{ opacity: 0 }}>
            <Asset k="shell" size="sm" decorative />
            {`+${CHEST_SHELLS}`}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
