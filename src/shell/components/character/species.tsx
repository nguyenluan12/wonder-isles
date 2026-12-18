/**
 * Ba loài thú đồng hành, vẽ trong khung 120×120 (mặt đất y≈111). Giai đoạn lớn thêm chi tiết
 * (sừng, cánh, lửa đuôi, chỏm tai, mai viền vàng). Cấu trúc lớp:
 *   char-body (nhún/thở) ⊃ đuôi, cánh, thân, chân, tay, char-head (nghiêng/gật) ⊃ mặt.
 */
import type { ReactNode } from "react";
import type { CompanionSpecies, CompanionStage } from "../../../core/companion";
import { Bunny, Fox, Panda, Penguin } from "./species2";
import { Brows, Cheeks, Eye, mirror, Mouth, paint, Shine, Tear, ThinkDots, type Anchor, type Mood, type Palette, type Slot } from "./parts";

export type SpeciesProps = {
  id: string;
  p: Palette;
  stage: CompanionStage;
  mood: Mood;
  acc: Partial<Record<Slot, ReactNode>>;
};

export const PALETTES: Record<CompanionSpecies, Palette> = {
  "rong-lua": {
    body: "#34d399", light: "#bbf7d0", shade: "#059669", line: "#064e3b",
    belly: "#fef3c7", bellyLine: "#d97706", accent: "#fb923c", accentLine: "#c2410c",
    extra: "#047857", extraLight: "#34d399", cheek: "#fb7185", iris: "#f59e0b",
  },
  "cu-meo": {
    body: "#c77a3a", light: "#f0c08a", shade: "#8a4b1f", line: "#3f1f0b",
    belly: "#fde68a", bellyLine: "#b45309", accent: "#fb923c", accentLine: "#c2410c",
    extra: "#7c3f16", extraLight: "#b86b32", cheek: "#fb7185", iris: "#fbbf24",
  },
  "tho-ngoc": {
    body: "#ece6ff", light: "#ffffff", shade: "#b9a8f0", line: "#3b2a6b",
    belly: "#fff1f6", bellyLine: "#f472b6", accent: "#f9a8d4", accentLine: "#db2777",
    extra: "#c4b5fd", extraLight: "#ede9fe", cheek: "#fb7185", iris: "#8b5cf6",
  },
  "gau-truc": {
    body: "#f8fafc", light: "#ffffff", shade: "#cbd5e1", line: "#1e293b",
    belly: "#ffffff", bellyLine: "#94a3b8", accent: "#4ade80", accentLine: "#15803d",
    extra: "#334155", extraLight: "#64748b", cheek: "#fb7185", iris: "#92400e",
  },
  "cao-nho": {
    body: "#fb923c", light: "#fed7aa", shade: "#c2410c", line: "#431407",
    belly: "#fff7ed", bellyLine: "#fdba74", accent: "#fde047", accentLine: "#a16207",
    extra: "#7c2d12", extraLight: "#ea580c", cheek: "#fb7185", iris: "#16a34a",
  },
  "chim-canh-cut": {
    body: "#475569", light: "#94a3b8", shade: "#1e293b", line: "#0b1220",
    belly: "#ffffff", bellyLine: "#cbd5e1", accent: "#fb923c", accentLine: "#c2410c",
    extra: "#1e293b", extraLight: "#475569", cheek: "#fb7185", iris: "#0ea5e9",
  },
  "rua-bien": {
    body: "#86efac", light: "#dcfce7", shade: "#22c55e", line: "#14532d",
    belly: "#fef3c7", bellyLine: "#ca8a04", accent: "#facc15", accentLine: "#a16207",
    extra: "#0f766e", extraLight: "#2dd4bf", cheek: "#fb7185", iris: "#0ea5e9",
  },
};

