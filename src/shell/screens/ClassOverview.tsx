import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSubjects } from "../../content/registry";
import { useGame } from "../../state/GameProvider";
import type { ProfileReport } from "../../state/gameStore";
import { regionsForTier } from "../hooks";
import { classCsv, classInsights, classRow, type ClassInsights, type ClassRow } from "./classReport";
import { ClassSheets } from "./ClassSheets";
import { ClassCards } from "./ClassCards";
import { RegionResultsTable } from "./RegionResultsTable";
import { downloadText } from "../download";
import { compareVietnameseNames } from "../../lib/names";

/**
 * Tab "Lớp học": mọi hồ sơ trên máy trong một bảng (giáo viên / gia đình nhiều con),
 * tải CSV mở bằng Excel, in. Chạm tên bé để mở báo cáo riêng của bé.
 */
export function ClassOverview({ onOpen }: { onOpen(profileId: string): void }) {
  const { t } = useTranslation();
  const profiles = useGame((s) => s.profiles);
  const getReport = useGame((s) => s.getReport);
  const saveSettings = useGame((s) => s.saveSettings);
  const [reports, setReports] = useState<ProfileReport[] | null>(null);
  const [bulk, setBulk] = useState("");
  const [bulkNote, setBulkNote] = useState<string | null>(null);
  const [sheets, setSheets] = useState(false);
  const [cards, setCards] = useState(false);
  const [lastAssigned, setLastAssigned] = useState("");

  useEffect(() => {
    let alive = true;
    void Promise.all(profiles.map((p) => getReport(p.id))).then((all) => {
      if (alive) setReports(all.filter((r): r is ProfileReport => r !== null));
    });
    return () => {
      alive = false;
    };
  }, [profiles, getReport]);

  if (!reports) return null;
  const subjects = getSubjects();
  const ordered = [...reports].sort((a, b) => compareVietnameseNames(a.profile.name, b.profile.name));
  const rows: ClassRow[] = reports.map((r) => classRow(r, subjects)).sort((a, b) => compareVietnameseNames(a.name, b.name));
  /** Giao một vùng cho mọi bé có vùng đó trong dải tuổi của mình; bé khác giữ nguyên. */
  const assignAll = async () => {
    const fits = (r: ProfileReport) => !bulk || subjects.some((s) => regionsForTier(s, r.profile.tier).some((x) => x.id === bulk));
    const next = await Promise.all(
      reports.map(async (r) => {
        if (!fits(r)) return r;
        const settings = {
          ...r.settings,
          assignedRegion: bulk || null,
          assignedNote: undefined,
        };
        await saveSettings(r.profile.id, settings);
        return { ...r, settings };
      }),
    );
    const done = reports.filter(fits).length;
    setReports(next);
    setLastAssigned(bulk);
    setBulkNote(
      t("assign.classSaved", { count: done }) + (done < reports.length ? ` ${t("assign.classSkipped", { count: reports.length - done })}` : ""),
    );
  };
  const download = () => {
    const errorLabel = (tag: string) => t(`errorTags.${tag.replaceAll(".", "_")}`, { defaultValue: tag });
    downloadText(`bao-cao-lop-${new Date().toISOString().slice(0, 10)}.csv`, classCsv(rows, errorLabel));
  };

  return (
    <section className="report class-overview">
      <ClassResults reports={reports} onOpen={onOpen} lastAssigned={lastAssigned} />
      <div className="class-bulk">
        <label className="limit">
          {t("assign.class")}{" "}
          <select value={bulk} onChange={(e) => setBulk(e.target.value)}>
            <option value="">{t("assign.none")}</option>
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
        <button type="button" className="btn" onClick={() => void assignAll()}>
          {t("assign.classSave")}
        </button>
        {bulkNote && (
          <span className="assign-saved" role="status">
            {bulkNote}
          </span>
        )}
      </div>
      <div className="class-actions">
        <button type="button" className="btn btn-primary" onClick={download}>
          {t("class.csv")}
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          {t("class.print")}
        </button>
        <button type="button" className="btn" onClick={() => setSheets(true)}>
          {t("class.sheets")}
        </button>
        <button type="button" className="btn" onClick={() => setCards(true)}>
          {t("class.cards")}
        </button>
      </div>
      {sheets && <ClassSheets reports={ordered} onClose={() => setSheets(false)} />}
      {cards && <ClassCards reports={ordered} onClose={() => setCards(false)} />}
    </section>
  );
}

