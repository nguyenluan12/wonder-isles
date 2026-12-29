import { useTranslation } from "react-i18next";
import { daysInMonth, firstWeekday, WEEKDAYS_SHORT } from "../../../content/calendar";
import type { CustomQuestion, CustomSet } from "../../../content/custom";
import { BALANCE_THING, codeArt, CODE_SPARE, codeSteps, splitPunct, clapParts, chartBlanks, graphAssets, LAB_FALLBACK_ASSET, previewItem, questionProblem, type CustomGraph } from "../../../content/custom";
import { GRAPH_MAX } from "../../../content/payloads";
import { hashString, mulberry32, shuffle } from "../../../lib/random";
import { answerSummary, labAnswerText } from "./draft";
import { Asset } from "../../components/Asset";
import type { SpotDifferencePayload, WordSearchPayload } from "../../../content/types";
import { rulerThing } from "../../../content/ruler";
import { RulerSvg } from "../../../minigames/ruler-read";
import { NumberLineSketch } from "../../../minigames/number-line";
import { FractionSketch } from "../../../minigames/fraction-shade";
import { ShapeSvg } from "../../../minigames/shape-build";
import { Kid } from "../../../minigames/body-map";
import { PlaceArt } from "../../../minigames/place-it";
import { PLACES, placePhrase } from "../../../content/place";
import { stripTone } from "../../../content/tones";
import { bodyPartName } from "../../../content/body";
import { shapePicture } from "../../../content/shapes";
import { lineScaleOf } from "../../../content/numberline";
import { thermoContext } from "../../../content/thermo";
import { ThermoSvg } from "../../../minigames/thermometer-read";
import { LetterGlyph } from "../TracingSheet";
import { ClockFace } from "../../../minigames/clock-set";
import { Note } from "../../../minigames/money-pay";
import { moneyText, sheetNotes } from "../../../content/money";
import { clockText } from "../../../content/clock";

/** Đồ vật của biểu đồ tranh xáo lẫn (cố định theo câu) để in thành dãy cho bé đếm. */
function graphThings(g: CustomGraph, id: string): string[] {
  const assets = graphAssets(g);
  return shuffle(mulberry32(hashString(id)), g.rows.flatMap((r, i) => Array.from({ length: r.count }, () => assets[i]!)));
}

const LETTERS = "ABCDEF";