/** Điểm đặt phụ kiện (tọa độ khung 120×120): giữa đỉnh đầu, giữa hai mắt, cổ. */
export const ANCHORS: Record<CompanionSpecies, Record<Slot, Anchor>> = {
  "rong-lua": { head: { x: 60, y: 13, w: 34 }, eyes: { x: 60, y: 42, w: 46 }, neck: { x: 60, y: 70, w: 30 } },
  "cu-meo": { head: { x: 60, y: 22, w: 32 }, eyes: { x: 60, y: 50, w: 54 }, neck: { x: 60, y: 74, w: 32 } },
  "rua-bien": { head: { x: 60, y: 16, w: 28 }, eyes: { x: 60, y: 41, w: 40 }, neck: { x: 60, y: 66, w: 30 } },
  "tho-ngoc": { head: { x: 60, y: 24, w: 30 }, eyes: { x: 60, y: 45, w: 44 }, neck: { x: 60, y: 70, w: 30 } },
  "gau-truc": { head: { x: 60, y: 19, w: 32 }, eyes: { x: 60, y: 45, w: 48 }, neck: { x: 60, y: 70, w: 32 } },
  "cao-nho": { head: { x: 60, y: 21, w: 30 }, eyes: { x: 60, y: 43, w: 44 }, neck: { x: 60, y: 68, w: 30 } },
  "chim-canh-cut": { head: { x: 60, y: 22, w: 28 }, eyes: { x: 60, y: 47, w: 40 }, neck: { x: 60, y: 71, w: 32 } },
};

const S = 2.4; // độ dày viền chính

function Face({ id, p, mood, eyes, r, mouth, cheeks, beak }: {
  id: string; p: Palette; mood: Mood; eyes: [number, number, number]; r: number;
  mouth?: [number, number]; cheeks: [number, number, number]; beak?: ReactNode;
}) {
  const [x1, x2, y] = eyes;
  return (
    <>
      <Cheeks id={id} x1={cheeks[0]} x2={cheeks[1]} y={cheeks[2]} />
      <Eye id={id} p={p} cx={x1} cy={y} r={r} mood={mood} />
      <Eye id={id} p={p} cx={x2} cy={y} r={r} mood={mood} />
      <Brows p={p} x1={x1} x2={x2} y={y} r={r} mood={mood} />
      {mouth && <Mouth p={p} x={mouth[0]} y={mouth[1]} mood={mood} />}
      {beak}
      {mood === "sad" && <Tear x={x1 - r * 0.7} y={y + r} />}
      {mood === "think" && <ThinkDots x={x2 + r + 8} y={y - r - 4} />}
    </>
  );
}

// ---------- Rồng Lửa ----------
const DRAGON_WING = "M44 80 C36 70 26 60 12 58 C16 64 16 68 13 72 C19 72 22 75 22 80 C28 79 33 81 36 86 Z";
const DRAGON_WING_RIBS = "M40 80 L17 63 M38 83 L22 76";
const DRAGON_ARM = "M42 78 C34 82 31 90 33 95 C35 98 39 97 40 93 C41 88 44 84 47 82 Z";
const DRAGON_FRILL = "M34 46 C25 42 20 35 22 28 C28 32 32 34 37 37 Z";
const DRAGON_HORN: Record<CompanionStage, string | null> = {
  1: null,
  2: "M46 24 C43 17 43 11 47 6 C49 12 52 16 55 20 Z",
  3: "M45 25 C39 17 37 8 41 0 C45 8 50 14 55 19 Z",
};

