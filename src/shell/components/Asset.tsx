import { assetDef } from "../../assets/theme";

export function Asset({ k, size = "md", className = "" }: { k: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const def = assetDef(k);
  return (
    <span role="img" aria-label={def.label} className={`asset asset-${size} ${def.faded ? "asset-faded" : ""} ${className}`}>
      {def.emoji}
    </span>
  );
}
