import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { bodyPartName, type BodyPartId } from "../../content/body";
import { BodyMapPayloadSchema } from "../../content/payloads";
import type { BodyMapPayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { SpeakButton } from "../../shell/components/SpeakButton";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian mừng sau khi tìm đủ trước khi chấm đúng. */
export const BODY_FINISH_MS = 800;

const SKIN = "#f9cfa6";
const SKIN_LINE = "#e0a57a";

/**
 * Vùng chạm của từng bộ phận (khung 200 × 330), vẽ từ to tới nhỏ: vùng nhỏ nằm trên (mắt, mũi trên đầu; đầu gối trên chân).
 * Bộ phận đôi (tai, mắt, vai, tay…) có hai vùng.
 */
const HITS: { id: BodyPartId; shapes: React.ReactNode }[] = [
  { id: "leg", shapes: [<rect key="l" x={72} y={226} width={22} height={66} rx={10} />, <rect key="r" x={106} y={226} width={22} height={66} rx={10} />] },
  { id: "arm", shapes: [<rect key="l" x={40} y={124} width={24} height={68} rx={10} />, <rect key="r" x={136} y={124} width={24} height={68} rx={10} />] },
  { id: "tummy", shapes: <ellipse cx={100} cy={176} rx={27} ry={21} /> },
  { id: "shoulder", shapes: [<circle key="l" cx={70} cy={130} r={12} />, <circle key="r" cx={130} cy={130} r={12} />] },
  { id: "neck", shapes: <rect x={89} y={108} width={22} height={14} rx={4} /> },
  { id: "head", shapes: <circle cx={100} cy={72} r={40} /> },
  { id: "hair", shapes: <path d="M58 64 Q60 24 100 24 Q142 24 142 64 Q130 44 100 46 Q72 44 58 64 Z" /> },
  { id: "ear", shapes: [<circle key="l" cx={59} cy={76} r={11} />, <circle key="r" cx={141} cy={76} r={11} />] },
  { id: "eye", shapes: [<circle key="l" cx={86} cy={73} r={9} />, <circle key="r" cx={114} cy={73} r={9} />] },
  { id: "nose", shapes: <ellipse cx={100} cy={86} rx={7} ry={6} /> },
  { id: "mouth", shapes: <rect x={86} y={93} width={28} height={13} rx={6} /> },
  { id: "hand", shapes: [<circle key="l" cx={52} cy={201} r={13} />, <circle key="r" cx={148} cy={201} r={13} />] },
  { id: "knee", shapes: [<circle key="l" cx={83} cy={258} r={10} />, <circle key="r" cx={117} cy={258} r={10} />] },
  { id: "foot", shapes: [<ellipse key="l" cx={80} cy={300} rx={19} ry={11} />, <ellipse key="r" cx={120} cy={300} rx={19} ry={11} />] },
];

/** Bạn nhỏ đứng thẳng (chỉ để nhìn — vùng chạm nằm ở lớp trên). Phiếu in của Xưởng cũng dùng. */
export function Kid() {
  return (
    <g aria-hidden="true">
      <rect x={42} y={126} width={20} height={66} rx={10} fill={SKIN} stroke={SKIN_LINE} />
      <rect x={138} y={126} width={20} height={66} rx={10} fill={SKIN} stroke={SKIN_LINE} />
      <rect x={72} y={226} width={22} height={66} rx={10} fill={SKIN} stroke={SKIN_LINE} />
      <rect x={106} y={226} width={22} height={66} rx={10} fill={SKIN} stroke={SKIN_LINE} />
      <path d="M78 258 q5 4 10 0 M112 258 q5 4 10 0" stroke={SKIN_LINE} strokeWidth={2} fill="none" />
      <circle cx={52} cy={201} r={11} fill={SKIN} stroke={SKIN_LINE} />
      <circle cx={148} cy={201} r={11} fill={SKIN} stroke={SKIN_LINE} />
      <rect x={91} y={106} width={18} height={18} fill={SKIN} stroke={SKIN_LINE} />
      <rect x={64} y={120} width={72} height={86} rx={18} fill="#38bdf8" stroke="#0284c7" />
      <rect x={40} y={122} width={26} height={26} rx={10} fill="#38bdf8" stroke="#0284c7" />
      <rect x={134} y={122} width={26} height={26} rx={10} fill="#38bdf8" stroke="#0284c7" />
      <circle cx={100} cy={150} r={9} fill="#fde047" />
      <rect x={66} y={200} width={68} height={32} rx={6} fill="#6366f1" stroke="#4338ca" />
      <ellipse cx={80} cy={300} rx={17} ry={9} fill="#ef4444" stroke="#b91c1c" />
      <ellipse cx={120} cy={300} rx={17} ry={9} fill="#ef4444" stroke="#b91c1c" />
      <circle cx={59} cy={76} r={9} fill={SKIN} stroke={SKIN_LINE} />
      <circle cx={141} cy={76} r={9} fill={SKIN} stroke={SKIN_LINE} />
      <circle cx={100} cy={72} r={40} fill={SKIN} stroke={SKIN_LINE} />
      <path d="M58 64 Q60 24 100 24 Q142 24 142 64 Q130 44 100 46 Q72 44 58 64 Z" fill="#7c4a2d" />
      <circle cx={86} cy={73} r={5.5} fill="#1f2937" />
      <circle cx={114} cy={73} r={5.5} fill="#1f2937" />
      <circle cx={87.6} cy={71.4} r={1.7} fill="#fff" />
      <circle cx={115.6} cy={71.4} r={1.7} fill="#fff" />
      <circle cx={76} cy={88} r={6} fill="#fda4af" opacity={0.6} />
      <circle cx={124} cy={88} r={6} fill="#fda4af" opacity={0.6} />
      <ellipse cx={100} cy={86} rx={4.5} ry={3.5} fill="#e9a47c" />
      <path d="M88 96 Q100 106 112 96" stroke="#b45309" strokeWidth={3} strokeLinecap="round" fill="none" />
    </g>
  );
}

/**
 * Cơ thể em: lần lượt gọi tên từng bộ phận (`asks`, đọc to theo `lang`), bé chạm vào đúng chỗ trên hình bạn nhỏ.
 * Chạm sai → `body.part` (chơi tiếp); tìm đủ → đúng. Gợi ý bậc 3 làm sáng bộ phận đang hỏi. `data-ask` ghi bộ phận đang hỏi.
 */
function BodyMap({ item, hintLevel, onAnswer }: MiniGameProps<BodyMapPayload>) {
  const { t } = useTranslation();
  const { asks, lang = "vi-VN" } = item.payload;
  const [step, setStep] = useState(0);
  const [shaking, setShaking] = useState<string | null>(null);
  const done = step >= asks.length;
  const ask = done ? undefined : asks[step];
  const name = ask ? bodyPartName(ask, lang) : "";
  const answer = useRef(onAnswer);
  answer.current = onAnswer;

  const en = lang === "en-US";
  // Tiếng Anh: cả câu quen thuộc "Touch your nose".
  const said = en ? `Touch your ${name}` : name;
  useEffect(() => {
    if (said && canSpeak(lang)) speak(said, lang);
  }, [said, lang]);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), BODY_FINISH_MS);
    return () => clearTimeout(id);
  }, [done]);

  const tap = (id: BodyPartId) => {
    if (done) return;
    if (id === ask) {
      playSfx(step + 1 === asks.length ? "star" : "pop");
      setStep(step + 1);
      return;
    }
    setShaking(id);
    setTimeout(() => setShaking((s) => (s === id ? null : s)), 400);
    onAnswer({ correct: false, errorTag: "body.part" });
  };

  return (
    <div className="minigame body-map" data-ask={ask} data-solved={done ? "true" : undefined}>
      <p className="bm-ask" aria-live="polite">
        {done ? (
          t("minigame.bodyDone")
        ) : (
          <>
            <span lang={en ? "en" : undefined}>{en ? "Touch your" : t("minigame.bodyTouch")}</span> <strong lang={en ? "en" : undefined}>{name}</strong>
            <SpeakButton text={said} lang={lang} />
            {asks.length > 1 && <span className="bm-count">{t("minigame.bodyCount", { n: step + 1, total: asks.length })}</span>}
          </>
        )}
      </p>
      <svg className="bm-stage" viewBox="0 0 200 330" role="group" aria-label={t("minigame.bodyPicture")}>
        <Kid />
        {HITS.map(({ id, shapes }) => (
          <g
            key={id}
            role="button"
            tabIndex={0}
            aria-label={bodyPartName(id, lang)}
            className="bm-part"
            data-part={id}
            data-found={asks.indexOf(id) > -1 && asks.indexOf(id) < step ? "true" : undefined}
            data-hint={hintLevel >= 3 && id === ask ? "true" : undefined}
            data-shaking={shaking === id ? "true" : undefined}
            onClick={() => tap(id)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              tap(id);
            }}
          >
            {shapes}
          </g>
        ))}
      </svg>
    </div>
  );
}

export const bodyMapPlugin: MiniGamePlugin<BodyMapPayload> = {
  type: "body-map",
  payloadSchema: BodyMapPayloadSchema,
  Component: BodyMap,
};
