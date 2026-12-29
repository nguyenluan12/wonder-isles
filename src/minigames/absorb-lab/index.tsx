import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AbsorbLabPayloadSchema } from "../../content/payloads";
import type { AbsorbLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian nhỏ nước trước khi báo kết quả. */
export const ABSORB_MS = 1400;

/**
 * Thí nghiệm thấm nước: bé đoán vật có thấm nước không, rồi xem giọt nước rơi xuống: vật thấm thì giọt ngấm vào và hiện vệt ướt;
 * vật không thấm thì giọt đọng thành hạt tròn rồi lăn đi. Đoán sai → `misconceptionTag` hoặc `absorb.guess`;
 * nút đã chọn bị khóa để bé thử nút kia. Gợi ý bậc 3 làm sáng nút đúng.
 */
function AbsorbLab({ item, hintLevel, onAnswer }: MiniGameProps<AbsorbLabPayload>) {
  const { t } = useTranslation();
  const { object, absorbs, misconceptionTag } = item.payload;
  const [phase, setPhase] = useState<"ready" | "drip" | "done">("ready");
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const guess = (guessAbsorbs: boolean) => {
    if (phase === "drip") return;
    setPhase("drip");
    playSfx("whoosh");
    timers.current.push(
      setTimeout(() => {
        setPhase("done");
        const correct = guessAbsorbs === absorbs;
        if (!correct) setWrongGuess(guessAbsorbs);
        playSfx(absorbs ? "pop" : "boing");
        onAnswer(correct ? { correct } : { correct, errorTag: misconceptionTag ?? "absorb.guess" });
      }, ABSORB_MS),
    );
  };

  const dripping = phase !== "ready";
  const soaked = phase === "done" && absorbs;
  const s = ABSORB_MS / 1000;
  const options = [
    { value: true, label: t("minigame.absorbYes"), icon: "sponge" },
    { value: false, label: t("minigame.absorbNo"), icon: "umbrella" },
  ];

  return (
    <div className="minigame lab">
      <p className="melt-where">{t("minigame.absorbWhere")}</p>
      <div className="absorb" data-phase={phase} data-soaked={soaked ? "true" : undefined}>
        <span className="absorb-dropper" aria-hidden>
          <Asset k="droplet" size="md" decorative />
        </span>
        <motion.span
          className="absorb-drop"
          aria-hidden
          initial={false}
          animate={
            !dripping
              ? { y: 0, x: 0, opacity: 0, scale: 1, scaleX: 1 }
              : absorbs
                ? { y: [0, 78, 84], opacity: [1, 1, 0], scale: [1, 1, 0.2] }
                : { y: [0, 78, 78, 120], x: [0, 0, 4, 46], opacity: [1, 1, 1, 0], scaleX: [1, 1, 1.35, 1.1] }
          }
          transition={{ duration: s, times: absorbs ? [0, 0.5, 1] : [0, 0.45, 0.7, 1], ease: "easeIn" }}
        />
        <span className="absorb-object">
          <Asset k={object.asset} size="xl" />
          <motion.span
            className="absorb-wet"
            aria-hidden
            initial={false}
            animate={{ opacity: absorbs && dripping ? 1 : 0, scale: absorbs && dripping ? 1 : 0.3 }}
            transition={{ duration: s * 0.5, delay: s * 0.5 }}
          />
        </span>
      </div>
      {phase === "done" && (
        <div className="lab-result" role="status">
          {absorbs ? t("minigame.absorbResultYes", { name: object.name }) : t("minigame.absorbResultNo", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === absorbs;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={phase === "drip" || wrongGuess === o.value}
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

export const absorbLabPlugin: MiniGamePlugin<AbsorbLabPayload> = {
  type: "absorb-lab",
  payloadSchema: AbsorbLabPayloadSchema,
  Component: AbsorbLab,
};
