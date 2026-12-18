/**
 * Bốn loài thú đồng hành bổ sung (khung 120×120, mặt đất y≈111), cùng cấu trúc lớp với species.tsx:
 *   char-body ⊃ đuôi, tai, thân, chân, tay, char-head ⊃ mặt.
 * Giai đoạn 2–3 thêm chi tiết (sao, trăng, lá tre, đuôi lửa, mào vàng).
 */
import type { ReactNode } from "react";
import type { CompanionStage } from "../../../core/companion";
import { Brows, Cheeks, Eye, mirror, Mouth, paint, Shine, Tear, ThinkDots, type Mood, type Palette } from "./parts";
import type { SpeciesProps } from "./species";

const S = 2.4;

function Face({ id, p, mood, eyes, r, mouth, cheeks, extra }: {
  id: string; p: Palette; mood: Mood; eyes: [number, number, number]; r: number;
  mouth?: [number, number]; cheeks: [number, number, number]; extra?: ReactNode;
}) {
  const [x1, x2, y] = eyes;
  return (
    <>
      <Cheeks id={id} x1={cheeks[0]} x2={cheeks[1]} y={cheeks[2]} />
      <Eye id={id} p={p} cx={x1} cy={y} r={r} mood={mood} />
      <Eye id={id} p={p} cx={x2} cy={y} r={r} mood={mood} />
      <Brows p={p} x1={x1} x2={x2} y={y} r={r} mood={mood} />
      {mouth && <Mouth p={p} x={mouth[0]} y={mouth[1]} mood={mood} />}
      {extra}
      {mood === "sad" && <Tear x={x1 - r * 0.7} y={y + r} />}
      {mood === "think" && <ThinkDots x={x2 + r + 8} y={y - r - 4} />}
    </>
  );
}

const PEAR = "M60 66 C77 66 85 82 84 96 C83 107 73 111 60 111 C47 111 37 107 36 96 C35 82 43 66 60 66 Z";

function Star({ x, y, r, fill, stroke }: { x: number; y: number; r: number; fill: string; stroke: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={1} strokeLinejoin="round" />;
}

// ---------- Thỏ Ngọc ----------
const BUNNY_EAR = "M47 33 C39 23 37 8 42 4 C48 0 54 14 55 30 Z";
const BUNNY_EAR_IN = "M47.5 28 C43 21 42 11 44.5 8 C47.5 7 51 17 52 28 Z";
const BUNNY_ARM = "M42 78 C36 82 34 90 37 94 C40 96 43 93 44 89 C45 85 46 82 48 80 Z";

export function Bunny({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  return (
    <g className="char-body">
      <g className="char-tail">
        <circle cx={85} cy={100} r={8} fill="#ffffff" stroke={p.line} strokeWidth={2} />
      </g>
      <path d={PEAR} fill={u("body")} stroke={p.line} strokeWidth={S} />
      <ellipse cx={60} cy={94} rx={14} ry={13} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.5} />
      {stage === 3 && <path d="M64 86 A9 9 0 1 0 64 102 A7 7 0 1 1 64 86 Z" fill="#fde047" stroke="#ca8a04" strokeWidth={1.2} />}
      {[46, 74].map((x) => (
        <ellipse key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} cx={x} cy={109} rx={11} ry={5} fill={u("body")} stroke={p.line} strokeWidth={S} />
      ))}
      {acc.neck}
      <g className="char-head">
        <g className="char-ear-l">
          <path d={BUNNY_EAR} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
          <path d={BUNNY_EAR_IN} fill={u("accent")} />
          {stage === 3 && <Star x={43} y={6} r={4} fill="#fde047" stroke="#ca8a04" />}
        </g>
        <g className="char-ear-r">
          <path d={mirror(BUNNY_EAR)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
          <path d={mirror(BUNNY_EAR_IN)} fill={u("accent")} />
          {stage === 3 && <Star x={77} y={6} r={4} fill="#fde047" stroke="#ca8a04" />}
        </g>
        <ellipse cx={60} cy={48} rx={27} ry={24} fill={u("body")} stroke={p.line} strokeWidth={S} />
        <Shine x={48} y={33} />
        {stage >= 2 && <Star x={60} y={31} r={5} fill="#fde047" stroke="#ca8a04" />}
        <ellipse cx={60} cy={59} rx={10} ry={7} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.2} />
        <path d="M57 54.5 L63 54.5 L60 58 Z" fill={p.accentLine} stroke={p.line} strokeWidth={1} strokeLinejoin="round" />
        <Face id={id} p={p} mood={mood} eyes={[49, 71, 45]} r={stage === 1 ? 8.4 : 7.8} mouth={[60, 60]} cheeks={[39, 81, 55]} />
        {acc.eyes}
        {acc.head}
      </g>
      <g className="char-arm-l">
        <path d={BUNNY_ARM} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(BUNNY_ARM)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
    </g>
  );
}

