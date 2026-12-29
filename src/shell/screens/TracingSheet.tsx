import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LETTER_BOX, LETTER_STROKES, TRACE_DIGITS, TRACE_ENGLISH_EXTRA, TRACE_ENGLISH_UPPER, TRACE_LETTERS, TRACE_UPPER, samplePath } from "../../content/letters";
import type { Tier } from "../../content/types";
import type { Profile } from "../../platform/storage/model";

const COPIES = 6;
const MAX_ROWS = 8;
const START: Record<Tier, string[]> = {
  mam: ["o", "a", "c", "i", "l", "b"],
  choi: ["ă", "â", "ê", "ô", "ơ", "ư"],
  tan: [],
};

/** Một chữ trên dòng kẻ ô li: nét liền (chữ mẫu, có số thứ tự nét) hoặc nét chấm để bé tô bằng bút chì. */
export function LetterGlyph({ letter, dotted = false, label }: { letter: string; dotted?: boolean; label?: string }) {
  const strokes = LETTER_STROKES[letter] ?? [];
  return (
    <svg
      className="trace-glyph"
      data-glyph={dotted ? "dotted" : "solid"}
      viewBox={`0 0 ${LETTER_BOX.width} ${LETTER_BOX.height}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <line className="glyph-rule glyph-rule-faint" x1="0" x2="100" y1="20" y2="20" />
      <line className="glyph-rule glyph-rule-mid" x1="0" x2="100" y1="60" y2="60" />
      <line className="glyph-rule" x1="0" x2="100" y1="110" y2="110" />
      <line className="glyph-rule glyph-rule-faint" x1="0" x2="100" y1="138" y2="138" />
      {strokes.map((d, s) => (
        <path key={s} className={dotted ? "glyph-dots" : "glyph-ink"} d={d} />
      ))}
      {!dotted &&
        strokes.map((d, s) => {
          const start = samplePath(d)[0]!;
          return (
            <text key={`n${s}`} className="glyph-num" x={start.x} y={start.y - 7} textAnchor="middle">
              {s + 1}
            </text>
          );
        })}
    </svg>
  );
}

/**
 * Nút "In vở tập tô" cho bé Mầm/Chồi: chọn chữ (tối đa 8), mỗi chữ một dòng — chữ mẫu nét liền có số thứ tự nét,
 * rồi 6 chữ nét chấm để tô. Dùng chung nét với trò Tô chữ (`content/letters.ts`).
 */
export function TracingSheetPanel({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const [letters, setLetters] = useState<string[]>(() => START[profile.tier]);
  const [open, setOpen] = useState(false);
  if (profile.tier === "tan") return null;

  const toggle = (l: string) =>
    setLetters((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : cur.length >= MAX_ROWS ? cur : [...cur, l]));

  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        {t("tracing.open")}
      </button>
      {open && (
        <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("tracing.title")}>
          <div className="ws-controls tracing-controls">
            <span>{t("tracing.pick", { max: MAX_ROWS })}</span>
            <div className="tracing-chips">
              {[...TRACE_LETTERS, ...TRACE_ENGLISH_EXTRA, ...TRACE_UPPER, ...TRACE_ENGLISH_UPPER, ...TRACE_DIGITS].map((l) => (
                <button key={l} type="button" className="tracing-chip" aria-pressed={letters.includes(l)} onClick={() => toggle(l)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <article className="ws-sheet print-sheet tracing-sheet" aria-label={t("tracing.title")}>
            <header className="ws-head">
              <h2>{t("tracing.title")}</h2>
              <p>{t("worksheet.for", { name: profile.name })}</p>
              <p className="ws-meta">{t("worksheet.dateLine")}</p>
            </header>
            <ol className="tracing-rows">
              {letters.map((l) => (
                <li key={l} className="tracing-row">
                  <LetterGlyph letter={l} label={t("tracing.letter", { letter: l })} />
                  {Array.from({ length: COPIES }, (_, k) => (
                    <LetterGlyph key={k} letter={l} dotted />
                  ))}
                </li>
              ))}
            </ol>
            <p className="ws-cheer">{t("tracing.cheer")}</p>
          </article>
          <div className="cert-actions">
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              {t("common.back")}
            </button>
            <button type="button" className="btn btn-primary" disabled={letters.length === 0} onClick={() => window.print()}>
              {t("worksheet.print")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
