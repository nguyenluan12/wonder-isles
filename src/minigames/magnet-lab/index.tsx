import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MagnetLabPayloadSchema } from "../../content/payloads";
import type { MagnetLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian nam châm trượt tới vật trước khi báo kết quả. */
export const PULL_MS = 1300;

/**
 * Phòng thí nghiệm nam châm: bé đoán vật có bị hút không, rồi xem nam châm trượt tới.
 * Vật sắt bật sang dính "cạch" vào nam châm; vật khác đứng yên, nam châm lùi về.
 */
function MagnetLab({ item, hintLevel, onAnswer }: MiniGameProps<MagnetLabPayload>) {
  const { t } = useTranslation();
  const { object, magnetic, misconceptionTag } = item.payload;
  const [phase, setPhase] = useState<"ready" | "pull" | "done">("ready");
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const guess = (guessMagnetic: boolean) => {
    if (phase === "pull") return;
    setPhase("pull");
    playSfx("whoosh");
    if (magnetic) timers.current.push(setTimeout(() => playSfx("pop"), PULL_MS * 0.6));
    timers.current.push(
      setTimeout(() => {
        setPhase("done");
        const correct = guessMagnetic === magnetic;
        if (!correct) setWrongGuess(guessMagnetic);
        onAnswer(correct || !misconceptionTag ? { correct } : { correct, errorTag: misconceptionTag });
      }, PULL_MS),
    );
  };

  const moved = phase !== "ready";
  const stuck = moved && magnetic;
  const options = [
    { value: true, label: t("minigame.attracted"), icon: "magnet" },
    { value: false, label: t("minigame.notAttracted"), icon: "no-magnet" },
  ];

  return (
    <div className="minigame lab">
      <div className="mlab" data-phase={phase} data-stuck={phase === "done" && stuck ? "true" : undefined}>
        <motion.span
          className="mlab-magnet"
          initial={false}
          animate={{ left: moved ? (magnetic ? "32%" : "44%") : "16%" }}
          transition={{ duration: (PULL_MS / 1000) * 0.55, ease: "easeInOut" }}
        >
          <Asset k="magnet" size="xl" decorative />
        </motion.span>
        {moved && magnetic && <span className="mlab-field" aria-hidden />}
        <motion.span
          className="mlab-object"
          initial={false}
          animate={stuck ? { left: "52%", rotate: [0, -12, 0] } : moved ? { left: "70%", rotate: [0, 4, -4, 0] } : { left: "70%", rotate: 0 }}
          transition={stuck ? { delay: (PULL_MS / 1000) * 0.45, duration: 0.25, ease: "easeIn" } : { delay: (PULL_MS / 1000) * 0.55, duration: 0.5 }}
        >
          <Asset k={object.asset} size="xl" />
        </motion.span>
      </div>
      {phase === "done" && (
        <div className="lab-result" role="status">
          {magnetic ? t("minigame.resultAttracted", { name: object.name }) : t("minigame.resultNotAttracted", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === magnetic;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={phase === "pull" || wrongGuess === o.value}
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

export const magnetLabPlugin: MiniGamePlugin<MagnetLabPayload> = {
  type: "magnet-lab",
  payloadSchema: MagnetLabPayloadSchema,
  Component: MagnetLab,
};
