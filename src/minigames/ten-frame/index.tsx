import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { TenFramePayloadSchema } from "../../content/payloads";
import type { TenFramePayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm khung đã đủ trước khi chấm đúng. */
export const FRAME_MS = 800;

/**
 * Khung mười: một hoặc hai khung 2×5. `given` ô đầu (theo hàng) có sẵn chấm và bị khóa; bé chạm ô trống để thêm chấm, chạm lại
 * để bỏ. "Xong": tổng bằng `target` → đúng sau `FRAME_MS`, sai → `frame.count` (giữ nguyên để bé sửa).
 * `take` (phép trừ): chấm có sẵn chạm được để gạch bớt (chạm lại để bỏ gạch), ô trống khóa.
 * Gợi ý bậc 3: sáng các ô trống cần thêm (hoặc các chấm thêm thừa cần bỏ; khi bớt: các chấm cuối cần gạch). `data-target`/`data-total` cho E2E.
 */
function TenFrame({ item, hintLevel, onAnswer }: MiniGameProps<TenFramePayload>) {
  const { t } = useTranslation();
  const { frames, given, target, asset, lang, take } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const size = frames * 10;
  const [added, setAdded] = useState<boolean[]>(() => Array.from({ length: size }, () => false));
  const [done, setDone] = useState(false);
  // Khi bớt, `added[i]` (i < given) nghĩa là chấm có sẵn đã bị gạch.
  const marked = added.filter(Boolean).length;
  const total = take ? given - marked : given + marked;
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), FRAME_MS);
    return () => clearTimeout(id);
  }, [done]);

  // Gợi ý: ô trống đầu tiên cần thêm, hoặc chấm thêm sau cùng cần bỏ.
  const hinted = new Set<number>();
  if (hintLevel >= 3 && !done && take) {
    if (total > target) for (let i = given - 1; i >= 0 && hinted.size < total - target; i--) if (!added[i]) hinted.add(i);
    if (total < target) for (let i = 0; i < given && hinted.size < target - total; i++) if (added[i]) hinted.add(i);
  } else if (hintLevel >= 3 && !done) {
    if (total < target) {
      for (let i = given; i < size && hinted.size < target - total; i++) if (!added[i]) hinted.add(i);
    } else if (total > target) {
      for (let i = size - 1; i >= given && hinted.size < total - target; i--) if (added[i]) hinted.add(i);
    }
  }

  const toggle = (i: number) => {
    if (done || (take ? i >= given : i < given)) return;
    playSfx("pop");
    setAdded((a) => a.map((v, j) => (j === i ? !v : v)));
  };
  const check = () => {
    if (done) return;
    if (total === target) setDone(true);
    else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "frame.count" });
    }
  };

  const counter = asset ? <Asset k={asset} size="sm" decorative /> : <span className="tf-dot" aria-hidden="true" />;
  return (
    <div className="minigame ten-frame" data-done={done ? "true" : undefined} data-target={target} data-total={total}>
      {Array.from({ length: frames }, (_, f) => (
        <div key={f} className="tf-frame" role="group" aria-label={t(`minigame.${f === 0 ? "frameGroup" : "frameGroup2"}${en}`)}>
          {Array.from({ length: 10 }, (_, k) => {
            const i = f * 10 + k;
            const fixed = i < given;
            const on = fixed || added[i]!;
            if (take) {
              return (
                <button
                  key={i}
                  type="button"
                  className="tf-cell"
                  aria-label={t(`minigame.frameCell${en}`, { n: i + 1 })}
                  aria-pressed={fixed ? added[i] : undefined}
                  data-crossed={fixed && added[i] ? "true" : undefined}
                  data-hint={hinted.has(i) ? "true" : undefined}
                  disabled={!fixed || done}
                  onClick={() => toggle(i)}
                >
                  {fixed && counter}
                </button>
              );
            }
            return (
              <button
                key={i}
                type="button"
                className="tf-cell"
                aria-label={t(`minigame.${fixed ? "frameGiven" : "frameCell"}${en}`, { n: i + 1 })}
                aria-pressed={fixed ? undefined : added[i]}
                data-given={fixed ? "true" : undefined}
                data-hint={hinted.has(i) ? "true" : undefined}
                disabled={fixed || done}
                onClick={() => toggle(i)}
              >
                {on && counter}
              </button>
            );
          })}
        </div>
      ))}
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const tenFramePlugin: MiniGamePlugin<TenFramePayload> = {
  type: "ten-frame",
  payloadSchema: TenFramePayloadSchema,
  Component: TenFrame,
};
