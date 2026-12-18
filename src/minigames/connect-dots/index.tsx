import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConnectDotsPayloadSchema } from "../../content/payloads";
import type { ConnectDotsPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm hình vừa hiện ra trước khi báo đúng. */
export const DOTS_REVEAL_MS = 900;
const WRONG_MS = 600;

/**
 * Nối số: chạm các số theo thứ tự (1, 2, 3… hoặc đếm thêm 2, 5, 10) để vẽ một hình; nối xong hình tô màu và hiện ra.
 * Chạm nhầm số: số rung, đường đã nối giữ nguyên. Nút theo đúng thứ tự trong DOM; số đã nối bị khóa.
 */
function ConnectDots({
  item,
  hintLevel,
  onAnswer,
}: MiniGameProps<ConnectDotsPayload>) {
  const { t } = useTranslation();
  const { points, start = 1, step = 1, picture, name } = item.payload;
  const labels = points.map((_, i) => start + i * step);
  const [done, setDone] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const finished = done === points.length;

  const tap = (i: number) => {
    if (finished) return;
    if (i === done) {
      setDone(done + 1);
      setWrong(null);
      playSfx(i === points.length - 1 ? "star" : "pop");
      if (i === points.length - 1)
        timers.current.push(
          setTimeout(() => onAnswer({ correct: true }), DOTS_REVEAL_MS),
        );
      return;
    }
    setWrong(i);
    timers.current.push(
      setTimeout(() => setWrong((w) => (w === i ? null : w)), WRONG_MS),
    );
    onAnswer({
      correct: false,
      errorTag: step === 1 ? "count.sequence" : "count.skip",
    });
  };

  const path = points
    .slice(0, done)
    .map((p) => `${p.x},${p.y}`)
    .join(" ");
  const title = name ? name[0]!.toLocaleUpperCase("vi") + name.slice(1) : "";

  return (
    <div className="minigame dots" data-done={finished ? "true" : undefined}>
      <div className="dots-board">
        <div className="dots-area">
          <svg
            className="dots-lines"
            viewBox="0 0 100 100"
            aria-hidden
            preserveAspectRatio="none"
          >
            {finished ? (
              <polygon points={path} className="dots-shape" />
            ) : (
              done > 1 && <polyline points={path} className="dots-line" />
            )}
          </svg>
          {finished && picture && (
            <motion.span
              className="dots-picture"
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 12 }}
            >
              <Asset k={picture} size="xl" decorative />
            </motion.span>
          )}
          {points.map((p, i) => {
            const next = i === done && !finished;
            return (
              <button
                key={i}
                type="button"
                data-choice
                aria-label={String(labels[i])}
                disabled={i < done}
                data-hint={next && hintLevel >= 3 ? "true" : undefined}
                className={`dot ${i < done ? "dot-on" : ""} ${next && hintLevel >= 2 ? "dot-next" : ""} ${next && hintLevel >= 3 ? "hint-glow" : ""} ${wrong === i ? "shake" : ""}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                onClick={() => tap(i)}
              >
                {labels[i]}
              </button>
            );
          })}
        </div>
      </div>
      {finished && title && (
        <p className="lab-result" role="status">
          {t("minigame.dotsReveal", { name: title })}
        </p>
      )}
    </div>
  );
}

export const connectDotsPlugin: MiniGamePlugin<ConnectDotsPayload> = {
  type: "connect-dots",
  payloadSchema: ConnectDotsPayloadSchema,
  Component: ConnectDots,
};
