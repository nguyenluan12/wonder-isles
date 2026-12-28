import { ClockFace } from "../../minigames/clock-set";
import { Note } from "../../minigames/money-pay";
import { Asset } from "../components/Asset";
import { RulerSvg } from "../../minigames/ruler-read";
import { NumberLineSketch } from "../../minigames/number-line";
import { wideLine, type WorksheetProblem } from "./worksheet";

/** Đáp án in ở cuối phiếu: chữ (giờ) hoặc số + đơn vị. */
export const answerLabel = (p: WorksheetProblem) => (p.answerText ?? String(p.answer)) + (p.unit ? ` ${p.unit}` : "");

/** Một dòng trên phiếu in: phép tính + ô trống + đơn vị; câu đo bằng thước có hình thước phía trên (chiếm cả hàng); câu đồng hồ có mặt đồng hồ. */
export function WorksheetLine({ p }: { p: WorksheetProblem }) {
  if (p.pictures) {
    const { asset, groups, crossed = 0 } = p.pictures;
    return (
      <li className="ws-wide ws-pictures" aria-label={p.question}>
        {groups.map((n, g) => (
          <span key={g} className="ws-pic-group">
            {g > 0 && <span className="ws-pic-op">+</span>}
            {Array.from({ length: n }, (_, j) => (
              <span key={j} className="ws-pic" data-crossed={g === 0 && j >= n - crossed ? "true" : undefined}>
                <Asset k={asset} size="sm" decorative />
              </span>
            ))}
          </span>
        ))}
        <span className="ws-pic-op">=</span> <span className="ws-blank" />
      </li>
    );
  }
  if (p.line) {
    const { target, ...scale } = p.line;
    return (
      <li className="ws-wide ws-line" aria-label={p.question}>
        <NumberLineSketch {...scale} blank={target} />
      </li>
    );
  }
  if (p.money) {
    return (
      <li className="ws-wide ws-money">
        <span className="ws-notes">
          {p.money.notes.map((v, i) => (
            <Note key={i} value={v} />
          ))}
        </span>
        <span className="ws-q">{p.question}</span>
        {!p.money.pay && (
          <>
            {" "}
            <span className="ws-blank" />
            <span className="ws-unit"> {p.unit}</span>
          </>
        )}
      </li>
    );
  }
  if (p.clock) {
    return (
      <li className="ws-clock">
        <span className="ws-clock-face">
          <ClockFace hour={p.clock.hour} minute={p.clock.minute} hands={!p.clock.draw} />
        </span>
        <span className="ws-q">{p.question}</span>
        {!p.clock.draw && <span className="ws-blank" />}
      </li>
    );
  }
  return (
    <li className={p.ruler ? "ws-wide ws-ruler" : wideLine(p.question + (p.unit ? ` ${p.unit}` : "")) ? "ws-wide" : undefined}>
      {p.ruler && <RulerSvg {...p.ruler} edges={false} />}
      <span className="ws-q">{p.question}</span> <span className="ws-blank" />
      {p.unit && <span className="ws-unit"> {p.unit}</span>}
    </li>
  );
}
