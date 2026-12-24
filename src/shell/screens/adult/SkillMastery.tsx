import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { SubjectModule, Tier } from "../../../content/types";
import type { SkillProgress } from "../../../core/skill";

/**
 * Mức thành thạo theo đảo (báo cáo phụ huynh). Mỗi đảo là một khối gập/mở: đảo bé đã luyện thì mở sẵn,
 * kỹ năng đã luyện có thanh %; kỹ năng chưa luyện chỉ ghi tên — trang không dài vô ích khi có nhiều đảo.
 */
export function SkillMastery({ subjects, tier, skills }: { subjects: readonly SubjectModule[]; tier: Tier; skills: Record<string, SkillProgress> }) {
  const { t } = useTranslation();
  // In báo cáo: mở hết các đảo để bản in đủ thông tin.
  useEffect(() => {
    const openAll = () => document.querySelectorAll<HTMLDetailsElement>("details.report-subject").forEach((d) => (d.open = true));
    window.addEventListener("beforeprint", openAll);
    return () => window.removeEventListener("beforeprint", openAll);
  }, []);
  return (
    <>
      {subjects.map((subject) => {
        const list = subject.skills.filter((s) => s.tiers.includes(tier));
        if (list.length === 0) return null;
        const started = list.filter((s) => skills[s.id]);
        const idle = list.filter((s) => !skills[s.id]);
        const avg = started.length ? Math.round(started.reduce((sum, s) => sum + skills[s.id]!.mastery, 0) / started.length) : 0;
        const titleId = `mastery-${subject.id}`;
        return (
          <details key={subject.id} className="report-subject" role="group" aria-labelledby={titleId} open={started.length > 0}>
            <summary>
              <h4 id={titleId} style={{ color: `color-mix(in srgb, ${subject.island.color} 55%, black)` }}>
                {subject.island.name}
              </h4>
              <span className="report-subject-meta">
                {started.length
                  ? t("parent.islandProgress", { done: started.length, total: list.length, avg })
                  : t("parent.islandIdle", { total: list.length })}
              </span>
            </summary>
            {started.map((skill) => {
              const p = skills[skill.id]!;
              return (
                <div key={skill.id} className="skill-row">
                  <span className="skill-name">{skill.name}</span>
                  <span className="bar" role="meter" aria-valuenow={p.mastery} aria-valuemin={0} aria-valuemax={100} aria-label={skill.name}>
                    <span className="bar-fill" style={{ width: `${p.mastery}%`, background: subject.island.color }} />
                  </span>
                  <span className="skill-meta">
                    {p.mastery}% · {t("parent.difficulty", { level: p.difficulty })}
                  </span>
                </div>
              );
            })}
            {idle.length > 0 && (
              <div className="skill-idle">
                <span className="skill-idle-label">{t("parent.notStarted")}:</span>
                <ul>
                  {idle.map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </details>
        );
      })}
    </>
  );
}