export function Dragon({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  const horn = DRAGON_HORN[stage];
  const wingScale = stage === 3 ? 1.35 : 1;
  return (
    <g className="char-body">
      {stage >= 2 && (
        <>
          <g className="char-wing-l">
            <g transform={`translate(44 80) scale(${wingScale}) translate(-44 -80)`}>
              <path d={DRAGON_WING} fill={u("extra")} stroke={p.line} strokeWidth={2.2} strokeLinejoin="round" />
              <path d={DRAGON_WING_RIBS} stroke={p.line} strokeWidth={1.3} opacity={0.5} fill="none" strokeLinecap="round" />
            </g>
          </g>
          <g className="char-wing-r">
            <g transform={`translate(76 80) scale(${wingScale}) translate(-76 -80)`}>
              <path d={mirror(DRAGON_WING)} fill={u("extra")} stroke={p.line} strokeWidth={2.2} strokeLinejoin="round" />
              <path d={mirror(DRAGON_WING_RIBS)} stroke={p.line} strokeWidth={1.3} opacity={0.5} fill="none" strokeLinecap="round" />
            </g>
          </g>
        </>
      )}
      <g className="char-tail">
        <path d="M78 92 C90 98 100 96 104 86 C106 80 104 74 100 72 C101 78 99 84 94 87 C88 90 82 88 78 86 Z" fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        {stage === 1 && <path d="M98 75 L102 65 L106 75 Z" fill={u("accent")} stroke={p.accentLine} strokeWidth={1.5} strokeLinejoin="round" />}
        {stage === 2 && <path d="M100 75 C94 71 96 63 102 58 C108 63 110 71 104 75 Z" fill={u("accent")} stroke={p.accentLine} strokeWidth={1.6} strokeLinejoin="round" />}
        {stage === 3 && <path className="char-flame" d="M102 75 C93 71 95 62 99 55 C100 60 103 60 103 52 C111 59 113 70 102 75 Z" fill={u("flame")} stroke="#c2410c" strokeWidth={1.4} strokeLinejoin="round" />}
      </g>
      {/* thân + bụng có vảy */}
      <path d="M60 62 C78 62 86 80 85 94 C84 106 74 111 60 111 C46 111 36 106 35 94 C34 80 42 62 60 62 Z" fill={u("body")} stroke={p.line} strokeWidth={S} />
      <path d="M60 70 C70 70 75 84 74 95 C73 104 67 107 60 107 C53 107 47 104 46 95 C45 84 50 70 60 70 Z" fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.5} />
      <path d="M48 84 Q60 88 72 84 M47 93 Q60 97 73 93 M49 101 Q60 105 71 101" stroke={p.bellyLine} strokeWidth={1.4} opacity={0.55} fill="none" />
      {/* chân */}
      {[47, 73].map((x) => (
        <g key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"}>
          <ellipse cx={x} cy={110} rx={9} ry={5.5} fill={u("body")} stroke={p.line} strokeWidth={S} />
          <path d={`M${x - 4} ${108} L${x - 4} ${111.5} M${x + 1} ${108} L${x + 1} ${111.5}`} stroke={p.line} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      ))}
      {acc.neck}
      <g className="char-head">
        <g className="char-ear-l">
          <path d={DRAGON_FRILL} fill={u("extra")} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
        </g>
        <g className="char-ear-r">
          <path d={mirror(DRAGON_FRILL)} fill={u("extra")} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
        </g>
        {horn ? (
          <g fill={u("accent")} stroke={p.accentLine} strokeWidth={1.6} strokeLinejoin="round">
            <path d={horn} />
            <path d={mirror(horn)} />
          </g>
        ) : (
          <g fill={u("accent")} stroke={p.accentLine} strokeWidth={1.5}>
            <circle cx={46} cy={22} r={4.2} />
            <circle cx={74} cy={22} r={4.2} />
          </g>
        )}
        {stage >= 2 && <path d="M52 22 L56 12 L60 20 L64 12 L68 22 Z" fill={u("accent")} stroke={p.accentLine} strokeWidth={1.6} strokeLinejoin="round" />}
        <ellipse cx={60} cy={44} rx={30} ry={26} fill={u("body")} stroke={p.line} strokeWidth={S} />
        <Shine x={47} y={29} />
        <ellipse cx={60} cy={57} rx={14} ry={9} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.5} />
        <g fill={p.line}>
          <ellipse cx={55.5} cy={53.5} rx={1.6} ry={1.1} />
          <ellipse cx={64.5} cy={53.5} rx={1.6} ry={1.1} />
        </g>
        <Face id={id} p={p} mood={mood} eyes={[47, 73, 41]} r={stage === 1 ? 9 : 8.2} mouth={[60, 59]} cheeks={[36, 84, 52]} />
        {acc.eyes}
        {acc.head}
      </g>
      <g className="char-arm-l">
        <path d={DRAGON_ARM} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(DRAGON_ARM)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
    </g>
  );
}

// ---------- Cú Mèo ----------
const OWL_WING: Record<CompanionStage, string> = {
  1: "M35 62 C24 68 21 82 25 94 C31 96 36 88 37 78 Z",
  2: "M34 60 C22 66 18 84 24 98 C30 100 36 92 37 80 Z",
  3: "M34 58 C18 64 14 86 22 104 C30 106 37 94 38 80 Z",
};
const OWL_TUFT: Record<CompanionStage, string | null> = {
  1: null,
  2: "M38 40 C34 30 30 20 28 10 C38 16 46 22 50 30 Z",
  3: "M36 42 C30 30 26 16 22 4 C36 12 46 20 52 30 Z",
};

