import { assetDef, guardianKey } from "../../assets/theme";
import { Asset } from "./Asset";
import { GuardianArt, hasGuardianArt, type GuardianMood } from "./character/guardians";

type Size = "sm" | "md" | "lg" | "xl" | "xxl";

/** Hộ Vệ của một vùng: bản vẽ tay có biểu cảm nếu có, không thì hình emoji trong theme. */
export function GuardianFace({ regionId, size = "xxl", mood = "idle", decorative = false }: { regionId: string; size?: Size; mood?: GuardianMood; decorative?: boolean }) {
  const key = guardianKey(regionId);
  if (!hasGuardianArt(regionId)) return <Asset k={key} size={size} decorative={decorative} />;
  const a11y = decorative ? { "aria-hidden": true as const } : { role: "img", "aria-label": assetDef(key).label };
  return (
    <span {...a11y} className={`asset asset-${size} guardian-face`}>
      <GuardianArt regionId={regionId} mood={mood} />
    </span>
  );
}
