import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KIND_GROUPS, parsePastedQuestions, type CustomQuestion } from "../../../content/custom";
import { withPictures } from "./pictures";

/** Dán nhiều câu một lần — đọc thử ngay khi gõ, báo dòng chưa đọc được. */
export function PastePanel({ set, onAdd }: { set: { setId: string; setName: string } | undefined; onAdd(qs: CustomQuestion[]): Promise<void> }) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const parsed = text.trim() ? parsePastedQuestions(text, set) : null;
  return (
    <details className="studio-paste">
      <summary>{t("studio.paste")}</summary>
      <p>{t("studio.pasteHelp")}</p>
      {[...KIND_GROUPS.map((g) => ({ id: g.id as string, keys: g.kinds as readonly string[] })), { id: "more", keys: ["passage", "lang"] }].map((g) => (
        <div key={g.id} className="paste-group">
          <p className="kind-group-title">{t(`studio.kindGroup_${g.id}`)}</p>
          <ul className="paste-examples">
            {g.keys.map((k) => (
              <li key={k}>
                <code>{t(`studio.pasteEx_${k}`)}</code>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <label>
        {t("studio.pasteLabel")}
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {parsed && (
        <p role="status" className="paste-status">
          {t("studio.pasteRead", { count: parsed.questions.length })}
          {parsed.errors.length > 0 && <> {t("studio.pasteErrors", { lines: parsed.errors.map((e) => e.line).join(", ") })}</>}
        </p>
      )}
      <button
        type="button"
        className="btn btn-primary"
        disabled={!parsed || parsed.questions.length === 0}
        onClick={async () => {
          if (!parsed) return;
          await onAdd(parsed.questions.map(withPictures));
          setText("");
        }}
      >
        {t("studio.pasteAdd", { count: parsed?.questions.length ?? 0 })}
      </button>
    </details>
  );
}
