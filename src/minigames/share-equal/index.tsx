import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SHARE_FRIENDS, ShareEqualPayloadSchema } from "../../content/payloads";
import type { ShareEqualPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian xem các đĩa chia đều sáng xanh trước khi chấm. */
export const SHARE_MS = 800;

/**
 * Chia đều: bát có `total` đồ vật, mỗi bạn (thú) một đĩa. Chạm đĩa → chuyển một đồ vật từ bát sang; nút "Bớt" trả lại.
 * "Xong": các đĩa bằng nhau và bát còn ít hơn số bạn → đúng (có `remainder` thì phần dư nằm lại trong bát).
 * Đĩa chưa bằng nhau → `share.unequal`; bằng nhau mà bát còn đủ chia tiếp → `share.leftover`.
 * Gợi ý bậc 3: mỗi đĩa hiện chỗ trống mờ cho đủ số cần có.
 */
function ShareEqual({ item, hintLevel, onAnswer }: MiniGameProps<ShareEqualPayload>) {
  const { t } = useTranslation();
  const { thing, total, groups, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  const each = Math.floor(total / groups);
  const [plates, setPlates] = useState<number[]>(() => Array.from({ length: groups }, () => 0));
  const [done, setDone] = useState(false);
  const left = total - plates.reduce((a, b) => a + b, 0);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), SHARE_MS);
    return () => clearTimeout(id);
  }, [done]);

  const add = (k: number) => {
    if (done || left === 0) return;
    playSfx("pop");
    setPlates((p) => p.map((n, j) => (j === k ? n + 1 : n)));
  };
  const remove = (k: number) => {
    if (done || plates[k] === 0) return;
    setPlates((p) => p.map((n, j) => (j === k ? n - 1 : n)));
  };
  const check = () => {
    if (done) return;
    const equal = plates.every((n) => n === plates[0]);
    if (!equal) {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "share.unequal" });
    } else if (left >= groups) {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "share.leftover" });
    } else {
      setDone(true);
    }
  };

  return (
    <div className="minigame share-equal" data-done={done ? "true" : undefined}>
      <div className="se-bowl" data-testid="share-bowl" data-left={left} aria-label={t(`minigame.shareBowl${en}`, { n: left, name: thing.name })} role="img">
        <Asset k="bowl" size="md" decorative />
        <span className="se-things" aria-hidden="true">
          {Array.from({ length: left }, (_, k) => (
            <Asset key={k} k={thing.asset} size="sm" decorative />
          ))}
        </span>
        <b className="se-count">{left}</b>
      </div>
      <div className="se-plates">
        {plates.map((n, k) => (
          <div key={k} className="se-friend" data-equal={done ? "true" : undefined}>
            <Asset k={SHARE_FRIENDS[k % SHARE_FRIENDS.length]!} size="md" decorative />
            <button
              type="button"
              className="se-plate"
              aria-label={t(`minigame.sharePlate${en}`, { k: k + 1, n, name: thing.name })}
              disabled={done || left === 0}
              onClick={() => add(k)}
            >
              {Array.from({ length: n }, (_, j) => (
                <Asset key={j} k={thing.asset} size="sm" decorative />
              ))}
              {hintLevel >= 3 &&
                Array.from({ length: Math.max(0, each - n) }, (_, j) => <span key={`s${j}`} className="se-slot" data-testid="share-slot" aria-hidden="true" />)}
            </button>
            <div className="se-friend-foot">
              <b>{n}</b>
              <button type="button" className="se-less" aria-label={t(`minigame.shareLess${en}`, { k: k + 1, name: thing.name })} disabled={done || n === 0} onClick={() => remove(k)}>
                −
              </button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-primary" disabled={done} onClick={check}>
        {t(en ? "minigame.doneEn" : "minigame.clockDone")}
      </button>
    </div>
  );
}

export const shareEqualPlugin: MiniGamePlugin<ShareEqualPayload> = {
  type: "share-equal",
  payloadSchema: ShareEqualPayloadSchema,
  Component: ShareEqual,
};
