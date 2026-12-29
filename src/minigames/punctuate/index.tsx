import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PunctuatePayloadSchema } from "../../content/payloads";
import type { PunctuatePayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm câu đã đủ dấu trước khi chấm đúng. */
export const PUNCT_MS = 800;

type Mark = PunctuatePayload["palette"][number];
const MARK_KEY: Record<Mark, string> = { ".": "dot", ",": "comma", "?": "question", "!": "exclaim", ":": "colon" };

/**
 * Đặt dấu câu: bảng dấu ở trên (chọn một dấu), câu ở dưới với một chỗ trống sau mỗi chữ. Chạm chỗ trống → đặt dấu đang chọn;
 * chạm chỗ đã có đúng dấu đó → bỏ. "Xong": mọi chỗ khớp `marks` → đúng sau `PUNCT_MS`, sai → `punct.miss` (giữ nguyên để sửa).
 * Gợi ý bậc 3 sáng chỗ đầu tiên cần sửa. `data-next="i:dấu"` (dấu rỗng = bỏ) cho E2E.
 */
function Punctuate({ item, hintLevel, onAnswer }: MiniGameProps<PunctuatePayload>) {
  const { t } = useTranslation();
  const { words, marks, palette, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const [placed, setPlaced] = useState<(Mark | null)[]>(() => words.map(() => null));
  const [pen, setPen] = useState<Mark>(palette[0]!);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), PUNCT_MS);
    return () => clearTimeout(id);
  }, [done]);

  const wrong = placed.findIndex((m, i) => m !== marks[i]);
  const name = (m: Mark) => t(`minigame.punct_${MARK_KEY[m]}${en}`);
  const tap = (i: number) => {
    if (done) return;
    playSfx("pop");
    setPlaced((p) => p.map((m, j) => (j === i ? (m === pen ? null : pen) : m)));
  };
  const check = () => {
    if (done) return;
    if (wrong < 0) setDone(true);
    else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "punct.miss" });
    }
  };

  return (
    <div className="minigame punctuate" data-done={done ? "true" : undefined} data-next={wrong >= 0 ? `${wrong}:${marks[wrong] ?? ""}` : ""}>
      <div className="pu-palette" role="group" aria-label={t(`minigame.punctPalette${en}`)}>
        {palette.map((m) => (
          <button key={m} type="button" className="pu-mark" aria-label={name(m)} aria-pressed={pen === m} disabled={done} onClick={() => setPen(m)}>
            {m}
          </button>
        ))}
      </div>
      <p className="pu-sentence" role="group" aria-label={t(`minigame.punctSentence${en}`)} lang={en ? "en" : "vi"}>
        {words.map((w, i) => (
          <span key={i} className="pu-word">
            {w}
            <button
              type="button"
              className="pu-gap"
              aria-label={placed[i] ? t(`minigame.punctGapMark${en}`, { word: w, mark: name(placed[i]!) }) : t(`minigame.punctGap${en}`, { word: w })}
              data-filled={placed[i] ? "true" : undefined}
              data-hint={hintLevel >= 3 && !done && i === wrong ? "true" : undefined}
              disabled={done}
              onClick={() => tap(i)}
            >
              {placed[i] ?? ""}
            </button>
          </span>
        ))}
      </p>
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const punctuatePlugin: MiniGamePlugin<PunctuatePayload> = {
  type: "punctuate",
  payloadSchema: PunctuatePayloadSchema,
  Component: Punctuate,
};
