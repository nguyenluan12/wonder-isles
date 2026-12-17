import { useReducedMotion } from "motion/react";
import { useEffect, type RefObject } from "react";
import type { Mood } from "./parts";

const FIDGETS = ["hop", "wiggle", "stretch", "look"] as const;
const LOOK_X = 2.6;
const LOOK_Y = 2.2;

/** Biểu cảm cho phép con ngươi đảo theo ngón tay (buồn/nghĩ/ngủ có hướng nhìn riêng trong CSS). */
const FOLLOWS: ReadonlySet<Mood> = new Set(["idle", "talk", "wave", "wow"]);

/**
 * Làm nhân vật "sống": con ngươi nhìn theo ngón tay/chuột, lâu không có tương tác thì tự ngó quanh;
 * khi đứng yên (idle) thỉnh thoảng làm một cử động vặt (nhún, lắc tai, vươn vai, ngó nghiêng).
 * Ghi thẳng vào thuộc tính/biến CSS của SVG — không render lại React.
 */
export function useCharacterLife(ref: RefObject<SVGSVGElement | null>, mood: Mood) {
  const still = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || still || !FOLLOWS.has(mood)) return;
    let raf = 0;
    let lastMove = 0;
    let px = 0;
    let py = 0;
    const setLook = (x: number, y: number) => {
      el.style.setProperty("--lx", `${x.toFixed(2)}px`);
      el.style.setProperty("--ly", `${y.toFixed(2)}px`);
    };
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height * 0.4);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160);
      setLook((dx / d) * LOOK_X * k, (dy / d) * LOOK_Y * k);
    };
    const onMove = (e: PointerEvent) => {
      lastMove = Date.now();
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const wander = setInterval(() => {
      if (Date.now() - lastMove < 2500) return;
      if (Math.random() < 0.35) setLook(0, 0);
      else setLook((Math.random() * 2 - 1) * LOOK_X, (Math.random() * 2 - 1) * LOOK_Y * 0.7);
    }, 1900);

    let fidget: ReturnType<typeof setTimeout> | undefined;
    let clear: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      fidget = setTimeout(() => {
        el.dataset.fidget = FIDGETS[Math.floor(Math.random() * FIDGETS.length)];
        clear = setTimeout(() => delete el.dataset.fidget, 1300);
        schedule();
      }, 4200 + Math.random() * 5200);
    };
    if (mood === "idle") schedule();

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      clearInterval(wander);
      clearTimeout(fidget);
      clearTimeout(clear);
      if (raf) cancelAnimationFrame(raf);
      delete el.dataset.fidget;
      setLook(0, 0);
    };
  }, [ref, mood, still]);
}
