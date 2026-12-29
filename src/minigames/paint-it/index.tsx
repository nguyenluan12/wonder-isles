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
          return (
            <button
              key={i}
              type="button"
              className="pt-thing"
              aria-label={c ? t(`minigame.paintPainted${en}`, { name: o.name, color: colorName(c).toLocaleLowerCase(en ? "en" : "vi") }) : o.name}
              data-painted={c ?? undefined}
              data-hint={hintLevel >= 3 && !done && i === wrong ? "true" : undefined}
              disabled={done}
              style={c ? { background: SWATCH[c], borderColor: c === "white" ? "#64748b" : SWATCH[c] } : undefined}
              onClick={() => paint(i)}
            >
              <Asset k={o.asset} size="lg" decorative />
              <span className="pt-name">{o.name}</span>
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
