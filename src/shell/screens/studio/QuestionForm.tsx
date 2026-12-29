import { SHAPE_PICTURES } from "../../../content/shapes";
import { SPOT_THEME_IDS } from "../../../content/spot";
import { daysInMonth, shiftPhrase, WEEKDAYS } from "../../../content/calendar";
import { areaOk, calendarOk, shareOk, sizeOk, spotOk, codeArt, codeOk, codeSteps, wordsOk, frameOk, copyOk, punctOk, clapOk, paintOk, PAINT_VI, type PaintColorName, CODE_SPARE, type CustomCode, type CustomCalendar, type CustomMap, MAP_PLACES_MAX, mapOk, BODY_MAX, chartDefaultStart, type CustomArea, GRAPH_ROWS_MAX, graphOk, LAB_KINDS, labOk, pathOk, placeOk, toneOk } from "../../../content/custom";
import { GRAPH_MAX } from "../../../content/payloads";
import { PLACE_IDS, PLACES, SPOTS, type PlaceId, type Spot } from "../../../content/place";
import { BODY_PARTS } from "../../../content/body";
import { useState, type CSSProperties, Fragment } from "react";
import { TRACE_DIGITS, TRACE_ENGLISH_EXTRA, TRACE_ENGLISH_UPPER, TRACE_LETTERS, TRACE_UPPER } from "../../../content/letters";
import { LetterGlyph } from "../TracingSheet";
import { useTranslation } from "react-i18next";
import { assetDef } from "../../../assets/theme";
import {
  ANSWER_MAX,
  clockBoth,
  walletFor,
  countOk,
  COUNT_MAX,
  KIND_GROUPS,
  FALSE,
  KIND_HAS_PASSAGE,
  MAX_GROUPS,
  PASSAGE_MAX,
  PATTERN_MAX,
  PROMPT_MAX,
  previewItem,
  questionProblem,
  spellOk,
  pickOk,
  balanceOk,
  TRUE,
  type CustomQuestion,
} from "../../../content/custom";
import { Asset } from "../../components/Asset";
import {
  draftToQuestion,
  KIND_HAS_PICTURE,
  labAnswerText,
  MAX_PAIRS,
  MAX_STEPS,
  splitCards,
  splitPattern,
  type Draft,
} from "./draft";
import { pictureFor } from "./pictures";
import { RULER_MAX_CM } from "../../../content/payloads";
import { RULER_THINGS, rulerThing } from "../../../content/ruler";
import { RulerSvg } from "../../../minigames/ruler-read";
import { onScale, sameScale, THERMO_CONTEXTS, THERMO_SCALES, thermoContext, thermoMarks } from "../../../content/thermo";
import { ThermoSvg } from "../../../minigames/thermometer-read";
import { ClockFace } from "../../../minigames/clock-set";
import { Note } from "../../../minigames/money-pay";
import { NumberLine } from "../../../minigames/number-line";
import { getPlugin } from "../../../minigames/registry";
import { LINE_SCALES, lineScaleKey, lineScaleOf, lineTargets } from "../../../content/numberline";
import { FRACTION_MAX_PARTS, type FractionTask } from "../../../content/fraction";
import { moneyText, payWith, VN_NOTES } from "../../../content/money";
import { clockText } from "../../../content/clock";
import { QuestionPreview } from "./QuestionPreview";

/** Hình cho phép chọn trong Xưởng câu hỏi (khóa trong theme pack). */
const PICTURES = [
  "apple",
  "banana",
  "orange",
  "watermelon",
  "cat",
  "dog",
  "bird",
  "fish",
  "elephant",
  "monkey",
  "lion",
  "rabbit",
  "sun",
  "moon",
  "rainbow",
  "bulb",
  "book",
  "ball",
  "shape-circle",
  "shape-square",
  "shape-triangle",
  "obj-clock",
  "bed",
  "cup",
  "candy",
  "bread",
  "milk",
  "ice-cream",
  "pencil",
  // Con vật, đồ vật quen thuộc để ghép chữ (mèo, gà, vịt…).
  "chicken",
  "duckling",
  "cow",
  "pig",
  "horse",
  "goat",
  "frog",
  "bear",
  "crab",
  "tree",
  "chair",
  "kite",
  "egg",
];

/** Số ô hiện ra: đã điền + 1 ô trống, trong khoảng [min, max]. */
const visible = (filled: number, min: number, max: number) =>
  Math.min(max, Math.max(min, filled + 1));

