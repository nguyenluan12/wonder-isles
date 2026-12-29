import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CircuitLabPayloadSchema } from "../../content/payloads";
import type { CircuitLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian vật trượt vào chỗ hở của mạch trước khi đèn sáng (hoặc không) và báo kết quả. */
export const CONNECT_MS = 1300;

/**
 * Thí nghiệm mạch điện: pin, dây và bóng đèn, dưới đáy mạch có một chỗ hở. Bé đoán đặt vật vào chỗ hở thì đèn có sáng không,
 * rồi xem vật trượt vào: vật dẫn điện → dòng điện chạy quanh mạch, đèn sáng; vật cách điện → đèn vẫn tối.
 * Đoán sai: vật cách điện mà nghĩ đèn sáng → `electric.insulator`; vật dẫn điện mà nghĩ đèn tối → `electric.conductor`.
 */
function CircuitLab({ item, hintLevel, onAnswer }: MiniGameProps<CircuitLabPayload>) {
  const { t } = useTranslation();
  const { object, conducts } = item.payload;
  const [phase, setPhase] = useState<"ready" | "slide" | "done">("ready");
  const [wrongGuess, setWrongGuess] = useState<boolean | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const guess = (lights: boolean) => {
    if (phase === "slide") return;
    setPhase("slide");
    playSfx("whoosh");
    timers.current.push(
      setTimeout(() => {
        setPhase("done");
        if (conducts) playSfx("pop");
        const correct = lights === conducts;
        if (!correct) setWrongGuess(lights);
        onAnswer(correct ? { correct } : { correct, errorTag: conducts ? "electric.conductor" : "electric.insulator" });
      }, CONNECT_MS),
    );
  };

  const lit = phase === "done" && conducts;
  const options = [
    { value: true, label: t("minigame.bulbOn"), icon: "bulb" },
    { value: false, label: t("minigame.bulbOff"), icon: "lights-out" },
  ];
  return (
    <div className="minigame lab">
      <div className="clab" data-phase={phase} data-lit={lit ? "true" : undefined}>
        <svg className="clab-svg" viewBox="0 -8 300 198" role="img" aria-label={t("minigame.circuit")}>
          {/* Dây: hai đoạn đáy để hở ở giữa. */}
          <path className="clab-wire" d="M118 160 L40 160 L40 40 L132 40 M168 40 L260 40 L260 160 L182 160" />
          {lit && <path className="clab-flow" d="M182 160 L260 160 L260 40 L168 40 M132 40 L40 40 L40 160 L118 160" />}
          <circle className="clab-end" cx="118" cy="160" r="5" />
          <circle className="clab-end" cx="182" cy="160" r="5" />
          {/* Pin dựng đứng bên trái. */}
          <rect className="clab-battery" x="26" y="78" width="28" height="48" rx="5" />
          <rect className="clab-battery-cap" x="34" y="72" width="12" height="7" rx="2" />
          <text className="clab-plus" x="40" y="98" textAnchor="middle">+</text>
          <text className="clab-plus" x="40" y="119" textAnchor="middle">−</text>
          {/* Bóng đèn ở giữa dây trên. */}
          {lit && <circle className="clab-glow" cx="150" cy="30" r="34" />}
          <circle className="clab-bulb" cx="150" cy="30" r="17" />
          <path className="clab-filament" d="M142 34 Q146 22 150 34 Q154 22 158 34" />
          <rect className="clab-socket" x="140" y="44" width="20" height="10" rx="2" />
        </svg>
        <motion.span
          className="clab-object"
          initial={false}
          animate={phase === "ready" ? { left: "80%", top: "58%" } : { left: "50%", top: "85%" }}
          transition={{ duration: (CONNECT_MS / 1000) * 0.6, ease: "easeInOut" }}
        >
          <Asset k={object.asset} size="lg" />
        </motion.span>
      </div>
      {phase === "done" && (
        <div className="lab-result" role="status">
          {conducts ? t("minigame.resultConducts", { name: object.name.charAt(0).toLocaleUpperCase("vi") + object.name.slice(1) }) : t("minigame.resultInsulates", { name: object.name })}
        </div>
      )}
      <div className="lab-buttons">
        {options.map((o) => {
          const hint = hintLevel >= 3 && o.value === conducts;
          return (
            <button
              type="button"
              key={String(o.value)}
              data-choice
              data-hint={hint ? "true" : undefined}
              className={`choice ${hint ? "hint-glow" : ""}`}
              disabled={phase === "slide" || wrongGuess === o.value}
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

export const circuitLabPlugin: MiniGamePlugin<CircuitLabPayload> = {
  type: "circuit-lab",
  payloadSchema: CircuitLabPayloadSchema,
  Component: CircuitLab,
};
