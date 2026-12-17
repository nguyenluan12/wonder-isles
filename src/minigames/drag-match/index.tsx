import { useMemo, useState } from "react";
import { DragMatchPayloadSchema } from "../../content/payloads";
import type { DragMatchPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { CardContent } from "../shared/Card";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Ghép cặp bằng cách chạm thẻ bên trái rồi chạm thẻ bên phải — hợp với cảm ứng và trẻ nhỏ. */
function DragMatch({ item, hintLevel, onAnswer }: MiniGameProps<DragMatchPayload>) {
  const { pairs } = item.payload;
  const rights = useMemo(
    () => shuffle(mulberry32(hashString(item.id)), pairs.map((p, pairIndex) => ({ card: p.right, pairIndex }))),
    [item.id, pairs],
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState<number | null>(null);

  const firstUnmatched = pairs.findIndex((_, i) => !matched.includes(i));
  const hintPair = hintLevel >= 3 ? (selected ?? firstUnmatched) : null;

  const pickRight = (pairIndex: number) => {
    if (selected === null || matched.includes(pairIndex)) return;
    if (pairIndex === selected) {
      const next = [...matched, pairIndex];
      setMatched(next);
      setSelected(null);
      if (next.length === pairs.length) onAnswer({ correct: true });
    } else {
      setWrongFlash(pairIndex);
      setSelected(null);
      onAnswer({ correct: false, errorTag: "match.wrong" });
    }
  };

  return (
    <div className="minigame match">
      <div className="match-col">
        {pairs.map((p, i) => (
          <button
            type="button"
            key={i}
            className={`card ${selected === i ? "card-selected" : ""} ${matched.includes(i) ? "card-matched" : ""} ${hintPair === i ? "hint-glow" : ""}`}
            data-hint={hintPair === i ? "true" : undefined}
            disabled={matched.includes(i)}
            onClick={() => {
              setWrongFlash(null);
              setSelected(i);
            }}
          >
            <CardContent card={p.left} />
          </button>
        ))}
      </div>
      <div className="match-col">
        {rights.map(({ card, pairIndex }) => (
          <button
            type="button"
            key={pairIndex}
            className={`card ${matched.includes(pairIndex) ? "card-matched" : ""} ${wrongFlash === pairIndex ? "shake" : ""} ${hintPair === pairIndex ? "hint-glow" : ""}`}
            data-hint={hintPair === pairIndex ? "true" : undefined}
            disabled={matched.includes(pairIndex)}
            onClick={() => pickRight(pairIndex)}
          >
            <CardContent card={card} />
          </button>
        ))}
      </div>
    </div>
  );
}

export const dragMatchPlugin: MiniGamePlugin<DragMatchPayload> = {
  type: "drag-match",
  payloadSchema: DragMatchPayloadSchema,
  Component: DragMatch,
};
