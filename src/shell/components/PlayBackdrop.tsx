import type { CSSProperties } from "react";

const GLYPHS: Record<string, string[]> = {
  math: ["+", "−", "×", "÷", "=", "1", "2", "3", "5", "8", "△", "○"],
  english: ["A", "b", "C", "d", "E", "f", "G", "h", "?", "!", "Hi", "ABC"],
  vietnamese: ["ă", "â", "đ", "ê", "ô", "ơ", "ư", "á", "à", "ả", "ã", "ạ"],
  life: ["♥", "✚", "☀", "✿", "☂", "♥", "✓", "☘", "✚", "☀", "♥", "✿"],
  physics: ["●", "○", "◐", "⚡︎", "N", "S", "☼", "◎", "○", "●", "≈", "∿"],
  custom: ["♥", "★", "♪", "✿", "♥", "★", "✿", "♪", "♥", "★", "♪", "✿"],
};

/** Ký hiệu môn học trôi lơ lửng phía sau màn chơi (trang trí, CSS animation, tắt khi giảm chuyển động). */
export function PlayBackdrop({ subjectId }: { subjectId: string }) {
  const glyphs = GLYPHS[subjectId] ?? GLYPHS.custom;
  return (
    <div className="play-backdrop" aria-hidden>
      {glyphs.map((g, i) => {
        const style = {
          // Lưới 4 cột × 3 hàng, lệch nhẹ để trông tự nhiên mà không chồng nhau.
          left: `${(i % 4) * 25 + 4 + ((i * 13) % 11)}%`,
          top: `${Math.floor(i / 4) * 32 + 6 + ((i * 17) % 14)}%`,
          fontSize: `${1.6 + ((i * 7) % 5) * 0.5}rem`,
          animationDuration: `${9 + (i % 5) * 2}s`,
          animationDelay: `${-i * 1.3}s`,
        } as CSSProperties;
        return (
          <span key={i} className="glyph" style={style}>
            {g}
          </span>
        );
      })}
    </div>
  );
}