// ---------- Gấu Trúc ----------
const PANDA_ARM = "M40 72 C31 78 29 90 33 96 C37 99 42 96 43 91 C44 86 46 81 49 78 Z";
const BAMBOO_LEAF = "M60 21 C56 13 50 9 43 9 C47 14 52 18 60 21 Z";

export function Panda({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  return (
    <g className="char-body">
      <g className="char-tail">
        <circle cx={84} cy={101} r={5.5} fill={u("extra")} stroke={p.line} strokeWidth={1.8} />
      </g>
      <path d={PEAR} fill={u("body")} stroke={p.line} strokeWidth={S} />
      <ellipse cx={60} cy={93} rx={15} ry={13} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.3} />
      {stage === 3 && <path d="M60 99 C52 93 52 87 56 86 C58 86 60 88 60 90 C60 88 62 86 64 86 C68 87 68 93 60 99 Z" fill="#fb7185" stroke="#be123c" strokeWidth={1.2} />}
      {[46, 74].map((x) => (
        <ellipse key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} cx={x} cy={108} rx={10.5} ry={7} fill={u("extra")} stroke={p.line} strokeWidth={S} />
      ))}
      {acc.neck}
      <g className="char-head">
        <g className="char-ear-l">
          <circle cx={39} cy={27} r={9.5} fill={u("extra")} stroke={p.line} strokeWidth={S} />
        </g>
        <g className="char-ear-r">
          <circle cx={81} cy={27} r={9.5} fill={u("extra")} stroke={p.line} strokeWidth={S} />
        </g>
        <ellipse cx={60} cy={46} rx={30} ry={25} fill={u("body")} stroke={p.line} strokeWidth={S} />
        <Shine x={46} y={30} />
        {stage >= 2 && (
          <g fill={u("accent")} stroke={p.accentLine} strokeWidth={1.3} strokeLinejoin="round">
            <path d={BAMBOO_LEAF} />
            <path d={mirror(BAMBOO_LEAF)} />
            {stage === 3 && <path d="M60 21 C57 13 58 6 60 2 C62 6 63 13 60 21 Z" />}
          </g>
        )}
        <g fill={u("extra")}>
          <ellipse cx={48} cy={46} rx={8.5} ry={10.5} transform="rotate(28 48 46)" />
          <ellipse cx={72} cy={46} rx={8.5} ry={10.5} transform="rotate(-28 72 46)" />
        </g>
        <ellipse cx={60} cy={55} rx={3.6} ry={2.6} fill={p.line} />
        <Face id={id} p={p} mood={mood} eyes={[48, 72, 45]} r={stage === 1 ? 7 : 6.6} mouth={[60, 58]} cheeks={[37, 83, 56]} />
        {acc.eyes}
        {acc.head}
      </g>
      <g className="char-arm-l">
        <path d={PANDA_ARM} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(PANDA_ARM)} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
    </g>
  );
}

// ---------- Cáo Nhỏ ----------
const FOX_EAR = "M40 36 L35 9 L57 26 Z";
const FOX_EAR_IN = "M42 31 L39.5 16 L51 26 Z";
const FOX_TAIL = "M78 96 C94 100 108 88 105 72 C103 63 96 58 91 61 C96 69 94 80 86 86 C82 89 80 91 77 92 Z";
const FOX_TAIL_TIP = "M105 72 C103 63 96 58 91 61 C93 66 98 71 105 72 Z";
const FOX_ARM = "M42 78 C35 82 33 90 36 95 C39 97 43 94 44 90 C45 86 46 82 48 80 Z";

