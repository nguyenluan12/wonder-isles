import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToneMarkPayloadSchema } from "../../content/payloads";
import { placeTone, stripTone, TONES, toneGlyph, toneOf, type Tone } from "../../content/tones";
import type { ToneMarkPayload } from "../../content/types";
import { canSpeak, speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Đặt dấu thanh: bé thấy hình và tiếng chưa có dấu ("ca"), chạm một trong sáu dấu → tiếng hiện dấu đó và được đọc to
 * ("cà", "cá"…), rồi bấm Xong. Nhầm hỏi/ngã → `tone.hoi-nga`, nhầm khác → `tone.mark`. Gợi ý bậc 2 bỏ một dấu sai
 * (khác hỏi/ngã), bậc 3 làm sáng dấu đúng.
 */
function ToneMark({ item, hintLevel, onAnswer }: MiniGameProps<ToneMarkPayload>) {
  const { t } = useTranslation();
  const { word, asset } = item.payload;
  const base = stripTone(word);
  const right = toneOf(word);
  const [chosen, setChosen] = useState<Tone | null>(null);
  const [solved, setSolved] = useState(false);
  // Bỏ một dấu sai cố định theo từ (không bỏ cặp hỏi/ngã — đó là chỗ bé hay nhầm).
  const hidden = useMemo(() => {
    const wrong = TONES.filter((x) => x !== right && !(["hoi", "nga"] as Tone[]).includes(x));
    return wrong[[...word].reduce((s, c) => s + c.charCodeAt(0), 0) % wrong.length]!;
  }, [word, right]);
  const shown = placeTone(base, chosen ?? "none");

  const choose = (tone: Tone) => {
    if (solved) return;
    setChosen(tone);
    playSfx("pop");
    const say = placeTone(base, tone);
    if (canSpeak("vi-VN")) speak(say, "vi-VN");
  };
  const done = () => {
    if (!chosen || solved) return;
    if (chosen === right) {
      setSolved(true);
      onAnswer({ correct: true });
      return;
    }
    playSfx("boing");
    const mix = (["hoi", "nga"] as Tone[]).includes(chosen) && (["hoi", "nga"] as Tone[]).includes(right);
    onAnswer({ correct: false, errorTag: mix ? "tone.hoi-nga" : "tone.mark" });
  };

  return (
    <div className="minigame tone-mark" data-solved={solved ? "true" : undefined}>
      {asset && <Asset k={asset} size="xl" />}
      <p className="tm-word" data-testid="tone-word" lang="vi" data-chosen={chosen ?? undefined}>
        {shown}
      </p>
      <div className="tm-tones">
        {TONES.filter((x) => !(hintLevel >= 2 && x === hidden)).map((tone) => (
          <button
            key={tone}
            type="button"
            className="tm-tone"
            aria-label={t(`minigame.tone_${tone}`)}
            aria-pressed={chosen === tone}
            data-right={tone === right ? "true" : undefined}
            data-hint={hintLevel >= 3 && tone === right ? "true" : undefined}
            disabled={solved}
            onClick={() => choose(tone)}
          >
            <span className="tm-glyph" aria-hidden="true">
              {toneGlyph(tone)}
            </span>
            <span className="tm-name" aria-hidden="true">
              {t(`minigame.toneShort_${tone}`)}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary tm-done" disabled={!chosen || solved} onClick={done}>
        {t("minigame.clockDone")}
      </button>
    </div>
  );
}

export const toneMarkPlugin: MiniGamePlugin<ToneMarkPayload> = {
  type: "tone-mark",
  payloadSchema: ToneMarkPayloadSchema,
  Component: ToneMark,
};
