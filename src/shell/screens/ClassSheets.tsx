import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import type { Difficulty } from "../../content/types";
import type { ProfileReport } from "../../state/gameStore";
import { wideLine, worksheetProblems, worksheetSkills } from "./worksheet";

/** Giáo viên in một lần cho cả lớp: mỗi bạn một phiếu Toán đúng trình độ; trang cuối là đáp án của cả lớp. */
export function ClassSheets({ reports, onClose }: { reports: ProfileReport[]; onClose(): void }) {
  const { t } = useTranslation();
  const [seed, setSeed] = useState(() => Math.floor(Date.now() / 1000));
  const math = getSubjects().find((s) => s.id === "math")?.skills ?? [];
  const sheets = reports
    .map((r, i) => {
      const skill = worksheetSkills(math, r.profile.tier, r.progress).preferred;
      if (!skill) return null;
      const difficulty = (r.progress.skills[skill.id]?.difficulty ?? 1) as Difficulty;
      return { r, skill, difficulty, problems: worksheetProblems(skill.id, r.profile.tier, difficulty, seed + i * 101) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("class.sheetsTitle")}>
      <div className="ws-controls">
        <span>{t("class.sheetsIntro")}</span>
        <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
          {t("worksheet.another")}
        </button>
      </div>
      <div className="class-sheets print-sheet">
        {sheets.map(({ r, skill, difficulty, problems }) => (
          <article key={r.profile.id} className="ws-sheet class-sheet" aria-label={t("class.sheetOf", { name: r.profile.name })}>
            <header className="ws-head">
              <h2>{t("worksheet.title")}</h2>
              <p>
                {t("worksheet.for", { name: r.profile.name })} · {skill.name} · {t("worksheet.level", { level: difficulty })}
              </p>
              <p className="ws-meta">{t("worksheet.dateLine")}</p>
            </header>
            <ol className="ws-list">
              {problems.map((p) => (
                <li key={p.question} className={wideLine(p.question) ? "ws-wide" : undefined}>
                  <span className="ws-q">{p.question}</span> <span className="ws-blank" />
                  {p.unit && <span className="ws-unit"> {p.unit}</span>}
                </li>
              ))}
            </ol>
            <p className="ws-cheer">{t("worksheet.cheer")}</p>
          </article>
        ))}
        <section className="ws-sheet class-key" aria-label={t("class.key")}>
          <h2>{t("class.key")}</h2>
          {sheets.map(({ r, problems }) => (
            <p key={r.profile.id}>
              <strong>{r.profile.name}:</strong> {problems.map((p, i) => `${i + 1}) ${p.answer}${p.unit ? ` ${p.unit}` : ""}`).join("  ")}
            </p>
          ))}
        </section>
      </div>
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