function FoxTail({ id, p, angle }: { id: string; p: Palette; angle: number }) {
  const u = paint(id);
  return (
    <g transform={`rotate(${angle} 78 94)`}>
      <path d={FOX_TAIL} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      <path d={FOX_TAIL_TIP} fill="#ffffff" stroke={p.line} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

export function Fox({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  return (
    <g className="char-body">
      <g className="char-tail">
        {stage === 3 && <FoxTail id={id} p={p} angle={-28} />}
        {stage === 3 && <FoxTail id={id} p={p} angle={22} />}
        <FoxTail id={id} p={p} angle={0} />
      </g>
      <path d={PEAR} fill={u("body")} stroke={p.line} strokeWidth={S} />
      <path d="M60 70 C69 70 74 82 73 94 C72 103 67 107 60 107 C53 107 48 103 47 94 C46 82 51 70 60 70 Z" fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.4} />
      {[46, 74].map((x) => (
        <ellipse key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} cx={x} cy={109} rx={9.5} ry={5.5} fill={u("extra")} stroke={p.line} strokeWidth={S} />
      ))}
      {acc.neck}
      <g className="char-head">
        <g className="char-ear-l">
          <path d={FOX_EAR} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
          <path d={FOX_EAR_IN} fill={u("extra")} />
        </g>
        <g className="char-ear-r">
          <path d={mirror(FOX_EAR)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
          <path d={mirror(FOX_EAR_IN)} fill={u("extra")} />
        </g>
        <path d="M60 23 C78 23 88 33 90 45 C92 56 80 66 60 66 C40 66 28 56 30 45 C32 33 42 23 60 23 Z" fill={u("body")} stroke={p.line} strokeWidth={S} />
        <Shine x={47} y={30} />
        <path d="M33 49 C40 61 52 65 60 63 C68 65 80 61 87 49 C79 55 70 55 60 53 C50 55 41 55 33 49 Z" fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.2} strokeLinejoin="round" />
        {stage >= 2 && <path d="M60 25 C56 30 56 34 60 38 C64 34 64 30 60 25 Z" fill={u("accent")} stroke={p.accentLine} strokeWidth={1.2} />}
        <ellipse cx={60} cy={54} rx={3.4} ry={2.6} fill={p.line} />
        <Face id={id} p={p} mood={mood} eyes={[48, 72, 43]} r={stage === 1 ? 7.8 : 7.3} mouth={[60, 57]} cheeks={[38, 82, 52]} />
        {acc.eyes}
        {acc.head}
      </g>
      <g className="char-arm-l">
        <path d={FOX_ARM} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(FOX_ARM)} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
    </g>
  );
}

// ---------- Chim Cánh Cụt ----------
const PENGUIN_FLIPPER = "M32 62 C22 70 18 85 22 95 C27 93 33 85 35 74 Z";
const PENGUIN_CREST: Record<CompanionStage, string | null> = {
  1: null,
  2: "M44 37 C38 32 33 31 29 33 C34 34 38 37 41 41 Z",
  3: "M45 37 C37 30 30 27 24 30 C31 31 36 35 40 41 Z",
};

function PenguinBeak({ p, id, mood }: { p: Palette; id: string; mood: Mood }) {
  const u = paint(id);
  const open = mood === "cheer" || mood === "dance" || mood === "wave" || mood === "wow" || mood === "talk" || mood === "cast";
  return (
    <g className={`char-beak ${mood === "talk" ? "char-beak-talk" : ""}`} data-open={open || undefined}>
      {open && <path className="char-beak-inside" d="M55 57 L65 57 L60 66 Z" fill="#7f1d1d" />}
      <g className="char-beak-low">
        <path d="M56 59 Q60 64 64 59 Z" fill={p.accentLine} stroke={p.line} strokeWidth={1.1} strokeLinejoin="round" />
      </g>
      <path d="M53 55 Q60 51.5 67 55 L60 61 Z" fill={u("accent")} stroke={p.line} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

export function Penguin({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  const crest = PENGUIN_CREST[stage];
  return (
    <g className="char-body">
      <path d="M60 22 C82 22 92 48 92 74 C92 100 80 111 60 111 C40 111 28 100 28 74 C28 48 38 22 60 22 Z" fill={u("body")} stroke={p.line} strokeWidth={S} />
      <ellipse cx={60} cy={87} rx={22} ry={22} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.5} />
      {stage === 3 && <Star x={60} y={88} r={6} fill="#38bdf8" stroke="#0369a1" />}
      {[50, 70].map((x) => (
        <ellipse key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} cx={x} cy={110.5} rx={7.5} ry={3.8} fill={u("accent")} stroke={p.accentLine} strokeWidth={1.5} />
      ))}
      <g className="char-arm-l">
        <path d={PENGUIN_FLIPPER} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(PENGUIN_FLIPPER)} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      {acc.neck}
      <g className="char-head">
        {crest && (
          <g fill="#facc15" stroke="#a16207" strokeWidth={1.2} strokeLinejoin="round">
            <g className="char-ear-l"><path d={crest} /></g>
            <g className="char-ear-r"><path d={mirror(crest)} /></g>
          </g>
        )}
        <Shine x={46} y={30} rx={7} ry={3.5} />
        <path d="M60 37 C51 30 37 35 38 50 C39 61 50 64 60 62 C70 64 81 61 82 50 C83 35 69 30 60 37 Z" fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.3} />
        <Face id={id} p={p} mood={mood} eyes={[50, 70, 47]} r={stage === 1 ? 7.2 : 6.8} cheeks={[42, 78, 56]} extra={<PenguinBeak p={p} id={id} mood={mood} />} />
        {acc.eyes}
        {acc.head}
      </g>
    </g>
  );
}
