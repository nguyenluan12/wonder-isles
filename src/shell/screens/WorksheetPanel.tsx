import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import type { Difficulty } from "../../content/types";
import type { Profile, ProfileProgress } from "../../platform/storage/model";
import { wideLine, worksheetProblems, worksheetSkills } from "./worksheet";

/** Nút "In phiếu luyện tập" + hộp thoại xem trước phiếu (12 phép tính, trang sau là đáp án). */
export function WorksheetPanel({ profile, progress }: { profile: Profile; progress: ProfileProgress }) {
  const { t } = useTranslation();
  const math = getSubjects().find((s) => s.id === "math");
  const tier = profile.tier;
  const { skills, preferred } = worksheetSkills(math?.skills ?? [], tier, progress);
  const [skillId, setSkillId] = useState(preferred?.id ?? "math.add");
  const [seed, setSeed] = useState(() => Math.floor(Date.now() / 1000));
  const [open, setOpen] = useState(false);
  if (skills.length === 0) return null;
  const difficulty = (progress.skills[skillId]?.difficulty ?? 1) as Difficulty;
  const skill = skills.find((k) => k.id === skillId) ?? skills[0]!;
  const problems = worksheetProblems(skill.id, tier, difficulty, seed);

  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        {t("worksheet.open")}
      </button>
      {open && (
        <div className="cert-overlay" role="dialog" aria-modal="true" aria-label={t("worksheet.title")}>
          <div className="ws-controls">
            <label>
              {t("worksheet.skill")}{" "}
              <select value={skill.id} onChange={(e) => setSkillId(e.target.value)}>
                {skills.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
              {t("worksheet.another")}
            </button>
          </div>
          <article className="ws-sheet print-sheet" aria-label={t("worksheet.title")}>
            <header className="ws-head">
              <h2>{t("worksheet.title")}</h2>
              <p>
                {t("worksheet.for", { name: profile.name })} · {skill.name} · {t("worksheet.level", { level: difficulty })}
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
            <section className="ws-answers" aria-label={t("worksheet.answers")}>
              <h3>{t("worksheet.answers")}</h3>
              <ol>
                {problems.map((p) => (
                  <li key={p.question}>
                    {p.answer}
                    {p.unit ? ` ${p.unit}` : ""}
                  </li>
                ))}
              </ol>
            </section>
          </article>
          <div className="cert-actions">
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              {t("common.back")}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              {t("worksheet.print")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
