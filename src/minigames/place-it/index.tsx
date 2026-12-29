import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PLACES, placePhrase, spotLabel, type PlaceId, type Spot } from "../../content/place";
import { PlaceItPayloadSchema } from "../../content/payloads";
import type { PlaceItPayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import { SpeakButton } from "../../shell/components/SpeakButton";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian vật bay tới chỗ đúng trước khi chấm. */
export const PLACE_MS = 800;

type Box = { x: number; y: number; w: number; h: number };
/** Ô đặt của từng chỗ (phần trăm khung 300 × 200). */
const ZONES: Record<PlaceId, Partial<Record<Spot, Box>>> = {
  table: { on: { x: 32, y: 10, w: 36, h: 33 }, under: { x: 37, y: 52, w: 26, h: 33 }, beside: { x: 76, y: 38, w: 20, h: 47 } },
  chair: { on: { x: 37, y: 22, w: 26, h: 31 }, under: { x: 39, y: 60, w: 22, h: 26 }, beside: { x: 72, y: 38, w: 22, h: 47 } },
  bed: { on: { x: 33, y: 22, w: 36, h: 27 }, under: { x: 30, y: 67, w: 40, h: 19 }, beside: { x: 78, y: 38, w: 18, h: 47 } },
  box: { in: { x: 38, y: 26, w: 24, h: 26 }, beside: { x: 72, y: 38, w: 22, h: 47 } },
};
const HOME: Box = { x: 3, y: 60, w: 18, h: 27 };

/** Hình đồ đạc (khung 300 × 200) — dùng cả trên phiếu in của Xưởng. */
export function PlaceArt({ place }: { place: PlaceId }) {
  const wood = "#b45309";
  const dark = "#78350f";
  return (
    <svg className="pi-art" viewBox="0 0 300 200" aria-hidden="true">
      <rect x={0} y={172} width={300} height={28} fill="#e7e5e4" />
      {place === "table" && (
        <g fill={wood} stroke={dark} strokeWidth={2}>
          <rect x={100} y={100} width={10} height={72} />
          <rect x={190} y={100} width={10} height={72} />
          <rect x={88} y={88} width={124} height={13} rx={3} />
        </g>
      )}
      {place === "chair" && (
        <g fill={wood} stroke={dark} strokeWidth={2}>
          <rect x={114} y={44} width={72} height={10} rx={3} />
          <rect x={116} y={44} width={8} height={64} />
          <rect x={176} y={44} width={8} height={64} />
          <rect x={116} y={118} width={8} height={54} />
          <rect x={176} y={118} width={8} height={54} />
          <rect x={106} y={106} width={88} height={13} rx={3} />
        </g>
      )}
      {place === "bed" && (
        <g stroke={dark} strokeWidth={2}>
          <rect x={62} y={64} width={10} height={108} fill={wood} />
          <rect x={74} y={134} width={8} height={38} fill={wood} />
          <rect x={208} y={134} width={8} height={38} fill={wood} />
          <rect x={64} y={116} width={156} height={20} rx={3} fill={wood} />
          <rect x={70} y={100} width={150} height={18} rx={6} fill="#f8fafc" />
          <ellipse cx={94} cy={98} rx={18} ry={9} fill="#bfdbfe" />
          <rect x={130} y={98} width={90} height={20} rx={6} fill="#f9a8d4" />
        </g>
      )}
      {place === "box" && (
        <g stroke={dark} strokeWidth={2}>
          <rect x={112} y={96} width={76} height={12} fill="#78350f" />
          <polygon points="112,100 92,78 128,78 140,100" fill="#f59e0b" />
          <polygon points="188,100 208,78 172,78 160,100" fill="#f59e0b" />
          <rect x={108} y={104} width={84} height={68} rx={3} fill="#d97706" />
        </g>
      )}
    </svg>
  );
}

const pct = (b: Box) => ({ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });

/**
 * Đặt đồ vật: đọc câu "Đặt quả bóng ở dưới cái bàn" (hoặc "Put the ball under the table."), bé chạm một ô đặt quanh đồ
 * đạc; vật bay tới đó. Sai → `place.wrong` (vật quay về), đúng → chấm sau `PLACE_MS`. Gợi ý bậc 3 làm sáng ô đúng.
 */
function PlaceIt({ item, hintLevel, onAnswer }: MiniGameProps<PlaceItPayload>) {
  const { t } = useTranslation();
  const { thing, place, where, lang = "vi-VN" } = item.payload;
  const [at, setAt] = useState<Spot | null>(null);
  const [shaking, setShaking] = useState<Spot | null>(null);
  const done = at === where;
  const phrase = placePhrase(thing.name, place, where, lang);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (canSpeak(lang)) speak(phrase, lang);
  }, [phrase, lang]);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), PLACE_MS);
    return () => clearTimeout(id);
  }, [done]);

  const zones = PLACES[place].spots.map((s) => ({ spot: s as Spot, box: ZONES[place][s as Spot]! }));
  const tap = (spot: Spot) => {
    if (done) return;
    setAt(spot);
    if (spot === where) {
      playSfx("pop");
      return;
    }
    playSfx("boing");
    setShaking(spot);
    timers.current.push(setTimeout(() => {
      setAt((a) => (a === spot ? null : a));
      setShaking((s) => (s === spot ? null : s));
    }, 500));
    onAnswer({ correct: false, errorTag: "place.wrong" });
  };
  const thingBox = at ? zones.find((z) => z.spot === at)!.box : HOME;

  return (
    <div className="minigame place-it" data-at={at ?? undefined} data-solved={done ? "true" : undefined}>
      <p className="pi-phrase" lang={lang === "en-US" ? "en" : undefined}>
        <strong>{phrase}</strong>
        <SpeakButton text={phrase} lang={lang} />
      </p>
      <div className="pi-stage">
        <PlaceArt place={place} />
        {zones.map(({ spot, box }) => (
          <button
            key={spot}
            type="button"
            className="pi-zone"
            style={pct(box)}
            aria-label={spotLabel(place, spot, lang)}
            data-right={spot === where ? "true" : undefined}
            data-hint={hintLevel >= 3 && spot === where ? "true" : undefined}
            data-shaking={shaking === spot ? "true" : undefined}
            disabled={done}
            onClick={() => tap(spot)}
          />
        ))}
        <motion.span className="pi-thing" initial={false} animate={pct(thingBox)} transition={{ duration: 0.35, ease: "easeOut" }} aria-hidden="true">
          <Asset k={thing.asset} size="lg" decorative />
        </motion.span>
      </div>
      {done && (
        <p className="lab-result" role="status">
          {t("minigame.placeDone")}
        </p>
      )}
    </div>
  );
}

export const placeItPlugin: MiniGamePlugin<PlaceItPayload> = {
  type: "place-it",
  payloadSchema: PlaceItPayloadSchema,
  Component: PlaceIt,
};
