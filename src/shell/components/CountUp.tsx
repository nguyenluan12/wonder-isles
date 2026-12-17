import { animate, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/** Số đếm tăng dần từ 0 đến `to` (màn kết quả). */
export function CountUp({ to, duration = 1.2, delay = 0.4 }: { to: number; duration?: number; delay?: number }) {
  const still = useReducedMotion();
  const [value, setValue] = useState(still ? to : 0);
  useEffect(() => {
    if (still) return;
    const controls = animate(0, to, { duration, delay, ease: "easeOut", onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [to, duration, delay, still]);
  return <>{value}</>;
}
