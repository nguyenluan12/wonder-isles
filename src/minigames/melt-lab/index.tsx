import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MeltLabPayloadSchema } from "../../content/payloads";
import type { MeltLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian hơ nóng trước khi báo kết quả. */
export const MELT_MS = 1400;

/**
 * Thí nghiệm tan chảy: bé đoán vật để dưới nắng (hoặc gần lửa) có tan chảy không, rồi xem: vật tan thì chảy dần thành
 * vũng; vật không tan thì chỉ rung nhẹ. Đoán sai → `misconceptionTag` (nếu có), nút đã chọn bị khóa để bé thử nút kia.
 */
function MeltLab({ item, hintLevel, onAnswer }: MiniGameProps<MeltLabPayload>) {
  const { t } = useTranslation();
  const { object, melts, heat = "sun", misconceptionTag } = item.payload;
  const [phase, setPhase] = useState<"ready" | "heat" | "done">("ready");
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const guess = (guessMelts: boolean) => {
    if (phase === "heat") return;
    setPhase("heat");
    playSfx("whoosh");
    timers.current.push(
      setTimeout(() => {
        setPhase("done");
        const correct = guessMelts === melts;
        if (!correct) setWrongGuess(guessMelts);
        playSfx(melts ? "poof" : "boing");
        onAnswer(correct || !misconceptionTag ? { correct } : { correct, errorTag: misconceptionTag });
      }, MELT_MS),
    );
  };

  const heating = phase !== "ready";
  const melted = phase === "done" && melts;
  const options = [
    { value: true, label: t("minigame.meltYes"), icon: "water" },
    { value: false, label: t("minigame.meltNo"), icon: "stone" },
  ];

  return (
    <div className="minigame lab">
      <p className="melt-where">{t(heat === "fire" ? "minigame.meltByFire" : "minigame.meltInSun")}</p>
      <div className="melt" data-phase={phase} data-heat={heat} data-melted={melted ? "true" : undefined}>
        <span className="melt-source" data-on={heating ? "true" : undefined}>
          <Asset k={heat === "fire" ? "fire" : "sun"} size="xl" decorative />
        </span>
        {phase === "heat" && <span className="melt-waves" aria-hidden />}
        <motion.span
          className="melt-object"
          initial={false}
          animate={
            melts && heating
              ? { scaleY: [1, 1, 0.3], scaleX: [1, 1, 1.25], y: [0, 0, 22], opacity: [1, 1, 0.75] }
              : heating
                ? { rotate: [0, 3, -3, 0] }
                : { scaleY: 1, scaleX: 1, y: 0, opacity: 1, rotate: 0 }
          }
          transition={{ duration: MELT_MS / 1000, ease: "easeIn" }}
          style={{ transformOrigin: "50% 100%" }}
        >
          <Asset k={object.asset} size="xl" />
        </motion.span>
        <motion.span
          className="melt-puddle"
          aria-hidden
          initial={false}
          animate={{ scaleX: melts && heating ? 1 : 0, opacity: melts && heating ? 1 : 0 }}
          transition={{ duration: (MELT_MS / 1000) * 0.6, delay: (MELT_MS / 1000) * 0.4 }}
        />
      </div>
      {phase === "done" && (
        <div className="lab-result" role="status">
          {melts ? t("minigame.meltResultYes", { name: object.name }) : t("minigame.meltResultNo", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === melts;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={phase === "heat" || wrongGuess === o.value}
              onClick={() => guess(o.value)}
            >
              <Asset k={o.icon} size="lg" decorative />
              <span className="card-text">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const meltLabPlugin: MiniGamePlugin<MeltLabPayload> = {
  type: "melt-lab",
  payloadSchema: MeltLabPayloadSchema,
  Component: MeltLab,
};
