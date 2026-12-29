import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DIRS, nextMove, runProgram, type Cell, type Dir } from "../../content/codepath";
import { CodePathPayloadSchema } from "../../content/payloads";
import type { CodePathPayload } from "../../content/types";
import { playSfx } from "../../platform/sfx";
import { assetDef } from "../../assets/theme";
import { Asset } from "../../shell/components/Asset";
import type { MiniGamePlugin, MiniGameProps } from "../types";

/** Thời gian mỗi bước khi chạy chương trình. */
export const CODE_STEP_MS = 380;
/** Thời gian ngắm nhân vật tới đích trước khi chấm đúng. */
export const CODE_MS = 700;

const ARROW: Record<Dir, string> = { u: "↑", r: "→", d: "↓", l: "←" };
const KEY_DIR: Record<string, Dir> = { ArrowUp: "u", ArrowRight: "r", ArrowDown: "d", ArrowLeft: "l" };

/**
 * Lập trình đường đi: bé xếp các mũi tên (tối đa `maxSteps`) rồi bấm Chạy; nhân vật đi từng bước. Đâm vào đá hay mép bản đồ
 * → `code.wall`; hết chương trình mà chưa tới đích → `code.miss`; nhân vật quay về chỗ cũ, chương trình giữ nguyên để sửa.
 * Tới đích (kể cả giữa chừng) là đúng. Gợi ý bậc 3 làm sáng nút nên bấm tiếp (mũi tên, Xóa hoặc Chạy); `data-next` cho E2E.
 */
function CodePath({ item, hintLevel, onAnswer }: MiniGameProps<CodePathPayload>) {
  const { t } = useTranslation();
  const p = item.payload;
  const { cols, rows, goal, walls, maxSteps, hero = "rabbit", goalAsset = "carrot", wallAsset = "stone", lang } = p;
  const en = lang === "en-US" ? "En" : "";
  const [program, setProgram] = useState<Dir[]>([]);
  const [at, setAt] = useState<Cell>(p.start);
  const [bump, setBump] = useState<Cell | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const next = done || running ? null : nextMove(p, program, maxSteps);

  const run = () => {
    if (running || done || program.length === 0) return;
    const r = runProgram(p, program);
    setRunning(true);
    setBump(null);
    r.path.slice(1).forEach((cell, i) =>
      later(CODE_STEP_MS * (i + 1), () => {
        setAt(cell);
        playSfx("pop");
      }),
    );
    const end = CODE_STEP_MS * r.path.length;
    if (r.reached) {
      later(end, () => {
        setDone(true);
        setRunning(false);
      });
      later(end + CODE_MS, () => answer.current({ correct: true }));
      return;
    }
    later(end, () => {
      const last = r.path[r.path.length - 1]!;
      if (r.crash !== null) {
        const d = program[r.crash]!;
        setBump([last[0] + (d === "d" ? 1 : d === "u" ? -1 : 0), last[1] + (d === "r" ? 1 : d === "l" ? -1 : 0)]);
      }
      playSfx("boing");
      answer.current({ correct: false, errorTag: r.crash !== null ? "code.wall" : "code.miss" });
      later(CODE_STEP_MS * 2, () => {
        setAt(p.start);
        setRunning(false);
      });
    });
  };

  const isAt = (cell: Cell, r: number, c: number) => cell[0] === r && cell[1] === c;
  const busy = running || done;
  return (
    <div
      className="minigame code-path"
      data-done={done ? "true" : undefined}
      data-next={next ?? undefined}
      onKeyDown={(e) => {
        // Bàn phím: mũi tên thêm bước, Backspace bỏ bước cuối, Enter chạy (khi không đang bấm vào nút khác).
        const dir = KEY_DIR[e.key];
        if (dir) {
          e.preventDefault();
          if (!busy && program.length < maxSteps) setProgram((x) => [...x, dir]);
        } else if (e.key === "Backspace") {
          e.preventDefault();
          if (!busy) setProgram((x) => x.slice(0, -1));
        } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          run();
        }
      }}
    >
      <div className="cp-map" role="group" aria-label={t(`minigame.codeMap${en}`)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: rows * cols }, (_, k) => {
          const r = Math.floor(k / cols);
          const c = k % cols;
          const stone = walls.some((w) => isAt(w, r, c));
          const here = isAt(at, r, c);
          const label = here ? (hero === "rabbit" ? t(`minigame.codeHero${en}`) : assetDef(hero).label) : isAt(goal, r, c) ? (goalAsset === "carrot" ? t(`minigame.codeGoal${en}`) : assetDef(goalAsset).label) : stone ? (wallAsset === "stone" ? t(`minigame.codeStone${en}`) : assetDef(wallAsset).label) : undefined;
          return (
            <span
              key={k}
              className="cp-cell"
              data-stone={stone ? "true" : undefined}
              data-bump={bump && isAt(bump, r, c) ? "true" : undefined}
              {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
            >
              {stone && <Asset k={wallAsset} size="md" decorative />}
              {!stone && isAt(goal, r, c) && !here && <Asset k={goalAsset} size="md" decorative />}
              {here && (
                <span className="cp-hero">
                  <Asset k={hero} size="md" decorative />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <ol className="cp-program" aria-label={t(`minigame.codeProgram${en}`)}>
        {program.map((d, i) => (
          <li key={i} className="cp-step">
            {ARROW[d]}
          </li>
        ))}
        {Array.from({ length: maxSteps - program.length }, (_, i) => (
          <span key={`e${i}`} className="cp-slot" aria-hidden="true" />
        ))}
      </ol>
      <p className="cp-count">{t(`minigame.codeSteps${en}`, { n: program.length, max: maxSteps })}</p>
      <div className="cp-pad">
        {DIRS.map((d) => (
          <button
            key={d}
            type="button"
            className="cp-arrow"
            data-dir={d}
            aria-label={t(`minigame.codeAdd${en}`, { dir: t(`minigame.codeDir${en}_${d}`) })}
            data-hint={hintLevel >= 3 && next === d ? "true" : undefined}
            disabled={busy || program.length >= maxSteps}
            onClick={() => setProgram((x) => [...x, d])}
          >
            {ARROW[d]}
          </button>
        ))}
        <button
          type="button"
          className="cp-back"
          aria-label={t(`minigame.codeBack${en}`)}
          data-hint={hintLevel >= 3 && next === "back" ? "true" : undefined}
          disabled={busy || program.length === 0}
          onClick={() => setProgram((x) => x.slice(0, -1))}
        >
          ⌫
        </button>
        <button
          type="button"
          className="btn cp-run"
          aria-label={t(`minigame.codeRun${en}`)}
          data-hint={hintLevel >= 3 && next === "run" ? "true" : undefined}
          disabled={busy || program.length === 0}
          onClick={run}
        >
          {t(`minigame.codeRun${en}`)} ▶
        </button>
      </div>
    </div>
  );
}

export const codePathPlugin: MiniGamePlugin<CodePathPayload> = {
  type: "code-path",
  payloadSchema: CodePathPayloadSchema,
  Component: CodePath,
};
