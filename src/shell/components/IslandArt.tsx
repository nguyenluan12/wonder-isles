import { motion, useReducedMotion } from "motion/react";
import { Asset } from "./Asset";

type Props = { color: string; icon: string; conquered: boolean; foggy: boolean };

/** Hòn đảo minh họa: bãi cát, đồi cỏ màu môn học, cây dừa, hải đăng (sáng khi đã chinh phục), sương mù khi cần ôn. */
export function IslandArt({ color, icon, conquered, foggy }: Props) {
  const still = useReducedMotion() ?? false;
  return (
    <div className={`island-art ${foggy ? "is-foggy" : ""}`}>
      <svg viewBox="0 0 200 150" aria-hidden="true">
        <motion.ellipse
          cx={100}
          cy={122}
          rx={92}
          ry={24}
          fill="#ffffff"
          opacity={0.45}
          animate={still ? {} : { rx: [92, 98, 92], opacity: [0.45, 0.25, 0.45] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <path d="M18 116 Q24 92 60 90 Q100 80 142 88 Q184 92 184 114 Q176 134 100 136 Q26 134 18 116Z" fill="#fde68a" />
        <path d="M34 106 Q40 56 100 52 Q160 56 166 106 Q130 118 100 118 Q66 118 34 106Z" fill={color} />
        <path d="M46 98 Q60 72 100 70 Q72 80 60 102Z" fill="#ffffff" opacity={0.18} />
        {/* cây dừa */}
        <path d="M44 100 Q40 80 48 64" stroke="#92400e" strokeWidth={5} fill="none" strokeLinecap="round" />
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={still ? {} : { rotate: [-3, 4, -3] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M48 64 Q30 56 22 66 Q34 60 48 64Z M48 64 Q40 48 26 48 Q40 54 48 64Z M48 64 Q60 48 74 52 Q58 54 48 64Z M48 64 Q66 60 72 72 Q60 62 48 64Z" fill="#15803d" />
          <circle cx={47} cy={66} r={3} fill="#78350f" />
        </motion.g>
        {/* hải đăng */}
        <g transform="translate(138 44)">
          {conquered && !foggy && (
            <motion.path
              d="M10 6 L-60 -14 L-60 26 Z"
              fill="#fde047"
              opacity={0.35}
              style={{ transformBox: "view-box", transformOrigin: "10px 6px" } as React.CSSProperties}
              animate={still ? {} : { rotate: [0, 360] }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
          )}
          <path d="M4 52 h12 l-2 -40 h-8z" fill="#f8fafc" stroke="#475569" strokeWidth={1} />
          <path d="M5 40 h10 l.4 6 h-10.8z M5.6 24 h8.8 l.4 6 h-9.6z" fill="#ef4444" />
          <rect x={3} y={8} width={14} height={4} rx={1} fill="#334155" />
          <motion.circle
            cx={10}
            cy={6}
            r={4}
            fill={conquered && !foggy ? "#fde047" : "#94a3b8"}
            animate={conquered && !foggy && !still ? { r: [4, 6, 4], opacity: [1, 0.7, 1] } : {}}
            transition={{ duration: 1.6, repeat: Infinity }}
          />
          <path d="M4 3 L10 -3 L16 3Z" fill="#334155" />
        </g>
      </svg>
      <span className="island-icon">
        <Asset k={icon} size="lg" decorative />
      </span>
      {foggy && (
        <div className="island-fog" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="fog-puff"
              style={{ left: `${10 + i * 28}%`, top: `${30 + (i % 2) * 18}%` }}
              animate={still ? {} : { x: [-10, 14, -10], opacity: [0.75, 0.95, 0.75] }}
              transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
