import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CUSTOM_MIN } from "../../content/custom";
import { useGame } from "../../state/GameProvider";

const EMPTY = { prompt: "", correct: "", wrong: ["", "", ""] };

/** Xưởng câu hỏi: phụ huynh/giáo viên tự soạn câu trắc nghiệm cho "Đảo Của Em". */
export function QuestionStudio() {
  const { t } = useTranslation();
  const questions = useGame((s) => s.customQuestions);
  const save = useGame((s) => s.saveCustomQuestions);
  const [draft, setDraft] = useState(EMPTY);

  const wrong = draft.wrong.map((w) => w.trim()).filter(Boolean);
  const canAdd = draft.prompt.trim() !== "" && draft.correct.trim() !== "" && wrong.length > 0;

  const add = async () => {
    if (!canAdd) return;
    await save([
      ...questions,
      { id: crypto.randomUUID(), prompt: draft.prompt.trim(), answers: [draft.correct.trim(), ...wrong] },
    ]);
    setDraft(EMPTY);
  };

  return (
    <section className="studio">
      <p className="studio-status">
        {questions.length >= CUSTOM_MIN
          ? t("studio.open", { count: questions.length })
          : t("studio.needMore", { count: questions.length, min: CUSTOM_MIN })}
      </p>

      <form
        className="studio-form"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label>
          {t("studio.prompt")}
          <input value={draft.prompt} maxLength={160} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} />
        </label>
        <label>
          ✅ {t("studio.correct")}
          <input value={draft.correct} maxLength={60} onChange={(e) => setDraft({ ...draft, correct: e.target.value })} />
        </label>
        {draft.wrong.map((w, i) => (
          <label key={i}>
            ❌ {t("studio.wrong", { n: i + 1 })}
            <input
              value={w}
              maxLength={60}
              onChange={(e) => setDraft({ ...draft, wrong: draft.wrong.map((x, j) => (j === i ? e.target.value : x)) })}
            />
          </label>
        ))}
        <button type="submit" className="btn btn-primary" disabled={!canAdd}>
          {t("studio.add")}
        </button>
      </form>

      <ol className="studio-list">
        {questions.map((q) => (
          <li key={q.id}>
            <span>
              <strong>{q.prompt}</strong> — ✅ {q.answers[0]}
            </span>
            <button
              type="button"
              className="btn btn-small"
              aria-label={t("studio.remove", { prompt: q.prompt })}
              onClick={() => void save(questions.filter((x) => x.id !== q.id))}
            >
              🗑️
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
