import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { compareVietnameseNames } from "../../lib/names";
import type { ProfileReport } from "../../state/gameStore";
import { regionResults } from "./classReport";

/** Giáo viên chọn một vùng / bộ đề → bảng sao từng chặng và thành thạo của từng bạn. */
export function RegionResultsTable({ reports, initial }: { reports: ProfileReport[]; initial?: string }) {
  const { t } = useTranslation();
  const subjects = getSubjects();
  const [regionId, setRegionId] = useState(() => initial || (reports.map((r) => r.settings.assignedRegion).find(Boolean) ?? ""));
  const table = regionId ? regionResults(reports, regionId, subjects) : null;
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
    </section>
  );
}
