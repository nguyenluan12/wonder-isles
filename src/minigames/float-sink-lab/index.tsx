import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FloatSinkPayloadSchema } from "../../content/payloads";
import type { FloatSinkPayload } from "../../content/types";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian hoạt cảnh thả vật vào nước trước khi báo kết quả. */
export const REVEAL_MS = 1400;

const POSITION = { above: "2%", surface: "30%", bottom: "72%" };

function FloatSinkLab({ item, hintLevel, onAnswer }: MiniGameProps<FloatSinkPayload>) {
  const { t } = useTranslation();
  const { object, floats, misconceptionTag } = item.payload;
  const [dropped, setDropped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const guess = (guessFloats: boolean) => {
    if (busy) return;
    setBusy(true);
    setDropped(true);
    timer.current = setTimeout(() => {
      setBusy(false);
      const correct = guessFloats === floats;
      if (!correct) setWrongGuess(guessFloats);
      onAnswer(correct || !misconceptionTag ? { correct } : { correct, errorTag: misconceptionTag });
    }, REVEAL_MS);
  };

  const top = dropped ? (floats ? POSITION.surface : POSITION.bottom) : POSITION.above;
  const options = [
    { value: true, label: t("minigame.floats"), icon: "float" },
    { value: false, label: t("minigame.sinks"), icon: "sink" },
  ];

  return (
    <div className="minigame lab">
      <div className="tank">
        <div className="tank-water" />
        <motion.div className="tank-object" initial={false} animate={{ top }} transition={{ duration: REVEAL_MS / 1000 - 0.2, ease: "easeOut" }}>
          <Asset k={object.asset} size="xl" />
        </motion.div>
      </div>
      {dropped && !busy && (
        <div className="lab-result" role="status">
          {floats ? t("minigame.resultFloats", { name: object.name }) : t("minigame.resultSinks", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === floats;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={busy || wrongGuess === o.value}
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

export const floatSinkLabPlugin: MiniGamePlugin<FloatSinkPayload> = {
  type: "float-sink-lab",
  payloadSchema: FloatSinkPayloadSchema,
  Component: FloatSinkLab,
};
