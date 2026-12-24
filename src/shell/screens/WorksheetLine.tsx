import { RulerSvg } from "../../minigames/ruler-read";
import { wideLine, type WorksheetProblem } from "./worksheet";

/** Một dòng trên phiếu in: phép tính + ô trống + đơn vị; câu đo bằng thước có hình thước phía trên (chiếm cả hàng). */
export function WorksheetLine({ p }: { p: WorksheetProblem }) {
  return (
    <li className={p.ruler ? "ws-wide ws-ruler" : wideLine(p.question) ? "ws-wide" : undefined}>
      {p.ruler && <RulerSvg {...p.ruler} edges={false} />}
      <span className="ws-q">{p.question}</span> <span className="ws-blank" />
      {p.unit && <span className="ws-unit"> {p.unit}</span>}
    </li>
  );
}
