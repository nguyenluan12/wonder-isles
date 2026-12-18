import { useEffect, useState, type CSSProperties } from "react";

/**
 * Chuyển cảnh "vòng tròn khép" (iris) như phim hoạt hình: màn tối khép lại quanh điểm chạm,
 * đổi màn, rồi mở ra từ giữa. Gọi `irisTo(go, origin)`; nếu chưa gắn IrisLayer hoặc máy bật
 * giảm chuyển động thì đổi màn ngay. Dùng hẹn giờ (không phụ thuộc sự kiện kết thúc hoạt ảnh).
 */
export const IRIS_CLOSE_MS = 420;
export const IRIS_OPEN_MS = 480;

type Request = { go: () => void; x: number; y: number };
let listener: ((r: Request) => void) | null = null;

export function irisTo(go: () => void, origin?: Element | { x: number; y: number } | null) {
  const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!listener || reduce) {
    go();
    return;
  }
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (origin instanceof Element) {
    const r = origin.getBoundingClientRect();
    if (r.width) {
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
  } else if (origin) ({ x, y } = origin);
  listener({ go, x, y });
}

export function IrisLayer() {
  const [state, setState] = useState<{ x: number; y: number; phase: "close" | "open" } | null>(null);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    listener = (r) => {
      setState({ x: r.x, y: r.y, phase: "close" });
      timers.push(
        setTimeout(() => {
          r.go();
          setState({ x: window.innerWidth / 2, y: window.innerHeight / 2, phase: "open" });
          timers.push(setTimeout(() => setState(null), IRIS_OPEN_MS));
        }, IRIS_CLOSE_MS),
      );
    };
    return () => {
      listener = null;
      timers.forEach(clearTimeout);
    };
  }, []);
  if (!state) return null;
  const style = { ["--ix" as string]: `${state.x}px`, ["--iy" as string]: `${state.y}px` } as CSSProperties;
  return (
    <div className={`iris iris-${state.phase}`} style={style} aria-hidden>
      <span />
    </div>
  );
}
