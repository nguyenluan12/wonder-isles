/**
 * Sinh src/assets/art.generated.ts: mỗi khóa trong THEME → SVG Fluent Emoji Flat (MIT, © Microsoft)
 * tương ứng với emoji của khóa đó. Chạy lại sau khi thêm khóa vào theme: `npm run art`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { THEME } from "../src/assets/theme.ts";

const require = createRequire(import.meta.url);
const chars: Record<string, string> = require("@iconify-json/fluent-emoji-flat/chars.json");
const set = JSON.parse(readFileSync(require.resolve("@iconify-json/fluent-emoji-flat/icons.json"), "utf8")) as {
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number; left?: number; top?: number }>;
  aliases?: Record<string, { parent: string }>;
};

const codepoints = (emoji: string) =>
  [...emoji]
    .map((c) => c.codePointAt(0)!.toString(16))
    .filter((cp) => cp !== "fe0f")
    .join("-");

function svgFor(name: string): string | null {
  const icon = set.icons[name] ?? (set.aliases?.[name] ? set.icons[set.aliases[name].parent] : undefined);
  if (!icon) return null;
  const w = icon.width ?? set.width ?? 32;
  const h = icon.height ?? set.height ?? 32;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${w} ${h}" aria-hidden="true">${icon.body}</svg>`;
}

const out: Record<string, string> = {};
const missing: string[] = [];
for (const [key, def] of Object.entries(THEME)) {
  const name = chars[codepoints(def.emoji)];
  const svg = name ? svgFor(name) : null;
  if (svg) out[key] = svg;
  else missing.push(`${key} (${def.emoji})`);
}

writeFileSync(
  new URL("../src/assets/art.generated.ts", import.meta.url),
  `// Sinh bởi scripts/build-art.ts — đừng sửa tay. Hình: Fluent Emoji Flat (MIT) © Microsoft.\nexport const ART: Record<string, string> = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n  "')};\n`,
);
console.log(`art: ${Object.keys(out).length} SVG, missing ${missing.length}: ${missing.join(", ")}`);
