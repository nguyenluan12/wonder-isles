import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { ClockSetPayloadSchema } from "../../content/payloads";
import type { ClockSetPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { AnswerResult, MiniGamePlugin, MiniGameProps } from "../types";

const NUMBERS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** Số trên mặt đồng hồ mà kim dài chỉ vào khi ở `minute` phút (0 phút → số 12). */
const minuteNumber = (minute: number) => minute / 5 || 12;

/** Chấm: đúng; đúng giờ sai phút; hai kim đổi chỗ cho nhau; còn lại là sai giờ. */
export function gradeClock(target: { hour: number; minute: number }, hour: number, minute: number): AnswerResult {
  if (hour === target.hour && minute === target.minute) return { correct: true };
  if (hour === target.hour) return { correct: false, errorTag: "time.minute" };
  if (hour === minuteNumber(target.minute) && minute === (target.hour * 5) % 60) return { correct: false, errorTag: "time.hands" };
  return { correct: false, errorTag: "time.hour" };
}

/** Kim vẽ quanh tâm (100, 100) của khung 200×200. */
function Hand({ angle, length, width, color }: { angle: number; length: number; width: number; color: string }) {
  return (
    <line
      className="clock-hand"
      x1="100"
      y1="112"
      x2="100"
      y2={100 - length}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      style={{ transform: `rotate(${angle}deg)`, transformOrigin: "100px 100px" }}
    />
  );
}

/** Viền, mặt và 60 vạch phút (khung 200×200). */
function ClockBase() {
  return (
    <>
      <circle cx="100" cy="100" r="96" className="clock-rim" />
      <circle cx="100" cy="100" r="88" className="clock-face" />
      {Array.from({ length: 60 }, (_, i) => (
        <line
          key={i}
          x1="100"
          y1={i % 5 === 0 ? 14 : 16}
          x2="100"
          y2="20"
          className={i % 5 === 0 ? "clock-tick-big" : "clock-tick"}
          style={{ transform: `rotate(${i * 6}deg)`, transformOrigin: "100px 100px" }}
        />
      ))}
    </>
  );
}

function Hands({ hour, minute }: { hour: number; minute: number }) {
  return (
    <>
      <Hand angle={minute * 6} length={58} width={5} color="#2563eb" />
      <Hand angle={((hour % 12) + minute / 60) * 30} length={38} width={8} color="#dc2626" />
    </>
  );
}

/** Đồng hồ tĩnh (xem trước trong Xưởng, phiếu in). `hands={false}`: mặt trống để bé vẽ kim. */
export function ClockFace({ hour, minute, hands = true, label }: { hour: number; minute: number; hands?: boolean; label?: string }) {
  return (
    <svg viewBox="0 0 200 200" className="clock-static" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <ClockBase />
      {NUMBERS.map((n) => {
        const a = (n % 12) * 30 * (Math.PI / 180);
        return (
          <text key={n} x={100 + 72 * Math.sin(a)} y={100 - 72 * Math.cos(a)} textAnchor="middle" dominantBaseline="central" className="clock-text">
            {n}
          </text>
        );
      })}
      {hands && <Hands hour={hour} minute={minute} />}
      <circle cx="100" cy="100" r={hands ? 7 : 4} className="clock-pin" />
    </svg>
  );
}

/**
 * Chỉnh đồng hồ: chạm một số để đặt kim đang chọn. Kim ngắn tự nhích theo phút như đồng hồ thật (2 giờ 30 thì nằm giữa 2 và 3).
 * Gợi ý bậc 3: hai số kim cần chỉ vào sáng lên (`data-hint`).
 */
function ClockSet({ item, hintLevel, onAnswer }: MiniGameProps<ClockSetPayload>) {
  const { t } = useTranslation();
  const { hour: targetHour, minute: targetMinute, move, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  // Kim ngắn bắt đầu ở phía đối diện giờ cần chỉnh — bấm "Xong" ngay không bao giờ đúng.
  const [hour, setHour] = useState(() => ((targetHour + 5) % 12) + 1);
  const [minute, setMinute] = useState(move === "hour" ? targetMinute : 0);
  const [active, setActive] = useState<"hour" | "minute">("hour");

  const tap = (n: number) => {
    playSfx("tap");
    if (active === "hour") setHour(n);
    else setMinute((n % 12) * 5);
  };
  const hinted = (n: number) => hintLevel >= 3 && (n === targetHour || (move === "both" && n === minuteNumber(targetMinute)));

  return (
    <div className="minigame clock-set">
      {move === "both" && (
        <div className="clock-pick">
          <button type="button" className="btn clock-pick-hour" aria-pressed={active === "hour"} onClick={() => setActive("hour")}>
            {t(`minigame.clockHour${en}`)}
          </button>
          <button type="button" className="btn clock-pick-minute" aria-pressed={active === "minute"} onClick={() => setActive("minute")}>
            {t(`minigame.clockMinute${en}`)}
          </button>
        </div>
      )}
      <div className="clock-dial" role="group" aria-label={t(`minigame.clockFace${en}`)} data-active={active}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <ClockBase />
          <Hands hour={hour} minute={minute} />
          <circle cx="100" cy="100" r="7" className="clock-pin" />
        </svg>
        {NUMBERS.map((n) => {
          const a = (n % 12) * 30 * (Math.PI / 180);
          return (
            <button
              key={n}
              type="button"
              className="clock-num"
              aria-label={t(`minigame.clockNumber${en}`, { n })}
              data-hint={hinted(n) || undefined}
              style={{ left: `${50 + 36 * Math.sin(a)}%`, top: `${50 - 36 * Math.cos(a)}%` } as CSSProperties}
              onClick={() => tap(n)}
            >
              {n}
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary clock-done" onClick={() => onAnswer(gradeClock({ hour: targetHour, minute: targetMinute }, hour, minute))}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const clockSetPlugin: MiniGamePlugin<ClockSetPayload> = {
  type: "clock-set",
  payloadSchema: ClockSetPayloadSchema,
  Component: ClockSet,
};
