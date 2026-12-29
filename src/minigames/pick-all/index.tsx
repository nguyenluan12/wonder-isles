import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PickAllPayloadSchema } from "../../content/payloads";
import type { PickAllPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/**
 * Chọn hết: bé chạm để chọn / bỏ chọn mọi thẻ hợp (vd. "Trời mưa, em mang gì?"), rồi bấm "Xong".
 * Đúng khi chọn đủ mọi thẻ `ok` và không thẻ sai nào. Sai: có thẻ sai → `errorTag` của thẻ sai đầu tiên (nếu có);
 * chỉ thiếu → `pick.missed`. Gợi ý bậc 2 bỏ một thẻ sai chưa chọn; bậc 3 làm nổi bật các thẻ đúng còn thiếu.
 */
function PickAll({ item, hintLevel, onAnswer }: MiniGameProps<PickAllPayload>) {
  const { t } = useTranslation();
  const { cards, scene } = item.payload;
  const [picked, setPicked] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const removed = hintLevel >= 2 ? cards.find((c) => !c.ok && !picked.includes(c.id))?.id : undefined;

  const toggle = (id: string) => {
    if (solved) return;
    playSfx("pop");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const check = () => {
    const wrong = cards.find((c) => !c.ok && picked.includes(c.id));
    if (wrong) return onAnswer(wrong.errorTag ? { correct: false, errorTag: wrong.errorTag } : { correct: false });
    if (cards.some((c) => c.ok && !picked.includes(c.id))) return onAnswer({ correct: false, errorTag: "pick.missed" });
    setSolved(true);
    onAnswer({ correct: true });
  };

  return (
    <div className="minigame pick-all" data-solved={solved ? "true" : undefined}>
      {scene && (
        <div className="pick-scene">
          <Asset k={scene} size="xl" />
        </div>
      )}
      <div className="pick-grid">
        {cards
          .filter((c) => c.id !== removed)
          .map((c) => {
            const on = picked.includes(c.id);
            const hint = hintLevel >= 3 && c.ok && !on && !solved;
            return (
              <button
                key={c.id}
                type="button"
                className={`choice pick-card${hint ? " hint-glow" : ""}`}
                aria-pressed={on}
                data-choice="true"
                data-right={c.ok ? "true" : undefined}
                data-ok={solved && c.ok ? "true" : undefined}
                data-hint={hint ? "true" : undefined}
                disabled={solved}
                onClick={() => toggle(c.id)}
              >
                {c.asset && <Asset k={c.asset} size="lg" decorative={!!c.text} />}
                {c.text && <span className="card-text">{c.text}</span>}
                <span className="pick-check" aria-hidden="true">
                  {on ? "✓" : ""}
                </span>
              </button>
            );
          })}
      </div>
      <button type="button" className="btn btn-primary" disabled={picked.length === 0 || solved} onClick={check}>
        {t("minigame.clockDone")}
      </button>
    </div>
  );
}

export const pickAllPlugin: MiniGamePlugin<PickAllPayload> = {
  type: "pick-all",
  payloadSchema: PickAllPayloadSchema,
  Component: PickAll,
};
