import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CUSTOM_MIN, exportQuestions, mergeQuestions, parseQuestionsFile } from "../../content/custom";
import { assetDef } from "../../assets/theme";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";

const EMPTY = { prompt: "", correct: "", wrong: ["", "", ""], image: null as string | null };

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
];

/** Xưởng câu hỏi: phụ huynh/giáo viên tự soạn câu trắc nghiệm cho "Đảo Của Em". */
export function QuestionStudio() {
  const { t } = useTranslation();
  const questions = useGame((s) => s.customQuestions);
  const save = useGame((s) => s.saveCustomQuestions);
  const [draft, setDraft] = useState(EMPTY);
  const [fileMessage, setFileMessage] = useState<string | null>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportQuestions(questions)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "bo-cau-hoi.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const r = parseQuestionsFile(await file.text());
    if (!r.ok) {
      setFileMessage(t("studio.importError"));
      return;
    }
    const merged = mergeQuestions(questions, r.value);
    await save(merged);
    setFileMessage(t("studio.imported", { count: merged.length - questions.length }));
  };

  const wrong = draft.wrong.map((w) => w.trim()).filter(Boolean);
  const canAdd = draft.prompt.trim() !== "" && draft.correct.trim() !== "" && wrong.length > 0;

  const add = async () => {
    if (!canAdd) return;
    await save([
      ...questions,
      {
        id: crypto.randomUUID(),
        prompt: draft.prompt.trim(),
        answers: [draft.correct.trim(), ...wrong],
        ...(draft.image ? { image: draft.image } : {}),
      },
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
          <Asset k="ui-check" size="sm" decorative /> {t("studio.correct")}
          <input value={draft.correct} maxLength={60} onChange={(e) => setDraft({ ...draft, correct: e.target.value })} />
        </label>
        {draft.wrong.map((w, i) => (
          <label key={i}>
            <Asset k="ui-cross" size="sm" decorative /> {t("studio.wrong", { n: i + 1 })}
            <input
              value={w}
              maxLength={60}
              onChange={(e) => setDraft({ ...draft, wrong: draft.wrong.map((x, j) => (j === i ? e.target.value : x)) })}
            />
          </label>
        ))}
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
        <button type="submit" className="btn btn-primary" disabled={!canAdd}>
          {t("studio.add")}
        </button>
      </form>

      <div className="studio-files">
        <button type="button" className="btn btn-small" disabled={questions.length === 0} onClick={download}>
          <Asset k="ui-download" size="sm" decorative /> {t("studio.export")}
        </button>
        <label className="btn btn-small file-btn">
          <Asset k="ui-upload" size="sm" decorative /> {t("studio.import")}
          <input type="file" accept=".json,application/json" onChange={(e) => void upload(e.target.files?.[0])} />
        </label>
        {fileMessage && <span role="status">{fileMessage}</span>}
      </div>

      <ol className="studio-list">
        {questions.map((q) => (
          <li key={q.id}>
            <span>
              {q.image && <Asset k={q.image} size="sm" decorative />} 
              <strong>{q.prompt}</strong> — <Asset k="ui-check" size="sm" decorative /> {q.answers[0]}
            </span>
            <button
              type="button"
              className="btn btn-small"
              aria-label={t("studio.remove", { prompt: q.prompt })}
              onClick={() => void save(questions.filter((x) => x.id !== q.id))}
            >
              <Asset k="ui-trash" size="md" decorative />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
