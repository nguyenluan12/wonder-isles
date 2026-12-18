import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { compareVietnameseNames } from "../../lib/names";
import type { ProfileReport } from "../../state/gameStore";
import { customSets } from "../../content/custom";
import { useGame } from "../../state/GameProvider";
import { questionResults, regionResults } from "./classReport";

/** Giáo viên chọn một vùng / bộ đề → bảng sao từng chặng và thành thạo của từng bạn. */
export function RegionResultsTable({ reports, initial }: { reports: ProfileReport[]; initial?: string }) {
  const { t } = useTranslation();
  const subjects = getSubjects();
  const [regionId, setRegionId] = useState(() => initial || (reports.map((r) => r.settings.assignedRegion).find(Boolean) ?? ""));
  const table = regionId ? regionResults(reports, regionId, subjects) : null;
  const custom = useGame((s) => s.customQuestions);
  const set = customSets(custom).find((x) => x.regionId === regionId);
  const perQuestion = set ? questionResults(reports, set.questions) : null;
  return (
    <section className="region-results">
      <label className="limit">
        {t("class.results")}{" "}
        <select value={regionId} onChange={(e) => setRegionId(e.target.value)}>
          <option value="">{t("class.resultsPick")}</option>
          {subjects.map((s) => (
            <optgroup key={s.id} label={s.island.name}>
              {s.regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {table && (
        <div className="class-table-wrap">
          <table className="class-table" aria-label={t("class.resultsTable", { region: table.regionName })}>
            <thead>
              <tr>
                <th scope="col">{t("class.name")}</th>
                {table.nodes.map((n) => (
                  <th key={n.id} scope="col">
                    {n.title}
                  </th>
                ))}
                <th scope="col">{t("class.mastery")}</th>
              </tr>
            </thead>
            <tbody>
              {[...table.rows]
                .sort((a, b) => compareVietnameseNames(a.name, b.name))
                .map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.name}</th>
                    {r.stars.map((s, i) => (
                      <td key={i} className={s === null ? "class-zero" : undefined}>
                        {s === null ? t("class.notDone") : <span aria-label={t("class.starsOf", { count: s })}>{"★".repeat(s) || "☆"}</span>}
                      </td>
                    ))}
                    <td>{r.mastery === null ? "—" : <span className={r.mastery < 50 ? "class-low" : r.mastery < 80 ? "class-mid" : "class-ok"}>{r.mastery}%</span>}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      {perQuestion && <QuestionList results={perQuestion} />}
    </section>
  );
}

function QuestionList({ results }: { results: ReturnType<typeof questionResults> }) {
  const { t } = useTranslation();
  const tried = results.filter((r) => r.tried > 0);
  if (tried.length === 0) return <p className="parent-note">{t("class.qNone")}</p>;
  return (
    <div className="q-results">
      <h3>{t("class.qHard")}</h3>
      <ol aria-label={t("class.qHard")}>
        {tried.map((r) => (
          <li key={r.id} className={r.missed * 2 > r.tried ? "q-hard" : undefined}>
            <span className="q-prompt">{r.prompt}</span>
            <span className="q-stat">
              {t("class.qMissed", { missed: r.missed, tried: r.tried })}
              {r.missedBy.length > 0 && `: ${r.missedBy.join(", ")}`}
            </span>
          </li>
        ))}
      </ol>
      <p className="studio-help">{t("class.qTip")}</p>
    </div>
  );
}
