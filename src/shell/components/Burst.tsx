import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";

const COLORS = ["#f97316", "#facc15", "#22c55e", "#0ea5e9", "#a855f7", "#ec4899"];

type Particle = { id: number; x: number; y: number; rotate: number; color: string; shape: "rect" | "circle" | "star"; size: number; delay: number };

function makeParticles(count: number, spread: number, seed: number): Particle[] {
  // Ngẫu nhiên có seed để mỗi lần bùng trông khác nhau nhưng ổn định trong một lần render.
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, (_, id) => {
    const angle = rnd() * Math.PI * 2;
    const dist = spread * (0.45 + rnd() * 0.55);
    return {
      id,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - spread * 0.25,
      rotate: rnd() * 540 - 270,
      color: COLORS[Math.floor(rnd() * COLORS.length)],
      shape: (["rect", "circle", "star"] as const)[Math.floor(rnd() * 3)],
      size: 8 + rnd() * 10,
      delay: rnd() * 0.08,
    };
  });
}

/**
 * Pháo giấy bung ra từ tâm. Đổi `trigger` để bắn lần mới; `mode="rain"` rơi từ trên xuống (màn kết quả).
 * Chỉ trang trí: ẩn với trình đọc màn hình và khi người dùng chọn giảm chuyển động.
 */
export function Burst({ trigger, count = 22, spread = 160, mode = "burst" }: { trigger: number | string; count?: number; spread?: number; mode?: "burst" | "rain" }) {
  const still = useReducedMotion();
  const seed = typeof trigger === "number" ? trigger : [...trigger].reduce((h, c) => h * 31 + c.charCodeAt(0), 7);
  const particles = useMemo(() => makeParticles(count, spread, seed), [count, spread, seed]);
  if (still) return null;
  return (
    <div className={`burst burst-${mode}`} aria-hidden key={trigger}>
      {particles.map((p) => {
        const style = { width: p.size, height: p.shape === "rect" ? p.size * 0.5 : p.size, background: p.shape === "star" ? "none" : p.color };
        const motionProps =
          mode === "rain"
            ? {
                initial: { x: p.x * 3, y: -30 - p.size * 6, rotate: 0, opacity: 1 },
                animate: { y: "105vh", x: p.x * 3 + p.y * 0.6, rotate: p.rotate * 3, opacity: [1, 1, 0.6] },
                transition: { duration: 2.2 + p.delay * 12, delay: p.delay * 10, ease: "easeIn" as const },
              }
            : {
                initial: { x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 },
                animate: { x: p.x, y: [0, p.y, p.y + 40], scale: [0, 1.2, 1], rotate: p.rotate, opacity: [1, 1, 0] },
                transition: { duration: 0.9, delay: p.delay, ease: "easeOut" as const },
              };
        return (
          <motion.span key={p.id} className={`particle particle-${p.shape}`} style={style} {...motionProps}>
            {p.shape === "star" && (
              <svg viewBox="0 0 24 24" width="100%" height="100%">
                <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill={p.color} />
              </svg>
            )}
          </motion.span>
        );
      })}
    </div>
  );
}
