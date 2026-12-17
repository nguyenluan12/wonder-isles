import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { CompanionSpecies, CompanionStage } from "../../core/companion";

export type Mood = "idle" | "cheer" | "sad" | "think" | "talk" | "sleep";

type Palette = { body: string; dark: string; belly: string; accent: string; cheek: string };

const PALETTES: Record<CompanionSpecies, Palette> = {
  "rong-lua": { body: "#34d399", dark: "#047857", belly: "#d1fae5", accent: "#fb923c", cheek: "#fda4af" },
  "cu-meo": { body: "#d97706", dark: "#78350f", belly: "#fde68a", accent: "#f59e0b", cheek: "#fca5a5" },
  "rua-bien": { body: "#4ade80", dark: "#166534", belly: "#fef3c7", accent: "#65a30d", cheek: "#fda4af" },
};

/** Biến đổi SVG quanh tâm của chính phần tử (mặc định SVG xoay quanh gốc tọa độ). */
const pivot: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };
const pivotBottom: CSSProperties = { transformBox: "fill-box", transformOrigin: "50% 100%" };

const STAGE_SCALE: Record<CompanionStage, number> = { 1: 0.82, 2: 0.92, 3: 1 };

function bodyMotion(mood: Mood, still: boolean): { animate: TargetAndTransition; transition: Transition } {
  if (still) return { animate: {}, transition: {} };
  switch (mood) {
    case "cheer":
      return {
        animate: { y: [0, -22, 0, -10, 0], scaleY: [1, 1.08, 0.9, 1.04, 1], rotate: [0, -6, 6, 0, 0] },
        transition: { duration: 0.9, ease: "easeOut" },
      };
    case "sad":
      return { animate: { y: 4, rotate: -5, scaleY: 0.96 }, transition: { type: "spring", stiffness: 120, damping: 12 } };
    case "think":
      return { animate: { rotate: [6, 8, 6], y: [0, -2, 0] }, transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } };
    case "sleep":
      return { animate: { rotate: -6, y: 4, scaleY: [0.97, 1, 0.97] }, transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } };
    default:
      return { animate: { y: [0, -3, 0], scaleY: [1, 1.025, 1] }, transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" } };
  }
}

function Eyes({ mood, x1, x2, y, r = 7, ring }: { mood: Mood; x1: number; x2: number; y: number; r?: number; ring?: string }) {
  const still = useReducedMotion();
  if (mood === "sleep") {
    return (
      <g stroke="#1f2937" strokeWidth={2.4} strokeLinecap="round" fill="none">
        <path d={`M${x1 - 6} ${y} Q${x1} ${y + 4} ${x1 + 6} ${y}`} />
        <path d={`M${x2 - 6} ${y} Q${x2} ${y + 4} ${x2 + 6} ${y}`} />
      </g>
    );
  }
  if (mood === "cheer") {
    return (
      <g stroke="#1f2937" strokeWidth={2.6} strokeLinecap="round" fill="none">
        <path d={`M${x1 - 6} ${y + 2} Q${x1} ${y - 6} ${x1 + 6} ${y + 2}`} />
        <path d={`M${x2 - 6} ${y + 2} Q${x2} ${y - 6} ${x2 + 6} ${y + 2}`} />
      </g>
    );
  }
  const look = mood === "think" ? { x: 1.5, y: -2.5 } : { x: 0, y: 0 };
  const eye = (cx: number) => (
    <g key={cx}>
      {ring && <circle cx={cx} cy={y} r={r + 4} fill={ring} />}
      <ellipse cx={cx} cy={y} rx={r} ry={r * 1.12} fill="#fff" />
      <circle cx={cx + look.x} cy={y + look.y + 1} r={r * 0.6} fill="#1f2937" />
      <circle cx={cx + look.x + 1.8} cy={y + look.y - 1.2} r={r * 0.22} fill="#fff" />
    </g>
  );
  return (
    <motion.g
      style={pivot}
      animate={still ? {} : { scaleY: [1, 1, 0.08, 1] }}
      transition={{ duration: 4.2, times: [0, 0.93, 0.965, 1], repeat: Infinity }}
    >
      {eye(x1)}
      {eye(x2)}
      {mood === "sad" && (
        <g stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round">
          <path d={`M${x1 - 7} ${y - r - 3} L${x1 + 5} ${y - r - 6}`} />
          <path d={`M${x2 + 7} ${y - r - 3} L${x2 - 5} ${y - r - 6}`} />
        </g>
      )}
    </motion.g>
  );
}