/** Form soạn/sửa một câu hỏi, đổi ô nhập theo dạng câu. */
export function QuestionForm({
  title,
  draft,
  setDraft,
  editing,
  onSubmit,
  onCancel,
}: {
  title: string;
  draft: Draft;
  setDraft(d: Draft): void;
  editing: boolean;
  onSubmit(q: Omit<CustomQuestion, "id">): Promise<void>;
  onCancel(): void;
}) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState(false);
  const [passageOpen, setPassageOpen] = useState(false);
  const showPassage = passageOpen || draft.passage !== "";
  const question = draftToQuestion(draft);
  const problem = questionProblem({ id: "draft", ...question });
  const touched = draft.prompt.trim() !== "";
  const lastFilled = (xs: boolean[]) => xs.lastIndexOf(true) + 1;
  const stepCount = visible(
    lastFilled(draft.steps.map((s) => s.trim() !== "")),
    3,
    MAX_STEPS,
  );
  const pairCount = visible(
    lastFilled(
      draft.pairs.map((p) => p.left.trim() !== "" || p.right.trim() !== ""),
    ),
    2,
    MAX_PAIRS,
  );

  const groupCount = visible(
    lastFilled(
      draft.groups.map((g) => g.name.trim() !== "" || g.cards.trim() !== ""),
    ),
    2,
    MAX_GROUPS,
  );

  return (
    <>
      <form
        className="studio-form"
        aria-label={title}
        onSubmit={(e) => {
          e.preventDefault();
          if (problem === null) void onSubmit(question);
        }}
      >
        <h2>{title}</h2>
        <fieldset className="kind-picker">
          <legend>{t("studio.kind")}</legend>
          {KIND_GROUPS.flatMap((g) => [
            <p key={`group-${g.id}`} className="kind-group-title">
              {t(`studio.kindGroup_${g.id}`)}
            </p>,
            ...g.kinds.map((k) => (
            <label
              key={k}
              className="kind-option"
              data-on={draft.kind === k ? "true" : undefined}
            >
              <input
                type="radio"
                name="kind"
                checked={draft.kind === k}
                onChange={() => setDraft({ ...draft, kind: k })}
              />
              <strong>{t(`studio.kind_${k}`)}</strong>
              <small>{t(`studio.help_${k}`)}</small>
            </label>
            )),
          ])}
        </fieldset>

        {KIND_HAS_PASSAGE[draft.kind] && !showPassage && (
          <button type="button" className="btn btn-small studio-add-passage" onClick={() => setPassageOpen(true)}>
            + {t("studio.addPassage")}
          </button>
        )}
        {KIND_HAS_PASSAGE[draft.kind] && showPassage && (
          <label className="studio-passage">
            {t("studio.passage")}
            <textarea
              rows={3}
              value={draft.passage}
              maxLength={PASSAGE_MAX}
              placeholder={t("studio.passageHint")}
              onChange={(e) => setDraft({ ...draft, passage: e.target.value })}
            />
          </label>
        )}

        <label>
          {t("studio.prompt")}
          <input
            value={draft.prompt}
            maxLength={PROMPT_MAX}
            placeholder={draft.kind === "ruler" || draft.kind === "thermo" || draft.kind === "pattern" || draft.kind === "clock" || draft.kind === "money" || draft.kind === "count" || draft.kind === "trace" || draft.kind === "line" || draft.kind === "spell" || draft.kind === "fraction" || draft.kind === "pick" || draft.kind === "balance" || draft.kind === "build" || draft.kind === "path" || draft.kind === "chart" || draft.kind === "body" || draft.kind === "lab" || draft.kind === "place" || draft.kind === "tone" || draft.kind === "graph" || draft.kind === "area" || draft.kind === "shadow" || draft.kind === "map" || draft.kind === "calendar" || draft.kind === "share" || draft.kind === "size" || draft.kind === "spot" || draft.kind === "code" || draft.kind === "words" || draft.kind === "frame" || draft.kind === "copy" || draft.kind === "punct" || draft.kind === "clap" || draft.kind === "paint" ? question.prompt : undefined}
            onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
          />
        </label>

        {draft.kind === "choice" && (
          <>
            <label>
              <span>
                <Asset k="ui-check" size="sm" decorative />{" "}
                {t("studio.correct")}
              </span>
              <input
                value={draft.correct}
                maxLength={ANSWER_MAX}
                onChange={(e) =>
                  setDraft({ ...draft, correct: e.target.value })
                }
              />
            </label>
            <AnswerPicture
              draft={draft}
              setDraft={setDraft}
              index={0}
              label={t("studio.correct")}
            />
            {draft.wrong.map((w, i) => (
              <div key={i} className="studio-answer">
                <label>
                  <span>
                    <Asset k="ui-cross" size="sm" decorative />{" "}
                    {t("studio.wrong", { n: i + 1 })}
                  </span>
                  <input
                    value={w}
                    maxLength={ANSWER_MAX}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        wrong: draft.wrong.map((x, j) =>
                          j === i ? e.target.value : x,
                        ),
                      })
                    }
                  />
                </label>
                <AnswerPicture
                  draft={draft}
                  setDraft={setDraft}
                  index={i + 1}
                  label={t("studio.wrong", { n: i + 1 })}
                />
              </div>
            ))}
            {draft.answerImages.some(Boolean) && (
              <label className="studio-check">
                <input
                  type="checkbox"
                  checked={draft.pictureOnly}
                  onChange={(e) =>
                    setDraft({ ...draft, pictureOnly: e.target.checked })
                  }
                />
                {t("studio.pictureOnly")}
              </label>
            )}
          </>
        )}

        {draft.kind === "truefalse" && (
          <div
            className="truth-picker"
            role="radiogroup"
            aria-label={t("studio.kind_truefalse")}
          >
            {[TRUE, FALSE].map((v) => (
              <label
                key={v}
                className="kind-option"
                data-on={draft.truth === v ? "true" : undefined}
              >
                <input
                  type="radio"
                  name="truth"
                  checked={draft.truth === v}
                  onChange={() =>
                    setDraft({ ...draft, truth: v as Draft["truth"] })
                  }
                />
                {v === TRUE ? t("studio.isTrue") : t("studio.isFalse")}
              </label>
            ))}
          </div>
        )}

        {draft.kind === "number" && (
          <label>
            {t("studio.number")}
            <input
              inputMode="numeric"
              value={draft.number}
              maxLength={4}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  number: e.target.value.replace(/\D/g, ""),
                })
              }
            />
          </label>
        )}

        {draft.kind === "order" && (
          <>
            <p className="studio-help">{t("studio.stepsHelp")}</p>
            {draft.steps.slice(0, stepCount).map((s, i) => (
              <label key={i}>
                {t("studio.step", { n: i + 1 })}
                <input
                  value={s}
                  maxLength={ANSWER_MAX}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      steps: draft.steps.map((x, j) =>
                        j === i ? e.target.value : x,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </>
        )}

        {draft.kind === "pairs" &&
          draft.pairs.slice(0, pairCount).map((p, i) => (
            <div key={i} className="pair-row">
              <input
                aria-label={t("studio.pairLeft", { n: i + 1 })}
                placeholder={t("studio.pairLeft", { n: i + 1 })}
                value={p.left}
                maxLength={ANSWER_MAX}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    pairs: draft.pairs.map((x, j) =>
                      j === i ? { ...x, left: e.target.value } : x,
                    ),
                  })
                }
              />
              <span aria-hidden>↔</span>
              <input
                aria-label={t("studio.pairRight", { n: i + 1 })}
                placeholder={t("studio.pairRight", { n: i + 1 })}
                value={p.right}
                maxLength={ANSWER_MAX}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    pairs: draft.pairs.map((x, j) =>
                      j === i ? { ...x, right: e.target.value } : x,
                    ),
                  })
                }
              />
            </div>
          ))}

        {(draft.kind === "groups" || draft.kind === "pairs") && <p className="studio-help">{t("studio.groupPicturesHelp")}</p>}
        {draft.kind === "groups" &&
          draft.groups.slice(0, groupCount).map((g, i) => (
            <div key={i} className="group-row">
              <GroupPictures cards={g.cards} label={t("studio.groupPictures", { n: i + 1 })} />
              <input
                aria-label={t("studio.groupName", { n: i + 1 })}
                placeholder={t("studio.groupName", { n: i + 1 })}
                value={g.name}
                maxLength={ANSWER_MAX}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    groups: draft.groups.map((x, j) =>
                      j === i ? { ...x, name: e.target.value } : x,
                    ),
                  })
                }
              />
              <input
                aria-label={t("studio.groupCards", { n: i + 1 })}
                placeholder={t("studio.groupCardsHint")}
                value={g.cards}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    groups: draft.groups.map((x, j) =>
                      j === i ? { ...x, cards: e.target.value } : x,
                    ),
                  })
                }
              />
            </div>
          ))}

        {draft.kind === "ruler" && <RulerFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "thermo" && <ThermoFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "clock" && <ClockFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "money" && <MoneyFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "count" && <CountFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "trace" && <TraceFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "line" && <LineFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "paint" && <PaintFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "clap" && <ClapFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "punct" && <PunctFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "copy" && <CopyFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "frame" && <FrameFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "words" && <WordsFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "code" && <CodeFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "spot" && <SpotFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "size" && <SizeFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "share" && <ShareFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "calendar" && <CalendarFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "map" && <MapFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "shadow" && <ShadowFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "area" && <AreaFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "graph" && <GraphFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "tone" && <ToneFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "place" && <PlaceFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "lab" && <LabFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "body" && <BodyFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "chart" && <ChartFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "path" && <PathFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "build" && <BuildFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "balance" && <BalanceFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "pick" && <PickFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "fraction" && <FractionFields draft={draft} setDraft={setDraft} />}
        {draft.kind === "spell" && <SpellFields draft={draft} setDraft={setDraft} question={question} />}
        {draft.kind === "pattern" && <PatternFields draft={draft} setDraft={setDraft} />}

        {KIND_HAS_PICTURE[draft.kind] && (
          <fieldset className="picture-picker">
            <legend>{t("studio.picture")}</legend>
            <button
              type="button"
              aria-pressed={draft.image === null}
              className="picture"
              onClick={() => setDraft({ ...draft, image: null })}
            >
              {t("studio.noPicture")}
            </button>
            {PICTURES.map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={draft.image === key}
                aria-label={assetDef(key).label}
                className="picture"
                onClick={() => setDraft({ ...draft, image: key })}
              >
                <Asset k={key} size="sm" decorative />
              </button>
            ))}
          </fieldset>
        )}

        <label className="studio-check">
          <input
            type="checkbox"
            checked={draft.english}
            onChange={(e) => setDraft({ ...draft, english: e.target.checked })}
          />
          {t("studio.english")}
        </label>

        {touched && problem !== null && (
          <p className="studio-problem">{t(`studio.problem_${problem}`)}</p>
        )}
        <div className="studio-form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={problem !== null}
          >
            {editing ? t("studio.saveEdit") : t("studio.add")}
          </button>
          <button
            type="button"
            className="btn"
            disabled={problem !== null}
            onClick={() => setPreview(true)}
          >
            {t("studio.previewDraft")}
          </button>
          {editing && (
            <button type="button" className="btn" onClick={onCancel}>
              {t("studio.cancelEdit")}
            </button>
          )}
        </div>
      </form>
      {preview && (
        <QuestionPreview
          question={question}
          onClose={() => setPreview(false)}
        />
      )}
    </>
  );
}

/** Hình tự thêm cho các thẻ của một nhóm (theo tên thẻ) — để người lớn thấy trước bé sẽ thấy gì. */
function GroupPictures({ cards, label }: { cards: string; label: string }) {
  const pictures = splitCards(cards)
    .map(pictureFor)
    .filter((k): k is string => k !== null);
  if (pictures.length === 0) return null;
  return (
    <ul className="group-pictures" aria-label={label}>
      {pictures.map((k, i) => (
        <li key={`${k}-${i}`}>
          <Asset k={k} size="sm" />
        </li>
      ))}
    </ul>
  );
}

/** Chọn hình cho một đáp án trắc nghiệm (ô chọn gọn, đọc được tên hình). */
function AnswerPicture({
  draft,
  setDraft,
  index,
  label,
}: {
  draft: Draft;
  setDraft(d: Draft): void;
  index: number;
  label: string;
}) {
  const { t } = useTranslation();
  return (
    <select
      className="answer-picture"
      aria-label={t("studio.answerPicture", {
        answer: label.toLocaleLowerCase("vi"),
      })}
      value={draft.answerImages[index] ?? ""}
      onChange={(e) =>
        setDraft({
          ...draft,
          answerImages: draft.answerImages.map((x, j) =>
            j === index ? e.target.value || null : x,
          ),
        })
      }
    >
      <option value="">{t("studio.noPicture")}</option>
      {ANSWER_PICTURES.map((key) => (
        <option key={key} value={key}>
          {assetDef(key).emoji} {assetDef(key).label}
        </option>
      ))}
    </select>
  );
}

/** Hình cho đáp án: các hình minh họa + con vật, đồ vật hay gặp khi học từ. */
const ANSWER_PICTURES = [
  ...PICTURES,
  "cow",
  "pig",
  "horse",
  "frog",
  "bee",
  "butterfly",
  "duckling",
  "tiger",
  "bear",
  "monkey",
  "grapes",
  "strawberry",
  "pear",
  "mango",
  "lemon",
  "egg",
  "bread",
  "milk",
  "cake",
  "teddy",
  "chair",
  "door",
  "window",
  "tv",
  "umbrella",
  "bag",
  "pencil",
  "boat",
  "drum",
  "bell",
].filter((k, i, a) => a.indexOf(k) === i);

