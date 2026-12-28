import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpellWordPayloadSchema } from "../../content/payloads";
import type { SpellWordPayload } from "../../content/types";
import { hashString, mulberry32, shuffle } from "../../lib/random";
import { speak } from "../../platform/audio";
import { playSfx } from "../../platform/sfx";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Ghép xong thì chờ chừng này (ms) cho bé nghe đọc cả từ rồi mới báo đúng. */
export const SPELL_FINISH_MS = 900;

/**
 * Ghép chữ: xem hình, chạm các thẻ chữ theo thứ tự để điền vào ô trống thành từ (`letters` — mỗi phần tử là một chữ
 * hoặc một âm như "nh", "ch"; thanh điệu đi cùng nguyên âm: "è"). Thẻ nhiễu (`distractors`) trộn lẫn.
 * Thẻ đúng thứ tự bay vào ô kế tiếp và được đọc to; thẻ sai rung lên (`spell.letter`), không ô nào đổi.
 * Gợi ý bậc 2 bỏ các thẻ nhiễu, bậc 3 làm nổi bật thẻ cần chạm tiếp. Ghép xong đọc cả từ.
 */
function SpellWord({ item, hintLevel, onAnswer }: MiniGameProps<SpellWordPayload>) {
  const { t } = useTranslation();
  const { letters, distractors = [], asset, say } = item.payload;
  const lang = item.payload.lang ?? "vi-VN";
  const tiles = useMemo(
    () => shuffle(mulberry32(hashString(item.id)), [...letters.map((text) => ({ text, extra: false })), ...distractors.map((text) => ({ text, extra: true }))]).map((tile, id) => ({ ...tile, id })),
    [item.id, letters, distractors],
  );
  // used[k] = thẻ thứ k đã nằm trong ô.
  const [used, setUsed] = useState<number[]>([]);
  const [shaking, setShaking] = useState<number | null>(null);
  const done = used.length === letters.length;
  const next = letters[used.length];
  const answer = useRef(onAnswer);
  answer.current = onAnswer;

  useEffect(() => {
    if (!done) return;
    speak(say ?? letters.join(""), lang);
    const id = setTimeout(() => answer.current({ correct: true }), SPELL_FINISH_MS);
    return () => clearTimeout(id);
  }, [done, say, letters, lang]);

  const tap = (id: number) => {
    if (done || used.includes(id)) return;
    const tile = tiles[id]!;
    if (tile.text === next) {
      setUsed((u) => [...u, id]);
      playSfx("pop");
      if (used.length + 1 < letters.length) speak(tile.text, lang);
      return;
    }
    setShaking(id);
    setTimeout(() => setShaking((s) => (s === id ? null : s)), 400);
    onAnswer({ correct: false, errorTag: "spell.letter" });
  };

  // Gợi ý bậc 3: thẻ đầu tiên chưa dùng có đúng chữ cần chạm.
  const hinted = hintLevel >= 3 && !done ? tiles.find((tile) => !used.includes(tile.id) && tile.text === next)?.id : undefined;
  return (
    <div className="minigame spell-word" data-next={next}>
      {asset && (
        <div className="spell-picture">
          <Asset k={asset} size="xl" decorative />
        </div>
      )}
      <ol className="spell-slots" aria-label={t("minigame.spellSlots")}>
        {letters.map((_, k) => {
          const tile = used[k] !== undefined ? tiles[used[k]!] : undefined;
          return (
            <li key={k} className="spell-slot" data-filled={tile ? "true" : undefined} data-done={done ? "true" : undefined}>
              {tile && (
                <motion.span initial={{ scale: 0.4, y: 24 }} animate={{ scale: 1, y: 0 }}>
                  {tile.text}
                </motion.span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="spell-tiles">
        {tiles
          .filter((tile) => !(hintLevel >= 2 && tile.extra))
          .map((tile) => {
            const inSlot = used.includes(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                className={`spell-tile${shaking === tile.id ? " shake" : ""}`}
                data-choice="true"
                data-hint={hinted === tile.id ? "true" : undefined}
                data-used={inSlot ? "true" : undefined}
                disabled={inSlot || done}
                aria-label={t("minigame.spellTile", { letter: tile.text })}
                onClick={() => tap(tile.id)}
              >
                {inSlot ? "" : tile.text}
              </button>
            );
          })}
      </div>
    </div>
  );
}

export const spellWordPlugin: MiniGamePlugin<SpellWordPayload> = {
  type: "spell-word",
  payloadSchema: SpellWordPayloadSchema,
  Component: SpellWord,
};