function Mouth({ mood, x, y }: { mood: Mood; x: number; y: number }) {
  const still = useReducedMotion();
  if (mood === "talk") {
    return (
      <motion.ellipse
        cx={x}
        cy={y + 2}
        rx={5}
        fill="#7f1d1d"
        animate={still ? { ry: 3 } : { ry: [1.5, 4.5, 2, 4, 1.5] }}
        transition={{ duration: 0.8, repeat: Infinity }}
      />
    );
  }
  if (mood === "cheer") return <path d={`M${x - 8} ${y} Q${x} ${y + 11} ${x + 8} ${y} Z`} fill="#7f1d1d" />;
  if (mood === "sad") return <path d={`M${x - 6} ${y + 4} Q${x} ${y - 2} ${x + 6} ${y + 4}`} stroke="#1f2937" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
  if (mood === "sleep") return <ellipse cx={x} cy={y + 2} rx={2.5} ry={2} fill="#7f1d1d" />;
  return <path d={`M${x - 7} ${y} Q${x} ${y + 7} ${x + 7} ${y}`} stroke="#1f2937" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
}

function Cheeks({ color, y }: { color: string; y: number }) {
  return (
    <g fill={color} opacity={0.65}>
      <ellipse cx={40} cy={y} rx={5.5} ry={3.5} />
      <ellipse cx={80} cy={y} rx={5.5} ry={3.5} />
    </g>
  );
}

/** Tay/cánh vẫy khi vui. */
function Limb({ children, side, mood }: { children: ReactNode; side: "l" | "r"; mood: Mood }) {
  const still = useReducedMotion();
  const dir = side === "l" ? 1 : -1;
  const animate = still ? {} : mood === "cheer" ? { rotate: [0, -35 * dir, 0, -25 * dir, 0] } : mood === "sad" ? { rotate: 12 * dir } : { rotate: [0, -4 * dir, 0] };
  const transition = mood === "cheer" ? { duration: 0.9 } : mood === "sad" ? { type: "spring" as const } : { duration: 2.6, repeat: Infinity };
  return (
    <motion.g style={{ transformBox: "fill-box", transformOrigin: side === "l" ? "100% 30%" : "0% 30%" }} animate={animate} transition={transition}>
      {children}
    </motion.g>
  );
}

function Dragon({ p, stage, mood }: { p: Palette; stage: CompanionStage; mood: Mood }) {
  const still = useReducedMotion();
  return (
    <>
      {/* đuôi */}
      <path d="M78 92 Q104 92 104 70" stroke={p.body} strokeWidth={10} fill="none" strokeLinecap="round" />
      {stage === 3 && (
        <motion.path
          d="M104 70 Q96 56 104 46 Q112 56 104 70 Z"
          fill={p.accent}
          style={pivotBottom}
          animate={still ? {} : { scaleY: [1, 1.25, 0.9, 1.15, 1], scaleX: [1, 0.9, 1.1, 1] }}
          transition={{ duration: 0.7, repeat: Infinity }}
        />
      )}
      {/* cánh */}
      {stage >= 2 && (
        <>
          <Limb side="l" mood={mood}>
            <path d={stage === 3 ? "M38 70 L6 46 L14 66 L4 72 L36 82 Z" : "M38 72 L16 58 L20 74 Z"} fill={p.dark} opacity={0.9} />
          </Limb>
          <Limb side="r" mood={mood}>
            <path d={stage === 3 ? "M82 70 L114 46 L106 66 L116 72 L84 82 Z" : "M82 72 L104 58 L100 74 Z"} fill={p.dark} opacity={0.9} />
          </Limb>
        </>
      )}
      {/* thân */}
      <ellipse cx={60} cy={88} rx={26} ry={22} fill={p.body} />
      <ellipse cx={60} cy={92} rx={16} ry={15} fill={p.belly} />
      <ellipse cx={47} cy={108} rx={8} ry={5} fill={p.dark} />
      <ellipse cx={73} cy={108} rx={8} ry={5} fill={p.dark} />
      {/* đầu */}
      {stage >= 2 && (
        <g fill={p.accent}>
          <path d={stage === 3 ? "M44 30 L36 6 L52 24 Z" : "M46 28 L42 14 L52 25 Z"} />
          <path d={stage === 3 ? "M76 30 L84 6 L68 24 Z" : "M74 28 L78 14 L68 25 Z"} />
        </g>
      )}
      {stage === 1 && (
        <g fill={p.accent}>
          <circle cx={48} cy={24} r={4} />
          <circle cx={72} cy={24} r={4} />
        </g>
      )}
      <circle cx={60} cy={50} r={28} fill={p.body} />
      {stage === 3 && <path d="M54 22 L60 14 L66 22 Z" fill={p.accent} />}
      <ellipse cx={60} cy={62} rx={14} ry={9} fill={p.belly} />
      <Eyes mood={mood} x1={49} x2={71} y={47} />
      <Cheeks color={p.cheek} y={58} />
      <Mouth mood={mood} x={60} y={62} />
    </>
  );
}

