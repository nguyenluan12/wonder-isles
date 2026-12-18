import { ART } from "../../assets/art.generated";
import { CUSTOM_ART } from "../../assets/custom-art";
import { assetDef } from "../../assets/theme";

type Size = "sm" | "md" | "lg" | "xl" | "xxl";

/**
 * Hình theo khóa theme pack. Có SVG (Fluent Emoji, sinh bởi `npm run art`) thì vẽ SVG — đồng nhất trên mọi máy;
 * không có thì dùng emoji. SVG được sinh lúc build từ gói tin cậy, nên chèn trực tiếp là an toàn.
 */
export function Asset({ k, size = "md", className = "", decorative = false }: { k: string; size?: Size; className?: string; decorative?: boolean }) {
  const def = assetDef(k);
  const svg = CUSTOM_ART[k] ?? ART[k];
  const a11y = decorative ? { "aria-hidden": true as const } : { role: "img", "aria-label": def.label };
  const cls = `asset asset-${size} ${def.faded ? "asset-faded" : ""} ${className}`;
  // data-asset: CSS chỉnh riêng vài nhóm hình cần to hơn (vd. mặt đồng hồ phải đọc được kim).
  return svg ? (
    <span {...a11y} className={cls} data-asset={k} dangerouslySetInnerHTML={{ __html: svg }} />
  ) : (
    <span {...a11y} className={cls} data-asset={k}>
      {def.emoji}
    </span>
  );
}
