import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CUSTOM_MIN,
  customSets,
  DEFAULT_SET_NAME,
  exportQuestions,
  mergeQuestions,
  parseQuestionsFile,
  playableCount,
  questionProblem,
  SAMPLE_SETS,
  setRegionId,
  type CustomQuestion,
  type CustomSet,
} from "../../content/custom";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";
import { answerSummary, emptyDraft, questionToDraft, type Draft } from "./studio/draft";
import { PastePanel } from "./studio/PastePanel";
import { MathPanel } from "./studio/MathPanel";
import { BankPanel } from "./studio/BankPanel";
import { ItemBankGate } from "../components/ItemBankGate";
import { QuestionForm } from "./studio/QuestionForm";
import { QuestionPreview } from "./studio/QuestionPreview";
import { SetSheet } from "./studio/SetSheet";
import { withPictures } from "./studio/pictures";

const newSetId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

/** Soạn bài: phụ huynh/giáo viên soạn các bộ đề (mọi dạng trong `CUSTOM_KINDS`) cho "Đảo Của Em", chơi thử, in phiếu, chia sẻ file. */
export function QuestionStudio() {
  const { t } = useTranslation();
  const questions = useGame((s) => s.customQuestions);
  const save = useGame((s) => s.saveCustomQuestions);
  const [pending, setPending] = useState<{ id: string; name: string } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [rename, setRename] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [preview, setPreview] = useState<CustomQuestion | null>(null);
  const [sheet, setSheet] = useState(false);
  const [fileMessage, setFileMessage] = useState<string | null>(null);

  const sets: CustomSet[] = customSets(questions);
  if (pending && !sets.some((s) => s.id === pending.id)) {
    sets.push({ id: pending.id, name: pending.name, regionId: setRegionId(pending.id), skillId: "", questions: [] });
  }
  const current: CustomSet =
    sets.find((s) => s.id === selected) ?? sets[0] ?? { id: "", name: DEFAULT_SET_NAME, regionId: setRegionId(""), skillId: "", questions: [] };
  const setFields = (s: CustomSet) => (s.id ? { setId: s.id, setName: s.name } : s.name !== DEFAULT_SET_NAME ? { setName: s.name } : {});

  const choose = (id: string) => {
    setSelected(id);
    setEditing(null);
    setDraft(emptyDraft(draft.kind));
    setRename(null);
  };

  const submit = async (q: Omit<CustomQuestion, "id">) => {
    if (editing) {
      await save(questions.map((x) => (x.id === editing ? { id: x.id, ...q, ...(x.setId ? { setId: x.setId } : {}), ...(x.setName ? { setName: x.setName } : {}) } : x)));
      setEditing(null);
    } else {
      await save([...questions, { id: crypto.randomUUID(), ...q, ...setFields(current) }]);
    }
    // Câu mới: giữ đoạn văn và tiếng Anh để viết tiếp câu khác cho cùng truyện.
    setDraft({ ...emptyDraft(q.kind), english: draft.english, passage: editing ? "" : draft.passage });
  };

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
    // File soạn ở bản cũ chưa có hình trên thẻ: gắn luôn khi nhập.
    const merged = mergeQuestions(questions, r.value.map(withPictures));
    await save(merged);
    setFileMessage(t("studio.imported", { count: merged.length - questions.length }));
  };

  const ready = playableCount(current);
  return (
    <section className="studio">
      <p className="studio-intro">{t("studio.intro", { min: CUSTOM_MIN })}</p>

      <div className="set-bar" role="group" aria-label={t("studio.sets")}>
        {sets.map((s) => (
          <button key={s.id || "default"} type="button" className="set-chip" aria-pressed={s.id === current.id} onClick={() => choose(s.id)}>
            {s.name} <span className="set-count">({s.questions.length})</span>
            {playableCount(s) >= CUSTOM_MIN && <Asset k="ui-check" size="sm" decorative />}
          </button>
        ))}
        {naming === null ? (
          <button type="button" className="set-chip set-new" onClick={() => setNaming("")}>
            <Asset k="ui-plus" size="sm" decorative /> {t("studio.newSet")}
          </button>
        ) : (
          <form
            className="set-name-form"
            onSubmit={(e) => {
              e.preventDefault();
              const name = naming.trim();
              if (!name) return;
              const id = newSetId();
              setPending({ id, name });
              setNaming(null);
              choose(id);
            }}
          >
            <label>
              {t("studio.newSetName")}
              <input autoFocus value={naming} maxLength={60} placeholder={t("studio.newSetPlaceholder")} onChange={(e) => setNaming(e.target.value)} />
            </label>
            <button type="submit" className="btn btn-primary btn-small" disabled={!naming.trim()}>
              {t("studio.create")}
            </button>
            <button type="button" className="btn btn-small" onClick={() => setNaming(null)}>
              {t("studio.cancel")}
            </button>
          </form>
        )}
      </div>

      {questions.length === 0 && (
        <div className="studio-samples">
          <p>{t("studio.samples")}</p>
          {SAMPLE_SETS.map((s) => (
            <button
              key={s.name}
              type="button"
              className="btn"
              onClick={async () => {
                await save(mergeQuestions(questions, s.questions));
                choose(s.questions[0].setId ?? "");
              }}
            >
              {t("studio.useSample", { name: s.name })}
            </button>
          ))}
        </div>
      )}

      <div className="set-head">
        <p className="studio-status" role="status">
          {ready >= CUSTOM_MIN
            ? t("studio.setOpen", { name: current.name, count: ready })
            : t("studio.setNeed", { name: current.name, count: ready, min: CUSTOM_MIN })}
        </p>
        <div className="set-actions">
          {rename === null ? (
            <button type="button" className="btn btn-small" onClick={() => setRename(current.name)}>
              {t("studio.rename")}
            </button>
          ) : (
            <form
              className="set-name-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const name = rename.trim();
                if (!name) return;
                if (pending?.id === current.id) setPending({ ...pending, name });
                await save(questions.map((q) => ((q.setId ?? "") === current.id ? { ...q, setName: name } : q)));
                setRename(null);
              }}
            >
              <label>
                {t("studio.renameLabel")}
                <input autoFocus value={rename} maxLength={60} onChange={(e) => setRename(e.target.value)} />
              </label>
              <button type="submit" className="btn btn-primary btn-small" disabled={!rename.trim()}>
                {t("studio.rename")}
              </button>
            </form>
          )}
          <button type="button" className="btn btn-small" disabled={ready === 0} onClick={() => setSheet(true)}>
            {t("studio.printSet")}
          </button>
          {current.questions.length > 0 && (
            <button
              type="button"
              className="btn btn-small btn-danger"
              onClick={async () => {
                if (!window.confirm(t("studio.confirmDeleteSet", { name: current.name, count: current.questions.length }))) return;
                await save(questions.filter((q) => (q.setId ?? "") !== current.id));
                setSelected(null);
              }}
            >
              {t("studio.deleteSet")}
            </button>
          )}
        </div>
      </div>

      <QuestionForm
        title={editing ? t("studio.editing") : t("studio.formTitle", { name: current.name })}
        draft={draft}
        setDraft={setDraft}
        editing={editing !== null}
        onSubmit={submit}
        onCancel={() => {
          setEditing(null);
          setDraft(emptyDraft(draft.kind));
        }}
      />

      <ItemBankGate fallback={null}>
        <BankPanel onAdd={(qs) => save([...questions, ...qs.map((q) => ({ id: crypto.randomUUID(), ...q, ...setFields(current) }))])} />
      </ItemBankGate>
      <MathPanel onAdd={(qs) => save([...questions, ...qs.map((q) => ({ id: crypto.randomUUID(), ...q, ...setFields(current) }))])} />
      <PastePanel set={current.id ? { setId: current.id, setName: current.name } : undefined} onAdd={(qs) => save([...questions, ...qs.map((q) => ({ ...q, ...setFields(current) }))])} />

      {current.questions.length === 0 ? (
        <p className="studio-help">{t("studio.empty")}</p>
      ) : (
        <ol className="studio-list">
          {current.questions.map((q) => (
            <li key={q.id} data-broken={questionProblem(q) !== null ? "true" : undefined}>
              <span className="studio-q">
                <span className="kind-badge">{t(`studio.kind_${q.kind ?? "choice"}`)}</span>
                {q.image && <Asset k={q.image} size="sm" decorative />} <strong>{q.prompt}</strong>
                <span className="studio-answer">
                  <Asset k="ui-check" size="sm" decorative /> {answerSummary(q)}
                </span>
              </span>
              <span className="studio-row-actions">
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t("studio.edit", { prompt: q.prompt })}
                  onClick={() => {
                    setEditing(q.id);
                    setDraft(questionToDraft(q));
                    document.querySelector(".studio-form")?.scrollIntoView?.({ behavior: "smooth" });
                  }}
                >
                  <Asset k="ui-pencil" size="sm" decorative />
                </button>
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t("studio.preview", { prompt: q.prompt })}
                  disabled={questionProblem(q) !== null}
                  onClick={() => setPreview(q)}
                >
                  <Asset k="ui-play" size="sm" decorative />
                </button>
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t("studio.remove", { prompt: q.prompt })}
                  onClick={() => void save(questions.filter((x) => x.id !== q.id))}
                >
                  <Asset k="ui-trash" size="sm" decorative />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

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

      {preview && <QuestionPreview question={preview} onClose={() => setPreview(null)} />}
      {sheet && <SetSheet set={current} onClose={() => setSheet(false)} />}
    </section>
  );
}
