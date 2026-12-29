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
}o

// Nhiều khóa dùng chung một emoji → mỗi SVG chỉ ghi một lần (gzip không nén được bản lặp cách xa nhau quá 32 KB).
const svgs: string[] = [];
const index = new Map<string, number>();
const keys: Record<string, number> = {};
for (const [key, svg] of Object.entries(out)) {
  if (!index.has(svg)) index.set(svg, svgs.push(svg) - 1);
  keys[key] = index.get(svg)!;
}
writeFileSync(
  new URL("../src/assets/art.generated.ts", import.meta.url),
  `// Sinh bởi scripts/build-art.ts — đừng sửa tay. Hình: Fluent Emoji Flat (MIT) © Microsoft.\n` +
    `const SVG: string[] = [\n  ${svgs.map((v) => JSON.stringify(v)).join(",\n  ")},\n];\n` +
    `const KEY: Record<string, number> = ${JSON.stringify(keys)};\n` +
    `export const ART: Record<string, string> = Object.fromEntries(Object.entries(KEY).map(([k, i]) => [k, SVG[i]]));\n`,
);
console.log(`art: ${Object.keys(out).length} SVG, missing ${missing.length}: ${missing.join(", ")}`);
