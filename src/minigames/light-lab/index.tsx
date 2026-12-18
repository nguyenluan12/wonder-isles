import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LightLabPayloadSchema } from "../../content/payloads";
import type { LightLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian bật đèn pin, chiếu qua vật, trước khi báo kết quả. */
export const SHINE_MS = 1200;

/**
 * Thí nghiệm đèn pin trong phòng tối: bé đoán vật cho ánh sáng đi qua hay chắn lại.
 * Bật đèn: vật trong suốt → tường sau sáng lên; vật chắn sáng → hiện cái bóng đen của vật trên tường.
 */
function LightLab({ item, hintLevel, onAnswer }: MiniGameProps<LightLabPayload>) {
  const { t } = useTranslation();
  const { object, transparent, misconceptionTag } = item.payload;
  const [phase, setPhase] = useState<"ready" | "shine" | "done">("ready");
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const guess = (guessThrough: boolean) => {
    if (phase === "shine") return;
    setPhase("shine");
    playSfx("tap");
    timer.current = setTimeout(() => {
      setPhase("done");
      const correct = guessThrough === transparent;
      if (!correct) setWrongGuess(guessThrough);
      onAnswer(correct || !misconceptionTag ? { correct } : { correct, errorTag: misconceptionTag });
    }, SHINE_MS);
  };

  const on = phase !== "ready";
  const options = [
    { value: true, label: t("minigame.lightThrough"), icon: "window" },
    { value: false, label: t("minigame.lightBlocked"), icon: "door" },
  ];

  return (
    <div className="minigame lab">
      <div className="llab" data-on={on ? "true" : undefined} data-clear={transparent ? "true" : undefined}>
        <span className="llab-torch">
          <Asset k="flashlight" size="xl" decorative />
        </span>
        {on && <span className="llab-beam" aria-hidden />}
        <span className="llab-object">
          <Asset k={object.asset} size="xl" />
        </span>
        <span className="llab-wall" aria-hidden>
          {on && (transparent ? <span className="llab-spot" /> : <span className="llab-shadow"><Asset k={object.asset} size="xl" decorative /></span>)}
        </span>
      </div>
      {phase === "done" && (
        <div className="lab-result" role="status">
          {transparent ? t("minigame.resultThrough", { name: object.name }) : t("minigame.resultBlocked", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === transparent;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={phase === "shine" || wrongGuess === o.value}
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

export const lightLabPlugin: MiniGamePlugin<LightLabPayload> = {
  type: "light-lab",
  payloadSchema: LightLabPayloadSchema,
  Component: LightLab,
};