/** Tìm quy luật: gõ các ô (ngăn bằng dấu phẩy), chọn ô bị ẩn; hàng ô hiện ngay bên dưới, tên trùng hình thì có hình. */
function PatternFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const cells = splitPattern(draft.pattern.cells);
  const gap = Math.min(draft.pattern.gap, Math.max(cells.length - 1, 1));
  const set = (patch: Partial<Draft["pattern"]>) => setDraft({ ...draft, pattern: { ...draft.pattern, ...patch } });
  return (
    <>
      <label>
        {t("studio.patternCells")}
        <input value={draft.pattern.cells} maxLength={PATTERN_MAX * 24} placeholder={t("studio.patternCellsHint")} onChange={(e) => set({ cells: e.target.value })} />
      </label>
      {cells.length >= 2 && (
        <label>
          {t("studio.patternGap")}
          <select value={gap} onChange={(e) => set({ gap: Number(e.target.value) })}>
            {cells.map((c, i) =>
              i === 0 ? null : (
                <option key={i} value={i}>
                  {i + 1}: {c}
                </option>
              ),
            )}
          </select>
        </label>
      )}
      <p className="studio-help">{t("studio.patternHelp")}</p>
      {cells.length > 0 && (
        <ol className="pattern-row studio-pattern-preview" aria-hidden="true" style={{ "--cells": cells.length } as CSSProperties}>
          {cells.slice(0, PATTERN_MAX).map((c, i) => {
            const picture = pictureFor(c);
            return (
              <li key={i} className={i === gap ? "pattern-cell pattern-gap" : "pattern-cell"}>
                {i === gap ? "?" : picture ? <Asset k={picture} size="sm" decorative /> : <span className="pattern-text">{c}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

/** Chạm để đếm: số hình của tối đa 3 nhóm (nhóm 2, 3 có thể bỏ trống); hình là hình minh họa của câu (mặc định quả táo). */
function CountFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const counts = draft.count.counts;
  const set = (i: number, n: number) => setDraft({ ...draft, count: { counts: counts.map((v, j) => (j === i ? n : v)) } });
  const used = counts.filter((n) => n > 0);
  const total = used.reduce((a, b) => a + b, 0);
  const ok = countOk({ counts: used }) && counts[0]! > 0;
  return (
    <>
      <div className="studio-ruler">
        {counts.map((n, i) => (
          <label key={i}>
            {t("studio.countGroup", { n: i + 1 })}
            <select value={n} onChange={(e) => set(i, Number(e.target.value))}>
              {Array.from({ length: COUNT_MAX + 1 }, (_, k) => k)
                .filter((k) => i > 0 || k > 0)
                .map((k) => (
                  <option key={k} value={k}>
                    {k === 0 ? "—" : k}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      <p className="studio-help studio-count-total" role="status">
        {ok ? t("studio.countTotal", { n: total }) : t("studio.problem_count")}
      </p>
    </>
  );
}

/** Tô chữ: chọn một trong 29 chữ thường, xem trước chữ mẫu có số thứ tự nét. */
function TraceFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const letter = draft.trace.letter;
  return (
    <div className="studio-trace">
      <label>
        {t("studio.traceLetter")}{" "}
        <select value={letter} onChange={(e) => setDraft({ ...draft, trace: { letter: e.target.value } })}>
          {[...TRACE_LETTERS, ...TRACE_ENGLISH_EXTRA, ...TRACE_UPPER, ...TRACE_ENGLISH_UPPER, ...TRACE_DIGITS].map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <LetterGlyph letter={letter} label={t("tracing.letter", { letter })} />
    </div>
  );
}

/** Ghép hình: chọn bức hình và số mảnh thừa; chơi thử ngay bên dưới. */
/** Tô màu theo lời: 2–6 đồ vật, mỗi đồ vật một màu hoặc để trống (hình tự gắn theo tên); chơi thử ngay. */
function PaintFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const rows = draft.paint;
  const set = (i: number, patch: Partial<Draft["paint"][number]>) =>
    setDraft({
      ...draft,
      paint: rows.map((r, j) => {
        if (j !== i) return r;
        const next = { ...r, ...patch };
        if (patch.name !== undefined) {
          const auto = pictureFor(r.name);
          const image = !r.image || r.image === auto ? pictureFor(patch.name) : r.image;
          if (image) next.image = image;
          else delete next.image;
        }
        return next;
      }),
    });
  const item = paintOk(question.paint) ? previewItem({ id: "paint-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      {rows.map((r, i) => (
        <div key={i} className="studio-ruler">
          <label>
            {t("studio.paintThing", { n: i + 1 })}
            <input type="text" value={r.name} maxLength={30} onChange={(e) => set(i, { name: e.target.value })} />
          </label>
          <label>
            {t("studio.paintColor", { n: i + 1 })}
            <select value={r.color ?? ""} onChange={(e) => set(i, { color: (e.target.value || null) as PaintColorName | null })}>
              <option value="">{t("studio.paintNone")}</option>
              {(Object.keys(PAINT_VI) as PaintColorName[]).map((c) => (
                <option key={c} value={c}>
                  {PAINT_VI[c]}
                </option>
              ))}
            </select>
          </label>
        </div>
      ))}
      <div className="studio-ruler">
        {rows.length < 6 && (
          <button type="button" className="btn-secondary" onClick={() => setDraft({ ...draft, paint: [...rows, { name: "", color: null }] })}>
            {t("studio.paintAdd")}
          </button>
        )}
        {rows.length > 2 && (
          <button type="button" className="btn-secondary" onClick={() => setDraft({ ...draft, paint: rows.slice(0, -1) })}>
            {t("studio.paintRemove")}
          </button>
        )}
      </div>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_paint")}</p>
      )}
    </>
  );
}

/** Vỗ tay theo tiếng: gõ từ (tiếng Anh tách âm tiết bằng "-"), hình tự gắn theo tên; chơi thử ngay. */
function ClapFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const setText = (clap: string) => {
    const auto = pictureFor(draft.clap);
    const image = !draft.image || draft.image === auto ? pictureFor(clap) : draft.image;
    setDraft({ ...draft, image, clap });
  };
  const item = clapOk(question.clap) ? previewItem({ id: "clap-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <label className="studio-field">
        {t("studio.clapText")}
        <input type="text" value={draft.clap} maxLength={80} placeholder="quả bóng bay" onChange={(e) => setText(e.target.value)} />
      </label>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_clap")}</p>
      )}
    </>
  );
}

/** Đặt dấu câu: gõ câu có đủ dấu (. , ? ! :) — bé thấy câu không dấu và đặt lại; chơi thử ngay. */
function PunctFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const item = punctOk(question.punct) ? previewItem({ id: "punct-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <label className="studio-field">
        {t("studio.punctText")}
        <textarea rows={2} value={draft.punct} maxLength={200} placeholder="Mẹ ơi, con đi học nhé." onChange={(e) => setDraft({ ...draft, punct: e.target.value })} />
      </label>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_punct")}</p>
      )}
    </>
  );
}

/** Vẽ theo mẫu: cỡ lưới, đối xứng hay không, rồi chạm ô để tô hình mẫu (khi đối xứng chỉ nửa trái); chơi thử ngay. */
function CopyFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const c = draft.copy;
  const fit = (next: Draft["copy"]): Draft["copy"] => ({ ...next, cells: next.cells.filter(([r, k]) => r < next.rows && k < (next.mirror ? next.cols / 2 : next.cols)) });
  const set = (next: Draft["copy"]) => setDraft({ ...draft, copy: fit(next) });
  const num = (label: string, value: number, options: number[], onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const has = (r: number, k: number) => c.cells.some(([a, b]) => a === r && b === k);
  const toggle = (r: number, k: number) => set({ ...c, cells: has(r, k) ? c.cells.filter(([a, b]) => a !== r || b !== k) : [...c.cells, [r, k]] });
  const item = copyOk(question.copy) ? previewItem({ id: "copy-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.copyCols"), c.cols, c.mirror ? [2, 4, 6] : [2, 3, 4, 5, 6], (cols) => set({ ...c, cols }))}
        {num(t("studio.copyRows"), c.rows, [2, 3, 4, 5, 6], (rows) => set({ ...c, rows }))}
      </div>
      <label className="studio-check">
        <input type="checkbox" checked={c.mirror} onChange={(e) => set({ ...c, mirror: e.target.checked, cols: e.target.checked && c.cols % 2 ? Math.min(6, c.cols + 1) : c.cols })} />
        {t("studio.copyMirror")}
      </label>
      <p className="studio-help">{t(c.mirror ? "studio.copyDrawMirror" : "studio.copyDraw")}</p>
      <div className="gc-grid studio-copy-map" data-mirror={c.mirror ? "true" : undefined} role="group" aria-label={t("studio.copyModel")} style={{ gridTemplateColumns: `repeat(${c.cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: c.rows * c.cols }, (_, i) => {
          const r = Math.floor(i / c.cols);
          const k = i % c.cols;
          const off = c.mirror && k >= c.cols / 2;
          return (
            <button
              key={i}
              type="button"
              className="gc-cell"
              aria-label={t("studio.copyCell", { r: r + 1, c: k + 1 })}
              aria-pressed={off ? undefined : has(r, k)}
              data-model={has(r, k) ? "true" : undefined}
              disabled={off}
              onClick={() => toggle(r, k)}
            />
          );
        })}
      </div>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_copy")}</p>
      )}
    </>
  );
}

/** Khung mười: số chấm có sẵn (0–19) và tổng cần đạt (tới 20 — quá 10 thì hai khung); hình thay chấm lấy từ ô Hình; chơi thử ngay. */
function FrameFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const f = draft.frame;
  const num = (label: string, value: number, min: number, max: number, onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max - min + 1 }, (_, k) => k + min).map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const item = frameOk(question.frame) ? previewItem({ id: "frame-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.frameGiven"), f.given, f.take ? 1 : 0, f.take ? 20 : 19, (given) => setDraft({ ...draft, frame: { ...f, given } }))}
        {num(t(f.take ? "studio.frameLeft" : "studio.frameTarget"), f.target, f.take ? 0 : 1, f.take ? 19 : 20, (target) => setDraft({ ...draft, frame: { ...f, target } }))}
      </div>
      <label className="studio-check">
        <input
          type="checkbox"
          checked={f.take}
          onChange={(e) => setDraft({ ...draft, frame: e.target.checked ? { given: Math.max(f.given, f.target), target: Math.min(f.given, f.target), take: true } : { given: Math.min(f.given, f.target), target: Math.max(f.given, f.target), take: false } })}
        />
        {t("studio.frameTake")}
      </label>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_frame")}</p>
      )}
    </>
  );
}

/** Tìm chữ: các từ (cách nhau bằng dấu phẩy); "Đổi bảng khác" đổi `seed`; chơi thử ngay. */
function WordsFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const w = draft.words;
  const item = wordsOk(question.words, question.lang) ? previewItem({ id: "words-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <label className="studio-field">
        {t("studio.wordsList")}
        <input type="text" value={w.text} maxLength={80} placeholder="mèo, vịt, thỏ" onChange={(e) => setDraft({ ...draft, words: { ...w, text: e.target.value } })} />
      </label>
      <button type="button" className="btn-secondary" onClick={() => setDraft({ ...draft, words: { ...w, seed: (w.seed * 7919 + 104729) % 100000 } })}>
        {t("studio.wordsShuffle")}
      </button>
      {item && plugin && (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Lập trình đường đi: cỡ bản đồ, rồi chọn công cụ (thỏ / cà rốt / đá) và chạm ô để đặt; báo số bước ngắn nhất; chơi thử ngay. */
function CodeFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const c = draft.code;
  const [tool, setTool] = useState<"start" | "goal" | "wall">("wall");
  const set = (code: CustomCode) => setDraft({ ...draft, code });
  const clamp = (cols: number, rows: number) => {
    const fit = ([r, k]: [number, number]): [number, number] => [Math.min(r, rows - 1), Math.min(k, cols - 1)];
    set({ cols, rows, start: fit(c.start), goal: fit(c.goal), walls: c.walls.filter(([r, k]) => r < rows && k < cols) });
  };
  const isAt = (p: [number, number], r: number, k: number) => p[0] === r && p[1] === k;
  const tap = (r: number, k: number) => {
    const walls = c.walls.filter((w) => !isAt(w, r, k));
    if (tool === "start") set({ ...c, start: [r, k], walls });
    else if (tool === "goal") set({ ...c, goal: [r, k], walls });
    else if (!isAt(c.start, r, k) && !isAt(c.goal, r, k)) set({ ...c, walls: walls.length < c.walls.length ? walls : [...c.walls, [r, k]] });
  };
  const num = (label: string, value: number, onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {[3, 4, 5, 6].map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const steps = codeSteps(c);
  const item = codeOk(question.code) ? previewItem({ id: "code-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.codeCols"), c.cols, (cols) => clamp(cols, c.rows))}
        {num(t("studio.codeRows"), c.rows, (rows) => clamp(c.cols, rows))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.codeScene")}>
        {([undefined, "school"] as const).map((scene) => (
          <label key={scene ?? "garden"} className="studio-check">
            <input type="radio" name="code-scene" checked={c.scene === scene} onChange={() => set({ ...c, scene })} />
            {t(`studio.codeScene_${scene ?? "garden"}`)}
          </label>
        ))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.codeTool")}>
        {(["start", "goal", "wall"] as const).map((k) => (
          <label key={k} className="studio-check">
            <input type="radio" name="code-tool" checked={tool === k} onChange={() => setTool(k)} />
            {t(`studio.codeTool_${k}${c.scene === "school" ? "_school" : ""}`)}
          </label>
        ))}
      </div>
      <div className="studio-code-map" role="group" aria-label={t("studio.codeMap")} style={{ gridTemplateColumns: `repeat(${c.cols}, 2.4rem)` }}>
        {Array.from({ length: c.rows * c.cols }, (_, i) => {
          const r = Math.floor(i / c.cols);
          const k = i % c.cols;
          const art = codeArt(c);
          const what = isAt(c.start, r, k) ? art.hero : isAt(c.goal, r, k) ? art.goalAsset : c.walls.some((w) => isAt(w, r, k)) ? art.wallAsset : null;
          return (
            <button key={i} type="button" aria-label={t("studio.codeCell", { r: r + 1, c: k + 1 })} data-what={what === art.wallAsset ? "stone" : (what ?? undefined)} onClick={() => tap(r, k)}>
              {what && <Asset k={what} size="sm" decorative />}
            </button>
          );
        })}
      </div>
      <p className="studio-note">{steps !== null && !isAt(c.start, ...c.goal) ? t("studio.codeSteps", { n: steps, max: Math.min(10, steps + CODE_SPARE) }) : t("studio.codeBlocked")}</p>
      {item && plugin && (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Tìm điểm khác: số cột/hàng, số chỗ khác, chủ đề hình; "Đổi tranh khác" đổi `seed`; chơi thử ngay. */
function SpotFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const s = draft.spot;
  const set = (patch: Partial<Draft["spot"]>) => {
    const next = { ...s, ...patch };
    setDraft({ ...draft, spot: { ...next, diffs: Math.min(next.diffs, 5, next.cols * next.rows) } });
  };
  const num = (label: string, value: number, min: number, max: number, onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max - min + 1 }, (_, k) => k + min).map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const item = spotOk(question.spot) ? previewItem({ id: "spot-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.spotCols"), s.cols, 2, 5, (cols) => set({ cols }))}
        {num(t("studio.spotRows"), s.rows, 2, 4, (rows) => set({ rows }))}
        {num(t("studio.spotDiffs"), s.diffs, 1, Math.min(5, s.cols * s.rows), (diffs) => set({ diffs }))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.spotTheme")}>
        {SPOT_THEME_IDS.map((id) => (
          <label key={id} className="studio-check">
            <input type="radio" name="spot-theme" checked={s.theme === id} onChange={() => set({ theme: id })} />
            {t(`studio.spotTheme_${id}`)}
          </label>
        ))}
      </div>
      <button type="button" className="btn-secondary" onClick={() => set({ seed: (s.seed * 7919 + 104729) % 100000 })}>
        {t("studio.spotShuffle")}
      </button>
      {item && plugin && (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Xếp lớn nhỏ: số vật (3–5), từ nhỏ hay từ lớn, hình (tên tự gắn hình) hay tháp khối; chơi thử ngay. */
function SizeFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const s = draft.size;
  const set = (patch: Partial<Draft["size"]>) => setDraft({ ...draft, size: { ...s, ...patch } });
  const setName = (name: string) => {
    const auto = pictureFor(s.name);
    const image = !draft.image || draft.image === auto ? pictureFor(name) : draft.image;
    setDraft({ ...draft, image, size: { ...s, name } });
  };
  const item = sizeOk(question.size) ? previewItem({ id: "size-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        <label>
          {t("studio.sizeCount")}
          <select value={s.count} onChange={(e) => set({ count: Number(e.target.value) })}>
            {[3, 4, 5].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.sizeOrder")}>
        {(["small-first", "big-first"] as const).map((o) => (
          <label key={o} className="studio-check">
            <input type="radio" name="size-order" checked={s.order === o} onChange={() => set({ order: o })} />
            {t(`studio.sizeOrder_${o}`)}
          </label>
        ))}
      </div>
      <label className="studio-check">
        <input type="checkbox" checked={s.tower} onChange={(e) => set({ tower: e.target.checked })} />
        {t("studio.sizeTower")}
      </label>
      {!s.tower && (
        <label className="studio-field">
          {t("studio.sizeName")}
          <input type="text" value={s.name} maxLength={30} placeholder="gấu bông" onChange={(e) => setName(e.target.value)} />
        </label>
      )}
      {item && plugin && (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Chia đều: số đồ vật, số bạn, tên đồ vật (tự gắn hình; trống = cái kẹo); không chia hết thì phần dư để lại trong bát. */
function ShareFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const s = draft.share;
  const setName = (name: string) => {
    const auto = pictureFor(s.name);
    const image = !draft.image || draft.image === auto ? pictureFor(name) : draft.image;
    setDraft({ ...draft, image, share: { ...s, name } });
  };
  const num = (label: string, value: number, min: number, max: number, onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max - min + 1 }, (_, k) => k + min).map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const item = shareOk(question.share) ? previewItem({ id: "share-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.shareTotal"), s.total, 2, 30, (total) => setDraft({ ...draft, share: { ...s, total } }))}
        {num(t("studio.shareGroups"), s.groups, 2, 6, (groups) => setDraft({ ...draft, share: { ...s, groups } }))}
      </div>
      <label className="studio-field">
        {t("studio.shareName")}
        <input type="text" value={s.name} maxLength={30} placeholder="cái kẹo" onChange={(e) => setName(e.target.value)} />
      </label>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_share")}</p>
      )}
    </>
  );
}

const SHIFTS = [-14, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 14];
/** Xem lịch: tháng, năm, rồi một trong ba câu hỏi — ngày này thứ mấy, đếm tới/lùi, thứ … đầu tiên/cuối cùng; chơi thử ngay. */
function CalendarFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const c = draft.calendar;
  const set = (patch: Partial<CustomCalendar>) => setDraft({ ...draft, calendar: { ...c, ...patch } });
  const end = daysInMonth(c.year, c.month);
  const select = (label: string, value: number, options: { v: number; text: string }[], onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.text}
          </option>
        ))}
      </select>
    </label>
  );
  const days = Array.from({ length: end }, (_, k) => ({ v: k + 1, text: String(k + 1) }));
  const ask = c.ask;
  const item = calendarOk(question.calendar) ? previewItem({ id: "calendar-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {select(t("studio.calMonth"), c.month, Array.from({ length: 12 }, (_, k) => ({ v: k + 1, text: String(k + 1) })), (month) => set({ month }))}
        {select(t("studio.calYear"), c.year, Array.from({ length: 8 }, (_, k) => ({ v: 2025 + k, text: String(2025 + k) })), (year) => set({ year }))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.calAsk")}>
        {(["weekday", "shift", "find"] as const).map((k) => (
          <label key={k} className="studio-check">
            <input
              type="radio"
              name="cal-ask"
              checked={ask.kind === k}
              onChange={() => set({ ask: k === "weekday" ? { kind: k, day: 15 } : k === "shift" ? { kind: k, from: 12, by: 3 } : { kind: k, weekday: 0 } })}
            />
            {t(`studio.calAsk_${k}`)}
          </label>
        ))}
      </div>
      <div className="studio-ruler">
        {ask.kind === "weekday" && select(t("studio.calDay"), ask.day, days, (day) => set({ ask: { kind: "weekday", day } }))}
        {ask.kind === "shift" && (
          <>
            {select(t("studio.calFrom"), ask.from, days, (from) => set({ ask: { ...ask, from } }))}
            {select(t("studio.calBy"), ask.by, SHIFTS.map((by) => ({ v: by, text: shiftPhrase(by) })), (by) => set({ ask: { ...ask, by } }))}
          </>
        )}
        {ask.kind === "find" && (
          <>
            {select(t("studio.calWeekday"), ask.weekday, WEEKDAYS.map((w, k) => ({ v: k, text: w })), (weekday) => set({ ask: { kind: "find", weekday, ...(ask.last ? { last: true } : {}) } }))}
            {select(t("studio.calWhich"), ask.last ? 1 : 0, [{ v: 0, text: t("studio.calFirst") }, { v: 1, text: t("studio.calLast") }], (n) => set({ ask: { kind: "find", weekday: ask.weekday, ...(n ? { last: true } : {}) } }))}
          </>
        )}
      </div>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_calendar")}</p>
      )}
    </>
  );
}

const MAP_DIRS = ["n", "e", "s", "w"] as const;
/** Bản đồ: cỡ lưới, 2–6 nơi (tên + hàng + cột), rồi hỏi hướng (4 hoặc 8 hướng) hay đi theo 1–3 chặng; chơi thử ngay. */
function MapFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const m = draft.map;
  const set = (patch: Partial<CustomMap>) => setDraft({ ...draft, map: { ...m, ...patch } });
  const setPlace = (i: number, patch: Partial<CustomMap["places"][number]>) => set({ places: m.places.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const range = (n: number, from = 1) => Array.from({ length: n }, (_, k) => k + from);
  const select = (label: string, value: number, options: { v: number; text: string }[], onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.text}
          </option>
        ))}
      </select>
    </label>
  );
  const nums = (n: number) => range(n).map((k) => ({ v: k, text: String(k) }));
  const placeOptions = m.places.map((p, i) => ({ v: i, text: p.name.trim() || t("studio.mapPlaceN", { n: i + 1 }) }));
  const ask = m.ask;
  const steps = ask.kind === "walk" ? ask.steps : [];
  const setSteps = (s: typeof steps) => set({ ask: { kind: "walk", from: ask.from, steps: s } });
  const item = mapOk(question.map) ? previewItem({ id: "map-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {select(t("studio.mapCols"), m.cols, nums(6).slice(2).map((o) => o), (cols) => set({ cols }))}
        {select(t("studio.mapRows"), m.rows, nums(6).slice(2), (rows) => set({ rows }))}
      </div>
      <div className="studio-map-places">
        <span aria-hidden="true">{t("studio.mapHeadName")}</span>
        <span aria-hidden="true">{t("studio.mapHeadRow")}</span>
        <span aria-hidden="true">{t("studio.mapHeadCol")}</span>
        {m.places.map((p, i) => (
          <Fragment key={i}>
            <input type="text" aria-label={t("studio.mapPlaceName", { n: i + 1 })} value={p.name} maxLength={30} onChange={(e) => setPlace(i, { name: e.target.value })} />
            <select aria-label={t("studio.mapPlaceRow", { n: i + 1 })} value={p.at[0] + 1} onChange={(e) => setPlace(i, { at: [Number(e.target.value) - 1, p.at[1]] })}>
              {nums(m.rows).map((o) => (
                <option key={o.v} value={o.v}>
                  {o.text}
                </option>
              ))}
            </select>
            <select aria-label={t("studio.mapPlaceCol", { n: i + 1 })} value={p.at[1] + 1} onChange={(e) => setPlace(i, { at: [p.at[0], Number(e.target.value) - 1] })}>
              {nums(m.cols).map((o) => (
                <option key={o.v} value={o.v}>
                  {o.text}
                </option>
              ))}
            </select>
          </Fragment>
        ))}
      </div>
      <div className="studio-row-buttons">
        {m.places.length < MAP_PLACES_MAX && (
          <button type="button" className="btn btn-ghost" onClick={() => set({ places: [...m.places, { name: "", at: [0, m.cols - 1] }] })}>
            {t("studio.mapAddPlace")}
          </button>
        )}
        {m.places.length > 2 && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              const n = m.places.length - 1;
              const fix = (i: number) => (i >= n ? 0 : i);
              set({ places: m.places.slice(0, -1), ask: ask.kind === "dir" ? { ...ask, from: fix(ask.from), to: fix(ask.to) === fix(ask.from) ? (fix(ask.from) + 1) % n : fix(ask.to) } : { ...ask, from: fix(ask.from) } });
            }}
          >
            {t("studio.mapRemovePlace")}
          </button>
        )}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.mapAsk")}>
        {(["dir", "walk"] as const).map((k) => (
          <label key={k} className="studio-check">
            <input
              type="radio"
              name="map-ask"
              checked={ask.kind === k}
              onChange={() => set({ ask: k === "dir" ? { kind: "dir", from: ask.from, to: ask.from === 0 ? 1 : 0 } : { kind: "walk", from: ask.from, steps: [{ dir: "n", n: 1 }] } })}
            />
            {t(`studio.mapAsk_${k}`)}
          </label>
        ))}
      </div>
      <div className="studio-ruler">
        {select(t("studio.mapFrom"), ask.from, placeOptions, (from) => set({ ask: { ...ask, from } }))}
        {ask.kind === "dir" && select(t("studio.mapTo"), ask.to, placeOptions, (to) => set({ ask: { ...ask, to } }))}
      </div>
      {ask.kind === "dir" && (
        <label className="studio-check">
          <input type="checkbox" checked={!!ask.eight} onChange={(e) => set({ ask: { kind: "dir", from: ask.from, to: ask.to, ...(e.target.checked ? { eight: true } : {}) } })} />
          {t("studio.mapEight")}
        </label>
      )}
      {ask.kind === "walk" && (
        <>
          {steps.map((s, i) => (
            <div key={i} className="studio-ruler">
              {select(t("studio.mapStepN", { n: i + 1 }), s.n, nums(5), (n) => setSteps(steps.map((x, j) => (j === i ? { ...x, n } : x))))}
              {select(
                t("studio.mapStepDir", { n: i + 1 }),
                MAP_DIRS.indexOf(s.dir),
                MAP_DIRS.map((d, k) => ({ v: k, text: t(`minigame.map${{ n: "North", e: "East", s: "South", w: "West" }[d]}`) })),
                (k) => setSteps(steps.map((x, j) => (j === i ? { ...x, dir: MAP_DIRS[k]! } : x))),
              )}
            </div>
          ))}
          <div className="studio-row-buttons">
            {steps.length < 3 && (
              <button type="button" className="btn btn-ghost" onClick={() => setSteps([...steps, { dir: "e", n: 1 }])}>
                {t("studio.mapAddStep")}
              </button>
            )}
            {steps.length > 1 && (
              <button type="button" className="btn btn-ghost" onClick={() => setSteps(steps.slice(0, -1))}>
                {t("studio.mapRemoveStep")}
              </button>
            )}
          </div>
        </>
      )}
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_map")}</p>
      )}
    </>
  );
}

/** Bóng nắng: buổi (sáng/trưa/chiều) và hỏi bóng hay hỏi Mặt Trời; vật là hình đã chọn (mặc định cái cây). Chơi thử ngay. */
function ShadowFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const s = draft.shadow;
  const item = previewItem({ id: "shadow-preview", ...question });
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.shadowSun")}>
        {(["morning", "noon", "afternoon"] as const).map((sun) => (
          <label key={sun} className="studio-check">
            <input type="radio" name="shadow-sun" checked={s.sun === sun} onChange={() => setDraft({ ...draft, shadow: { ...s, sun } })} />
            {t(`studio.shadowSun_${sun}`)}
          </label>
        ))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.shadowAsk")}>
        {(["shadow", "sun"] as const).map((ask) => (
          <label key={ask} className="studio-check">
            <input type="radio" name="shadow-ask" checked={(s.ask ?? "shadow") === ask} onChange={() => setDraft({ ...draft, shadow: { sun: s.sun, ...(ask === "sun" ? { ask } : {}) } })} />
            {t(`studio.shadowAsk_${ask}`)}
          </label>
        ))}
      </div>
      {item && plugin && (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Lưới diện tích: diện tích, chu vi (tùy chọn), cỡ lưới; báo ngay khi không có hình chữ nhật nào vừa; chơi thử ngay. */
function AreaFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const a = draft.area;
  const set = (patch: Partial<CustomArea>) => {
    const next = { ...a, ...patch };
    if (next.perimeter === undefined) delete next.perimeter;
    setDraft({ ...draft, area: next });
  };
  const num = (label: string, value: number, min: number, max: number, onChange: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max - min + 1 }, (_, k) => k + min).map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </label>
  );
  const item = areaOk(question.area) ? previewItem({ id: "area-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.areaArea"), a.area, 1, 40, (area) => set({ area }))}
        {num(t("studio.areaCols"), a.cols, 3, 10, (cols) => set({ cols }))}
        {num(t("studio.areaRows"), a.rows, 3, 8, (rows) => set({ rows }))}
      </div>
      <label className="studio-check">
        <input type="checkbox" checked={a.perimeter !== undefined} onChange={(e) => set({ perimeter: e.target.checked ? 2 * (a.area + 1) : undefined })} />
        {t("studio.areaWithPerimeter")}
      </label>
      {a.perimeter !== undefined && <div className="studio-ruler">{num(t("studio.areaPerimeter"), a.perimeter, 4, 40, (perimeter) => set({ perimeter }))}</div>}
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="tan" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_area")}</p>
      )}
    </>
  );
}

/** Biểu đồ tranh: 2–4 hàng, mỗi hàng tên đồ vật (tự gắn hình) và số lượng 0–8; chơi thử ngay. */
function GraphFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const rows = draft.graph;
  const set = (i: number, patch: Partial<Draft["graph"][number]>) => setDraft({ ...draft, graph: rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const item = graphOk(question.graph) ? previewItem({ id: "graph-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      {rows.map((r, i) => (
        <div key={i} className="studio-ruler">
          <label>
            {t("studio.graphRowName", { n: i + 1 })}
            <input type="text" value={r.name} maxLength={20} placeholder={["táo", "chuối", "nho", "xoài"][i]} onChange={(e) => set(i, { name: e.target.value })} />
          </label>
          <label>
            {t("studio.graphRowCount", { n: i + 1 })}
            <select value={r.count} onChange={(e) => set(i, { count: Number(e.target.value) })}>
              {Array.from({ length: GRAPH_MAX + 1 }, (_, k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        </div>
      ))}
      <div className="studio-row-buttons">
        {rows.length < GRAPH_ROWS_MAX && (
          <button type="button" className="btn btn-ghost" onClick={() => setDraft({ ...draft, graph: [...rows, { name: "", count: 1 }] })}>
            {t("studio.graphAdd")}
          </button>
        )}
        {rows.length > 2 && (
          <button type="button" className="btn btn-ghost" onClick={() => setDraft({ ...draft, graph: rows.slice(0, -1) })}>
            {t("studio.graphRemove")}
          </button>
        )}
      </div>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_graph")}</p>
      )}
    </>
  );
}

/** Đặt dấu thanh: gõ một tiếng có dấu (tự gắn hình theo tiếng, vd. "cá" → con cá); chơi thử ngay. */
function ToneFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const setWord = (tone: string) => {
    const auto = pictureFor(draft.tone);
    const image = !draft.image || draft.image === auto ? pictureFor(tone) : draft.image;
    setDraft({ ...draft, image, tone });
  };
  const item = toneOk(question.tone) ? previewItem({ id: "tone-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <label className="studio-field">
        {t("studio.toneWord")}
        <input type="text" value={draft.tone} maxLength={8} placeholder="cá" lang="vi" onChange={(e) => setWord(e.target.value)} />
      </label>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_tone")}</p>
      )}
    </>
  );
}

/** Đặt đồ vật: tên vật (tự gắn hình), đồ đạc, vị trí (chỉ những chỗ đồ đạc đó có); chơi thử ngay. */
function PlaceFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const p = draft.place;
  const setName = (name: string) => {
    const auto = pictureFor(p.name);
    const image = !draft.image || draft.image === auto ? pictureFor(name) : draft.image;
    setDraft({ ...draft, image, place: { ...p, name } });
  };
  const setPlace = (place: PlaceId) => {
    const spots = PLACES[place].spots as readonly Spot[];
    setDraft({ ...draft, place: { ...p, place, where: spots.includes(p.where) ? p.where : spots[0]! } });
  };
  const item = placeOk(question.place) ? previewItem({ id: "place-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <label className="studio-field">
        {t("studio.placeName")}
        <input type="text" value={p.name} maxLength={30} placeholder={t("studio.placeNameEx")} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.placeWhere")}>
        {SPOTS.filter((s) => (PLACES[p.place].spots as readonly Spot[]).includes(s)).map((s) => (
          <label key={s} className="studio-check">
            <input type="radio" name="place-where" checked={p.where === s} onChange={() => setDraft({ ...draft, place: { ...p, where: s } })} />
            {t(`studio.placeSpot_${s}`)}
          </label>
        ))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.placePlace")}>
        {PLACE_IDS.map((id) => (
          <label key={id} className="studio-check">
            <input type="radio" name="place-place" checked={p.place === id} onChange={() => setPlace(id)} />
            {PLACES[id].vi}
          </label>
        ))}
      </div>
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_place")}</p>
      )}
    </>
  );
}

/** Thí nghiệm: loại (nổi/chìm, nam châm, tan chảy), tên vật (tự gắn hình nếu chưa chọn), đáp án; chơi thử ngay. */
function LabFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const l = draft.lab;
  const set = (patch: Partial<Draft["lab"]>) => setDraft({ ...draft, lab: { ...l, ...patch } });
  const setName = (name: string) => {
    // Chưa chọn hình (hoặc hình đang là hình tự gắn) thì gắn theo tên mới.
    const auto = pictureFor(l.name);
    const image = !draft.image || draft.image === auto ? pictureFor(name) : draft.image;
    setDraft({ ...draft, image, lab: { ...l, name } });
  };
  const item = labOk(question.lab) ? previewItem({ id: "lab-preview", ...question }) : null;
  const plugin = item ? getPlugin(item.minigame) : null;
  return (
    <>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.labKind")}>
        {LAB_KINDS.map((k) => (
          <label key={k} className="studio-check">
            <input type="radio" name="lab-kind" checked={l.lab === k} onChange={() => set({ lab: k })} />
            {t(`studio.lab_${k}`)}
          </label>
        ))}
      </div>
      <label className="studio-field">
        {t("studio.labName")}
        <input type="text" value={l.name} maxLength={40} placeholder={t(`studio.labNameEx_${l.lab}`)} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.labAnswer")}>
        {[true, false].map((yes) => (
          <label key={String(yes)} className="studio-check">
            <input type="radio" name="lab-answer" checked={l.yes === yes} onChange={() => set({ yes })} />
            {labAnswerText({ ...l, yes })}
          </label>
        ))}
      </div>
      {l.lab === "melt" && (
        <label className="studio-field">
          {t("studio.labHeat")}
          <select value={l.heat ?? "sun"} onChange={(e) => set({ heat: e.target.value as "sun" | "fire" })}>
            <option value="sun">{t("studio.labHeat_sun")}</option>
            <option value="fire">{t("studio.labHeat_fire")}</option>
          </select>
        </label>
      )}
      {item && plugin ? (
        <div className="studio-build-preview">
          <plugin.Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_lab")}</p>
      )}
    </>
  );
}

/** Cơ thể em: chạm tên bộ phận để thêm (theo thứ tự hỏi, tối đa 4) hoặc bỏ; chơi thử ngay bên dưới. */
function BodyFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const toggle = (id: string) => {
    const has = draft.body.includes(id);
    if (!has && draft.body.length >= BODY_MAX) return;
    setDraft({ ...draft, body: has ? draft.body.filter((x) => x !== id) : [...draft.body, id] });
  };
  const item = previewItem({ id: "body-preview", ...question });
  const { Component } = getPlugin("body-map");
  return (
    <>
      <p className="studio-help">{t("studio.bodyHelp", { max: BODY_MAX })}</p>
      <div className="studio-body-parts" role="group" aria-label={t("studio.bodyParts")}>
        {BODY_PARTS.map((p) => {
          const n = draft.body.indexOf(p.id);
          return (
            <button key={p.id} type="button" className="studio-path-tool" aria-pressed={n >= 0} onClick={() => toggle(p.id)}>
              {n >= 0 && <span className="studio-body-n">{n + 1}</span>}
              {draft.english ? p.en : p.vi}
            </button>
          );
        })}
      </div>
      {item ? (
        <div className="studio-build-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_body")}</p>
      )}
    </>
  );
}

/** Bảng số: phạm vi (hàng đầu, số hàng), "Tìm số" hoặc "Đếm thêm"; chơi thử ngay bên dưới. */
function ChartFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const c = draft.chart;
  const set = (patch: Partial<Draft["chart"]>) => setDraft({ ...draft, chart: { ...c, ...patch } });
  const item = previewItem({ id: "chart-preview", ...question });
  const { Component } = getPlugin("hundred-chart");
  const froms = Array.from({ length: 10 }, (_, i) => i * 10 + 1);
  return (
    <>
      <div className="studio-ruler">
        <label className="studio-field">
          {t("studio.chartFrom")}
          <select value={c.from} onChange={(e) => { const from = Number(e.target.value); set({ from, rows: Math.min(c.rows, (101 - from) / 10) }); }}>
            {froms.slice(0, 9).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="studio-field">
          {t("studio.chartRows")}
          <select value={c.rows} onChange={(e) => set({ rows: Number(e.target.value) })}>
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].filter((r) => c.from + r * 10 - 1 <= 100).map((r) => <option key={r} value={r}>{t("studio.chartRowsOption", { rows: r, to: c.from + r * 10 - 1 })}</option>)}
          </select>
        </label>
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.chartMode")}>
        {(["find", "skip"] as const).map((m) => (
          <label key={m} className="studio-check">
            <input type="radio" name="chart-mode" checked={c.mode === m} onChange={() => set({ mode: m })} />
            {t(`studio.chartMode_${m}`)}
          </label>
        ))}
      </div>
      {c.mode === "find" ? (
        <label className="studio-field">
          {t("studio.chartFind")}
          <input type="number" inputMode="numeric" value={c.find} onChange={(e) => set({ find: e.target.value })} />
        </label>
      ) : (
        <div className="studio-ruler">
          <label className="studio-field">
            {t("studio.chartStep")}
            <select value={c.step} onChange={(e) => set({ step: Number(e.target.value) })}>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="studio-field">
            {t("studio.chartStart")}
            <input type="number" inputMode="numeric" value={c.start} placeholder={String(chartDefaultStart(c.from, c.step))} onChange={(e) => set({ start: e.target.value })} />
          </label>
        </div>
      )}
      {item ? (
        <div className="studio-build-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_chart")}</p>
      )}
    </>
  );
}

const PATH_TOOLS = [".", "R", "Z", "W", "X", "start", "goal"] as const;
const PATH_TOOL_CLASS: Record<string, string> = { ".": "walk", R: "road", Z: "zebra", W: "water", X: "works" };

/** Đường an toàn: chọn số hàng/cột, chọn "bút" rồi chạm ô để vẽ bản đồ; bút Nhà / Trường đặt điểm đi và đích (ô đó thành vỉa hè). */
function PathFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const [tool, setTool] = useState<(typeof PATH_TOOLS)[number]>("R");
  const { rows, start, goal } = draft.path;
  const set = (path: Draft["path"]) => setDraft({ ...draft, path });
  const resize = (h: number, w: number) => {
    // Cột mới của một hàng lòng đường thì kéo dài lòng đường (khỏi mở ra lối vòng ngoài ý muốn).
    const grid = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => rows[r]?.[c] ?? (rows[r]?.endsWith("R") ? "R" : ".")).join(""));
    const clamp = ([r, c]: [number, number]): [number, number] => [Math.min(r, h - 1), Math.min(c, w - 1)];
    set({ rows: grid, start: clamp(start), goal: clamp(goal) });
  };
  const paint = (r: number, c: number) => {
    const put = (ch: string) => rows.map((row, i) => (i === r ? row.slice(0, c) + ch + row.slice(c + 1) : row));
    const at: [number, number] = [r, c];
    if (tool === "start" || tool === "goal") {
      const other = tool === "start" ? goal : start;
      if (other[0] === r && other[1] === c) return;
      const safe = rows[r]![c] === "Z" ? rows : put(".");
      set({ rows: safe, start: tool === "start" ? at : start, goal: tool === "goal" ? at : goal });
      return;
    }
    const isEnd = (p: [number, number]) => p[0] === r && p[1] === c;
    if ((isEnd(start) || isEnd(goal)) && tool !== "." && tool !== "Z") return;
    set({ ...draft.path, rows: put(tool) });
  };
  const sizes = [2, 3, 4, 5, 6, 7];
  return (
    <>
      <div className="studio-ruler">
        <label className="studio-field">
          {t("studio.pathRows")}
          <select value={rows.length} onChange={(e) => resize(Number(e.target.value), rows[0]!.length)}>
            {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="studio-field">
          {t("studio.pathCols")}
          <select value={rows[0]!.length} onChange={(e) => resize(rows.length, Number(e.target.value))}>
            {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="studio-path-tools" role="radiogroup" aria-label={t("studio.pathTools")}>
        {PATH_TOOLS.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={tool === k} className="studio-path-tool" onClick={() => setTool(k)}>
            {k === "start" ? <Asset k="house-3" size="sm" decorative /> : k === "goal" ? <Asset k="school" size="sm" decorative /> : <span className={`studio-path-swatch sp-${PATH_TOOL_CLASS[k]}`} aria-hidden="true" />}
            {t(`studio.pathTool_${k === "." ? "walk" : k}`)}
          </button>
        ))}
      </div>
      <div className="studio-path-grid" style={{ gridTemplateColumns: `repeat(${rows[0]!.length}, 1fr)` }}>
        {rows.flatMap((row, r) =>
          [...row].map((ch, c) => {
            const isStart = start[0] === r && start[1] === c;
            const isGoal = goal[0] === r && goal[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={`sp-cell sp-${PATH_TOOL_CLASS[ch]}`}
                aria-label={`${t("minigame.pathCell", { r: r + 1, c: c + 1, kind: t(`minigame.pathCell_${ch}`) })}${isStart ? ` — ${t("studio.pathTool_start")}` : ""}${isGoal ? ` — ${t("studio.pathTool_goal")}` : ""}`}
                onClick={() => paint(r, c)}
              >
                {isStart && <Asset k="house-3" size="sm" decorative />}
                {isGoal && <Asset k={draft.path.goalAsset ?? "school"} size="sm" decorative />}
              </button>
            );
          }),
        )}
      </div>
      {!pathOk(draft.path) && <p className="studio-help">{t("studio.problem_path")}</p>}
    </>
  );
}

function BuildFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const set = (patch: Partial<Draft["build"]>) => setDraft({ ...draft, build: { ...draft.build, ...patch } });
  const item = previewItem({ id: "build-preview", ...question });
  const { Component } = getPlugin("shape-build");
  return (
    <>
      <div className="studio-ruler">
        <label className="studio-field">
          {t("studio.buildPicture")}
          <select value={draft.build.picture} onChange={(e) => set({ picture: e.target.value })}>
            {SHAPE_PICTURES.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({p.slots.length})
              </option>
            ))}
          </select>
        </label>
        <label className="studio-field">
          {t("studio.buildSpares")}
          <select value={draft.build.spares} onChange={(e) => set({ spares: Number(e.target.value) })}>
            {[0, 1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      {item && (
        <div className="studio-build-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="mam" hintLevel={0} onAnswer={() => undefined} />
        </div>
      )}
    </>
  );
}

/** Cân đĩa: vật nặng bao nhiêu (kg hoặc g) và các quả cân; khi cân được, chơi thử ngay bên dưới. */
function BalanceFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const set = (patch: Partial<Draft["balance"]>) => setDraft({ ...draft, balance: { ...draft.balance, ...patch } });
  const item = balanceOk(question.balance) ? previewItem({ id: "balance-preview", ...question }) : null;
  const { Component } = getPlugin("balance-scale");
  return (
    <>
      <div className="studio-ruler">
        <label className="studio-field">
          {t("studio.balanceMass")}
          <input type="number" min={1} max={5000} value={draft.balance.mass} onChange={(e) => set({ mass: e.target.value })} />
        </label>
        <label className="studio-field">
          {t("studio.balanceUnit")}
          <select value={draft.balance.unit} onChange={(e) => set({ unit: e.target.value as "kg" | "g" })}>
            <option value="kg">kg</option>
            <option value="g">g</option>
          </select>
        </label>
      </div>
      <label className="studio-field">
        {t("studio.balanceWeights")}
        <input type="text" value={draft.balance.weights} maxLength={80} placeholder="1, 2, 2, 5" onChange={(e) => set({ weights: e.target.value })} />
      </label>
      {item ? (
        <div className="studio-balance-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_balance")}</p>
      )}
    </>
  );
}

/** Chọn hết: thẻ đúng, thẻ sai (ngăn bằng dấu phẩy); khi hợp lệ, chơi thử ngay bên dưới. */
function PickFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const set = (patch: Partial<Draft["pick"]>) => setDraft({ ...draft, pick: { ...draft.pick, ...patch } });
  const item = pickOk(question.pick) ? previewItem({ id: "pick-preview", ...question }) : null;
  const { Component } = getPlugin("pick-all");
  return (
    <>
      <label className="studio-field">
        {t("studio.pickRight")}
        <input type="text" value={draft.pick.right} maxLength={200} placeholder="con mèo, con cá" onChange={(e) => set({ right: e.target.value })} />
      </label>
      <label className="studio-field">
        {t("studio.pickWrong")}
        <input type="text" value={draft.pick.wrong} maxLength={200} placeholder="cái bàn" onChange={(e) => set({ wrong: e.target.value })} />
      </label>
      {item ? (
        <div className="studio-pick-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_pick")}</p>
      )}
    </>
  );
}

/** Tô phân số: mẫu số, tử số, số phần chia (bội của mẫu số, tối đa 12), bánh tròn hay băng giấy; xem trước bằng chính trò chơi. */
function FractionFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const f = draft.fraction;
  const set = (patch: Partial<FractionTask>) => {
    const next = { ...f, ...patch };
    // Giữ hợp lệ: tử số < mẫu số, số phần là bội của mẫu số.
    if (next.num >= next.den) next.num = next.den - 1;
    if (next.parts % next.den !== 0 || next.parts > FRACTION_MAX_PARTS) next.parts = next.den;
    setDraft({ ...draft, fraction: next });
  };
  const multiples = Array.from({ length: Math.floor(FRACTION_MAX_PARTS / f.den) }, (_, k) => f.den * (k + 1));
  const num = (label: string, value: number, options: number[], onChange: (v: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
  const { Component } = getPlugin("fraction-shade");
  return (
    <>
      <div className="studio-ruler">
        {num(t("studio.fractionDen"), f.den, Array.from({ length: 11 }, (_, k) => k + 2), (den) => set({ den }))}
        {num(t("studio.fractionNum"), f.num, Array.from({ length: f.den - 1 }, (_, k) => k + 1), (n) => set({ num: n }))}
        {num(t("studio.fractionParts"), f.parts, multiples, (parts) => set({ parts }))}
      </div>
      <div className="studio-radios" role="radiogroup" aria-label={t("studio.fractionShape")}>
        {(["circle", "bar"] as const).map((shape) => (
          <label key={shape}>
            <input type="radio" name="fraction-shape" checked={f.shape === shape} onChange={() => set({ shape })} /> {t(`studio.fractionShape_${shape}`)}
          </label>
        ))}
      </div>
      <div className="studio-fraction-preview">
        <Component key={JSON.stringify(f)} item={{ id: "fraction-preview", skillId: "custom", tier: "tan", difficulty: 1, minigame: "fraction-shade", prompt: "", hints: ["", "", ""], payload: f }} tier="tan" hintLevel={0} onAnswer={() => undefined} />
      </div>
    </>
  );
}

/** Ghép chữ: gõ các thẻ theo thứ tự và thẻ nhiễu; khi hợp lệ, chơi thử ngay bên dưới. */
function SpellFields({ draft, setDraft, question }: { draft: Draft; setDraft(d: Draft): void; question: Omit<CustomQuestion, "id"> }) {
  const { t } = useTranslation();
  const set = (patch: Partial<Draft["spell"]>) => setDraft({ ...draft, spell: { ...draft.spell, ...patch } });
  const item = spellOk(question.spell) ? previewItem({ id: "spell-preview", ...question }) : null;
  const { Component } = getPlugin("spell-word");
  return (
    <>
      <label className="studio-field">
        {t("studio.spellLetters")}
        <input type="text" value={draft.spell.letters} maxLength={60} placeholder="m - è - o" onChange={(e) => set({ letters: e.target.value })} />
      </label>
      <label className="studio-field">
        {t("studio.spellExtra")}
        <input type="text" value={draft.spell.distractors} maxLength={30} placeholder="é, e" onChange={(e) => set({ distractors: e.target.value })} />
      </label>
      {item ? (
        <div className="studio-spell-preview">
          <Component key={JSON.stringify(item.payload)} item={item} tier="choi" hintLevel={0} onAnswer={() => undefined} />
        </div>
      ) : (
        <p className="studio-help">{t("studio.problem_spell")}</p>
      )}
    </>
  );
}

/** Tia số: chọn thang dựng sẵn, rồi số cần tìm trong các vạch không ghi số; xem trước tia số với vạch đúng tô tím. */
function LineFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const scale = lineScaleOf(draft.line) ?? LINE_SCALES[0]!;
  const targets = lineTargets(scale);
  const target = targets.includes(draft.line.target) ? draft.line.target : targets[0]!;
  const pickScale = (key: string) => {
    const next = LINE_SCALES.find((s) => lineScaleKey(s) === key)!;
    const ts = lineTargets(next);
    // Giữ số cũ nếu vẫn là một vạch không ghi số trên thang mới, không thì lấy vạch gần nhất.
    const kept = ts.includes(target) ? target : ts.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    setDraft({ ...draft, line: { min: next.min, max: next.max, step: next.step, target: kept } });
  };
  const payload = { ...scale, target };
  return (
    <>
      <div className="studio-ruler">
        <label>
          {t("studio.lineScale")}
          <select value={lineScaleKey(scale)} onChange={(e) => pickScale(e.target.value)}>
            {LINE_SCALES.map((s) => (
              <option key={lineScaleKey(s)} value={lineScaleKey(s)}>
                {t("studio.lineScaleOpt", s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("studio.lineTarget")}
          <select value={target} onChange={(e) => setDraft({ ...draft, line: { ...draft.line, ...scale, target: Number(e.target.value) } })}>
            {targets.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="studio-line-preview">
        <NumberLine key={`${lineScaleKey(scale)}:${target}`} item={{ id: "line-preview", skillId: "custom", tier: "choi", difficulty: 1, minigame: "number-line", prompt: "", hints: ["", "", ""], payload }} hintLevel={3} onAnswer={() => undefined} />
      </div>
    </>
  );
}

/** Trả tiền: giá (bội 500 đồng) và các tờ có trong ví (2–6 loại); báo ngay nếu ví không trả đúng được giá, kèm một cách trả. */
function MoneyFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const { price, notes } = draft.money;
  const set = (patch: Partial<Draft["money"]>) => setDraft({ ...draft, money: { ...draft.money, ...patch } });
  const toggle = (v: number) => set({ notes: notes.includes(v) ? notes.filter((x) => x !== v) : [...notes, v].sort((a, b) => a - b) });
  const plan = notes.length >= 2 && notes.length <= 6 ? payWith(price, notes) : null;
  return (
    <>
      <div className="studio-ruler">
        <label>
          {t("studio.moneyPrice")}
          <input type="number" inputMode="numeric" min={500} max={500000} step={500} value={price || ""} onChange={(e) => set({ price: Number(e.target.value) })} />
        </label>
        <button type="button" className="btn studio-money-fit" onClick={() => set({ notes: walletFor(price) })}>
          {t("studio.moneyFit")}
        </button>
      </div>
      <fieldset className="studio-notes">
        <legend>{t("studio.moneyNotes")}</legend>
        {VN_NOTES.map((v) => (
          <label key={v} className="studio-note" aria-label={moneyText(v)}>
            <input type="checkbox" checked={notes.includes(v)} onChange={() => toggle(v)} />
            <Note value={v} />
          </label>
        ))}
      </fieldset>
      <p className="studio-help studio-money-way" role="status">
        {plan ? t("studio.moneyWay", { way: plan.map((v) => v.toLocaleString("de-DE")).join(" + "), price: moneyText(price) }) : t("studio.problem_money")}
      </p>
    </>
  );
}

/** Chỉnh đồng hồ: chọn giờ, phút (vạch 5 phút) và bé có đặt cả kim dài không; đồng hồ đúng giờ hiện ngay bên cạnh. */
function ClockFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const { hour, minute } = draft.clock;
  const set = (patch: Partial<Draft["clock"]>) => setDraft({ ...draft, clock: { ...draft.clock, ...patch } });
  // Phút lẻ thì bé luôn phải đặt cả hai kim (kim ngắn không thể đứng một mình đúng chỗ).
  const forced = minute % 30 !== 0;
  const both = clockBoth(draft.clock);
  return (
    <>
      <div className="studio-ruler">
        <label>
          {t("studio.clockHour")}
          <select value={hour} onChange={(e) => set({ hour: Number(e.target.value) })}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("studio.clockMinute")}
          <select value={minute} onChange={(e) => set({ minute: Number(e.target.value) })}>
            {Array.from({ length: 12 }, (_, i) => i * 5).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="studio-check">
        <input type="checkbox" checked={both} disabled={forced} onChange={(e) => set({ both: e.target.checked })} />
        {t("studio.clockBoth")}
      </label>
      <p className="studio-help">{t(both ? "studio.clockHelpBoth" : "studio.clockHelpHour")}</p>
      <div className="studio-clock-preview">
        <ClockFace hour={hour} minute={minute} label={clockText(draft.clock)} />
      </div>
    </>
  );
}

/** Đọc nhiệt kế: chọn thang, số độ và hình gợi ý (không bắt buộc); nhiệt kế hiện ngay bên cạnh như bé sẽ thấy. */
function ThermoFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const { min, max, step, value, context } = draft.thermo;
  const scale = THERMO_SCALES.find((sc) => sameScale(sc, draft.thermo)) ?? THERMO_SCALES[2]!;
  const pickScale = (key: string) => {
    const next = THERMO_SCALES.find((sc) => `${sc.min},${sc.max},${sc.step}` === key)!;
    // Giữ số độ cũ nếu còn nằm trên thang mới, không thì lấy vạch gần nhất.
    const marks = thermoMarks(next);
    const kept = onScale(next, value) ? value : marks.reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a));
    setDraft({ ...draft, thermo: { ...draft.thermo, ...next, value: kept } });
  };
  const pickContext = (asset?: string) => {
    const { context: _drop, ...rest } = draft.thermo;
    setDraft({ ...draft, thermo: asset ? { ...rest, context: asset } : rest });
  };
  const what = context ? thermoContext(context)?.label : undefined;
  return (
    <>
      <div className="studio-ruler">
        <label>
          {t("studio.thermoScale")}
          <select value={`${scale.min},${scale.max},${scale.step}`} onChange={(e) => pickScale(e.target.value)}>
            {THERMO_SCALES.map((sc) => (
              <option key={`${sc.min},${sc.max},${sc.step}`} value={`${sc.min},${sc.max},${sc.step}`}>
                {t("studio.thermoScaleOpt", sc)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("studio.thermoValue")}
          <select value={value} onChange={(e) => setDraft({ ...draft, thermo: { ...draft.thermo, value: Number(e.target.value) } })}>
            {thermoMarks(scale).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="picture-picker">
        <legend>{t("studio.thermoContext")}</legend>
        <button type="button" aria-pressed={!context} className="picture picture-none" onClick={() => pickContext()}>
          {t("studio.thermoNoContext")}
        </button>
        {THERMO_CONTEXTS.map((c) => (
          <button type="button" key={c.asset} aria-pressed={context === c.asset} aria-label={c.label} className="picture" onClick={() => pickContext(c.asset)}>
            <Asset k={c.asset} size="sm" decorative />
          </button>
        ))}
      </fieldset>
      <p className="studio-help">{t(step === 1 ? "studio.thermoHelpOne" : "studio.thermoHelpMany", { step })}</p>
      <div className="studio-thermo-preview" aria-hidden="true">
        {what && <span>{what}</span>}
        <ThermoSvg min={min} max={max} step={step} value={value} label="" />
      </div>
    </>
  );
}

/** Đọc thước: chọn vật, vạch bắt đầu và độ dài; thước hiện ngay bên dưới như bé sẽ thấy. */
function RulerFields({ draft, setDraft }: { draft: Draft; setDraft(d: Draft): void }) {
  const { t } = useTranslation();
  const { asset, start, length } = draft.ruler;
  const set = (patch: Partial<Draft["ruler"]>) => {
    const next = { ...draft.ruler, ...patch };
    setDraft({ ...draft, ruler: { ...next, length: Math.min(next.length, RULER_MAX_CM - next.start) } });
  };
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <>
      <fieldset className="picture-picker">
        <legend>{t("studio.rulerObject")}</legend>
        {RULER_THINGS.map((thing) => (
          <button
            type="button"
            key={thing.asset}
            aria-pressed={asset === thing.asset}
            aria-label={thing.label}
            className="picture"
            onClick={() => set({ asset: thing.asset })}
          >
            <Asset k={thing.asset} size="sm" decorative />
          </button>
        ))}
      </fieldset>
      <div className="studio-ruler">
        <label>
          {t("studio.rulerStart")}
          <select value={start} onChange={(e) => set({ start: Number(e.target.value) })}>
            {range(0, RULER_MAX_CM - 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("studio.rulerLength")}
          <select value={length} onChange={(e) => set({ length: Number(e.target.value) })}>
            {range(1, RULER_MAX_CM - start).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="studio-help">{t(start === 0 ? "studio.rulerHelpZero" : "studio.rulerHelpMoved")}</p>
      <div className="studio-ruler-preview" aria-hidden="true">
        <RulerSvg asset={asset} label={rulerThing(asset)?.label ?? asset} start={start} length={length} edges={false} />
      </div>
    </>
  );
}
