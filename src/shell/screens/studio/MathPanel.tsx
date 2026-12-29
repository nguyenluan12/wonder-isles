import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomQuestion } from "../../../content/custom";
import { getSubjects } from "../../../content/registry";
import { WORKSHEET_SKILLS } from "../worksheet";
import { answerSummary } from "./draft";
import { AREA_SKILL, BALANCE_SKILL, CALENDAR_SKILL, SHARE_SKILL, SIZE_SKILL, SPOT_SKILL, CODE_SKILL, FRAME_SKILL, COPY_SKILL, BUILD_SKILL, CHART_SKILL, CLOCK_SKILL, FRACTION_SKILL, GRAPH_SKILL, MATH_LEVELS, mathQuestions, MONEY_SKILL, RULER_SKILL } from "./mathSet";

const COUNTS = [6, 10, 15, 20];

/** Tạo nhanh đề Toán: chọn phép tính, mức, số câu và cách trả lời → xem trước → thêm cả loạt vào bộ đề đang mở. */
export function MathPanel({
  onAdd,
}: {
  onAdd(qs: Omit<CustomQuestion, "id">[]): Promise<void>;
}) {
  const { t } = useTranslation();
  const skills = (
    getSubjects().find((s) => s.id === "math")?.skills ?? []
  ).filter((k) => (WORKSHEET_SKILLS as readonly string[]).includes(k.id) && k.id !== "math.time" && k.id !== "math.money"); // xem giờ, tiền: dùng lựa chọn "Chỉnh đồng hồ", "Trả tiền"
  const [skillId, setSkillId] = useState<string>(WORKSHEET_SKILLS[0]);
  const [level, setLevel] = useState(0);
  const [count, setCount] = useState(10);
  const [kind, setKind] = useState<"number" | "choice">("number");
  const [seed, setSeed] = useState(
    () => Math.floor(Date.now() / 1000) % 100000,
  );
  const [note, setNote] = useState<string | null>(null);
  const questions = mathQuestions({ skillId, level, count, kind, seed });

  return (
    <>
      <details className="studio-paste studio-math">
        <summary>{t("studio.math")}</summary>
        <p>{t("studio.mathHelp")}</p>
        <div className="studio-math-grid">
          <label>
            {t("studio.mathSkill")}
            <select
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
            >
              {skills.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
              <option value={RULER_SKILL}>{t("studio.mathRuler")}</option>
              <option value={CLOCK_SKILL}>{t("studio.mathClock")}</option>
              <option value={MONEY_SKILL}>{t("studio.mathMoney")}</option>
              <option value={BALANCE_SKILL}>{t("studio.mathBalance")}</option>
              <option value={CHART_SKILL}>{t("studio.mathChart")}</option>
              <option value={BUILD_SKILL}>{t("studio.mathBuild")}</option>
              <option value={FRACTION_SKILL}>{t("studio.mathFraction")}</option>
              <option value={GRAPH_SKILL}>{t("studio.mathGraph")}</option>
              <option value={AREA_SKILL}>{t("studio.mathArea")}</option>
              <option value={CALENDAR_SKILL}>{t("studio.mathCalendar")}</option>
              <option value={SHARE_SKILL}>{t("studio.mathShare")}</option>
              <option value={SIZE_SKILL}>{t("studio.mathSize")}</option>
              <option value={SPOT_SKILL}>{t("studio.mathSpot")}</option>
              <option value={CODE_SKILL}>{t("studio.mathCode")}</option>
              <option value={FRAME_SKILL}>{t("studio.mathFrame")}</option>
              <option value={COPY_SKILL}>{t("studio.mathCopy")}</option>
            </select>
          </label>
          <label>
            {t("studio.mathLevel")}
            <select
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            >
              {MATH_LEVELS.map((l, i) => (
                <option key={l.key} value={i}>
                  {t(`studio.mathLevel_${l.key}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("studio.mathCount")}
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {COUNTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        {skillId !== RULER_SKILL && skillId !== CLOCK_SKILL && skillId !== MONEY_SKILL && ![BALANCE_SKILL, CHART_SKILL, BUILD_SKILL, FRACTION_SKILL, GRAPH_SKILL, AREA_SKILL, CALENDAR_SKILL, SHARE_SKILL, SIZE_SKILL, SPOT_SKILL, CODE_SKILL, FRAME_SKILL, COPY_SKILL].includes(skillId) && (
          <fieldset className="studio-math-kind">
            <legend>{t("studio.mathKind")}</legend>
            {(["number", "choice"] as const).map((k) => (
              <label key={k}>
                <input
                  type="radio"
                  name="math-kind"
                  checked={kind === k}
                  onChange={() => setKind(k)}
                />{" "}
                {t(`studio.mathKind_${k}`)}
              </label>
            ))}
          </fieldset>
        )}
        <ol
          className="studio-math-preview"
          aria-label={t("studio.mathPreview")}
        >
          {questions.map((q, i) => (
            <li key={i}>
              {q.ruler
                ? t("studio.mathRulerLine", {
                    prompt: q.prompt.replace(/\?$/, ""),
                    from: q.ruler.start,
                    to: q.ruler.start + q.ruler.length,
                  })
                : q.prompt.replace(/\?$/, "")}
              <strong>{answerSummary({ id: "", ...q })}</strong>
            </li>
          ))}
        </ol>
        <div className="studio-row">
          <button
            type="button"
            className="btn"
            onClick={() => setSeed((s) => s + 1)}
          >
            {t("studio.mathAnother")}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={questions.length === 0}
            onClick={async () => {
              await onAdd(questions);
              setNote(t("studio.mathAdded", { count: questions.length }));
              setSeed((s) => s + 1);
            }}
          >
            {t("studio.mathAdd", { count: questions.length })}
          </button>
        </div>
      </details>
      {note && (
        <p role="status" className="paste-status">
          {note}
        </p>
      )}
    </>
  );
}
