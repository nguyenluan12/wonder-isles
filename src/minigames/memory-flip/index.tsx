import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MemoryFlipPayloadSchema } from "../../content/payloads";
import type { MemoryFlipPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { canSpeak, speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { CardContent } from "../shared/Card";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem trước tất cả thẻ: nhiều cặp thì xem lâu hơn. */
export const previewMs = (pairs: number) => 1400 + pairs * 500;
/** Hai thẻ không khớp ngửa bao lâu rồi úp lại. */
export const FLIP_BACK_MS = 1000;

/**
 * Lật thẻ tìm cặp: xem trước tất cả thẻ, úp lại, lật từng đôi. Hai nửa của một cặp khác kiểu
 * (chữ ↔ hình, từ ↔ nghĩa) nên trẻ vừa nhớ vừa phải hiểu. Lượt dò đầu tiên không tính sai;
 * chỉ tính sai khi bạn của thẻ vừa lật đã từng lộ ra mà trẻ vẫn chọn nhầm.
 */
function MemoryFlip({ item, hintLevel, onAnswer }: MiniGameProps<MemoryFlipPayload>) {
  const { t } = useTranslation();
  const { pairs, lang = "en-US" } = item.payload;
  const say = (pair: number) => {
    const word = pairs[pair]?.say;
    if (word && canSpeak(lang)) speak(word, lang);
  };
  const cards = useMemo(
    () => shuffle(mulberry32(hashString(item.id)), pairs.flatMap((p, pair) => [{ card: p.left, pair }, { card: p.right, pair }])),
    [item.id, pairs],
  );
  const [peek, setPeek] = useState(true);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [justMatched, setJustMatched] = useState<number | null>(null);
  const seen = useRef(new Set<number>());

  // Xem trước lúc bắt đầu; gợi ý bậc 2 cho xem lại một lần nữa.
  useEffect(() => {
    if (!peek) return;
    const id = setTimeout(() => setPeek(false), previewMs(pairs.length));
    return () => clearTimeout(id);
  }, [peek, pairs.length]);
  useEffect(() => {
    if (hintLevel === 2) setPeek(true);
  }, [hintLevel]);

  // Hai thẻ không khớp: úp lại sau một nhịp.
  useEffect(() => {
    if (open.length < 2) return;
    const id = setTimeout(() => setOpen([]), FLIP_BACK_MS);
    return () => clearTimeout(id);
  }, [open]);

  const unmatched = cards.findIndex((c) => !matched.includes(c.pair));
  const hintPair = hintLevel >= 3 && unmatched >= 0 ? (open.length === 1 ? cards[open[0]!]!.pair : cards[unmatched]!.pair) : null;

  const tap = (slot: number) => {
    const card = cards[slot]!;
    if (peek || open.length >= 2 || open.includes(slot) || matched.includes(card.pair)) return;
    if (open.length === 0) {
      playSfx("pop");
      say(card.pair);
      setOpen([slot]);
      seen.current.add(slot);
      return;
    }
    const first = open[0]!;
    const firstCard = cards[first]!;
    say(card.pair);
    if (firstCard.pair === card.pair) {
      const next = [...matched, card.pair];
      setMatched(next);
      setJustMatched(card.pair);
      setOpen([]);
      seen.current.add(slot);
      if (next.length === pairs.length) onAnswer({ correct: true });
      else playSfx("correct");
      return;
    }
    const partnerSlot = cards.findIndex((c, i) => i !== first && c.pair === firstCard.pair);
    const knew = seen.current.has(partnerSlot);
    seen.current.add(slot);
    setOpen([first, slot]);
    if (knew) onAnswer({ correct: false, errorTag: "match.wrong" });
    else playSfx("boing");
  };

  const cols = cards.length <= 4 ? 2 : cards.length <= 6 ? 3 : 4;
  return (
    <div className="minigame memory" data-peek={peek || undefined}>
      <div className="memory-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cards.map((c, i) => {
          const up = peek || open.includes(i) || matched.includes(c.pair);
          const hint = hintPair === c.pair && !matched.includes(c.pair);
          return (
            <button
              type="button"
              key={i}
              className={`memory-card ${matched.includes(c.pair) ? "memory-matched" : ""} ${justMatched === c.pair ? "memory-pop" : ""} ${hint ? "hint-glow" : ""}`}
              data-face={up ? "up" : "down"}
              data-hint={hint ? "true" : undefined}
              aria-label={up ? undefined : t("minigame.memory.faceDown", { n: i + 1 })}
              onClick={() => tap(i)}
            >
              <span className="memory-inner">
                <span className="memory-front card">{up && <CardContent card={c.card} />}</span>
                <span className="memory-back" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
      <p className="memory-note" aria-live="polite">
        {peek ? t("minigame.memory.look") : t("minigame.memory.find", { left: pairs.length - matched.length })}
      </p>
    </div>
  );
}

export const memoryFlipPlugin: MiniGamePlugin<MemoryFlipPayload> = {
  type: "memory-flip",
  payloadSchema: MemoryFlipPayloadSchema,
  Component: MemoryFlip,
};
