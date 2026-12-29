import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { WordSearchPayloadSchema } from "../../content/payloads";
import type { WordSearchPayload } from "../../content/types";
import { cellsOf, letters, wordAt, type Cell } from "../../content/wordsearch";
import { playSfx } from "../../platform/sfx";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian ngắm bảng đã tìm đủ trước khi chấm đúng. */
export const WS_MS = 900;

/** Màu dải tô cho từng từ đã tìm. */
const BANDS = ["#fde68a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#ddd6fe"];

/**
 * Tìm chữ: bé chạm chữ đầu rồi chữ cuối của một từ (ngang hoặc dọc, chạm ngược từ cuối lên cũng được). Đúng một từ chưa tìm
 * → tô màu và gạch từ đó trong danh sách; thẳng hàng mà không phải từ nào → `search.miss`; hai ô không thẳng hàng thì chỉ đổi
 * ô bắt đầu. Tìm đủ thì chấm đúng sau `WS_MS`. Gợi ý bậc 3 làm sáng chữ đầu của một từ còn giấu. `data-next` cho E2E.
 */
function WordSearch({ item, hintLevel, onAnswer }: MiniGameProps<WordSearchPayload>) {
  const { t } = useTranslation();
  const { grid, words, lang } = item.payload;
  const en = lang === "en-US" ? "En" : "";
  // Từ đã tìm: chỉ số trong `words` và các ô bé đã chọn (một từ có thể xuất hiện hai lần trong bảng).
  const [picked, setPicked] = useState<{ k: number; cells: Cell[] }[]>([]);
  const found = picked.map((p) => p.k);
  const [sel, setSel] = useState<Cell | null>(null);
  const done = found.length === words.length;
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => answer.current({ correct: true }), WS_MS);
    return () => clearTimeout(id);
  }, [done]);

  const endOf = (k: number): Cell => {
    const w = words[k]!;
    const n = letters(w.text).length - 1;
    return w.dir === "r" ? [w.at[0], w.at[1] + n] : [w.at[0] + n, w.at[1]];
  };
  const band = new Map<string, number>();
  picked.forEach(({ k, cells }) => cells.forEach(([r, c]) => band.set(`${r}-${c}`, k)));
  const nextWord = words.findIndex((_, k) => !found.includes(k));

  const tap = (cell: Cell) => {
    if (done) return;
    if (!sel || (sel[0] === cell[0] && sel[1] === cell[1])) {
      setSel(sel ? null : cell);
      return;
    }
    const read = wordAt(grid, sel, cell);
    if (read === null) {
      setSel(cell);
      return;
    }
    const back = [...read].reverse().join("");
    const k = words.findIndex((w, i) => !found.includes(i) && (letters(w.text).join("") === read || letters(w.text).join("") === back));
    setSel(null);
    if (k >= 0) {
      playSfx("pop");
      setPicked((p) => [...p, { k, cells: cellsOf(sel, cell)! }]);
    } else {
      playSfx("boing");
      onAnswer({ correct: false, errorTag: "search.miss" });
    }
  };

  const left = words.length - found.length;
  return (
    <div
      className="minigame word-search"
      data-done={done ? "true" : undefined}
      data-next={nextWord >= 0 ? `${words[nextWord]!.at.join(",")};${endOf(nextWord).join(",")}` : undefined}
    >
      <ul className="ws-words" aria-label={t(`minigame.wsWords${en}`)}>
        {words.map((w, k) => (
          <li key={k} data-found={found.includes(k) ? "true" : undefined} style={found.includes(k) ? { background: BANDS[k % BANDS.length] } : undefined}>
            {letters(w.text).join("")}
          </li>
        ))}
      </ul>
      <p className="ws-left" role="status">
        {done ? t(`minigame.wsAll${en}`) : t(`minigame.wsLeft${en}${en && left === 1 ? "One" : ""}`, { n: left })}
      </p>
      <div className="ws-grid" role="group" aria-label={t(`minigame.wsGrid${en}`)} style={{ gridTemplateColumns: `repeat(${grid[0]!.length}, minmax(0, 1fr))` }}>
        {grid.flatMap((row, r) =>
          row.map((ch, c) => {
            const k = band.get(`${r}-${c}`);
            const first = nextWord >= 0 && words[nextWord]!.at[0] === r && words[nextWord]!.at[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className="ws-cell"
                aria-label={t(`minigame.wsCell${en}`, { letter: ch, r: r + 1, c: c + 1 })}
                aria-pressed={sel !== null && sel[0] === r && sel[1] === c}
                data-band={k !== undefined ? "true" : undefined}
                data-hint={hintLevel >= 3 && first ? "true" : undefined}
                style={k !== undefined ? { background: BANDS[k % BANDS.length] } : undefined}
                disabled={done}
                onClick={() => tap([r, c])}
              >
                {ch}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

export const wordSearchPlugin: MiniGamePlugin<WordSearchPayload> = {
  type: "word-search",
  payloadSchema: WordSearchPayloadSchema,
  Component: WordSearch,
};
