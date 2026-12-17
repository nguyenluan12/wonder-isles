import { useId, useRef } from "react";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";
import "./character/character.css";
import { AccessoryArt, Defs, type Mood, type Slot } from "./character/parts";
import { ANCHORS, PALETTES, SPECIES_ART } from "./character/species";
import { useCharacterLife } from "./character/useCharacterLife";

export type { Mood };
export { MOODS } from "./character/parts";

/** Giai đoạn càng lớn thì nhân vật càng to: thu nhỏ bằng cách "lùi máy quay" (viewBox), đáy luôn chạm đất. */
const STAGE_SCALE: Record<CompanionStage, number> = { 1: 0.8, 2: 0.9, 3: 1 };

function viewBox(stage: CompanionStage) {
  const s = STAGE_SCALE[stage];
  const size = 120 / s;
  return `${(60 - size / 2).toFixed(2)} ${(120 - size).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`;
}

type Props = {
  species: CompanionSpecies;
  stage: CompanionStage;
  mood?: Mood;
  className?: string;
  accessory?: { asset: string; slot: Slot } | null;
};

/**
 * Thú đồng hành vẽ bằng SVG theo phong cách hoạt hình: viền đậm, khối có gradient, mắt bóng.
 * Chuyển động bằng CSS theo `data-mood` (xem character/character.css); con ngươi nhìn theo ngón tay.
 */
export function CompanionArt({ species, stage, mood = "idle", className = "", accessory = null }: Props) {
  const id = `c${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = useRef<SVGSVGElement>(null);
  useCharacterLife(ref, mood);
  const Art = SPECIES_ART[species];
  const p = PALETTES[species];
  const acc = accessory ? { [accessory.slot]: <AccessoryArt asset={accessory.asset} slot={accessory.slot} at={ANCHORS[species][accessory.slot]} /> } : {};
  return (
    <svg
      ref={ref}
      viewBox={viewBox(stage)}
      className={`companion-art char ${className}`}
      data-species={species}
      data-stage={stage}
      data-mood={mood}
      aria-hidden="true"
    >
      <Defs id={id} p={p} />
      <ellipse className="char-shadow" cx={60} cy={113} rx={28} ry={4.5} fill="#0f172a29" />
      <Art id={id} p={p} stage={stage} mood={mood} acc={acc} />
    </svg>
  );
}
