import type { Card as CardData } from "../../content/types";
import { Asset } from "../../shell/components/Asset";

/** Nội dung một thẻ/lựa chọn: hình (lặp `count` lần) và/hoặc chữ. */
export function CardContent({ card, count: given }: { card: CardData; count?: number }) {
  const count = given ?? card.count;
  return (
    <>
      {card.asset && (
        <span className="card-assets">
          {Array.from({ length: count ?? 1 }, (_, i) => (
            <Asset k={card.asset!} key={i} size={count && count > 1 ? "sm" : "lg"} />
          ))}
        </span>
      )}
      {card.text && <span className="card-text">{card.text}</span>}
    </>
  );
}
