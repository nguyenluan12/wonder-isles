import { AnimatePresence, motion } from "motion/react";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";
import { Asset } from "./Asset";
import { CompanionArt, type Mood } from "./CompanionArt";

export type { Mood };

export const SPECIES_NAMES: Record<CompanionSpecies, string> = {
  "rong-lua": "Rồng Lửa",
  "cu-meo": "Cú Mèo",
  "rua-bien": "Rùa Biển",
};

/** Vị trí đeo phụ kiện trên nhân vật. */
const ACCESSORY_SLOT: Record<string, "head" | "eyes" | "neck"> = {
  "acc-sunglasses": "eyes",
  "acc-scarf": "neck",
};

type Props = {
  species: CompanionSpecies;
  stage: CompanionStage;
  accessoryAsset?: string | null;
  message?: string | null;
  sleeping?: boolean;
  mood?: Mood;
  size?: "sm" | "md" | "lg";
};

export function Companion({ species, stage, accessoryAsset, message, sleeping, mood = "idle", size = "md" }: Props) {
  const effective: Mood = sleeping ? "sleep" : mood;
  return (
    <div className={`companion companion-${size}`}>
      <div className="companion-body" role="img" aria-label={SPECIES_NAMES[species]} data-stage={stage}>
        <CompanionArt species={species} stage={stage} mood={effective} />
        {accessoryAsset && (
          <span className={`companion-accessory acc-${ACCESSORY_SLOT[accessoryAsset] ?? "head"}`} data-accessory={accessoryAsset}>
            <Asset k={accessoryAsset} size="md" decorative />
          </span>
        )}
        {stage === 3 && !sleeping && (
          <motion.span
            className="companion-sparkle"
            animate={{ rotate: [0, 20, -10, 0], scale: [1, 1.2, 0.9, 1] }}
            transition={{ duration: 2.4, repeat: Infinity }}
          >
            <Asset k="ui-sparkles" size="sm" decorative />
          </motion.span>
        )}
        {sleeping && (
          <span className="companion-zzz" aria-hidden>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 0, x: 0 }}
                animate={{ opacity: [0, 1, 0], y: -28, x: 10 }}
                transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity }}
              >
                Z
              </motion.span>
            ))}
          </span>
        )}
      </div>
      <AnimatePresence mode="wait">
        {message && (
          <motion.div
            key={message}
            className="bubble"
            role="status"
            initial={{ opacity: 0, scale: 0.8, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
