import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SoundLabPayloadSchema } from "../../content/payloads";
import type { SoundLabPayload } from "../../content/types";
import { playTone } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Số gợn sóng vẽ ra theo độ cao (trầm: thưa, cao: dày) — để bé "thấy" được tiếng, kể cả khi tắt loa. */
const waveCount = (freq: number) => Math.max(2, Math.min(9, Math.round(Math.log2(freq / 55) * 1.6)));

/**
 * Thí nghiệm âm thanh: chạm từng vật để nghe (và thấy sóng âm: cao = sóng dày, to = sóng cao), rồi chọn vật
 * kêu to / nhỏ / cao / trầm nhất và bấm "Là cái này!". Chọn sai: vật đó mờ đi, bé chọn lại.
 */
function SoundLab({ item, hintLevel, onAnswer }: MiniGameProps<SoundLabPayload>) {
  const { t } = useTranslation();
  const { options, answerId, misconceptionTag } = item.payload;
  const [picked, setPicked] = useState<string | null>(null);
  const [heard, setHeard] = useState<Set<string>>(() => new Set());
  const [ruledOut, setRuledOut] = useState<Set<string>>(() => new Set());
  const [playing, setPlaying] = useState<string | null>(null);
  const hintDropped = hintLevel >= 2 && options.length > 2 ? options.find((o) => o.id !== answerId)?.id : undefined;

  const listen = (id: string) => {
    const o = options.find((x) => x.id === id)!;
    playTone(o.freq, o.volume);
    setHeard((h) => new Set(h).add(id));
    setPicked(id);
    setPlaying(id);
    setTimeout(() => setPlaying((p) => (p === id ? null : p)), 900);
  };

  const check = () => {
    if (!picked) return;
    if (picked === answerId) {
      onAnswer({ correct: true });
      return;
    }
    setRuledOut((r) => new Set(r).add(picked));
    setPicked(null);
    onAnswer(misconceptionTag ? { correct: false, errorTag: misconceptionTag } : { correct: false });
  };

  return (
    <div className="minigame slab">
      <div className="slab-row">
        {options.map((o) => {
          const out = ruledOut.has(o.id) || o.id === hintDropped;
          const n = waveCount(o.freq);
          return (
            <button
              key={o.id}
              type="button"
              className={`slab-card ${hintLevel >= 3 && o.id === answerId ? "hint-glow" : ""}`}
              aria-pressed={picked === o.id}
              aria-label={o.name}
              data-heard={heard.has(o.id) ? "true" : undefined}
              data-playing={playing === o.id ? "true" : undefined}
              data-hint={hintLevel >= 3 && o.id === answerId ? "true" : undefined}
              disabled={out}
              onClick={() => listen(o.id)}
            >
              <Asset k={o.asset} size="xl" decorative />
              <span className="slab-name">{o.name}</span>
              <svg className="slab-wave" viewBox="0 0 100 40" aria-hidden preserveAspectRatio="none">
                {heard.has(o.id) && (
                  <path
                    d={Array.from({ length: n * 8 + 1 }, (_, i) => {
                      const x = (i / (n * 8)) * 100;
                      const y = 20 - Math.sin((i / 8) * Math.PI * 2) * (4 + 14 * o.volume);
                      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
                    }).join(" ")}
                  />
                )}
              </svg>
              <span className="slab-ear" aria-hidden>
                <Asset k="speaker" size="sm" decorative />
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary slab-check" disabled={!picked} onClick={check}>
        {t("minigame.soundPick")}
      </button>
    </div>
  );
}

export const soundLabPlugin: MiniGamePlugin<SoundLabPayload> = {
  type: "sound-lab",
  payloadSchema: SoundLabPayloadSchema,
  Component: SoundLab,
};
