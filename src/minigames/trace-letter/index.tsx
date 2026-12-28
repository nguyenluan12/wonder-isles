import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { HIT_RADIUS, LETTER_BOX, LETTER_STROKES, TRACE_DONE, letterCheckpoints, type Point } from "../../content/letters";
import { TraceLetterPayloadSchema } from "../../content/payloads";
import type { TraceLetterPayload } from "../../content/types";
import { speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { VisualRow } from "../../shell/components/VisualRow";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Một nét coi là đã tô khi ngón tay đi qua chừng này phần điểm mốc của nét. */
const STROKE_DONE = 0.75;
export const TRACE_FINISH_MS = 700;

/**
 * Tô chữ: chữ thường hiện mờ trên khung có dòng kẻ, mỗi nét có chấm xuất phát đánh số. Bé kéo ngón tay
 * theo nét; điểm mốc ngón tay đi qua (trong `HIT_RADIUS`) sáng lên, nét đủ `STROKE_DONE` thì tô màu.
 * Cả chữ đủ `TRACE_DONE` và nét nào cũng đã tô → đọc chữ và chấm đúng. Không có câu trả lời sai: tô chưa đủ thì
 * cứ tô tiếp hoặc "Tô lại". Gợi ý bậc 2 hiện đường chỉ hướng, bậc 3 cho chấm chạy làm mẫu trên nét đang cần tô.
 */
function TraceLetter({ item, hintLevel, onAnswer }: MiniGameProps<TraceLetterPayload>) {
  const { t } = useTranslation();
  const { letter, say } = item.payload;
  const paths = LETTER_STROKES[letter] ?? [];
  const checkpoints = useMemo(() => letterCheckpoints(letter), [letter]);
  const fresh = () => checkpoints.map((s) => s.map(() => false));
  const [hits, setHits] = useState<boolean[][]>(fresh);
  const [trail, setTrail] = useState<Point[][]>([]);
  const [finished, setFinished] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const last = useRef<Point | null>(null);
  /** Nét đang tô trong lần đặt ngón tay này — chỉ nét này được tính, để nét chạm nhau (thân chữ "a") không tô hộ nhau. */
  const active = useRef(-1);
  const answered = useRef(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;

  const strokeDone = hits.map((h) => h.length > 0 && h.filter(Boolean).length / h.length >= STROKE_DONE);
  const total = hits.flat().length;
  const covered = total ? hits.flat().filter(Boolean).length / total : 0;
  const complete = covered >= TRACE_DONE && strokeDone.every(Boolean);
  const nextStroke = strokeDone.findIndex((d) => !d);

  useEffect(() => {
    if (!complete || answered.current) return;
    answered.current = true;
    setFinished(true);
    playSfx("pop");
    speak(say ?? letter, item.payload.lang ?? "vi-VN");
  }, [complete, letter, say, item.payload.lang]);
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => answer.current({ correct: true }), TRACE_FINISH_MS);
    return () => clearTimeout(timer);
  }, [finished]);

  const toBox = (e: PointerEvent<SVGSVGElement>): Point | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * LETTER_BOX.width, y: ((e.clientY - rect.top) / rect.height) * LETTER_BOX.height };
  };

  // Nét chưa tô có điểm mốc gần chỗ đặt ngón tay nhất (ưu tiên nét chưa xong).
  const pickStroke = (p: Point) => {
    let best = -1;
    let bestDist = Infinity;
    checkpoints.forEach((stroke, s) => {
      const left = hits[s]!.filter(Boolean).length / Math.max(1, stroke.length) < STROKE_DONE;
      for (const cp of stroke) {
        const dist = Math.hypot(cp.x - p.x, cp.y - p.y) + (left ? 0 : 1000);
        if (dist < bestDist) {
          bestDist = dist;
          best = s;
        }
      }
    });
    return best;
  };

  // Đánh dấu điểm mốc gần đoạn ngón tay vừa đi (chia nhỏ đoạn để vuốt nhanh không bỏ sót).
  const touch = (from: Point | null, to: Point) => {
    const steps = from ? Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3)) : 1;
    const pts = from ? Array.from({ length: steps }, (_, k) => ({ x: from.x + ((to.x - from.x) * (k + 1)) / steps, y: from.y + ((to.y - from.y) * (k + 1)) / steps })) : [to];
    setHits((prev) => {
      let changed = false;
      const next = prev.map((stroke, s) =>
        stroke.map((hit, c) => {
          if (hit || s !== active.current) return hit;
          const cp = checkpoints[s]![c]!;
          const near = pts.some((p) => Math.hypot(p.x - cp.x, p.y - cp.y) <= HIT_RADIUS);
          if (near) changed = true;
          return near;
        }),
      );
      return changed ? next : prev;
    });
  };

  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (finished) return;
    const p = toBox(e);
    if (!p) return;
    svgRef.current?.setPointerCapture?.(e.pointerId);
    last.current = p;
    active.current = pickStroke(p);
    setTrail((tr) => [...tr, [p]]);
    touch(null, p);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!last.current || finished) return;
    const p = toBox(e);
    if (!p) return;
    touch(last.current, p);
    last.current = p;
    setTrail((tr) => (tr.length ? [...tr.slice(0, -1), [...tr.at(-1)!, p]] : [[p]]));
  };
  const up = () => {
    last.current = null;
  };

  const restart = () => {
    setHits(fresh());
    setTrail([]);
    last.current = null;
  };

  return (
    <div className="minigame trace-letter">
      {item.payload.visuals && (
        <div className="trace-things">
          <VisualRow visuals={item.payload.visuals} />
        </div>
      )}
      <svg
        ref={svgRef}
        className="trace-pad"
        data-finished={finished ? "true" : undefined}
        viewBox={`0 0 ${LETTER_BOX.width} ${LETTER_BOX.height}`}
        role="img"
        aria-label={t("minigame.traceLetter", { letter })}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        <line className="trace-rule trace-rule-faint" x1="4" x2="96" y1="20" y2="20" />
        <line className="trace-rule trace-rule-mid" x1="4" x2="96" y1="60" y2="60" />
        <line className="trace-rule" x1="4" x2="96" y1="110" y2="110" />
        <line className="trace-rule trace-rule-faint" x1="4" x2="96" y1="138" y2="138" />
        {paths.map((d, s) => (
          <path key={`bg${s}`} className="trace-stroke-bg" d={d} />
        ))}
        {paths.map((d, s) => (
          <path key={`fill${s}`} className="trace-stroke" data-stroke-done={strokeDone[s] ? "true" : undefined} d={d} />
        ))}
        {hintLevel >= 2 && paths.map((d, s) => (strokeDone[s] ? null : <path key={`way${s}`} className="trace-way" d={d} />))}
        {trail.map((seg, k) =>
          seg.length > 1 ? (
            <polyline key={`ink${k}`} className="trace-ink" points={seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} />
          ) : null,
        )}
        {checkpoints.map((stroke, s) =>
          stroke.map((cp, c) => <circle key={`cp${s}-${c}`} className="trace-cp" data-cp="true" data-stroke={s} data-hit={hits[s]?.[c] ? "true" : undefined} cx={cp.x} cy={cp.y} r={1.6} />),
        )}
        {/* Vẽ ngược để chấm số nhỏ nằm trên khi hai nét bắt đầu cùng chỗ (số 5, chữ p). */}
        {[...checkpoints.entries()].reverse().map(([s, stroke]) =>
          stroke.length && !strokeDone[s] ? (
            <g key={`start${s}`} className="trace-start" aria-label={t("minigame.traceStart", { n: s + 1 })}>
              <circle cx={stroke[0]!.x} cy={stroke[0]!.y} r={5.5} />
              <text x={stroke[0]!.x} y={stroke[0]!.y + 2.2} textAnchor="middle">
                {s + 1}
              </text>
            </g>
          ) : null,
        )}
        {hintLevel >= 3 && nextStroke >= 0 && (
          <circle className="trace-demo" data-hint="true" r={4.5}>
            <animateMotion dur="1.8s" repeatCount="indefinite" path={paths[nextStroke]} />
          </circle>
        )}
      </svg>
      <div className="trace-letter-tools">
        <button type="button" className="btn btn-ghost" disabled={finished || trail.length === 0} onClick={restart}>
          {t("minigame.traceAgain")}
        </button>
      </div>
    </div>
  );
}

export const traceLetterPlugin: MiniGamePlugin<TraceLetterPayload> = {
  type: "trace-letter",
  payloadSchema: TraceLetterPayloadSchema,
  Component: TraceLetter,
};
