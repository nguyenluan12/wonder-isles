import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { moneyText, payWith } from "../../content/money";
import { MoneyPayPayloadSchema } from "../../content/payloads";
import type { MoneyPayPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** "7.000" — số in trên tờ tiền. */
const face = (v: number) => v.toLocaleString("de-DE");

/** Tờ tiền vẽ bằng CSS, màu gần với tiền polymer thật (data-value chọn màu). */
export function Note({ value }: { value: number }) {
  return (
    <span className="note-art" data-value={value} aria-hidden="true">
      <span className="note-value">{face(value)}</span>
    </span>
  );
}

/**
 * Trả tiền: chạm tờ trong ví để đưa (khay "Em đưa"), chạm tờ trong khay để lấy lại, bấm "Trả tiền" để chấm.
 * Tổng tiền đang đưa hiện ngay (Tán: từ gợi ý bậc 1). Gợi ý bậc 3 tô sáng các mệnh giá của một cách trả đúng.
 */
function MoneyPay({ item, tier, hintLevel, onAnswer }: MiniGameProps<MoneyPayPayload>) {
  const { t } = useTranslation();
  const { price, notes, asset } = item.payload;
  const [given, setGiven] = useState<{ id: number; value: number }[]>([]);
  const [nextId, setNextId] = useState(0);
  const total = given.reduce((s, g) => s + g.value, 0);
  const plan = hintLevel >= 3 ? new Set(payWith(price, notes) ?? []) : null;
  const showTotal = tier !== "tan" || hintLevel >= 1;
  const wallet = [...notes].sort((a, b) => a - b);

  const give = (value: number) => {
    playSfx("coin");
    setGiven((g) => [...g, { id: nextId, value }]);
    setNextId((n) => n + 1);
  };
  const takeBack = (id: number) => {
    playSfx("tap");
    setGiven((g) => g.filter((x) => x.id !== id));
  };
  const pay = () => {
    if (total === price) onAnswer({ correct: true });
    else onAnswer({ correct: false, errorTag: total > price ? "money.pay-more" : "money.pay-less" });
  };

  return (
    <div className="minigame money-pay">
      <div className="money-goods">
        {asset && <Asset k={asset} size="xl" decorative />}
        <span className="money-tag">{moneyText(price)}</span>
      </div>
      <div className="money-tray" role="group" aria-label={t("minigame.tray")}>
        <div className="money-tray-notes">
          <AnimatePresence initial={false}>
            {given.map((g) => (
              <motion.button
                key={g.id}
                type="button"
                className="money-note"
                aria-label={t("minigame.noteBack", { value: moneyText(g.value) })}
                initial={{ y: 40, opacity: 0, rotate: -8 }}
                animate={{ y: 0, opacity: 1, rotate: (g.id % 3) * 4 - 4 }}
                exit={{ y: 40, opacity: 0 }}
                onClick={() => takeBack(g.id)}
              >
                <Note value={g.value} />
              </motion.button>
            ))}
          </AnimatePresence>
          {given.length === 0 && <span className="money-empty">{t("minigame.trayEmpty")}</span>}
        </div>
        {showTotal && <strong className="money-total">{moneyText(total)}</strong>}
      </div>
      <div className="money-wallet" role="group" aria-label={t("minigame.wallet")}>
        {wallet.map((v) => (
          <button
            key={v}
            type="button"
            className="money-note"
            aria-label={t("minigame.note", { value: moneyText(v) })}
            data-hint={plan?.has(v) || undefined}
            onClick={() => give(v)}
          >
            <Note value={v} />
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary money-pay-btn" disabled={given.length === 0} onClick={pay}>
        {t("minigame.pay")}
      </button>
    </div>
  );
}

export const moneyPayPlugin: MiniGamePlugin<MoneyPayPayload> = {
  type: "money-pay",
  payloadSchema: MoneyPayPayloadSchema,
  Component: MoneyPay,
};