/** Phiếu bài tập in từ một bộ đề: mỗi dạng câu có cách làm trên giấy; trang sau là đáp án. */
export function SetSheet({ set, onClose }: { set: CustomSet; onClose(): void }) {
  const { t } = useTranslation();
  const questions = set.questions.filter((q) => questionProblem(q) === null);
  /** Xáo cố định theo id; nếu tình cờ trùng thứ tự gốc thì xoay một bước để phiếu không lộ đáp án. */
  const mix = <T,>(id: string, xs: T[]) => {
    const out = shuffle(mulberry32(hashString(id)), xs);
    return xs.length > 1 && out.every((x, i) => x === xs[i]) ? [...out.slice(1), out[0]] : out;
  };
  const choiceOrder = (id: string, answers: string[], images?: (string | null)[]) =>
    mix(id, answers.map((a, i) => ({ a, image: images?.[i] ?? null, correct: i === 0 })));

  return (
    <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("studio.sheetTitle")}>
      <article className="ws-sheet set-sheet print-sheet" aria-label={t("studio.sheetTitle")}>
        <header className="ws-head">
          <h2>{set.name}</h2>
          <p>{t("studio.sheetName")}</p>
          <p className="ws-meta">{t("worksheet.dateLine")}</p>
        </header>
        <ol className="sheet-list">
          {questions.map((q, n) => (
            <li key={q.id}>
              {q.passage?.trim() && q.passage.trim() !== questions[n - 1]?.passage?.trim() && (
                <blockquote className="sheet-passage">{q.passage.trim()}</blockquote>
              )}
              <p className="sheet-q">{q.prompt}</p>
              {(q.kind ?? "choice") === "choice" && (
                <p className="sheet-choices">
                  {choiceOrder(q.id, q.answers, q.answerImages).map((c, i) => (
                    <span key={c.a} className={c.image ? "sheet-pic" : undefined}>
                      {LETTERS[i]}. {c.image && <Asset k={c.image} size="md" decorative={!q.pictureOnly} />}
                      {!(c.image && q.pictureOnly) && c.a}
                    </span>
                  ))}
                </p>
              )}
              {q.kind === "truefalse" && <p className="sheet-choices">{t("studio.sheetTrueFalse")}</p>}
              {q.kind === "number" && <p className="sheet-choices"><span className="ws-blank sheet-blank" /></p>}
              {q.kind === "order" && (
                <>
                  <p className="sheet-help">{t("studio.sheetOrder")}</p>
                  <p className="sheet-choices">
                    {mix(q.id, q.answers).map((a) => (
                      <span key={a}>☐ {a}</span>
                    ))}
                  </p>
                </>
              )}
              {q.kind === "groups" && (
                <>
                  <p className="sheet-help">{t("studio.sheetGroups")}</p>
                  <p className="sheet-choices">
                    {mix(q.id, (q.groups ?? []).flatMap((g) => g.items)).map((c) => (
                      <span key={c}>☐ {c}</span>
                    ))}
                  </p>
                  <div className="sheet-groups">
                    {(q.groups ?? []).map((g) => (
                      <div key={g.name}>
                        <strong>{g.name}</strong>
                        <span className="ws-blank sheet-blank" />
                      </div>
                    ))}
                  </div>
                </>
              )}
              {q.kind === "ruler" && q.ruler && (
                <div className="sheet-ruler">
                  <RulerSvg asset={q.ruler.asset} label={rulerThing(q.ruler.asset)?.label ?? q.ruler.asset} start={q.ruler.start} length={q.ruler.length} edges={false} />
                  <p className="sheet-choices">
                    <span className="ws-blank sheet-blank" /> cm
                  </p>
                </div>
              )}
              {q.kind === "pattern" && (
                <ol className="sheet-pattern">
                  {q.answers.map((c, i) => (
                    <li key={i}>
                      {i === q.patternGap ? (
                        <span className="ws-blank sheet-blank" />
                      ) : (
                        <>
                          {q.patternImages?.[i] && <Asset k={q.patternImages[i]!} size="sm" decorative />}
                          <span>{c}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {q.kind === "lab" && q.lab && (
                <div className="sheet-balance">
                  <span className="sheet-balance-thing">
                    <Asset k={q.image ?? LAB_FALLBACK_ASSET} size="md" /> <strong>{q.lab.name}</strong>
                  </span>
                  <span>
                    ☐ {labAnswerText({ ...q.lab, yes: true })} &nbsp; ☐ {labAnswerText({ ...q.lab, yes: false })}
                  </span>
                </div>
              )}
              {q.kind === "spot" && q.spot && <SpotSheet q={q} />}
              {q.kind === "code" && q.code && <CodeSheet q={q} />}
              {q.kind === "words" && q.words && <WordsSheet q={q} />}
              {q.kind === "paint" && q.paint && (
                <div className="sheet-share" aria-hidden="true">
                  {q.paint.things.map((x, k) => (
                    <span key={k} className="sheet-paint">
                      {x.image && <Asset k={x.image} size="md" decorative />} {x.name}
                    </span>
                  ))}
                </div>
              )}
              {q.kind === "clap" && q.clap && (
                <p className="sheet-balance">{t("studio.clapSheet", { word: clapParts(q.clap.text).join(" ") })} ○ ○ ○ ○ ○ ○</p>
              )}
              {q.kind === "punct" && q.punct && (
                <p className="sheet-punct">{(splitPunct(q.punct.text)?.words ?? []).map((w, i) => <span key={i}>{w} ▢ </span>)}</p>
              )}
              {q.kind === "copy" && q.copy && (
                <div className="sheet-frames" aria-hidden="true">
                  {(q.copy.mirror ? [true] : [true, false]).map((withModel, g) => (
                    <div key={g} className="sheet-spot-pic" style={{ gridTemplateColumns: `repeat(${q.copy!.cols}, 1.6rem)` }}>
                      {Array.from({ length: q.copy!.rows * q.copy!.cols }, (_, i) => {
                        const on = withModel && q.copy!.cells.some(([r, c]) => r === Math.floor(i / q.copy!.cols) && c === i % q.copy!.cols);
                        return <span key={i} className="sheet-code-cell" style={on ? { background: "#555" } : undefined} />;
                      })}
                    </div>
                  ))}
                </div>
              )}
              {q.kind === "frame" && q.frame && (
                <div className="sheet-frames" aria-hidden="true">
                  {Array.from({ length: Math.max(q.frame.target, q.frame.given) > 10 ? 2 : 1 }, (_, f) => (
                    <div key={f} className="sheet-frame">
                      {Array.from({ length: 10 }, (_, k) => (
                        <span key={k}>{f * 10 + k < q.frame!.given ? "●" : ""}</span>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {q.kind === "size" && q.size && (
                <p className="sheet-balance">{t("studio.sizeSheet", { n: q.size.count })}</p>
              )}
              {q.kind === "share" && q.share && (
                <div className="sheet-share" aria-hidden="true">
                  {Array.from({ length: q.share.groups }, (_, k) => (
                    <span key={k} />
                  ))}
                </div>
              )}
              {q.kind === "calendar" && q.calendar && (
                <div className="sheet-cal" aria-hidden="true">
                  <p>{t("minigame.calTitle", { month: q.calendar.month, year: q.calendar.year })}</p>
                  <div>
                    {WEEKDAYS_SHORT.map((w) => (
                      <b key={w}>{w}</b>
                    ))}
                    {Array.from({ length: firstWeekday(q.calendar.year, q.calendar.month) }, (_, k) => (
                      <span key={`b${k}`} />
                    ))}
                    {Array.from({ length: daysInMonth(q.calendar.year, q.calendar.month) }, (_, k) => (
                      <span key={k}>{k + 1}</span>
                    ))}
                  </div>
                </div>
              )}
              {q.kind === "map" && q.map && (
                <table className="sheet-map" aria-hidden="true">
                  <tbody>
                    {Array.from({ length: q.map.rows }, (_, r) => (
                      <tr key={r}>
                        {Array.from({ length: q.map!.cols }, (_, c) => (
                          <td key={c}>{q.map?.places.find((p) => p.at[0] === r && p.at[1] === c)?.name ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {q.kind === "shadow" && q.shadow && (
                <p className="sheet-balance">{t(q.shadow.ask === "sun" ? "studio.shadowSheet_sun" : "studio.shadowSheet_shadow")}</p>
              )}
              {q.kind === "area" && q.area && (
                <div className="sheet-area" style={{ gridTemplateColumns: `repeat(${q.area.cols}, 1.3rem)` }} aria-hidden="true">
                  {Array.from({ length: q.area.cols * q.area.rows }, (_, k) => (
                    <span key={k} />
                  ))}
                </div>
              )}
              {q.kind === "graph" && q.graph && (
                <div className="sheet-graph">
                  <div className="sheet-graph-things">
                    {graphThings(q.graph, q.id).map((asset, i) => (
                      <Asset key={i} k={asset} size="sm" />
                    ))}
                  </div>
                  {q.graph.rows.map((r, i) => (
                    <div key={i} className="sheet-graph-row">
                      <span>
                        <Asset k={graphAssets(q.graph!)[i]!} size="sm" /> {r.name}
                      </span>
                      {Array.from({ length: GRAPH_MAX }, (_, k) => (
                        <span key={k} className="sheet-graph-cell" />
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {q.kind === "tone" && q.tone && (
                <div className="sheet-balance">
                  <span className="sheet-balance-thing">
                    {q.image && <Asset k={q.image} size="md" />} <strong className="sheet-tone-word">{stripTone(q.tone.word)}</strong>
                  </span>
                  <span>{t("studio.toneSheet")}</span>
                </div>
              )}
              {q.kind === "place" && q.place && (
                <div className="sheet-build">
                  <span className="sheet-place-art" role="img" aria-label={PLACES[q.place.place].vi}>
                    <PlaceArt place={q.place.place} />
                  </span>
                  <span>{t("studio.placeSheet", { phrase: placePhrase(q.place.name, q.place.place, q.place.where, q.lang) })}</span>
                </div>
              )}
              {q.kind === "body" && q.body && (
                <div className="sheet-build">
                  <svg viewBox="0 0 200 330" className="sheet-body-art" role="img" aria-label={t("minigame.bodyPicture")}>
                    <Kid />
                  </svg>
                  <span>{t("studio.bodySheet", { parts: q.body.parts.map((p) => bodyPartName(p, q.lang)).join(", ") })}</span>
                </div>
              )}
              {q.kind === "chart" && q.chart && (
                <div className="sheet-chart">
                  <div className="sheet-chart-grid">
                    {Array.from({ length: q.chart.rows * 10 }, (_, i) => q.chart!.from + i).map((n) => (
                      <span key={n} className="sheet-chart-cell">
                        {q.chart!.find !== undefined && chartBlanks(q.chart!, q.chart!.find).includes(n) ? "" : n}
                      </span>
                    ))}
                  </div>
                  <span>{q.chart.find !== undefined ? t("studio.chartSheetFind") : t("studio.chartSheetSkip", { step: q.chart.skip?.step, start: q.chart.skip?.start })}</span>
                </div>
              )}
              {q.kind === "path" && q.path && (
                <div className="sheet-path">
                  <div className="sheet-path-grid" style={{ gridTemplateColumns: `repeat(${q.path.rows[0]?.length ?? 1}, 1fr)` }}>
                    {q.path.rows.flatMap((row, r) =>
                      [...row].map((ch, c) => (
                        <span key={`${r}-${c}`} className={`sheet-path-cell sheet-path-${ch === "." ? "walk" : ch}`}>
                          {q.path!.start[0] === r && q.path!.start[1] === c && <Asset k="house-3" size="sm" decorative />}
                          {q.path!.goal[0] === r && q.path!.goal[1] === c && <Asset k={q.path!.goalAsset ?? "school"} size="sm" decorative />}
                        </span>
                      )),
                    )}
                  </div>
                  <span>{t("studio.pathSheet")}</span>
                </div>
              )}
              {q.kind === "build" && q.build && shapePicture(q.build.picture) && (
                <div className="sheet-build">
                  <svg viewBox="0 0 200 200" className="sheet-build-art" role="img" aria-label={q.build.picture}>
                    {shapePicture(q.build.picture)!.slots.map((s) => (
                      <ShapeSvg key={s.id} {...s} fill="none" stroke="#334155" strokeWidth={2} />
                    ))}
                  </svg>
                  <span>{t("studio.buildSheet")}</span>
                </div>
              )}
              {q.kind === "balance" && q.balance && (
                <div className="sheet-balance">
                  <span className="sheet-balance-thing">
                    <Asset k={q.image ?? BALANCE_THING} size="md" /> <strong>{q.balance.mass} {q.balance.unit}</strong>
                  </span>
                  <span>{t("studio.balanceSheet")}</span>
                  <ul className="sheet-pick">
                    {q.balance.weights.map((w, i) => (
                      <li key={i}>
                        <span className="sheet-pick-box" aria-hidden="true" /> {w} {q.balance!.unit}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {q.kind === "pick" && q.pick && (
                <ul className="sheet-pick">
                  {(previewItem(q)?.payload as { cards: { id: string; text: string }[] } | undefined)?.cards.map((c) => (
                    <li key={c.id}>
                      <span className="sheet-pick-box" aria-hidden="true" /> {c.text}
                    </li>
                  ))}
                </ul>
              )}
              {q.kind === "fraction" && q.fraction && (
                <div className="sheet-fraction">
                  <FractionSketch {...q.fraction} />
                </div>
              )}
              {q.kind === "spell" && q.spell && (
                <div className="sheet-spell">
                  {q.image && <Asset k={q.image} size="lg" decorative />}
                  <span className="sheet-spell-boxes">
                    {q.spell.letters.map((_, k) => (
                      <span key={k} className="sheet-spell-box" />
                    ))}
                  </span>
                  <p className="sheet-line-ask">{t("studio.spellSheetAsk", { tiles: [...q.spell.letters, ...q.spell.distractors].sort((a, b) => a.localeCompare(b, "vi")).join(" · ") })}</p>
                </div>
              )}
              {q.kind === "line" && q.line && lineScaleOf(q.line) && (
                <div className="sheet-line">
                  <NumberLineSketch {...lineScaleOf(q.line)!} />
                  <p className="sheet-line-ask">{t("studio.lineSheetAsk", { n: q.line.target })}</p>
                </div>
              )}
              {q.kind === "trace" && q.trace && (
                <div className="sheet-trace tracing-row">
                  <LetterGlyph letter={q.trace.letter} label={t("tracing.letter", { letter: q.trace.letter })} />
                  {Array.from({ length: 5 }, (_, k) => (
                    <LetterGlyph key={k} letter={q.trace!.letter} dotted />
                  ))}
                </div>
              )}
              {q.kind === "count" && q.count && (
                <div className="sheet-count">
                  {q.count.counts.map((n, g) => (
                    <span key={g} className="sheet-count-group">
                      {g > 0 && <span className="sheet-count-plus">+</span>}
                      {Array.from({ length: n }, (_, j) => (
                        <Asset key={j} k={q.image ?? "apple"} size="sm" decorative />
                      ))}
                    </span>
                  ))}
                  <span className="sheet-help">
                    {t("studio.countSheet")} <span className="ws-blank sheet-blank" />
                  </span>
                </div>
              )}
              {q.kind === "money" && q.money && (
                <>
                  <p className="sheet-help">{t("studio.moneySheet", { price: moneyText(q.money.price) })}</p>
                  <div className="sheet-notes">
                    {sheetNotes(q.money.price, q.money.notes).map((v, j) => (
                      <Note key={j} value={v} />
                    ))}
                  </div>
                </>
              )}
              {q.kind === "clock" && q.clock && (
                <div>
                  <p className="sheet-help">{t("studio.clockSheet", { time: clockText(q.clock) })}</p>
                  <div className="sheet-clock">
                    <ClockFace hour={q.clock.hour} minute={q.clock.minute} hands={false} />
                  </div>
                </div>
              )}
              {q.kind === "thermo" && q.thermo && (
                <div className="sheet-thermo">
                  {q.thermo.context && <p className="sheet-help">{thermoContext(q.thermo.context)?.label}</p>}
                  <ThermoSvg min={q.thermo.min} max={q.thermo.max} step={q.thermo.step} value={q.thermo.value} label={t("minigame.thermo", q.thermo)} />
                  <p className="sheet-choices">
                    <span className="ws-blank sheet-blank" /> °C
                  </p>
                </div>
              )}
              {q.kind === "pairs" && (
                <>
                  <p className="sheet-help">{t("studio.sheetPairs")}</p>
                  <div className="sheet-pairs">
                    <ul>{(q.pairs ?? []).map((p) => <li key={p.left}>{p.left} •</li>)}</ul>
                    <ul>{mix(q.id, (q.pairs ?? []).map((p) => p.right)).map((r) => <li key={r}>• {r}</li>)}</ul>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
        <p className="ws-cheer">{t("worksheet.cheer")}</p>
        <section className="ws-answers" aria-label={t("studio.sheetAnswers")}>
          <h3>{t("studio.sheetAnswers")}</h3>
          <ol className="sheet-answers">
            {questions.map((q) => {
              const letter = (q.kind ?? "choice") === "choice" ? `${LETTERS[choiceOrder(q.id, q.answers).findIndex((c) => c.correct)]}. ` : "";
              return <li key={q.id}>{letter}{answerSummary(q)}</li>;
            })}
          </ol>
        </section>
      </article>
      <div className="cert-actions">
        <button type="button" className="btn" onClick={onClose}>
          {t("common.back")}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {t("worksheet.print")}
        </button>
      </div>
    </div>
  );
}

/** Hai tranh in cạnh nhau; em khoanh các chỗ khác ở tranh bên phải. */
function SpotSheet({ q }: { q: CustomQuestion }) {
  const { t } = useTranslation();
  const p = previewItem(q)?.payload as SpotDifferencePayload | undefined;
  if (!p) return null;
  const grid = (cells: (string | null)[]) => (
    <div className="sheet-spot-pic" style={{ gridTemplateColumns: `repeat(${p.cols}, 1.8rem)` }}>
      {cells.map((a, i) => (
        <span key={i}>{a && (p.glyphs ? <b className="sheet-glyph">{a}</b> : <Asset k={a} size="sm" decorative />)}</span>
      ))}
    </div>
  );
  return (
    <>
      <p className="sheet-balance">{t("studio.spotSheet", { n: q.spot!.diffs })}</p>
      <div className="sheet-spot" aria-hidden="true">
        {grid(p.left)}
        {grid(p.right)}
      </div>
    </>
  );
}

/** Bản đồ in (thỏ, cà rốt, đá) và một hàng ô trống để em vẽ mũi tên. */
function CodeSheet({ q }: { q: CustomQuestion }) {
  const { t } = useTranslation();
  const c = q.code!;
  const steps = codeSteps(c) ?? 0;
  const at = (p: [number, number], r: number, k: number) => p[0] === r && p[1] === k;
  return (
    <>
      <p className="sheet-balance">{t(c.scene === "school" ? "studio.codeSheet_school" : "studio.codeSheet")}</p>
      <div className="sheet-spot-pic" style={{ gridTemplateColumns: `repeat(${c.cols}, 1.8rem)` }} aria-hidden="true">
        {Array.from({ length: c.rows * c.cols }, (_, i) => {
          const r = Math.floor(i / c.cols);
          const k = i % c.cols;
          const art = codeArt(c);
          const what = at(c.start, r, k) ? art.hero : at(c.goal, r, k) ? art.goalAsset : c.walls.some((w) => at(w, r, k)) ? art.wallAsset : null;
          return <span key={i} className="sheet-code-cell">{what && <Asset k={what} size="sm" decorative />}</span>;
        })}
      </div>
      <div className="sheet-code-boxes" aria-hidden="true">
        {Array.from({ length: steps + CODE_SPARE }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </>
  );
}

/** Bảng chữ in và danh sách từ để em khoanh. */
function WordsSheet({ q }: { q: CustomQuestion }) {
  const { t } = useTranslation();
  const p = previewItem(q)?.payload as WordSearchPayload | undefined;
  if (!p) return null;
  return (
    <>
      <p className="sheet-balance">{t("studio.wordsSheet", { words: p.words.map((w) => w.text).join(", ") })}</p>
      <div className="sheet-spot-pic" style={{ gridTemplateColumns: `repeat(${p.grid[0]!.length}, 1.8rem)` }} aria-hidden="true">
        {p.grid.flat().map((ch, i) => (
          <span key={i} className="sheet-code-cell">
            <b className="sheet-glyph">{ch}</b>
          </span>
        ))}
      </div>
    </>
  );
}

