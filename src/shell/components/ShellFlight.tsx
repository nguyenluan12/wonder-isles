import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useState, type RefObject } from "react";
import { Asset } from "./Asset";

type Props = {
  count: number;
  from: RefObject<HTMLElement | null>;
  to: RefObject<HTMLElement | null>;
  delay?: number;
  onLand(index: number): void;
};

const STAGGER = 0.12;

function centre(el: HTMLElement | null) {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
}

/**
 * Vỏ sò bay theo đường vòng từ `from` về bộ đếm `to`, lần lượt từng chiếc; mỗi chiếc chạm đích gọi `onLand`.
 * Chỉ trang trí (aria-hidden). Khi giảm chuyển động thì không vẽ — bộ đếm hiện ngay tổng mới.
 */
export function ShellFlight({ count, from, to, delay = 0.8, onLand }: Props) {
  const still = useReducedMotion();
  const [path, setPath] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  useLayoutEffect(() => {
    const a = centre(from.current);
    const b = centre(to.current);
    setPath({ x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - a.y });
  }, [from, to]);
  if (still || !path || count <= 0) return null;
  return (
    <div className="shell-flight" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const spread = (i - (count - 1) / 2) * 14;
        return (
          <motion.span
            key={i}
            data-testid="shell-flyer"
            className="shell-flyer"
            style={{ left: path.x, top: path.y }}
            initial={{ x: spread, y: 0, scale: 0, opacity: 0 }}
            animate={{
              x: [spread, spread * 2 + path.dx * 0.3, path.dx],
              y: [0, Math.min(path.dy * 0.3, 0) - 70, path.dy],
              scale: [0, 1.25, 0.6],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 0.75, delay: delay + i * STAGGER, ease: "easeInOut" }}
            onAnimationComplete={() => onLand(i)}
          >
            <Asset k="shell" size="md" decorative />
          </motion.span>
        );
      })}
    </div>
  );
}
