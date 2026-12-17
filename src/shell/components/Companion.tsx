import { motion } from "motion/react";
import { assetEmoji } from "../../assets/theme";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";

const FORMS: Record<CompanionSpecies, [string, string, string]> = {
  "rong-lua": ["🦎", "🐲", "🐉"],
  "cu-meo": ["🐣", "🐥", "🦉"],
  "rua-bien": ["🐢", "🐢", "🐢"],
};

export const SPECIES_NAMES: Record<CompanionSpecies, string> = {
  "rong-lua": "Rồng Lửa",
  "cu-meo": "Cú Mèo",
  "rua-bien": "Rùa Biển",
};

export function companionEmoji(species: CompanionSpecies, stage: CompanionStage): string {
  return FORMS[species][stage - 1];
}

type Props = {
  species: CompanionSpecies;
  stage: CompanionStage;
  accessoryAsset?: string | null;
  message?: string | null;
  sleeping?: boolean;
  size?: "md" | "lg";
};

export function Companion({ species, stage, accessoryAsset, message, sleeping, size = "md" }: Props) {
  return (
    <div className={`companion companion-${size} companion-stage-${stage}`}>
      <motion.div
        className="companion-body"
        animate={sleeping ? { rotate: -10 } : { y: [0, -6, 0] }}
        transition={sleeping ? { duration: 0.5 } : { repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
      >
        <span role="img" aria-label={SPECIES_NAMES[species]} className="companion-emoji">
          {companionEmoji(species, stage)}
        </span>
        {accessoryAsset && <span className="companion-accessory">{assetEmoji(accessoryAsset)}</span>}
        {stage === 3 && <span className="companion-sparkle">✨</span>}
        {sleeping && <span className="companion-zzz">💤</span>}
      </motion.div>
      {message && (
        <div className="bubble" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
