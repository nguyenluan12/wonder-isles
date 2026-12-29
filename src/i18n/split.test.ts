import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";
const SRC = join(__dirname, "..");
// Đọc từ đĩa: i18next gộp gói người lớn thẳng vào đối tượng JSON đã import (test setup nạp cả hai).
const vi = JSON.parse(readFileSync(join(__dirname, "vi.json"), "utf8")) as Record<string, unknown>;
const adult = JSON.parse(readFileSync(join(__dirname, "vi.adult.json"), "utf8")) as Record<string, unknown>;

function resolve(from: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null;
  const base = normalize(join(dirname(from), spec));
  for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) if (existsSync(base + ext)) return base + ext;
  return null;
}

/** Các file mà phần trẻ em tới được từ App mà không qua khu người lớn (ParentScreen nạp `vi.adult.json`). */
function childFiles(): string[] {
  const seen = new Set<string>();
  const stack = [join(SRC, "App.tsx"), join(SRC, "main.tsx")];
  while (stack.length) {
    const f = stack.pop()!;
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    for (const m of readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
      const r = resolve(f, m[1]!);
      if (r && !r.endsWith("ParentScreen.tsx")) stack.push(r);
    }
  }
  return [...seen];
}

const has = (tree: unknown, key: string) => {
  const parts = key.split(".");
  const last = parts.pop()!;
  let cur = tree as Record<string, unknown> | undefined;
  for (const p of parts) cur = cur?.[p] as Record<string, unknown> | undefined;
  return !!cur && (last in cur || `${last}_one` in cur || `${last}_other` in cur);
};

describe("i18n split", () => {
  it("every string a child's screen asks for is in the bundle loaded at start, not only in the grown-ups' one", () => {
    const files = childFiles();
    expect(files.length).toBeGreaterThan(100);
    const missing = files.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/\bt\(\s*"([a-zA-Z0-9_]+\.[a-zA-Z0-9_.-]+)"/g)].map((m) => m[1]!).filter((k) => !has(vi, k)).map((k) => `${f.replace(SRC, "")}: ${k}`),
    );
    expect(missing).toEqual([]);
  });

  it("the two bundles share no top-level section", () => {
    expect(Object.keys(adult).filter((k) => k in vi)).toEqual([]);
  });
});
