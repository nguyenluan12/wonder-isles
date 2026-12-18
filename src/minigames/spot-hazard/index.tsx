import { motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SpotHazardPayloadSchema } from "../../content/payloads";
import type { SpotHazardPayload } from "../../content/types";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Tìm chỗ nguy hiểm: một cảnh (trong nhà, đường phố, bờ nước) có nhiều đồ vật; bé chạm vào hết những thứ nguy hiểm.
 * Chạm đúng: vật được khoanh đỏ và hiện lời giải thích ngắn. Chạm nhầm vật an toàn: báo sai, vật đó bị khóa.
 */
function SpotHazard({ item, hintLevel, onAnswer }: MiniGameProps<SpotHazardPayload>) {
  const { t } = useTranslation();
  const { scene, spots } = item.payload;
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [why, setWhy] = useState<string | null>(null);
  const total = spots.filter((s) => s.danger).length;
  const left = total - found.length;
  const done = left === 0;

  // Gợi ý bậc 2: làm mờ một vật an toàn chưa chạm. Bậc 3: làm nổi bật một chỗ nguy hiểm chưa tìm thấy.
  const faded = hintLevel >= 2 ? spots.findIndex((s, i) => !s.danger && !wrong.includes(i)) : -1;
  const hinted = hintLevel >= 3 ? spots.findIndex((s, i) => s.danger && !found.includes(i)) : -1;

  const tap = (i: number) => {
    const s = spots[i]!;
    if (s.danger) {
      if (found.includes(i)) return;
      const next = [...found, i];
      setFound(next);
      setWhy(s.why ?? null);
      if (next.length === total) onAnswer({ correct: true });
    } else {
      setWrong((w) => [...w, i]);
      setWhy(null);
      onAnswer({ correct: false, errorTag: s.errorTag ?? "hazard.safe" });
    }
  };

  return (
    <div className="minigame hazard">
      <div className={`hazard-scene hazard-${scene}`} data-testid="hazard-scene">
        {spots.map((s, i) => {
          const isFound = found.includes(i);
          const isWrong = wrong.includes(i);
          const isFaded = i === faded;
          return (
            <motion.button
              type="button"
              key={i}
              aria-label={s.label}
              data-choice
              data-found={isFound ? "true" : undefined}
              data-eliminated={isFaded ? "true" : undefined}
              data-hint={i === hinted ? "true" : undefined}
              className={`hazard-spot ${isFound ? "hazard-found" : ""} ${isWrong ? "hazard-wrong" : ""} ${i === hinted ? "hint-glow" : ""}`}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              disabled={isWrong || isFaded || done}
              animate={isWrong ? { x: [0, -8, 8, -5, 5, 0] } : isFound ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 0.4 }}
              onClick={() => tap(i)}
            >
              <Asset k={s.asset} size="lg" decorative />
              <span className="hazard-label" aria-hidden>
                {s.label}
              </span>
              {isFound && (
                <motion.span className="hazard-mark" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }} aria-hidden>
                  !
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>
      <p className="hazard-status" aria-live="polite">
        {done ? t("minigame.hazardDone") : t("minigame.hazardsLeft", { left })}
      </p>
      {why && <p className="hazard-why">{why}</p>}
    </div>
  );
}

export const spotHazardPlugin: MiniGamePlugin<SpotHazardPayload> = {
  type: "spot-hazard",
  payloadSchema: SpotHazardPayloadSchema,
  Component: SpotHazard,
};
