import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ShapeBuildPayloadSchema, shapeKey } from "../../content/payloads";
import type { ShapeBuildPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm bức hình đã ghép xong trước khi chấm đúng. */
export const BUILD_FINISH_MS = 900;

type Shape = { shape: string; w: number; h: number; rot?: number };

/** Một hình cơ bản trong hộp (x, y, w, h), xoay `rot` độ quanh tâm. */
export function ShapeSvg({ shape, x, y, w, h, rot, ...rest }: Shape & { x: number; y: number } & React.SVGProps<SVGElement>) {
  const transform = rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined;
  const props = { transform, ...rest } as React.SVGProps<SVGElement>;
  if (shape === "circle") return <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2} {...(props as React.SVGProps<SVGEllipseElement>)} />;
  if (shape === "triangle") return <polygon points={`${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}`} {...(props as React.SVGProps<SVGPolygonElement>)} />;
  if (shape === "semicircle") return <path d={`M${x} ${y} A ${w / 2} ${h} 0 0 0 ${x + w} ${y} Z`} {...(props as React.SVGProps<SVGPathElement>)} />;
  return <rect x={x} y={y} width={w} height={h} rx={3} {...(props as React.SVGProps<SVGRectElement>)} />;
}

/** Hộp bao của một hình sau khi xoay (chỉ xoay bội 90° thì đổi chiều). */
const box = (p: Shape) => (Math.abs((p.rot ?? 0) % 180) === 90 ? { w: p.h, h: p.w } : { w: p.w, h: p.h });

/**
 * Ghép hình: bức hình gồm các chỗ trống (hình mờ). Bé chạm một mảnh trong khay rồi chạm chỗ của nó; mảnh vừa (cùng hình,
 * cùng cỡ, cùng góc xoay) thì đặt vào. Chạm chỗ không vừa → `shapes.build` (vẫn chơi tiếp); đủ mọi chỗ → đúng.
 * Mảnh cùng hình khác cỡ có tên "to / vừa / nhỏ". Gợi ý bậc 2 bỏ mảnh thừa; bậc 3 làm sáng một mảnh và chỗ của nó.
 */
function ShapeBuild({ item, hintLevel, onAnswer }: MiniGameProps<ShapeBuildPayload>) {
  const { t } = useTranslation();
  const { name, slots, extras } = item.payload;
  const pieces = useMemo(
    () =>
      shuffle(mulberry32(hashString(item.id)), [
        ...slots.map((s) => ({ id: `s:${s.id}`, extra: false, shape: s.shape, w: s.w, h: s.h, rot: s.rot, color: s.color })),
        ...(extras ?? []).map((e, i) => ({ id: `x:${i}`, extra: true, ...e })),
      ]),
    [item.id, slots, extras],
  );
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [shaking, setShaking] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), BUILD_FINISH_MS);
    return () => clearTimeout(id);
  }, [done]);

  const used = new Set(Object.values(placed));
  const tray = pieces.filter((p) => !used.has(p.id) && !(hintLevel >= 2 && p.extra));
  const sizeWord = (p: Shape) => {
    const areas = [...new Set(pieces.filter((q) => q.shape === p.shape).map((q) => q.w * q.h))].sort((a, b) => a - b);
    if (areas.length < 2) return "";
    const i = areas.indexOf(p.w * p.h);
    return ` ${t(i === areas.length - 1 ? "minigame.size_big" : i === 0 ? "minigame.size_small" : "minigame.size_mid")}`;
  };
  const pieceName = (p: Shape) => `${t(`minigame.shape_${p.shape}`)}${sizeWord(p)}`;
  const empty = slots.filter((s) => !placed[s.id]);
  const sel = pieces.find((p) => p.id === selected);
  // Gợi ý bậc 3: chỗ cho mảnh đang chọn (hoặc chỗ trống đầu tiên) và một mảnh vừa chỗ đó.
  const hintSlot = hintLevel >= 3 && !done ? (sel ? empty.find((s) => shapeKey(s) === shapeKey(sel)) : empty[0]) : undefined;
  const hintPiece = hintSlot ? (sel && shapeKey(sel) === shapeKey(hintSlot) ? sel : tray.find((p) => shapeKey(p) === shapeKey(hintSlot))) : undefined;

  const pickPiece = (id: string) => {
    if (done) return;
    playSfx("tap");
    setSelected((s) => (s === id ? null : id));
  };
  const tapSlot = (slotId: string) => {
    if (done || !sel) return;
    const slot = slots.find((s) => s.id === slotId)!;
    if (shapeKey(slot) !== shapeKey(sel)) {
      setShaking(slotId);
      setTimeout(() => setShaking((s) => (s === slotId ? null : s)), 400);
      onAnswer({ correct: false, errorTag: "shapes.build" });
      return;
    }
    playSfx("pop");
    const next = { ...placed, [slotId]: sel.id };
    setPlaced(next);
    setSelected(null);
    if (Object.keys(next).length === slots.length) {
      playSfx("star");
      setDone(true);
    }
  };

  return (
    <div className="minigame shape-build" data-solved={done ? "true" : undefined}>
      <svg className="sb-stage" viewBox="0 0 200 200" role="group" aria-label={t("minigame.buildPicture", { name })}>
        {slots.map((s, i) => {
          const piece = pieces.find((p) => p.id === placed[s.id]);
          if (piece) return <ShapeSvg key={s.id} {...s} className="sb-placed" fill={piece.color} />;
          return (
            <g
              key={s.id}
              role="button"
              tabIndex={0}
              aria-label={t("minigame.buildSlot", { n: i + 1 })}
              className={`sb-slot${hintSlot === s ? " hint-glow" : ""}`}
              data-key={shapeKey(s)}
              data-hint={hintSlot === s ? "true" : undefined}
              data-shaking={shaking === s.id ? "true" : undefined}
              onClick={() => tapSlot(s.id)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                tapSlot(s.id);
              }}
            >
              <ShapeSvg {...s} />
            </g>
          );
        })}
      </svg>
      {done && (
        <p className="lab-result" role="status">
          {t("minigame.buildDone", { name })}
        </p>
      )}
      <div className="sb-tray" role="group" aria-label={t("minigame.buildTray")}>
        {tray.map((p) => {
          const b = box(p);
          const lit = hintPiece === p;
          return (
            <button
              key={p.id}
              type="button"
              className={`sb-piece${lit ? " hint-glow" : ""}`}
              aria-label={pieceName(p)}
              aria-pressed={selected === p.id}
              data-key={shapeKey(p)}
              data-hint={lit ? "true" : undefined}
              disabled={done}
              onClick={() => pickPiece(p.id)}
            >
              <svg viewBox={`-4 -4 ${b.w + 8} ${b.h + 8}`} width={Math.max(30, (b.w + 8) * 0.5)} height={Math.max(30, (b.h + 8) * 0.5)} aria-hidden="true">
                <ShapeSvg shape={p.shape} x={(b.w - p.w) / 2} y={(b.h - p.h) / 2} w={p.w} h={p.h} rot={p.rot} fill={p.color} className="sb-piece-art" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const shapeBuildPlugin: MiniGamePlugin<ShapeBuildPayload> = {
  type: "shape-build",
  payloadSchema: ShapeBuildPayloadSchema,
  Component: ShapeBuild,
};
