import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { Asset } from "../components/Asset";

type Props = { kind: "correct" | "hint" | "combo" | null; title: string; text?: string | null };

const ICON = { correct: "ui-check", hint: "ui-bulb", combo: "ui-fire" } as const;

/**
 * Khung phản hồi trượt lên từ đáy màn hình (xanh: đúng, vàng cam: gợi ý, cam rực: chuỗi đúng liên tiếp).
 * Khung nằm cố định nên đo chiều cao của mình rồi ghi `--sheet-h` lên màn chơi: màn chừa đủ chỗ ở đáy để cuộn
 * nút cuối của trò chơi (vd. "Chạy") lên trên khung, kể cả khi gợi ý dài nhiều dòng.
 */
export function FeedbackSheet({ kind, title, text }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const screen = el?.parentElement;
    if (!el || !screen) return;
    const measure = () => screen.style.setProperty("--sheet-h", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      screen.style.removeProperty("--sheet-h");
    };
  }, [kind, title, text]);
  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          key={`${kind}-${title}-${text ?? ""}`}
          ref={ref}
          className={`feedback-sheet sheet-${kind}`}
          role="status"
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "110%" }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          <motion.span
            className="sheet-icon"
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.08 }}
          >
            <Asset k={ICON[kind]} size="lg" decorative />
          </motion.span>
          <div className="sheet-text">
            <strong>{title}</strong>
            {text && <p>{text}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