function OwlBeak({ p, id, mood }: { p: Palette; id: string; mood: Mood }) {
  const open = mood === "cheer" || mood === "dance" || mood === "wave" || mood === "wow" || mood === "talk" || mood === "cast";
  const u = paint(id);
  return (
    <g className={`char-beak ${mood === "talk" ? "char-beak-talk" : ""}`} data-open={open || undefined}>
      {open && <path className="char-beak-inside" d="M55 61 L65 61 L60 73 Z" fill="#7f1d1d" />}
      <g className="char-beak-low">
        <path d="M56.5 64 Q60 71 63.5 64 Z" fill={p.accentLine} stroke={p.line} strokeWidth={1.2} strokeLinejoin="round" />
      </g>
      <path d="M53.5 59 Q60 55.5 66.5 59 L60 69 Z" fill={u("accent")} stroke={p.line} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

export function Owl({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  const tuft = OWL_TUFT[stage];
  return (
    <g className="char-body">
      {tuft && (
        <>
          <g className="char-ear-l">
            <path d={tuft} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
            {stage === 3 && <path d="M22 4 C26 9 28 12 29 16 C25 12 23 9 22 4 Z" fill={p.accent} />}
          </g>
          <g className="char-ear-r">
            <path d={mirror(tuft)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
            {stage === 3 && <path d={mirror("M22 4 C26 9 28 12 29 16 C25 12 23 9 22 4 Z")} fill={p.accent} />}
          </g>
        </>
      )}
      <path d="M60 26 C84 26 94 52 93 76 C92 100 80 111 60 111 C40 111 28 100 27 76 C26 52 36 26 60 26 Z" fill={u("body")} stroke={p.line} strokeWidth={S} />
      <ellipse cx={60} cy={88} rx={21} ry={19} fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.5} />
      <path d="M50 82 Q54 86 58 82 M62 82 Q66 86 70 82 M54 92 Q58 96 62 92 M46 92 Q48 95 50 93 M66 93 Q70 95 72 92 M56 101 Q60 104 64 101" stroke={p.bellyLine} strokeWidth={1.4} opacity={0.6} fill="none" strokeLinecap="round" />
      {stage >= 2 &&
        [50, 70].map((x) => (
          <g key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} fill={u("accent")} stroke={p.accentLine} strokeWidth={1.1}>
            <ellipse cx={x - 4} cy={110} rx={2.6} ry={3.4} />
            <ellipse cx={x} cy={111} rx={2.6} ry={3.6} />
            <ellipse cx={x + 4} cy={110} rx={2.6} ry={3.4} />
          </g>
        ))}
      <g className="char-arm-l">
        <path d={OWL_WING[stage]} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        <path d="M26 84 Q30 86 33 84 M25 92 Q29 94 32 91" stroke={p.light} strokeWidth={1.3} opacity={0.7} fill="none" strokeLinecap="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(OWL_WING[stage])} fill={u("extra")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        <path d={mirror("M26 84 Q30 86 33 84 M25 92 Q29 94 32 91")} stroke={p.light} strokeWidth={1.3} opacity={0.7} fill="none" strokeLinecap="round" />
      </g>
      {stage === 1 && (
        <path
          className="char-eggshell"
          d="M24 82 L31 74 L38 82 L45 74 L52 82 L60 75 L68 82 L75 74 L82 82 L89 74 L96 82 L96 100 C96 110 80 114 60 114 C40 114 24 110 24 100 Z"
          fill="#fffbeb"
          stroke="#cbd5e1"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      {acc.neck}
      <g className="char-head">
        {stage === 1 && <path d="M55 29 C52 20 57 15 60 22 C62 13 69 17 65 29 Z" fill={u("body")} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />}
        <Shine x={46} y={34} rx={7} ry={3.5} />
        <path d="M60 40 C54 32 32 32 31 50 C30 64 44 70 60 64 C76 70 90 64 89 50 C88 32 66 32 60 40 Z" fill="#fff7e6" stroke={p.bellyLine} strokeWidth={1.5} />
        {stage === 3 && <path d="M38 38 Q46 33 54 38 M66 38 Q74 33 82 38" stroke={p.accent} strokeWidth={2.4} fill="none" strokeLinecap="round" />}
        <Face id={id} p={p} mood={mood} eyes={[46, 74, 50]} r={10} cheeks={[36, 84, 62]} beak={<OwlBeak p={p} id={id} mood={mood} />} />
        {acc.eyes}
        {acc.head}
      </g>
    </g>
  );
}

// ---------- Rùa Biển ----------
const TURTLE_FLIPPER = "M41 74 C29 73 19 80 15 89 C23 92 34 88 43 82 Z";

export function Turtle({ id, p, stage, mood, acc }: SpeciesProps) {
  const u = paint(id);
  const rim = stage === 3 ? p.accent : p.line;
  return (
    <g className="char-body">
      <g className="char-tail">
        <path d="M82 102 L97 105 L85 96 Z" fill={u("body")} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
      </g>
      {/* mai (nhìn từ trước: ôm hai bên thân) */}
      <path d="M60 57 C88 57 99 77 97 94 C95 106 83 110 60 110 C37 110 25 106 23 94 C21 77 32 57 60 57 Z" fill={u("extra")} stroke={rim} strokeWidth={stage === 3 ? 3.4 : S} />
      <path d="M28 78 L37 74 L39 89 L29 96 M92 78 L83 74 L81 89 L91 96 M37 74 L45 62 M83 74 L75 62" stroke={p.line} strokeWidth={1.4} opacity={0.45} fill="none" strokeLinejoin="round" />
      {stage >= 2 && (
        <g fill={p.extraLight} opacity={0.75}>
          <circle cx={31} cy={86} r={2.4} />
          <circle cx={89} cy={86} r={2.4} />
          <circle cx={42} cy={66} r={1.8} />
          <circle cx={78} cy={66} r={1.8} />
        </g>
      )}
      {stage === 3 && (
        <g fill={p.accent} stroke={p.accentLine} strokeWidth={0.8}>
          <path d="M31 74 l1.4 3 3 .4 -2.2 2 .6 3 -2.8 -1.5 -2.8 1.5 .6 -3 -2.2 -2 3 -.4 Z" />
          <path d="M89 74 l1.4 3 3 .4 -2.2 2 .6 3 -2.8 -1.5 -2.8 1.5 .6 -3 -2.2 -2 3 -.4 Z" />
        </g>
      )}
      {/* yếm bụng */}
      <path d="M60 66 C72 66 78 80 77 92 C76 102 70 107 60 107 C50 107 44 102 43 92 C42 80 48 66 60 66 Z" fill={u("belly")} stroke={p.bellyLine} strokeWidth={1.6} />
      <path d="M45 82 Q60 85 75 82 M44 93 Q60 96 76 93 M60 67 L60 106" stroke={p.bellyLine} strokeWidth={1.3} opacity={0.5} fill="none" />
      {[47, 73].map((x) => (
        <ellipse key={x} className={x < 60 ? "char-foot-l" : "char-foot-r"} cx={x} cy={110} rx={9} ry={5} fill={u("body")} stroke={p.line} strokeWidth={S} />
      ))}
      {acc.neck}
      <g className="char-head">
        <ellipse cx={60} cy={42} rx={25} ry={23} fill={u("body")} stroke={p.line} strokeWidth={S} />
        <Shine x={49} y={28} rx={7} ry={4} />
        {stage >= 2 && (
          <g fill={p.shade} opacity={0.45}>
            <circle cx={60} cy={24} r={2.2} />
            <circle cx={53} cy={27} r={1.5} />
            <circle cx={67} cy={27} r={1.5} />
          </g>
        )}
        <Face id={id} p={p} mood={mood} eyes={[49, 71, 40]} r={stage === 1 ? 8 : 7.4} mouth={[60, 52]} cheeks={[40, 80, 50]} />
        {acc.eyes}
        {acc.head}
      </g>
      <g className="char-arm-l">
        <path d={TURTLE_FLIPPER} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
      <g className="char-arm-r">
        <path d={mirror(TURTLE_FLIPPER)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
      </g>
    </g>
  );
}

export const SPECIES_ART = { "rong-lua": Dragon, "cu-meo": Owl, "rua-bien": Turtle, "tho-ngoc": Bunny, "gau-truc": Panda, "cao-nho": Fox, "chim-canh-cut": Penguin } as const;
