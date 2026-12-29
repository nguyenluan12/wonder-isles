import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ShadowLabPayloadSchema } from "../../content/payloads";
import type { ShadowLabPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem bóng đổ / Mặt Trời hiện ra trước khi chấm. */
export const SHADOW_MS = 900;

type Sun = ShadowLabPayload["sun"];
type Cast = "east" | "under" | "west";
/** Bóng nằm phía ngược với Mặt Trời: sáng (Mặt Trời phía Đông) → bóng phía Tây; trưa → bóng ngắn dưới gốc. */
const CAST_OF: Record<Sun, Cast> = { morning: "west", noon: "under", afternoon: "east" };
const SUN_POS: Record<Sun, { x: number; y: number }> = { morning: { x: 12, y: 30 }, noon: { x: 50, y: 15 }, afternoon: { x: 88, y: 30 } };
const CASTS: Cast[] = ["east", "under", "west"];
const SUNS: Sun[] = ["morning", "noon", "afternoon"];

/**
 * Bóng nắng: phía Đông bên trái, phía Tây bên phải. `ask: "shadow"` (mặc định) — Mặt Trời đã ở trên trời, bé chạm chỗ
 * bóng của vật; `ask: "sun"` — bóng đã đổ, bé chạm chỗ Mặt Trời. Chọn cùng phía với Mặt Trời/bóng → `shadow.side`, nhầm
 * dài/ngắn → `shadow.length`; chọn sai thì nút đó bị khóa. Đúng → bóng đổ / Mặt Trời hiện rồi chấm sau `SHADOW_MS`.
 */
function ShadowLab({ item, hintLevel, onAnswer }: MiniGameProps<ShadowLabPayload>) {
  const { t } = useTranslation();
  const { sun, object, ask = "shadow" } = item.payload;
  const rightCast = CAST_OF[sun];
  const [tried, setTried] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), SHADOW_MS);
    return () => clearTimeout(id);
  }, [done]);

  const showSun = ask === "shadow" || done;
  const showCast = ask === "sun" || done;
  const choose = (pick: string, right: boolean, sameSide: boolean) => {
    if (done || tried.includes(pick)) return;
    if (right) {
      playSfx("pop");
      setDone(true);
      return;
    }
    playSfx("boing");
    setTried((x) => [...x, pick]);
    onAnswer({ correct: false, errorTag: sameSide ? "shadow.side" : "shadow.length" });
  };

  return (
    <div className="minigame shadow-lab" data-sun={sun} data-cast={showCast ? rightCast : undefined} data-done={done ? "true" : undefined}>
      <div className="sl-stage">
        <span className="sl-dir sl-east">{t("minigame.shadowEast")}</span>
        <span className="sl-dir sl-west">{t("minigame.shadowWest")}</span>
        {showSun && (
          <span className="sl-sun" style={{ left: `${SUN_POS[sun].x}%`, top: `${SUN_POS[sun].y}%` }} aria-hidden="true">
            <Asset k="sun" size="md" decorative />
          </span>
        )}
        <span className={`sl-shadow sl-shadow-${rightCast}`} data-on={showCast ? "true" : undefined} aria-hidden="true" />
        <span className="sl-object" aria-hidden="true">
          <Asset k={object.asset} size="xl" decorative />
        </span>
        {ask === "shadow" &&
          CASTS.map((c) => (
            <button
              key={c}
              type="button"
              className={`sl-pick sl-pick-cast sl-pick-${c}`}
              aria-label={t(`minigame.shadowCast_${c}`)}
              data-hint={hintLevel >= 3 && c === rightCast ? "true" : undefined}
              data-tried={tried.includes(c) ? "true" : undefined}
              disabled={done || tried.includes(c)}
              onClick={() => choose(c, c === rightCast, (c === "east" && sun === "morning") || (c === "west" && sun === "afternoon"))}
            />
          ))}
        {ask === "sun" &&
          SUNS.map((s) => (
            <button
              key={s}
              type="button"
              className="sl-pick sl-pick-sun"
              style={{ left: `${SUN_POS[s].x}%`, top: `${SUN_POS[s].y}%` }}
              aria-label={t(`minigame.shadowSun_${s}`)}
              data-hint={hintLevel >= 3 && s === sun ? "true" : undefined}
              data-tried={tried.includes(s) ? "true" : undefined}
              disabled={done || tried.includes(s)}
              onClick={() => choose(s, s === sun, (s === "morning" && rightCast === "east") || (s === "afternoon" && rightCast === "west"))}
            >
              {!done && "?"}
            </button>
          ))}
      </div>
      <p className="sl-caption">{t(`minigame.shadowTime_${sun}`, { name: object.name })}</p>
    </div>
  );
}

export const shadowLabPlugin: MiniGamePlugin<ShadowLabPayload> = {
  type: "shadow-lab",
  payloadSchema: ShadowLabPayloadSchema,
  Component: ShadowLab,
};
