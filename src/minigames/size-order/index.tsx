import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SizeOrderPayloadSchema } from "../../content/payloads";
import type { SizeOrderPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem cả dãy đã xếp xong trước khi chấm. */
export const SIZE_MS = 800;

/**
 * Xếp theo thứ tự: các vật cùng loại nhưng khác cỡ (hoặc các tháp khối cao thấp khác nhau) nằm lộn xộn; bé chạm lần lượt
 * từ nhỏ đến lớn (`small-first`) hay từ lớn đến nhỏ (`big-first`). Chạm đúng → gắn số thứ tự; chạm sai → `size.order`,
 * giữ nguyên những vật đã xếp. Gợi ý bậc 3 làm nổi bật vật cần chạm tiếp theo.
 */
function SizeOrder({ item, hintLevel, onAnswer }: MiniGameProps<SizeOrderPayload>) {
  const { t } = useTranslation();
  const { asset, name, sizes, order, style = "scale", lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const want = [...sizes].sort((a, b) => (order === "small-first" ? a - b : b - a));
  const [done, setDone] = useState<number[]>([]);
  const finished = done.length === sizes.length;
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(() => answer.current({ correct: true }), SIZE_MS);
    return () => clearTimeout(id);
  }, [finished]);
  const max = Math.max(...sizes);

  const tap = (size: number) => {
    if (finished || done.includes(size)) return;
    if (size === want[done.length]) {
      playSfx("pop");
      setDone((d) => [...d, size]);
    } else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "size.order" });
    }
  };

  return (
    <div className="minigame size-order" data-done={finished ? "true" : undefined} data-style={style}>
      <p className="so-direction">{t(order === "small-first" ? `minigame.sizeSmallFirst${en}` : `minigame.sizeBigFirst${en}`)}</p>
      <div className="so-row">
        {sizes.map((size) => {
          const rank = done.indexOf(size) + 1;
          return (
            <button
              key={size}
              type="button"
              className="so-thing"
              aria-label={t(`minigame.sizeThing${en}`, { name, size })}
              data-rank={rank || undefined}
              data-hint={hintLevel >= 3 && size === want[done.length] ? "true" : undefined}
              disabled={finished || rank > 0}
              onClick={() => tap(size)}
            >
              {style === "tower" ? (
                <span className="so-tower" aria-hidden="true">
                  {Array.from({ length: size }, (_, k) => (
                    <span key={k} className="so-block" />
                  ))}
                </span>
              ) : (
                <span className="so-pic" style={{ width: `${1.4 + (2.2 * size) / max}rem` }} aria-hidden="true">
                  <Asset k={asset} size="xl" decorative />
                </span>
              )}
              {rank > 0 && <b className="so-rank">{rank}</b>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const sizeOrderPlugin: MiniGamePlugin<SizeOrderPayload> = {
  type: "size-order",
  payloadSchema: SizeOrderPayloadSchema,
  Component: SizeOrder,
};
