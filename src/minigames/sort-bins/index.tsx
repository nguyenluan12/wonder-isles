import { useMemo, useState } from "react";
import { SortBinsPayloadSchema } from "../../content/payloads";
import type { SortBinsPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { Asset } from "../../shell/components/Asset";
import { CardContent } from "../shared/Card";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Phân loại: chạm một đồ vật rồi chạm vào nhóm đúng. */
function SortBins({ item, hintLevel, onAnswer }: MiniGameProps<SortBinsPayload>) {
  const { bins, items } = item.payload;
  const order = useMemo(() => shuffle(mulberry32(hashString(item.id)), items.map((_, i) => i)), [item.id, items]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [shakeBin, setShakeBin] = useState<string | null>(null);

  const remaining = order.filter((i) => !placed.includes(i));
  const hintItem = hintLevel >= 3 ? (selected ?? remaining[0]) : undefined;
  const hintBin = hintItem !== undefined ? items[hintItem].bin : undefined;
  const label = (i: number) => items[i].card.text ?? items[i].card.asset ?? String(i);

  const drop = (binId: string) => {
    if (selected === null) return;
    const it = items[selected];
    setSelected(null);
    if (it.bin !== binId) {
      setShakeBin(binId);
      onAnswer({ correct: false, errorTag: it.errorTag ?? "sort.wrong" });
      return;
    }
    setShakeBin(null);
    const next = [...placed, selected];
    setPlaced(next);
    if (next.length === items.length) onAnswer({ correct: true });
  };

  return (
    <div className="minigame sort">
      <div className="sort-pool" data-testid="sort-pool">
        {remaining.map((i) => (
          <button
            type="button"
            key={i}
            data-item={label(i)}
            data-hint={hintItem === i ? "true" : undefined}
            className={`card ${selected === i ? "card-selected" : ""} ${hintItem === i ? "hint-glow" : ""}`}
            onClick={() => setSelected(i)}
          >
            <CardContent card={items[i].card} />
          </button>
        ))}
      </div>
      <div className="sort-bins">
        {bins.map((b) => (
          <button
            type="button"
            key={b.id}
            aria-label={b.label}
            data-hint={hintBin === b.id ? "true" : undefined}
            className={`bin ${shakeBin === b.id ? "shake" : ""} ${hintBin === b.id ? "hint-glow" : ""}`}
            onClick={() => drop(b.id)}
          >
            <span className="bin-label">
              {b.asset && <Asset k={b.asset} size="md" />} {b.label}
            </span>
            <span className="bin-items" aria-hidden>
              {placed
                .filter((i) => items[i].bin === b.id)
                .map((i) => (
                  <span key={i} className="bin-item">
                    {items[i].card.asset ? <Asset k={items[i].card.asset!} size="sm" /> : items[i].card.text}
                  </span>
                ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export const sortBinsPlugin: MiniGamePlugin<SortBinsPayload> = {
  type: "sort-bins",
  payloadSchema: SortBinsPayloadSchema,
  Component: SortBins,
};