/** Bảng cả lớp + nhận xét + kết quả theo vùng: dùng chung cho lớp trên máy và lớp trên mạng. */
export function ClassResults({
  reports,
  onOpen,
  lastAssigned = "",
}: {
  reports: ProfileReport[];
  onOpen?(profileId: string): void;
  lastAssigned?: string;
}) {
  const { t } = useTranslation();
  const subjects = getSubjects();
  const rows: ClassRow[] = reports.map((r) => classRow(r, subjects)).sort((a, b) => compareVietnameseNames(a.name, b.name));
  const errorLabel = (tag: string) => t(`errorTags.${tag.replaceAll(".", "_")}`, { defaultValue: tag });
  const idle = rows.filter((r) => r.weekMinutes === 0).length;
  return (
    <>
      <p className="parent-note">{t("class.intro", { count: rows.length })}</p>
      {idle > 0 && rows.length <= 1 && <p className="class-idle">{t("class.idle", { count: idle })}</p>}
      {rows.length > 1 && <ClassInsightsBox insights={classInsights(rows)} errorLabel={errorLabel} />}
      <div className="class-table-wrap">
        <table className="class-table" aria-label={t("class.title")}>
          <thead>
            <tr>
              <th scope="col">{t("class.name")}</th>
              <th scope="col">{t("class.stars")}</th>
              <th scope="col">{t("class.regions")}</th>
              <th scope="col">{t("class.minutes")}</th>
              <th scope="col">{t("class.weakest")}</th>
              <th scope="col">{t("class.error")}</th>
              <th scope="col">{t("class.assigned")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  {onOpen ? (
                    <button type="button" className="link-btn" onClick={() => onOpen(r.id)}>
                      {r.name}
                    </button>
                  ) : (
                    r.name
                  )}
                  <span className="class-age">{t("class.age", { count: r.age })}</span>
                </th>
                <td>{r.stars}</td>
                <td>
                  {r.conquered}/{r.regionsTotal}
                </td>
                <td className={r.weekMinutes === 0 ? "class-zero" : undefined}>{r.weekMinutes}</td>
                <td>
                  {r.weakest ? (
                    <>
                      {r.weakest.name} <span className={r.weakest.mastery < 50 ? "class-low" : "class-mid"}>{r.weakest.mastery}%</span>
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{r.topError ? errorLabel(r.topError) : "—"}</td>
                <td>
                  {r.assigned ? (
                    <>
                      {r.assigned.regionName}{" "}
                      <span className={r.assigned.conquered ? "class-ok" : "class-mid"}>
                        {r.assigned.conquered ? "✓" : `${r.assigned.done}/${r.assigned.total}`}
                      </span>
                    </>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <RegionResultsTable key={lastAssigned} reports={reports} initial={lastAssigned} />
    </>
  );
}

function ClassInsightsBox({ insights, errorLabel }: { insights: ClassInsights; errorLabel(tag: string): string }) {
  const { t } = useTranslation();
  const list = (items: { label: string; count: number }[]) =>
    items
      .slice(0, 3)
      .map((i) => t("class.insItem", { name: i.label, count: i.count }))
      .join(", ");
  const weak = insights.weakSkills.filter((w) => w.count > 1 || insights.total <= 3);
  const errors = insights.errors.filter((e) => e.count > 1 || insights.total <= 3);
  return (
    <aside className="week-summary class-insights" aria-label={t("class.insights")}>
      <h3>{t("class.insights")}</h3>
      <ul>
        <li>
          {t("class.insPlayed", {
            played: insights.played,
            total: insights.total,
          })}
        </li>
        {weak.length > 0 ? (
          <li>
            {t("class.insWeak", {
              list: list(weak.map((w) => ({ label: w.name, count: w.count }))),
            })}
          </li>
        ) : (
          <li>{t("class.insAllGood")}</li>
        )}
        {errors.length > 0 && (
          <li>
            {t("class.insErrors", {
              list: list(
                errors.map((e) => ({
                  label: errorLabel(e.tag),
                  count: e.count,
                })),
              ),
            })}
          </li>
        )}
        {weak.length > 0 && <li>{t("class.insTip")}</li>}
      </ul>
    </aside>
  );
}
