import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../../platform/sfx";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";
import { Asset } from "./Asset";
import type { Slot } from "./character/parts";
import { CompanionArt, type Mood } from "./CompanionArt";

export type { Mood };

export const SPECIES_NAMES: Record<CompanionSpecies, string> = {
  "rong-lua": "Rồng Lửa",
  "cu-meo": "Cú Mèo",
  "rua-bien": "Rùa Biển",
  "tho-ngoc": "Thỏ Ngọc",
  "gau-truc": "Gấu Trúc",
  "cao-nho": "Cáo Nhỏ",
  "chim-canh-cut": "Chim Cánh Cụt",
};

/** Vị trí đeo phụ kiện trên nhân vật. */
const ACCESSORY_SLOT: Record<string, Slot> = {
  "acc-sunglasses": "eyes",
  "acc-scarf": "neck",
};

/** Phụ kiện đang đeo → tham số `accessory` của CompanionArt. */
export function accessoryOf(asset: string | null | undefined): { asset: string; slot: Slot } | null {
  return asset ? { asset, slot: ACCESSORY_SLOT[asset] ?? "head" } : null;
}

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
  // Chạm vào thú: giật mình rồi cười khúc khích (chỉ khi đang thức).
  const [poke, setPoke] = useState<Mood | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const onPoke = () => {
    if (sleeping) return;
    playSfx("giggle");
    timers.current.forEach(clearTimeout);
    setPoke("wow");
    timers.current = [setTimeout(() => setPoke("cheer"), 380), setTimeout(() => setPoke(null), 1500)];
  };
  const effective: Mood = sleeping ? "sleep" : (poke ?? mood);
  const accessory = accessoryOf(accessoryAsset);
  return (
    <div className={`companion companion-${size}`}>
      <div className="companion-body" role="img" aria-label={SPECIES_NAMES[species]} data-stage={stage} onPointerDown={onPoke}>
        <CompanionArt species={species} stage={stage} mood={effective} accessory={accessory} />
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
