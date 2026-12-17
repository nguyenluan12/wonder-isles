import { motion, useReducedMotion } from "motion/react";

export type EggPhase = "idle" | "wobble" | "crack" | "open";

const EGG = "M60 8 C88 8 104 50 104 76 C104 104 84 118 60 118 C36 118 16 104 16 76 C16 50 32 8 60 8Z";
const CRACK = "M18 70 L32 62 L42 74 L54 60 L64 74 L76 60 L88 72 L102 64";

/** Quả trứng bí ẩn: lắc, nứt dần rồi bật nắp. Màu đốm theo loài sẽ nở ra. */
export function EggArt({ color, phase = "idle" }: { color: string; phase?: EggPhase }) {
  const still = useReducedMotion() ?? false;
  const wobble = !still && (phase === "wobble" || phase === "crack");
  return (
    <motion.svg
      viewBox="0 0 120 130"
      className="egg-art"
      aria-hidden="true"
      style={{ transformOrigin: "50% 95%" }}
      animate={wobble ? { rotate: [0, -10, 10, -8, 8, 0] } : phase === "idle" && !still ? { y: [0, -6, 0] } : {}}
      transition={wobble ? { duration: 0.6, repeat: Infinity } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <ellipse cx={60} cy={122} rx={34} ry={5} fill="#0f172a" opacity={0.15} />
      <defs>
        <clipPath id="egg-bottom">
          <path d={`${CRACK} L104 130 L16 130Z`} />
        </clipPath>
        <clipPath id="egg-top">
          <path d={`${CRACK} L104 0 L16 0Z`} />
        </clipPath>
      </defs>
      {/* nửa dưới */}
      <g clipPath="url(#egg-bottom)">
        <path d={EGG} fill="#fffbeb" stroke="#e7e5e4" strokeWidth={2} />
        <circle cx={40} cy={96} r={8} fill={color} opacity={0.8} />
        <circle cx={78} cy={100} r={6} fill={color} opacity={0.8} />
      </g>
      {/* nắp trên */}
      <motion.g
        clipPath="url(#egg-top)"
        animate={phase === "open" ? { y: -60, x: 24, rotate: 35, opacity: 0 } : {}}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
      >
        <path d={EGG} fill="#fffbeb" stroke="#e7e5e4" strokeWidth={2} />
        <circle cx={48} cy={34} r={9} fill={color} opacity={0.8} />
        <circle cx={76} cy={48} r={7} fill={color} opacity={0.8} />
        <circle cx={60} cy={22} r={4} fill={color} opacity={0.8} />
      </motion.g>
      {(phase === "crack" || phase === "open") && (
        <motion.path
          d={CRACK}
          fill="none"
          stroke="#78716c"
          strokeWidth={2.5}
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1, opacity: phase === "open" ? 0 : 1 }}
          transition={{ duration: 0.5 }}
        />
      )}
      <path d="M40 30 Q46 18 58 16" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.7} />
    </motion.svg>
  );
}
