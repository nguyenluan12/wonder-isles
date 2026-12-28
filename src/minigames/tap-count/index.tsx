import { motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TapCountPayloadSchema } from "../../content/payloads";
import type { TapCountPayload } from "../../content/types";
import { speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import { ChoiceGrid } from "../shared/ChoiceGrid";
import type { MiniGamePlugin, MiniGameProps } from "../types";

const WORDS = {
  "vi-VN": ["một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"],
  "en-US": ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
};

/**
 * Chạm để đếm: mỗi lần chạm một đồ vật chưa đếm, nó được gắn số tiếp theo và đọc to ("một", "hai"…).
 * Đếm xong (hoặc không cần đếm hết) bé chạm số đúng. Chỉ bằng một nhóm → `count.only-one-group`, số khác → `count.sequence`.
 * Chọn số bằng `ChoiceGrid` chung (số sai bị khóa, gợi ý bậc 2 bỏ một số sai, bậc 3 làm nổi bật số đúng).
 */
function TapCount({ item, hintLevel, onAnswer }: MiniGameProps<TapCountPayload>) {
  const { t } = useTranslation();
  const { groups, choices } = item.payload;
  const lang = item.payload.lang === "en-US" ? "en-US" : "vi-VN";
  const total = groups.reduce((s, g) => s + g.count, 0);
  // order[k] = số thứ tự đã gắn cho đồ vật thứ k (0 = chưa đếm).
  const [order, setOrder] = useState<number[]>(() => Array<number>(total).fill(0));
  const counted = order.filter(Boolean).length;

  const tap = (k: number) => {
    if (order[k]) return;
    const n = counted + 1;
    setOrder((o) => o.map((v, i) => (i === k ? n : v)));
    playSfx("pop");
    speak(WORDS[lang][n - 1] ?? String(n), lang);
  };

  let k = 0;
  return (
    <div className="minigame tap-count">
      <div className="tap-count-field" role="group" aria-label={t("minigame.tapCount")}>
        {groups.map((g, gi) => (
          <div key={gi} className="tap-count-group-wrap">
            {gi > 0 && (
              <span className="tap-count-plus" aria-hidden="true">
                +
              </span>
            )}
            <div className="tap-count-group">
              {Array.from({ length: g.count }, () => {
                const idx = k++;
                const n = order[idx]!;
                return (
                  <button
                    key={idx}
                    type="button"
                    className="tap-count-thing"
                    data-counted={n ? "true" : undefined}
                    aria-label={n ? t("minigame.counted", { n }) : t("minigame.countMe")}
                    onClick={() => tap(idx)}
                  >
                    <Asset k={g.asset} size="lg" decorative />
                    {n > 0 && (
                      <motion.span className="tap-count-badge" initial={{ scale: 0 }} animate={{ scale: 1 }} aria-hidden="true">
                        {n}
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="tap-count-tools">
        <button type="button" className="btn btn-ghost" disabled={counted === 0} onClick={() => setOrder(Array<number>(total).fill(0))}>
          {t("minigame.countAgain")}
        </button>
      </div>
      <ChoiceGrid
        choices={choices.map((n) => ({ id: `n${n}`, text: String(n), ...(n === total ? {} : { errorTag: groups.length > 1 && groups.some((g) => g.count === n) ? "count.only-one-group" : "count.sequence" }) }))}
        answerId={`n${total}`}
        hintLevel={hintLevel}
        onAnswer={onAnswer}
      />
    </div>
  );
}

export const tapCountPlugin: MiniGamePlugin<TapCountPayload> = {
  type: "tap-count",
  payloadSchema: TapCountPayloadSchema,
  Component: TapCount,
};