function Owl({ p, stage, mood }: { p: Palette; stage: CompanionStage; mood: Mood }) {
  return (
    <>
      <Limb side="l" mood={mood}>
        <ellipse cx={30} cy={76} rx={9} ry={stage === 3 ? 24 : 18} fill={p.dark} />
      </Limb>
      <Limb side="r" mood={mood}>
        <ellipse cx={90} cy={76} rx={9} ry={stage === 3 ? 24 : 18} fill={p.dark} />
      </Limb>
      {stage >= 2 && (
        <g fill={p.body}>
          <path d="M34 36 L30 10 L50 28 Z" />
          <path d="M86 36 L90 10 L70 28 Z" />
        </g>
      )}
      <ellipse cx={60} cy={66} rx={32} ry={40} fill={p.body} />
      <ellipse cx={60} cy={82} rx={20} ry={22} fill={p.belly} />
      <g stroke={p.dark} strokeWidth={1.6} fill="none" opacity={0.5}>
        <path d="M52 78 q4 4 8 0 q4 4 8 0" />
        <path d="M50 88 q5 4 10 0 q5 4 10 0" />
      </g>
      {stage === 3 && <path d="M52 28 Q60 14 68 28 Q60 22 52 28 Z" fill={p.accent} />}
      <Eyes mood={mood} x1={47} x2={73} y={52} r={8} ring="#fef3c7" />
      <path d={mood === "cheer" ? "M56 62 L64 62 L60 70 Z" : "M56 61 L64 61 L60 68 Z"} fill={p.accent} />
      <Cheeks color={p.cheek} y={66} />
      <ellipse cx={50} cy={106} rx={6} ry={3.5} fill={p.accent} />
      <ellipse cx={70} cy={106} rx={6} ry={3.5} fill={p.accent} />
      {stage === 1 && (
        <path d="M24 84 L34 76 L42 86 L52 76 L60 86 L68 76 L78 86 L86 76 L96 84 L96 110 Q60 120 24 110 Z" fill="#fffbeb" stroke="#e7e5e4" strokeWidth={1.5} />
      )}
    </>
  );
}

function Turtle({ p, stage, mood }: { p: Palette; stage: CompanionStage; mood: Mood }) {
  return (
    <>
      <Limb side="l" mood={mood}>
        <ellipse cx={22} cy={84} rx={14} ry={7} fill={p.body} transform="rotate(-25 22 84)" />
      </Limb>
      <Limb side="r" mood={mood}>
        <ellipse cx={98} cy={84} rx={14} ry={7} fill={p.body} transform="rotate(25 98 84)" />
      </Limb>
      <ellipse cx={44} cy={108} rx={9} ry={5} fill={p.body} />
      <ellipse cx={76} cy={108} rx={9} ry={5} fill={p.body} />
      {/* mai */}
      <ellipse cx={60} cy={84} rx={38} ry={26} fill={p.accent} stroke={stage === 3 ? "#facc15" : p.dark} strokeWidth={stage === 3 ? 4 : 2} />
      {stage >= 2 && (
        <g fill="none" stroke={p.dark} strokeWidth={2} opacity={0.6}>
          <path d="M60 60 L72 70 L72 86 L60 94 L48 86 L48 70 Z" />
          <path d="M48 70 L30 72 M72 70 L90 72 M48 86 L32 96 M72 86 L88 96" />
        </g>
      )}
      <ellipse cx={60} cy={90} rx={20} ry={14} fill={p.belly} />
      <circle cx={60} cy={46} r={24} fill={p.body} />
      <Eyes mood={mood} x1={50} x2={70} y={44} r={6.5} />
      <Cheeks color={p.cheek} y={54} />
      <Mouth mood={mood} x={60} y={56} />
      {stage === 3 && (
        <g fill="#facc15">
          <circle cx={28} cy={64} r={2.5} />
          <circle cx={92} cy={64} r={2.5} />
        </g>
      )}
    </>
  );
}

const SPECIES_ART = { "rong-lua": Dragon, "cu-meo": Owl, "rua-bien": Turtle } as const;

type Props = { species: CompanionSpecies; stage: CompanionStage; mood?: Mood; className?: string };

/** Thú đồng hành vẽ bằng SVG: thở, chớp mắt, đổi biểu cảm theo `mood`; lớn dần và thêm chi tiết theo giai đoạn. */
export function CompanionArt({ species, stage, mood = "idle", className = "" }: Props) {
  const still = useReducedMotion() ?? false;
  const Art = SPECIES_ART[species];
  const { animate, transition } = bodyMotion(mood, still);
  const s = STAGE_SCALE[stage];
  return (
    <svg viewBox="0 0 120 120" className={`companion-art ${className}`} data-species={species} data-stage={stage} data-mood={mood} aria-hidden="true">
      <ellipse cx={60} cy={114} rx={30 * s} ry={4} fill="#0f172a" opacity={0.12} />
      <g transform={`translate(${60 - 60 * s} ${120 - 120 * s}) scale(${s})`}>
        <motion.g key={mood} style={pivotBottom} animate={animate} transition={transition}>
          <Art p={PALETTES[species]} stage={stage} mood={mood} />
        </motion.g>
      </g>
    </svg>
  );
}
