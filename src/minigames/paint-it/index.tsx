import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PaintItPayloadSchema } from "../../content/payloads";
import type { PaintItPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm tranh đã tô đúng trước khi chấm. */
export const PAINT_MS = 800;

type Color = PaintItPayload["palette"][number];
/** Màu tô thật trên màn (nền thẻ đồ vật và chấm trong bảng màu). */
const SWATCH: Record<Color, string> = {
  red: "#ef4444",
  yellow: "#facc15",
  blue: "#3b82f6",
  green: "#22c55e",
  orange: "#f97316",
  purple: "#a855f7",
  pink: "#f472b6",
  brown: "#92400e",
  black: "#1f2937",
  white: "#ffffff",
};

type Shape = NonNullable<PaintItPayload["objects"][number]["shape"]>;
/** Hình vẽ trong khung 100 × 100. */
const SHAPE_PATH: Record<Shape, React.ReactElement> = {
  circle: <circle cx="50" cy="50" r="40" />,
  square: <rect x="12" y="12" width="76" height="76" rx="4" />,
  rect: <rect x="4" y="26" width="92" height="48" rx="4" />,
  triangle: <polygon points="50,8 94,88 6,88" strokeLinejoin="round" />,
  star: <polygon points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38" strokeLinejoin="round" />,
  heart: <path d="M50 88 C20 66 4 50 4 30 C4 16 15 6 28 6 C38 6 46 12 50 20 C54 12 62 6 72 6 C85 6 96 16 96 30 C96 50 80 66 50 88 Z" />,
};

function ShapeArt({ shape, fill }: { shape: Shape; fill: string }) {
  const el = SHAPE_PATH[shape];
  return (
    <svg className="pt-shape" data-shape={shape} viewBox="0 0 100 100" aria-hidden="true">
      {{ ...el, props: { ...(el.props as object), className: "pt-fill", fill, stroke: "#1e293b", strokeWidth: 4 } }}
    </svg>
  );
}

/**
 * Tô màu theo lời: bảng màu (chọn một) và các thẻ đồ vật. Chạm thẻ → tô màu đang chọn; chạm lại bằng đúng màu đó → bỏ màu.
 * "Xong": mọi thẻ khớp `targets` (null = để trống) → đúng sau `PAINT_MS`, sai → `paint.color` (giữ nguyên để sửa).
 * Gợi ý bậc 3 sáng thẻ đầu tiên cần sửa. `data-next="i:màu"` (màu rỗng = bỏ màu) cho E2E.
 */
function PaintIt({ item, hintLevel, onAnswer }: MiniGameProps<PaintItPayload>) {
  const { t } = useTranslation();
  const { objects, palette, targets, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const [painted, setPainted] = useState<(Color | null)[]>(() => objects.map(() => null));
  const [brush, setBrush] = useState<Color>(palette[0]!);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), PAINT_MS);
    return () => clearTimeout(id);
  }, [done]);

  const wrong = painted.findIndex((c, i) => c !== targets[i]);
  const colorName = (c: Color) => t(`minigame.paint_${c}${en}`);
  const paint = (i: number) => {
    if (done) return;
    playSfx("pop");
    setPainted((p) => p.map((c, j) => (j === i ? (c === brush ? null : brush) : c)));
  };
  const check = () => {
    if (done) return;
    if (wrong < 0) setDone(true);
    else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "paint.color" });
    }
  };

  return (
    <div className="minigame paint-it" data-done={done ? "true" : undefined} data-next={wrong >= 0 ? `${wrong}:${targets[wrong] ?? ""}` : ""}>
      <div className="pt-palette" role="group" aria-label={t(`minigame.paintPalette${en}`)}>
        {palette.map((c) => (
          <button
            key={c}
            type="button"
            className="pt-color"
            data-color={c}
            aria-label={colorName(c)}
            aria-pressed={brush === c}
            disabled={done}
            style={{ background: SWATCH[c] }}
            onClick={() => setBrush(c)}
          />
        ))}
      </div>
      <div className="pt-things" role="group" aria-label={t(`minigame.paintThings${en}`)}>
        {objects.map((o, i) => {
          const c = painted[i];
          const tint = c && !o.shape ? { background: SWATCH[c], borderColor: c === "white" ? "#64748b" : SWATCH[c] } : undefined;
          return (
            <button
              key={i}
              type="button"
              className="pt-thing"
              aria-label={c ? t(`minigame.paintPainted${en}`, { name: o.name, color: colorName(c).toLocaleLowerCase(en ? "en" : "vi") }) : o.name}
              data-painted={c ?? undefined}
              data-hint={hintLevel >= 3 && !done && i === wrong ? "true" : undefined}
              disabled={done}
              style={tint}
              onClick={() => paint(i)}
            >
              {o.shape ? (
                <ShapeArt shape={o.shape} fill={c ? SWATCH[c] : "#ffffff"} />
              ) : (
                <>
                  <Asset k={o.asset!} size="lg" decorative />
                  <span className="pt-name">{o.name}</span>
                </>
              )}
              {c && <span className="pt-badge" aria-hidden="true" style={{ background: SWATCH[c] }} />}
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const paintItPlugin: MiniGamePlugin<PaintItPayload> = {
  type: "paint-it",
  payloadSchema: PaintItPayloadSchema,
  Component: PaintIt,
};
