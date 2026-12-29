import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ClapSyllablesPayloadSchema } from "../../content/payloads";
import type { ClapSyllablesPayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { playSfx, playTone } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm hàng hạt đúng trước khi chấm. */
export const CLAP_MS = 800;
/** Nhiều nhất bấy nhiêu tiếng vỗ (dư chỗ cho bé vỗ thừa). */
const MAX_CLAPS = 9;

/**
 * Vỗ tay theo tiếng: hình + từ (đọc to khi mở, nút "Nghe lại"); bé bấm "Vỗ tay" mỗi tiếng một lần — mỗi lần một hạt sáng lên
 * kèm tiếng trống; "Bớt một tiếng vỗ" bỏ hạt cuối. "Xong": đủ số tiếng → đúng sau `CLAP_MS`, sai → `clap.count`.
 * Gợi ý bậc 3: từ tách thành từng tiếng (ô riêng). Tiếng Anh viết liền, tách âm tiết ở gợi ý.
 */
function ClapSyllables({ item, hintLevel, onAnswer }: MiniGameProps<ClapSyllablesPayload>) {
  const { t } = useTranslation();
  const { parts, asset, lang = "vi-VN" } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const word = parts.join(en ? "" : " ");
  const speakable = canSpeak(lang);
  const [claps, setClaps] = useState(0);
  const [done, setDone] = useState(false);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (speakable) speak(word, lang);
  }, [item.id, word, lang, speakable]);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), CLAP_MS);
    return () => clearTimeout(id);
  }, [done]);

  const clap = () => {
    if (done || claps >= MAX_CLAPS) return;
    playTone(330 + claps * 40, 0.5, 0.18);
    setClaps((n) => n + 1);
  };
  const check = () => {
    if (done) return;
    if (claps === parts.length) setDone(true);
    else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "clap.count" });
    }
  };

  return (
    <div className="minigame clap-syllables" data-done={done ? "true" : undefined} data-need={parts.length - claps}>
      <div className="cs-word">
        {asset && <Asset k={asset} size="xl" />}
        {hintLevel >= 3 ? (
          <p className="cs-text" lang={en ? "en" : "vi"}>
            {parts.map((p, i) => (
              <span key={i} className="cs-part">
                {p}
              </span>
            ))}
          </p>
        ) : (
          <p className="cs-text" lang={en ? "en" : "vi"}>
            {word}
          </p>
        )}
        {speakable && (
          <button type="button" className="listen-btn" onClick={() => speak(word, lang)}>
            <Asset k="speaker" size="sm" decorative /> {t(`minigame.clapListen${en}`)}
          </button>
        )}
      </div>
      <div className="cs-beads" aria-hidden="true">
        {Array.from({ length: Math.max(claps, 1) }, (_, i) => (
          <span key={i} className="cs-bead" data-on={i < claps ? "true" : undefined} />
        ))}
      </div>
      <p className="cs-count" role="status">
        {t(`minigame.clapCount${en}${en && claps === 1 ? "One" : ""}`, { n: claps })}
      </p>
      <div className="cs-controls">
        <button type="button" className="cs-less" aria-label={t(`minigame.clapLess${en}`)} disabled={done || claps === 0} onClick={() => setClaps((n) => Math.max(0, n - 1))}>
          −
        </button>
        <button type="button" className="cs-drum" aria-label={t(`minigame.clapDrum${en}`)} disabled={done} onClick={clap}>
          <Asset k="ui-clap" size="xl" decorative />
        </button>
      </div>
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const clapSyllablesPlugin: MiniGamePlugin<ClapSyllablesPayload> = {
  type: "clap-syllables",
  payloadSchema: ClapSyllablesPayloadSchema,
  Component: ClapSyllables,
};
