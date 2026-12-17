import { useMemo, useState } from "react";
import { OrderSequencePayloadSchema } from "../../content/payloads";
import type { OrderSequencePayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { canSpeak, speak } from "../../platform/audio";
import type { MiniGamePlugin, MiniGameProps } from "../types";

function OrderSequence({ item, hintLevel, onAnswer }: MiniGameProps<OrderSequencePayload>) {
  const { tokens, lang } = item.payload;
  const pool = useMemo(() => {
    const idx = tokens.map((_, i) => i);
    const mixed = shuffle(mulberry32(hashString(item.id)), idx);
    // Không bao giờ bày sẵn đúng thứ tự.
    return mixed.every((v, i) => v === i) ? [...mixed.slice(1), mixed[0]] : mixed;
  }, [item.id, tokens]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [shake, setShake] = useState(false);

  const say = (word: string) => {
    if (lang && canSpeak(lang)) speak(word, lang);
  };

  const place = (tokenIndex: number) => {
    say(tokens[tokenIndex]);
    setShake(false);
    const next = [...placed, tokenIndex];
    if (next.length < tokens.length) {
      setPlaced(next);
      return;
    }
    const correct = next.every((t, i) => tokens[t] === tokens[i]);
    if (correct) {
      setPlaced(next);
      onAnswer({ correct: true });
    } else {
      setPlaced([]);
      setShake(true);
      onAnswer({ correct: false, errorTag: "order.wrong" });
    }
  };

  const nextWord = tokens[placed.length];
  const hintIndex = hintLevel >= 3 ? pool.find((t) => !placed.includes(t) && tokens[t] === nextWord) : undefined;

  return (
    <div className="minigame order">
      <div className={`order-answer ${shake ? "shake" : ""}`} data-testid="order-answer">
        {placed.map((t) => (
          <button type="button" key={t} className="token token-placed" data-token={tokens[t]} onClick={() => setPlaced((p) => p.filter((x) => x !== t))}>
            {tokens[t]}
          </button>
        ))}
      </div>
      <div className="order-pool" data-testid="order-pool">
        {pool
          .filter((t) => !placed.includes(t))
          .map((t) => (
            <button
              type="button"
              key={t}
              className={`token ${hintIndex === t ? "hint-glow" : ""}`}
              data-token={tokens[t]}
              data-hint={hintIndex === t ? "true" : undefined}
              onClick={() => place(t)}
            >
              {tokens[t]}
            </button>
          ))}
      </div>
    </div>
  );
}

export const orderSequencePlugin: MiniGamePlugin<OrderSequencePayload> = {
  type: "order-sequence",
  payloadSchema: OrderSequencePayloadSchema,
  Component: OrderSequence,
};
